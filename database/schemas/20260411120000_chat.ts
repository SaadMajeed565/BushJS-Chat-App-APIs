import { BaseSchema } from 'bushjs';

export default class ChatCollectionsSchema extends BaseSchema {
  async up(): Promise<void> {
    await this.createCollection('chats', (schema) => {
      schema.id();
      schema.string('title', 255, true);
      schema.objectId('created_by', true);
      schema.timestamps();
    });

    await this.createCollection('chat_members', (schema) => {
      schema.id();
      schema.objectId('chat_id', true);
      schema.objectId('user_id', true);
      schema.string('role', 32, true);
      schema.timestamps();
      schema.index(['chat_id', 'user_id'], { unique: true });
    });

    await this.createCollection('messages', (schema) => {
      schema.id();
      schema.objectId('chat_id', true);
      schema.objectId('user_id', true);
      schema.text('body', true);
      schema.timestamps();
      schema.index(['chat_id', 'created_at']);
    });
  }

  async down(): Promise<void> {
    await this.dropCollection('messages');
    await this.dropCollection('chat_members');
    await this.dropCollection('chats');
  }
}
