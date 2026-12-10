import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AccountRole, AuthService } from './auth.service';

const PUBLIC_ROUTE = 'publicRoute';
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
const SUPERVISOR_ACCESS = 'supervisorAccess';
export const AllowSupervisor = () => SetMetadata(SUPERVISOR_ACCESS, true);

export type AuthenticatedRequest = Request & {
  session: { tokenHash: string; username: string; expiresAt: Date; role: AccountRole };
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ])) return true;

    const http = context.switchToHttp();
    http.getResponse<Response>().setHeader('Cache-Control', 'no-store');
    const request = http.getRequest<AuthenticatedRequest>();
    request.session = await this.auth.authenticate(request.headers.authorization);
    if (request.session.role === 'SUPERVISOR' &&
        !this.reflector.get<boolean>(SUPERVISOR_ACCESS, context.getHandler())) {
      throw new ForbiddenException('La cuenta de supervisión solo puede consultar el resumen.');
    }
    return true;
  }
}
