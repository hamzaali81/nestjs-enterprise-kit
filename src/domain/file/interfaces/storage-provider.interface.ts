/**
 * Storage Provider Interface (Adapter Pattern)
 *
 * WHY: Abstracts file storage behind a common interface.
 * Supports Local, S3, GCS, Azure Blob, and Cloudflare R2.
 * Allows switching storage providers without changing business logic.
 */
export interface IStorageProvider {
  readonly name: string;
  upload(params: IUploadParams): Promise<IUploadResult>;
  download(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expiresIn: number): Promise<string>;
  exists(key: string): Promise<boolean>;
}

export interface IUploadParams {
  key: string;
  body: Buffer;
  contentType: string;
  metadata?: Record<string, string>;
  isPublic?: boolean;
}

export interface IUploadResult {
  key: string;
  url: string;
  size: number;
  contentType: string;
}
