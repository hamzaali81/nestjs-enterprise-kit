/**
 * ABAC/Permission Guard
 *
 * WHY: Fine-grained permission checks beyond roles.
 * Supports attribute-based access control patterns.
 */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { AuthorizationException } from '../exceptions/base.exception';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (
      !user ||
      !requiredPermissions.every((perm) => user.permissions?.includes(perm))
    ) {
      throw new AuthorizationException('Insufficient permissions');
    }

    return true;
  }
}
