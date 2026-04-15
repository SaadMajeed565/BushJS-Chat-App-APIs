import dotenv from 'dotenv';

dotenv.config();

export const config = {
  app: {
    name: process.env.APP_NAME || 'Bush.js',
    env: process.env.NODE_ENV || 'development',
    debug: process.env.APP_DEBUG === 'true',
    url: process.env.APP_URL || 'http://localhost:3000',
  },
  database: {
    url: process.env.DATABASE_URL || 'mongodb://localhost:27017/bushjs',
    driver: process.env.DB_DRIVER || 'mongodb',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '27017'),
    database: process.env.DB_DATABASE || 'bushjs',
  },
  auth: {
    jwt_secret: process.env.JWT_SECRET || 'bushjs-jwt-secret',
    session_secret: process.env.SESSION_SECRET || 'bushjs-session-secret',
  },
  rate_limit: {
    window_ms: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    global_window_ms: 15 * 60 * 1000,
    global_max: 1000,
  },
  cors: {
    allowed_origins: process.env.CORS_ALLOWED_ORIGINS ? process.env.CORS_ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'],
  },
  encryption: {
    key: process.env.ENCRYPTION_KEY,
  },
  security: {
    csrf_enabled: process.env.CSRF_ENABLED !== 'false',
    https_enforce: process.env.NODE_ENV === 'production',
    file_upload: {
      max_file_size: parseInt(process.env.MAX_FILE_SIZE || '5242880'), // 5MB
      allowed_types: process.env.ALLOWED_FILE_TYPES ? process.env.ALLOWED_FILE_TYPES.split(',') : ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    },
  },
  backup: {
    retention_days: parseInt(process.env.BACKUP_RETENTION_DAYS || '30'),
    compression: process.env.BACKUP_COMPRESSION !== 'false',
  },
  api: {
    versioning: {
      enabled: process.env.API_VERSIONING !== 'false',
      default_version: process.env.API_DEFAULT_VERSION || '1',
      supported_versions: process.env.API_SUPPORTED_VERSIONS ? process.env.API_SUPPORTED_VERSIONS.split(',') : ['1', '2'],
    },
  },
};