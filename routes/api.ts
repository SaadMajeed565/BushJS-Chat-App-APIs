import { Application } from 'bushjs';
import { WelcomeController } from '@app/Http/Controllers/WelcomeController';
import { AuthController } from '@app/Http/Controllers/AuthController';
import { HealthController } from '@app/Http/Controllers/HealthController';
import { ChatController } from '@app/Http/Controllers/ChatController';
import { AuthMiddleware } from 'bushjs';
import { CsrfMiddleware } from 'bushjs';
import { authLimiter, apiLimiter } from 'bushjs';
import { apiVersioning, deprecateVersion } from 'bushjs';

export function registerRoutes(app: Application) {
  app.router.middlewareGroup('api', [new AuthMiddleware('api')]);
  app.router.middlewareGroup('web', [new CsrfMiddleware(), new AuthMiddleware('web')]);

  app.router.middlewareGroup('versioned', [apiVersioning.middleware()]);

  app.get('/health', [HealthController, 'check']);

  app.group({ prefix: '/api/v1', middleware: ['versioned'] }, () => {
    app.get('/', [WelcomeController, 'index']);
    app.get('/users', [WelcomeController, 'users'], [apiLimiter]);
    app.post('/users', [WelcomeController, 'createUser'], [apiLimiter]);

    app.post('/register', [AuthController, 'register'], [authLimiter]);
    app.post('/login', [AuthController, 'login'], [authLimiter]);
    app.post('/logout', [AuthController, 'logout']);
    app.get('/profile', [AuthController, 'profile'], ['api']);

    app.get('/chats', [ChatController, 'index'], ['api']);
    app.post('/chats', [ChatController, 'store'], ['api']);
    app.post('/chats/:id/members', [ChatController, 'addMember'], ['api']);
    app.get('/chats/:id/messages', [ChatController, 'messages'], ['api']);
    app.post('/chats/:id/messages', [ChatController, 'sendMessage'], ['api']);

    app.post('/upload', [WelcomeController, 'uploadFile'], ['api']);
  });

  app.group({ prefix: '/api/v2', middleware: ['versioned'] }, () => {
    app.get('/', [WelcomeController, 'indexV2']);
    app.get('/users', [WelcomeController, 'usersV2'], [apiLimiter]);
    app.post('/users', [WelcomeController, 'createUserV2'], [apiLimiter]);

    app.post('/auth/register', [AuthController, 'register'], [authLimiter]);
    app.post('/auth/login', [AuthController, 'login'], [authLimiter]);
    app.post('/auth/logout', [AuthController, 'logout']);
    app.get('/auth/profile', [AuthController, 'profile'], ['api']);
  });

  app.group({ middleware: [deprecateVersion('1', 'Please use /api/v1/ endpoints instead')] }, () => {
    app.get('/', [WelcomeController, 'index']);
    app.post('/register', [AuthController, 'register'], [authLimiter]);
    app.post('/login', [AuthController, 'login'], [authLimiter]);
    app.post('/logout', [AuthController, 'logout']);
    app.get('/profile', [AuthController, 'profile'], ['api']);
  });
}
