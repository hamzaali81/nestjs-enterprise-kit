import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import { IStorageProvider, IUploadParams, IUploadResult } from '../interfaces/storage-provider.interface';

@Injectable()
export class LocalStorageAdapter implements IStorageProvider {
  readonly name = 'local';
  private readonly basePath: string;

  constructor(private readonly config: ConfigService) {
    this.basePath = this.config.get<string>('storage.localPath', './uploads');
  }

  async upload(params: IUploadParams): Promise<IUploadResult> {
    const filePath = path.join(this.basePath, params.key);
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, params.body);

    return {
      key: params.key,
      url: `/uploads/${params.key}`,
      size: params.body.length,
      contentType: params.contentType,
    };
  }

  async download(key: string): Promise<Buffer> {
    return fs.readFile(path.join(this.basePath, key));
  }

  async delete(key: string): Promise<void> {
    await fs.unlink(path.join(this.basePath, key)).catch(() => {});
  }

  async getSignedUrl(key: string, _expiresIn: number): Promise<string> {
    return `/uploads/${key}`;
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(path.join(this.basePath, key));
      return true;
    } catch {
      return false;
    }
  }
}
