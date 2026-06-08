export interface IEmailProvider {
  readonly name: string;
  send(params: ISendEmailParams): Promise<void>;
}

export interface ISendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  attachments?: IEmailAttachment[];
}

export interface IEmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}
