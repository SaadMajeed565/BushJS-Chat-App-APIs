import {
  RealtimeHandler,
  RealtimeContext,
  gate,
  auth,
  isMongoObjectId,
  mongoObjectId,
} from 'bushjs';
import { Chat } from '@app/Models/Chat';
import { ChatMember } from '@app/Models/ChatMember';
import { Message } from '@app/Models/Message';
import { ChatGateSubject } from '@app/Policies/ChatPolicy';
import { encryptMessageBody } from '@app/Security/MessageEncryption';
import {
  joinChatRoom,
  leaveAllChatRooms,
  leaveChatRoom,
  broadcastChatMessage,
} from '@app/WebSockets/chatRoomRegistry';

function toChatPolicySubject(chatDocument: unknown, membershipRecord: unknown | null): ChatGateSubject {
  const plainChat = (chatDocument as any)?.toObject?.() ?? chatDocument;
  const plainMembership = (membershipRecord as any)?.toObject?.() ?? membershipRecord;
  return new ChatGateSubject(plainChat, plainMembership);
}

export class ChatSocketHandler extends RealtimeHandler {
  /** Chat room ids this socket has successfully `join`ed (for typing + leave). */
  private readonly joinedChatRoomIds = new Set<string>();

  async onMessage(connection: RealtimeContext, incomingMessage: Record<string, unknown>): Promise<void> {
    const messageType = String(incomingMessage.type ?? '');

    if (messageType === 'auth') {
      const token = String(incomingMessage.token ?? '');
      const authenticatedUser = await auth.userFromToken(token, 'api');
      if (!authenticatedUser) {
        connection.error('Invalid token');
        return;
      }
      connection.user = authenticatedUser;
      connection.request.user = authenticatedUser;
      connection.send({ type: 'authed', userId: authenticatedUser.id });
      return;
    }

    const currentUser = connection.user;
    if (!currentUser?.id) {
      connection.error('Authenticate with query ?token= or {type:"auth",token}');
      return;
    }

    if (messageType === 'join') {
      const chatId = String(incomingMessage.chatId ?? '');
      if (!isMongoObjectId(chatId)) {
        connection.error('Invalid chatId');
        return;
      }
      const chat = await Chat.find(chatId);
      if (!chat) {
        connection.error('Chat not found');
        return;
      }
      const chatMembership = await ChatMember.findMembership(chatId, currentUser.id);
      const canViewChat = await gate.allows(currentUser, 'viewChat', toChatPolicySubject(chat, chatMembership));
      if (!canViewChat) {
        connection.error('Forbidden');
        return;
      }
      joinChatRoom(chatId, connection.raw);
      this.joinedChatRoomIds.add(chatId);
      connection.send({ type: 'joined', chatId });
      return;
    }

    if (messageType === 'leave') {
      const chatId = String(incomingMessage.chatId ?? '');
      if (this.joinedChatRoomIds.has(chatId)) {
        leaveChatRoom(chatId, connection.raw);
        this.joinedChatRoomIds.delete(chatId);
      }
      connection.send({ type: 'left', chatId });
      return;
    }

    if (messageType === 'message') {
      const chatId = String(incomingMessage.chatId ?? '');
      const messageBody = String(incomingMessage.body ?? '').trim();
      if (!messageBody) {
        connection.error('body required');
        return;
      }
      const chat = await Chat.find(chatId);
      if (!chat) {
        connection.error('Chat not found');
        return;
      }
      const chatMembership = await ChatMember.findMembership(chatId, currentUser.id);
      const canSendMessage = await gate.allows(
        currentUser,
        'sendMessage',
        toChatPolicySubject(chat, chatMembership)
      );
      if (!canSendMessage) {
        connection.error('Forbidden');
        return;
      }
      const persistedMessage = await Message.create({
        chat_id: mongoObjectId(chatId),
        user_id: mongoObjectId(currentUser.id),
        body: encryptMessageBody(messageBody),
      });
      const broadcastPayload = {
        id: String((persistedMessage as any)._id),
        chatId,
        userId: currentUser.id,
        body: messageBody,
        createdAt: (persistedMessage as any).created_at ?? new Date().toISOString(),
      };
      broadcastChatMessage(chatId, broadcastPayload);
      connection.send({ type: 'sent', message: broadcastPayload });
      return;
    }

    if (messageType === 'typing') {
      const chatId = String(incomingMessage.chatId ?? '');
      if (!this.joinedChatRoomIds.has(chatId)) {
        return;
      }
      const typingNotice = JSON.stringify({
        type: 'typing',
        chatId,
        userId: currentUser.id,
      });
      const { broadcastToChat } = await import('@app/WebSockets/chatRoomRegistry');
      broadcastToChat(chatId, typingNotice, connection.raw);
      return;
    }

    connection.error('Unknown type');
  }

  async onClose(connection: RealtimeContext): Promise<void> {
    leaveAllChatRooms(connection.raw);
  }
}
