import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const config = {
  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dm-sim-labs-dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dbPath: path.resolve(process.cwd(), process.env.DB_PATH || './data/dmsimlabs.db'),
  allowRoleSwitch: String(process.env.ALLOW_ROLE_SWITCH || 'false').toLowerCase() === 'true',
};

if (config.nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set to a private random value in production.');
}
