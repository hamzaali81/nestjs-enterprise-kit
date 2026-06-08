/**
 * RBAC Guard
 *
 * WHY: Enforces role-based access control at the controller/route level.
 * Works with the @Roles() decorator. Allows endpoints to declare
 * required roles declaratively.
 */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../enums';
import { AuthorizationException } from '../exceptions/base.exception';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !requiredRoles.some((role) => user.roles?.includes(role))) {
      throw new AuthorizationException('Insufficient role permissions');
    }

    return true;
  }
}
