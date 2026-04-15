import { BaseSchema } from 'bushjs';

export default class UserSchema extends BaseSchema {
  async up(): Promise<void> {
    await this.createCollection('users', (schema) => {
      schema.id();
      schema.string('name', 255, true);
      schema.string('email', 255, true).unique();
      schema.string('password', 255, true);
      schema.timestamps();
    });
  }

  async down(): Promise<void> {
    await this.dropCollection('users');
  }
}
