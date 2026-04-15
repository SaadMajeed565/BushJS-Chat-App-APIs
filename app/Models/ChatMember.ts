import { Model } from 'bushjs';
import mongoose from 'mongoose';

export class ChatMember extends Model {
  static collection = 'chat_members';
  static fields = ['ChatMember', {
    chat_id: { type: 'objectId', required: true },
    user_id: { type: 'objectId', required: true },
    role: { type: 'string', required: true },
  }];

  static async findMembership(chatId: string, userId: string): Promise<any | null> {
    const cid = new mongoose.Types.ObjectId(chatId);
    const uid = new mongoose.Types.ObjectId(userId);
    return this.where('chat_id', cid).where('user_id', uid).first();
  }

  static async chatIdsForUser(userId: string): Promise<mongoose.Types.ObjectId[]> {
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return [];
    }
    const uid = new mongoose.Types.ObjectId(userId);
    const rows = await this.where('user_id', uid).get();
    return rows
      .map((r: any) => r.get?.('chat_id') ?? r.chat_id)
      .filter((id: unknown) => id != null && mongoose.Types.ObjectId.isValid(String(id)))
      .map((id: unknown) => (id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id))));
  }
}
