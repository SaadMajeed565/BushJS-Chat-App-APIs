import { Request, Response, Controller } from 'bushjs';
import { ValidatorV2 } from 'bushjs';
import { auditLogger, AuditEventType, dataEncryption, APIVersioning } from 'bushjs';

export class WelcomeController extends Controller {
  async index(request: Request, response: Response) {
    const apiVersion = APIVersioning.getVersion(request as any);

    response.json({
      message: 'Welcome to the Bush.js application!',
      version: apiVersion,
      status: 200,
      features: [
        'CSRF Protection',
        'Rate Limiting',
        'Input Validation',
        'File Upload Security',
        'Audit Logging',
        'Data Encryption',
        'API Versioning'
      ]
    });
  }

  async indexV2(request: Request, response: Response) {
    response.json({
      message: 'Welcome to Bush.js v2 API!',
      version: '2',
      status: 200,
      enhancements: [
        'Enhanced security',
        'API versioning',
        'Advanced monitoring',
        'Backup & recovery'
      ]
    });
  }

  async users(request: Request, response: Response) {
    // Log the access for audit purposes
    auditLogger.log({
      type: AuditEventType.ADMIN_ACTION,
      userId: request.user?.id || 'anonymous',
      ip: request.ip() || 'unknown',
      action: 'view_users',
      resource: 'users',
      severity: 'low'
    });

    response.json({
      users: [
        { id: 1, name: 'John Doe', email: dataEncryption.encrypt('john@example.com') },
        { id: 2, name: 'Jane Smith', email: dataEncryption.encrypt('jane@example.com') }
      ],
      note: 'Emails are encrypted at rest'
    });
  }

  async usersV2(request: Request, response: Response) {
    auditLogger.log({
      type: AuditEventType.ADMIN_ACTION,
      userId: request.user?.id || 'anonymous',
      ip: request.ip() || 'unknown',
      action: 'view_users_v2',
      resource: 'users',
      severity: 'low'
    });

    response.json({
      data: {
        users: [
          {
            id: 1,
            name: 'John Doe',
            email: dataEncryption.encrypt('john@example.com'),
            version: '2'
          }
        ]
      },
      meta: {
        version: '2',
        count: 1
      }
    });
  }

  async createUser(request: Request, response: Response) {
    const validator = ValidatorV2.make(request.body, {
      name: ['required', 'string', 'min:2', 'max:255'],
      email: ['required', 'email'],
      password: ['required', 'min:8'],
      age: ['numeric', 'min:18']
    });

    if (validator.fails()) {
      return response.status(422).json({
        message: 'Validation failed',
        errors: validator.errors()
      });
    }

    // Encrypt sensitive data
    const encryptedEmail = dataEncryption.encrypt(request.body.email);

    // Log user creation
    auditLogger.logUserCreated(
      'system', // In real app, this would be the authenticated user
      request.body.name,
      request.ip() || 'unknown'
    );

    response.status(201).json({
      message: 'User created successfully',
      user: {
        id: Date.now(), // Mock ID
        name: request.body.name,
        email: encryptedEmail, // Encrypted
        age: request.body.age,
        created_at: new Date().toISOString()
      }
    });
  }

  async createUserV2(request: Request, response: Response) {
    const validator = ValidatorV2.make(request.body, {
      name: ['required', 'string', 'min:2', 'max:255'],
      email: ['required', 'email'],
      password: ['required', 'min:8', 'confirmed'],
      age: ['numeric', 'min:18'],
      phone: ['string', 'min:10']
    });

    if (validator.fails()) {
      return response.status(422).json({
        message: 'Validation failed',
        errors: validator.errors(),
        version: '2'
      });
    }

    // Encrypt sensitive data
    const encryptedEmail = dataEncryption.encrypt(request.body.email);
    const encryptedPhone = dataEncryption.encrypt(request.body.phone);

    auditLogger.logUserCreated('system', request.body.name, request.ip() || 'unknown');

    response.status(201).json({
      data: {
        user: {
          id: Date.now(),
          name: request.body.name,
          email: encryptedEmail,
          phone: encryptedPhone,
          age: request.body.age,
          created_at: new Date().toISOString()
        }
      },
      meta: {
        version: '2',
        status: 'created'
      }
    });
  }

  // async uploadFile(request: Request, response: Response) {
  //   // Use the secure file upload middleware
  //   const upload = imageUpload.single('file');

  //   upload(request as any, response as any, (error: any) => {
  //     if (error) {
  //       return response.status(400).json({
  //         message: 'File upload failed',
  //         error: error.message
  //       });
  //     }

  //     const file = (request as any).file;
  //     if (!file) {
  //       return response.status(400).json({
  //         message: 'No file uploaded'
  //       });
  //     }

  //     // Log file upload
  //     auditLogger.logFileUpload(
  //       request.user?.id || 'anonymous',
  //       file.originalname,
  //       request.ip() || 'unknown'
  //     );

  //     response.json({
  //       message: 'File uploaded successfully',
  //       file: {
  //         filename: file.filename,
  //         originalname: file.originalname,
  //         mimetype: file.mimetype,
  //         size: file.size,
  //         path: file.path
  //       }
  //     });
  //   });
  // }
}