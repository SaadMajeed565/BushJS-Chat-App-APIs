import 'dotenv/config';
import { Application } from 'bushjs';

async function main(): Promise<void> {
  const app = new Application({
    basePath: process.cwd(),
    databaseUrl: process.env.DATABASE_URL || 'mongodb://localhost:27017/bushjs_chat_demo',
  });
  await app.database.connect();
  await app.runConsole(['node', 'migrate', 'schema']);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
