export interface IJwtPayload {
  sub: string;        // userId
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  iat?: number;
  exp?: number;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ILoginContext {
  ipAddress: string;
  userAgent: string;
  deviceFingerprint?: string;
}
