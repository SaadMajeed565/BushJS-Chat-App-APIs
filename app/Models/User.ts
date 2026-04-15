import { Model } from 'bushjs';

export class User extends Model {
  static collection = 'users';
  static fields = ['User', {
    name: { type: 'string', required: true },
    email: { type: 'string', required: true, unique: true },
    password: { type: 'string', required: true },
  }];

  static async findByEmail(email: string): Promise<any> {
    return await this.where('email', email).first();
  }
}
