import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  type: process.env.DB_TYPE || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'enterprise_db',
  synchronize: process.env.DB_SYNCHRONIZE === 'true',
  logging: process.env.DB_LOGGING === 'true',
  ssl: process.env.DB_SSL === 'true',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/enterprise_db',
  maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS || '100', 10),
  readReplicaHosts: (process.env.DB_READ_REPLICA_HOSTS || '').split(',').filter(Boolean),
}));
