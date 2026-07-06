/**
 * Mongoose (MongoDB) Module
 *
 * WHY: Optional ODM connection for teams that want document storage alongside
 * or instead of the SQL layer. Import this in a feature module and register
 * schemas with `MongooseModule.forFeature([...])`.
 *
 * To enable: import MongoDbModule into AppModule. It is intentionally NOT
 * wired by default so the app boots without a running MongoDB.
 */
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('database.mongoUri'),
        // Bounded pool + sane timeouts so a slow Mongo can't exhaust the app.
        maxPoolSize: config.get<number>('database.maxConnections', 100),
        minPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        retryWrites: true,
      }),
    }),
  ],
  exports: [MongooseModule],
})
export class MongoDbModule {}
