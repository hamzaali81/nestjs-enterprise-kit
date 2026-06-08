import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import { FileEntity } from '../entities/file.entity';
import { IStorageProvider } from '../interfaces/storage-provider.interface';
import { LocalStorageAdapter } from '../adapters/local-storage.adapter';
import { S3StorageAdapter } from '../adapters/s3-storage.adapter';
import { EntityNotFoundException } from '../../../shared/exceptions/base.exception';

@Injectable()
export class FileService {
  private readonly logger = new Logger(FileService.name);
  private readonly storageProvider: IStorageProvider;

  constructor(
    @InjectRepository(FileEntity)
    private readonly fileRepo: Repository<FileEntity>,
    private readonly config: ConfigService,
    private readonly localStorage: LocalStorageAdapter,
    private readonly s3Storage: S3StorageAdapter,
  ) {
    const driver = this.config.get<string>('storage.driver', 'local');
    this.storageProvider = driver === 's3' ? this.s3Storage : this.localStorage;
  }

  async upload(
    userId: string,
    file: Express.Multer.File,
    options?: { isPublic?: boolean },
  ): Promise<FileEntity> {
    const ext = path.extname(file.originalname);
    const key = `${userId}/${uuidv4()}${ext}`;

    const result = await this.storageProvider.upload({
      key,
      body: file.buffer,
      contentType: file.mimetype,
      isPublic: options?.isPublic,
    });

    const entity = await this.fileRepo.save({
      userId,
      originalName: file.originalname,
      key,
      mimeType: file.mimetype,
      size: file.size,
      storageDriver: this.storageProvider.name,
      url: result.url,
      isPublic: options?.isPublic ?? false,
    });

    this.logger.log(`File uploaded: ${entity.id} (${file.originalname})`);
    return entity;
  }

  async getSignedUrl(fileId: string): Promise<string> {
    const file = await this.fileRepo.findOne({ where: { id: fileId } });
    if (!file) throw new EntityNotFoundException('File', fileId);
    return this.storageProvider.getSignedUrl(file.key, 3600);
  }

  async delete(fileId: string): Promise<void> {
    const file = await this.fileRepo.findOne({ where: { id: fileId } });
    if (!file) throw new EntityNotFoundException('File', fileId);

    await this.storageProvider.delete(file.key);
    await this.fileRepo.remove(file);
  }
}
