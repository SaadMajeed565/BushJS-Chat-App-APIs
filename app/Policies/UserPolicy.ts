import type { Policy } from 'bushjs';

export class UserPolicy implements Policy {
  async viewAny(user: any): Promise<boolean> {
    return true; // Anyone can view users list
  }

  async view(user: any, model: any): Promise<boolean> {
    return user.id === model._id.toString() || user.role === 'admin';
  }

  async create(user: any): Promise<boolean> {
    return true; // Anyone can register
  }

  async update(user: any, model: any): Promise<boolean> {
    return user.id === model._id.toString() || user.role === 'admin';
  }

  async delete(user: any, model: any): Promise<boolean> {
    return user.role === 'admin';
  }
}