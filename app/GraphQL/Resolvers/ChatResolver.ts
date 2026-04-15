import { auth, gate } from 'bushjs';
import mongoose from 'mongoose';
import { Chat } from '@app/Models/Chat';
import { ChatMember } from '@app/Models/ChatMember';
import { Message } from '@app/Models/Message';
import { ChatGateSubject } from '@app/Policies/ChatPolicy';
import { broadcastChatMessage } from '@app/WebSockets/chatRoomRegistry';
import { decryptMessageBody, encryptMessageBody } from '@app/Security/MessageEncryption';

function toSubject(chatDoc: any, membership: any | null): ChatGateSubject {
  const chat = chatDoc?.toObject?.() ?? chatDoc;
  const mem = membership?.toObject?.() ?? membership;
  return new ChatGateSubject(chat, mem);
}

function requireUser(ctx: { request?: { user?: { id: string; name?: string; email?: string } } }) {
  const u = ctx.request?.user;
  if (!u?.id) {
    throw new Error('Unauthenticated');
  }
  return u;
}

export class ChatResolver {
  static async me(_: unknown, __: unknown, ctx: any) {
    const u = await auth.user(ctx.request, 'api');
    if (!u) {
      return null;
    }
    return { id: u.id, name: u.name, email: u.email };
  }

  static async myChats(_: unknown, __: unknown, ctx: any) {
    const user = requireUser(ctx);
    const ids = await ChatMember.chatIdsForUser(user.id);
    if (ids.length === 0) {
      return [];
    }
    const chats = await Chat.query().whereIn('_id', ids).orderBy('updated_at', 'desc').get();
    return chats.map((c: any) => ({
      id: String(c._id),
      title: c.get('title'),
      createdBy: String(c.get('created_by')),
    }));
  }

  static async messages(_: unknown, args: { chatId: string; cursor?: string | null }, ctx: any) {
    const user = requireUser(ctx);
    const chat = await Chat.find(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }
    const membership = await ChatMember.findMembership(args.chatId, user.id);
    await gate.authorize(user, 'viewChat', toSubject(chat, membership));
    const rows = await Message.listForChat(args.chatId, args.cursor ?? undefined);
    return [...rows].reverse().map((m: any) => ({
      id: String(m._id),
      chatId: String(m.chat_id),
      userId: String(m.user_id),
      body: decryptMessageBody(String(m.body ?? '')),
      createdAt: (m.created_at ?? m.createdAt)?.toISOString?.() ?? String(m.created_at ?? ''),
    }));
  }

  static async createChat(_: unknown, args: { title: string }, ctx: any) {
    const user = requireUser(ctx);
    const title = (args.title ?? '').trim();
    if (!title) {
      throw new Error('Title is required');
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
    return {
      id: String(chat._id),
      title: chat.get('title'),
      createdBy: String(chat.get('created_by')),
    };
  }

  static async sendMessage(_: unknown, args: { chatId: string; body: string }, ctx: any) {
    const user = requireUser(ctx);
    const body = (args.body ?? '').trim();
    if (!body) {
      throw new Error('Body is required');
    }
    const chat = await Chat.find(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }
    const membership = await ChatMember.findMembership(args.chatId, user.id);
    await gate.authorize(user, 'sendMessage', toSubject(chat, membership));
    const msg = await Message.create({
      chat_id: new mongoose.Types.ObjectId(args.chatId),
      user_id: new mongoose.Types.ObjectId(user.id),
      body: encryptMessageBody(body),
    });
    const payload = {
      id: String((msg as any)._id),
      chatId: args.chatId,
      userId: user.id,
      body,
      createdAt: (msg as any).created_at ?? new Date().toISOString(),
    };
    broadcastChatMessage(args.chatId, payload);
    return {
      id: payload.id,
      chatId: payload.chatId,
      userId: payload.userId,
      body: payload.body,
      createdAt: typeof payload.createdAt === 'string' ? payload.createdAt : (payload.createdAt as Date).toISOString(),
    };
  }
}

export const chatRootValue = {
  me: ChatResolver.me,
  myChats: ChatResolver.myChats,
  messages: ChatResolver.messages,
  createChat: ChatResolver.createChat,
  sendMessage: ChatResolver.sendMessage,
};
