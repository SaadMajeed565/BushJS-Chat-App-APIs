import { Controller, Request, Response } from 'bushjs';
import mongoose from 'mongoose';

export class HealthController extends Controller {
  async check(request: Request, response: Response) {
    const health = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      services: await this.checkServices()
    };

    const allHealthy = Object.values(health.services).every(s => s.status === 'ok');

    response.status(allHealthy ? 200 : 503).json(health);
  }

  private async checkServices(): Promise<Record<string, any>> {
    const services: Record<string, any> = {};

    // Check database connection
    services.database = await this.checkDatabase();

    // Check memory usage
    services.memory = this.checkMemory();

    // Check Node.js version
    services.node = {
      status: 'ok',
      version: process.version
    };

    return services;
  }

  private async checkDatabase(): Promise<Record<string, any>> {
    try {
      if (mongoose.connection.readyState === 1) {
        return {
          status: 'ok',
          driver: 'mongodb',
          connected: true
        };
      } else {
        return {
          status: 'error',
          driver: 'mongodb',
          connected: false,
          error: 'Not connected'
        };
      }
    } catch (error: any) {
      return {
        status: 'error',
        driver: 'mongodb',
        connected: false,
        error: error.message
      };
    }
  }

  private checkMemory(): Record<string, any> {
    const memUsage = process.memoryUsage();
    const maxMemory = 512 * 1024 * 1024; // 512 MB default limit

    return {
      status: memUsage.heapUsed < maxMemory ? 'ok' : 'warning',
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
      rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB'
    };
  }
}
