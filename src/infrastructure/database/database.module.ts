/**
 * Database Module
 *
 * WHY: Provides a unified database abstraction layer supporting multiple ORMs
 * (TypeORM, Prisma, Mongoose) and databases (PostgreSQL, MongoDB, MySQL, etc.).
 *
 * APPROACH: Uses the Strategy Pattern — the active ORM/database is selected
 * via configuration. Repository interfaces in the domain layer are implemented
 * by ORM-specific repositories in the infrastructure layer.
 *
 * SCALABILITY: Supports connection pooling, read replicas, and sharding
 * configuration. Each can be tuned via environment variables.
 */
import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { UnitOfWork } from './typeorm/unit-of-work';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const replicaHosts = config.get<string[]>('database.readReplicaHosts', []) ?? [];
        const master = {
          host: config.get<string>('database.host'),
          port: config.get<number>('database.port'),
          username: config.get<string>('database.username'),
          password: config.get<string>('database.password'),
          database: config.get<string>('database.database'),
        };

        return {
          type: config.get<string>('database.type', 'postgres') as any,
          // Read/write splitting: writes go to master, reads fan out to replicas.
          ...(replicaHosts.length
            ? {
                replication: {
                  master,
                  slaves: replicaHosts.map((host) => ({ ...master, host })),
                },
              }
            : master),
          entities: [__dirname + '/../../domain/**/entities/*.entity{.ts,.js}'],
          migrations: [__dirname + '/typeorm/migrations/*{.ts,.js}'],
          subscribers: [__dirname + '/typeorm/subscribers/*{.ts,.js}'],
          synchronize: config.get<boolean>('database.synchronize', false),
          logging: config.get<boolean>('database.logging', false),
          ssl: config.get<boolean>('database.ssl') ? { rejectUnauthorized: false } : false,
          // Log any query slower than 2s so N+1s and missing indexes surface.
          maxQueryExecutionTime: 2000,
          extra: {
            max: config.get<number>('database.maxConnections', 100),
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
            statement_timeout: 15000,
          },
          autoLoadEntities: true,
        };
      },
    }),
  ],
  providers: [
    {
      provide: UnitOfWork,
      useFactory: (dataSource: DataSource) => new UnitOfWork(dataSource),
      inject: [DataSource],
    },
  ],
  exports: [TypeOrmModule, UnitOfWork],
})
export class DatabaseModule {}
