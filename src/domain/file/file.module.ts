import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { FileController } from './controllers/file.controller';
import { FileService } from './services/file.service';
import { LocalStorageAdapter } from './adapters/local-storage.adapter';
import { S3StorageAdapter } from './adapters/s3-storage.adapter';
import { FileEntity } from './entities/file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([FileEntity]),
    MulterModule.register({ limits: { fileSize: 52428800 } }),
  ],
  controllers: [FileController],
  providers: [FileService, LocalStorageAdapter, S3StorageAdapter],
  exports: [FileService],
})
export class FileModule {}
