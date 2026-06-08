/**
 * JWT Strategy
 *
 * WHY: Passport strategy for validating JWT access tokens.
 * Extracts and validates the JWT from the Authorization header.
 */
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { IJwtPayload } from '../interfaces/auth.interface';
import { AuthenticationException } from '../../../shared/exceptions/base.exception';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('auth.accessSecret'),
    });
  }

  async validate(payload: IJwtPayload): Promise<IJwtPayload> {
    if (!payload.sub) {
      throw new AuthenticationException('Invalid token payload');
    }
    return payload;
  }
}
