import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { IStorageProvider, IUploadParams, IUploadResult } from '../interfaces/storage-provider.interface';

@Injectable()
export class S3StorageAdapter implements IStorageProvider {
  readonly name = 's3';
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = this.config.get<string>('storage.aws.bucket', '');
    this.client = new S3Client({
      region: this.config.get<string>('storage.aws.region', 'us-east-1'),
      credentials: {
        accessKeyId: this.config.get<string>('storage.aws.accessKeyId', ''),
        secretAccessKey: this.config.get<string>('storage.aws.secretAccessKey', ''),
      },
    });
  }

  async upload(params: IUploadParams): Promise<IUploadResult> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        Metadata: params.metadata,
        ACL: params.isPublic ? 'public-read' : 'private',
      }),
    );

    return {
      key: params.key,
      url: `https://${this.bucket}.s3.amazonaws.com/${params.key}`,
      size: params.body.length,
      contentType: params.contentType,
    };
  }

  async download(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    return Buffer.from(await response.Body!.transformToByteArray());
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async getSignedUrl(key: string, expiresIn: number): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.client, command, { expiresIn });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return true;
    } catch {
      return false;
    }
  }
}
