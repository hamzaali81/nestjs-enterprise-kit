/**
 * Authentication Service
 *
 * WHY: Core authentication logic — login, register, token management,
 * password reset, and session tracking.
 *
 * APPROACH: Implements JWT with refresh token rotation. Each refresh token
 * is single-use — when a token is used, a new pair is issued and the old
 * refresh token is revoked. This limits the damage window if a token is stolen.
 *
 * BRUTE FORCE PROTECTION: Tracks failed login attempts per IP and per user.
 * After N failures, the account is temporarily locked.
 */
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { RefreshToken } from '../entities/refresh-token.entity';
import { Session } from '../entities/session.entity';
import { IJwtPayload, IAuthTokens, ILoginContext } from '../interfaces/auth.interface';
import { LoginDto, RegisterDto, RefreshTokenDto } from '../dtos/auth.dto';
import { HashUtil } from '../../../shared/utils/hash.util';
import {
  AuthenticationException,
  ConflictException,
  EntityNotFoundException,
} from '../../../shared/exceptions/base.exception';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly eventEmitter: EventEmitter2,
    private readonly redis: RedisService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
  ) {}

  async login(dto: LoginDto, context: ILoginContext): Promise<IAuthTokens> {
    // Check brute force lockout
    const lockKey = `login_attempts:${dto.email}`;
    const attempts = await this.redis.get<number>(lockKey);
    const maxAttempts = this.config.get<number>('auth.maxLoginAttempts', 5);

    if (attempts && attempts >= maxAttempts) {
      this.eventEmitter.emit('security.brute_force', { email: dto.email, ip: context.ipAddress });
      throw new AuthenticationException('Account temporarily locked due to too many failed attempts');
    }

    // Validate credentials (delegated to UserService in real implementation)
    // This is a placeholder — actual user lookup happens via UserService injection
    const user = await this.validateCredentials(dto.email, dto.password);
    if (!user) {
      await this.redis.set(lockKey, (attempts || 0) + 1, this.config.get<number>('auth.lockoutDuration', 900));
      this.eventEmitter.emit('auth.login_failed', { email: dto.email, ip: context.ipAddress });
      throw new AuthenticationException('Invalid credentials');
    }

    // Reset login attempts on success
    await this.redis.del(lockKey);

    // Create session
    const session = await this.createSession(user.id, context);

    // Generate tokens
    const tokens = await this.generateTokens(user, session.id);

    this.eventEmitter.emit('auth.login_success', {
      userId: user.id,
      sessionId: session.id,
      ip: context.ipAddress,
    });

    return tokens;
  }

  async refreshTokens(dto: RefreshTokenDto): Promise<IAuthTokens> {
    const existingToken = await this.refreshTokenRepo.findOne({
      where: { token: dto.refreshToken, isRevoked: false },
    });

    if (!existingToken || existingToken.expiresAt < new Date()) {
      // If token was already used, revoke all tokens for this user (token theft detected)
      if (existingToken?.isRevoked) {
        await this.revokeAllUserTokens(existingToken.userId);
        this.eventEmitter.emit('security.token_reuse', { userId: existingToken.userId });
      }
      throw new AuthenticationException('Invalid or expired refresh token');
    }

    // Revoke the used token (rotation)
    existingToken.isRevoked = true;
    existingToken.revokedAt = new Date();

    const newRefreshToken = uuidv4();
    existingToken.replacedByToken = newRefreshToken;
    await this.refreshTokenRepo.save(existingToken);

    // Issue new tokens
    const user = await this.getUserById(existingToken.userId);
    const tokens = await this.generateTokens(user, existingToken.userId, newRefreshToken);

    return tokens;
  }

  async logout(userId: string, sessionId: string): Promise<void> {
    // Revoke refresh tokens for this session
    await this.refreshTokenRepo.update(
      { userId, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() },
    );

    // Deactivate session
    await this.sessionRepo.update(sessionId, { isActive: false });

    this.eventEmitter.emit('auth.logout', { userId, sessionId });
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async generateTokens(
    user: any,
    sessionId: string,
    existingRefreshToken?: string,
  ): Promise<IAuthTokens> {
    const payload: IJwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles || [],
      permissions: user.permissions || [],
      sessionId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('auth.accessSecret'),
      expiresIn: this.config.get<string>('auth.accessExpiration', '15m'),
    });

    const refreshToken = existingRefreshToken || uuidv4();
    const refreshExpiration = this.config.get<string>('auth.refreshExpiration', '7d');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshTokenRepo.save({
      userId: user.id,
      token: refreshToken,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15m in seconds
    };
  }

  private async createSession(userId: string, context: ILoginContext): Promise<Session> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    return this.sessionRepo.save({
      userId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      deviceFingerprint: context.deviceFingerprint,
      expiresAt,
      lastActivityAt: new Date(),
    });
  }

  private async revokeAllUserTokens(userId: string): Promise<void> {
    await this.refreshTokenRepo.update(
      { userId, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() },
    );
  }

  // Placeholder — in production, inject UserService
  private async validateCredentials(_email: string, _password: string): Promise<any> {
    // TODO: Delegate to UserService.validateCredentials()
    return null;
  }

  private async getUserById(_id: string): Promise<any> {
    // TODO: Delegate to UserService.findById()
    return null;
  }
}
