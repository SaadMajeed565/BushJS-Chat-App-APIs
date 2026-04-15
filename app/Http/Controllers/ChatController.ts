import { Request, Response } from 'bushjs';
import { gate } from 'bushjs';
import { NotFoundException } from 'bushjs';
import { Chat } from '@app/Models/Chat';
import { ChatMember } from '@app/Models/ChatMember';
import { Message } from '@app/Models/Message';
import { User } from '@app/Models/User';
import { ChatGateSubject } from '@app/Policies/ChatPolicy';
import { decryptMessageBody, encryptMessageBody } from '@app/Security/MessageEncryption';
import mongoose from 'mongoose';

function toSubject(chatDoc: any, membership: any | null): ChatGateSubject {
  const chat = chatDoc?.toObject?.() ?? chatDoc;
  const mem = membership?.toObject?.() ?? membership;
  return new ChatGateSubject(chat, mem);
}

export class ChatController {
  async index(request: Request, response: Response): Promise<void> {
    const user = request.user;
    if (!user?.id) {
      response.status(401).json({ message: 'Unauthenticated.' });
      return;
    }
    try {
      const ids = await ChatMember.chatIdsForUser(user.id);
      if (ids.length === 0) {
        response.json({ chats: [] });
        return;
      }
      const chats = await Chat.query().whereIn('_id', ids).orderBy('updated_at', 'desc').get();
      response.json({
        chats: chats.map((c: any) => ({
          id: String(c._id),
          title: c.get('title'),
          createdBy: String(c.get('created_by')),
          updatedAt: c.get('updated_at'),
        })),
      });
    } catch (e) {
      console.error('[ChatController.index]', e);
      response.status(503).json({
        message: e instanceof Error ? e.message : 'Unable to load chats (check MongoDB and migrations).',
      });
    }
  }

  async store(request: Request, response: Response): Promise<void> {
    const user = request.user;
    if (!user?.id) {
      response.status(401).json({ message: 'Unauthenticated.' });
      return;
    }
    const title = (request.body?.title ?? '').trim();
    if (!title) {
      response.status(422).json({ message: 'Validation failed', errors: { title: ['Title is required'] } });
      return;
    }
    const chat = await Chat.create({
      title,
      created_by: new mongoose.Types.ObjectId(user.id),
    });
    await ChatMember.create({
      chat_id: chat._id,
      user_id: new mongoose.Types.ObjectId(user.id),
      role: 'admin',
    });
    response.status(201).json({
      chat: {
        id: String(chat._id),
        title: chat.get('title'),
        createdBy: String(chat.get('created_by')),
      },
    });
  }

  async addMember(request: Request, response: Response): Promise<void> {
    const user = request.user;
    if (!user?.id) {
      response.status(401).json({ message: 'Unauthenticated.' });
      return;
    }
    const chatId = request.params.id;
    const email = (request.body?.email ?? '').trim().toLowerCase();
    if (!email) {
      response.status(422).json({ message: 'Validation failed', errors: { email: ['Email is required'] } });
      return;
    }
    const chat = await Chat.find(chatId);
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }
    const membership = await ChatMember.findMembership(chatId, user.id);
    await gate.authorize(user, 'inviteMember', toSubject(chat, membership));

    const invitee = await User.findByEmail(email);
    if (!invitee) {
      response.status(404).json({ message: 'User not found' });
      return;
    }
    const existing = await ChatMember.findMembership(chatId, String((invitee as any)._id));
    if (existing) {
      response.status(422).json({ message: 'User is already a member' });
      return;
    }
    await ChatMember.create({
      chat_id: new mongoose.Types.ObjectId(chatId),
      user_id: (invitee as any)._id,
      role: 'member',
    });
    response.status(201).json({ message: 'Member added' });
  }

  async messages(request: Request, response: Response): Promise<void> {
    const user = request.user;
    if (!user?.id) {
      response.status(401).json({ message: 'Unauthenticated.' });
      return;
    }
    const chatId = request.params.id;
    const chat = await Chat.find(chatId);
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }
    const membership = await ChatMember.findMembership(chatId, user.id);
    await gate.authorize(user, 'viewChat', toSubject(chat, membership));

    const cursor = request.query.cursor || undefined;
    const rows = await Message.listForChat(chatId, cursor);
    const nextCursor = rows.length > 0 ? String(rows[rows.length - 1]._id) : null;
    response.json({
      messages: rows.reverse().map((m: any) => ({
        id: String(m._id),
        chatId: String(m.chat_id),
        userId: String(m.user_id),
        body: decryptMessageBody(String(m.body ?? '')),
        createdAt: m.created_at ?? m.createdAt,
      })),
      nextCursor,
    });
  }

  async sendMessage(request: Request, response: Response): Promise<void> {
    const user = request.user;
    if (!user?.id) {
      response.status(401).json({ message: 'Unauthenticated.' });
      return;
    }
    const chatId = request.params.id;
    const body = (request.body?.body ?? '').trim();
    if (!body) {
      response.status(422).json({ message: 'Validation failed', errors: { body: ['Body is required'] } });
      return;
    }
    const chat = await Chat.find(chatId);
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }
    const membership = await ChatMember.findMembership(chatId, user.id);
    await gate.authorize(user, 'sendMessage', toSubject(chat, membership));

    const msg = await Message.create({
      chat_id: new mongoose.Types.ObjectId(chatId),
      user_id: new mongoose.Types.ObjectId(user.id),
      body: encryptMessageBody(body),
    });

    const { broadcastChatMessage } = await import('@app/WebSockets/chatRoomRegistry');
    broadcastChatMessage(chatId, {
      id: String((msg as any)._id),
      chatId,
      userId: user.id,
      body,
      createdAt: (msg as any).created_at ?? new Date().toISOString(),
    });

    response.status(201).json({
      message: {
        id: String((msg as any)._id),
        chatId,
        userId: user.id,
        body,
      },
    });
  }
}
