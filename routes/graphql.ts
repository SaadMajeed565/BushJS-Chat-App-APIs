import { Application, auth, Request, Response } from 'bushjs';
import { schema, rootValue } from '@app/GraphQL/Schema';

/** Loads JWT user when present; does not 401 so GraphiQL GET still works in development. */
const attachGraphqlUser = {
  async handle(request: Request, response: Response, next: () => Promise<void>): Promise<void> {
    await auth.user(request, 'api');
    await next();
  },
};

export function registerRoutes(app: Application) {
  app.graphql('/graphql', schema, rootValue, [attachGraphqlUser]);
}
