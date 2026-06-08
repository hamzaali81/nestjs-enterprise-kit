export interface ISmsProvider {
  readonly name: string;
  send(params: ISendSmsParams): Promise<void>;
}

export interface ISendSmsParams {
  to: string;
  message: string;
  from?: string;
}
