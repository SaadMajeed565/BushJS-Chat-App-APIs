import { Model } from 'bushjs';

export class Chat extends Model {
  static collection = 'chats';
  static fields = ['Chat', {
    title: { type: 'string', required: true },
    created_by: { type: 'objectId', required: true },
  }];
}
