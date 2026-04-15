import 'dotenv/config';
import { Application, Request, Response, auth } from 'bushjs';
import { gate } from 'bushjs';
import type { UserProvider } from 'bushjs';
import { registerRoutes } from '@routes/index';
import { User } from '@app/Models/User';
import { Chat } from '@app/Models/Chat';
import { ChatMember } from '@app/Models/ChatMember';
import { Message } from '@app/Models/Message';
import { ChatPolicy, ChatGateSubject } from '@app/Policies/ChatPolicy';

const app = new Application({
  basePath: process.cwd(),
  databaseUrl: process.env.DATABASE_URL || 'mongodb://localhost:27017/bushjs_chat_demo',
});

User.initialize();
Chat.initialize();
ChatMember.initialize();
Message.initialize();

const userProvider: UserProvider = {
  async findById(id: string) {
    const doc = await User.find(id);
    return doc ? (doc as any).toObject() : null;
  },
  async validate(credentials: Record<string, any>) {
    const u = await User.findByEmail(credentials.email);
    return u ? (u as any).toObject() : null;
  },
};
auth.setUserProvider(userProvider);

// ChatPolicy uses custom abilities (viewChat, …); Gate resolves methods dynamically.
gate.define(ChatGateSubject.name, new ChatPolicy() as any);

app.database.connect().catch((error) => {
  console.warn('Database connection failed, continuing without database:', (error as Error).message);
});

registerRoutes(app);

app.middleware(async (request: Request, response: Response, next: () => Promise<void>) => {
  console.log(`${request.method} ${request.path}`);
  await next();
});

app.listen(process.env.PORT ? parseInt(process.env.PORT, 10) : 3000).catch((error) => {
  console.error(error as Error);
  process.exit(1);
});
