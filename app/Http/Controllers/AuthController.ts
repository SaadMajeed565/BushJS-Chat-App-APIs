import { Request, Response } from 'bushjs';
import { auth, Auth } from 'bushjs';
import { User } from '@app/Models/User';
import { RegisterRequest } from '@app/Http/Requests/RegisterRequest';
import { ValidationException } from 'bushjs';

export class AuthController {
  async register(request: Request, response: Response) {
    try {
      const registerRequest = new RegisterRequest();
      await registerRequest.validateRequest(request);

      const { name, email, password } = request.body;

      // Check if user exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return response.status(422).json({
          message: 'User already exists',
          errors: { email: ['Email already taken'] }
        });
      }

      // Hash password
      const hashedPassword = await Auth.hashPassword(password);

      // Create user
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
      });

      // Generate token
      const token = auth.generateToken(user);

      response.status(201).json({
        message: 'User registered successfully',
        user: {
          id: (user as any)._id,
          name: (user as any).name,
          email: (user as any).email,
        },
        token,
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return response.status(422).json({
          message: 'Validation failed',
          errors: error.errors,
        });
      }

      response.status(500).json({
        message: 'Registration failed',
        error: (error as Error).message,
      });
    }
  }

  async login(request: Request, response: Response) {
    try {
      const { email, password } = request.body;

      if (!email || !password) {
        return response.status(422).json({
          message: 'Validation failed',
          errors: {
            email: email ? undefined : 'Email is required',
            password: password ? undefined : 'Password is required',
          }
        });
      }

      const success = await auth.attempt(request, { email, password }, 'api');
      if (!success) {
        return response.status(401).json({
          message: 'Invalid credentials',
        });
      }

      const user = request.user;
      const token = request.token;

      response.json({
        message: 'Login successful',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
        token,
      });
    } catch (error) {
      response.status(500).json({
        message: 'Login failed',
        error: (error as Error).message,
      });
    }
  }

  async logout(request: Request, response: Response) {
    try {
      auth.logout(request);
      response.json({
        message: 'Logged out successfully',
      });
    } catch (error) {
      response.status(500).json({
        message: 'Logout failed',
        error: (error as Error).message,
      });
    }
  }

  async profile(request: Request, response: Response) {
    try {
      const user = await auth.user(request, 'api');
      if (!user) {
        return response.status(401).json({
          message: 'Unauthenticated',
        });
      }

      response.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      response.status(500).json({
        message: 'Failed to get profile',
        error: (error as Error).message,
      });
    }
  }
}