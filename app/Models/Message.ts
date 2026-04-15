import { Model } from 'bushjs';
import mongoose from 'mongoose';

export class Message extends Model {
  static collection = 'messages';
  static fields = ['Message', {
    chat_id: { type: 'objectId', required: true },
    user_id: { type: 'objectId', required: true },
    body: { type: 'string', required: true },
  }];

  static PAGE = 30;

  static async listForChat(chatId: string, cursor?: string | null): Promise<any[]> {
    const M = Message as typeof Model & { model?: mongoose.Model<any>; initialize(): void };
    if (!M.model) {
      M.initialize();
    }
    const cid = new mongoose.Types.ObjectId(chatId);
    const q: Record<string, unknown> = { chat_id: cid };
    if (cursor) {
      q._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }
    return M.model!.find(q).sort({ _id: -1 }).limit(Message.PAGE).exec();
  }
}
