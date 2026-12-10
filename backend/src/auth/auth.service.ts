import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 60_000;
const MAX_FAILED_LOGINS = 30;
const MIN_PASSWORD_LENGTH = 12;
const LOOPBACK_MIN_PASSWORD_LENGTH = 8;

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function hashToken(token: string, password: string): string {
  return createHmac('sha256', password).update(token).digest('hex');
}

@Injectable()
export class AuthService implements OnModuleInit {
  private failedLogins = 0;
  private loginWindowEndsAt = 0;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit(): void {
    if (this.config.get<string>('NODE_ENV') === 'production') {
      this.credentials();
    }
  }

  async login(username: string, password: string) {
    const configured = this.credentials();
    const now = Date.now();
    if (now >= this.loginWindowEndsAt) {
      this.loginWindowEndsAt = now + LOGIN_WINDOW_MS;
      this.failedLogins = 0;
    }

    if (this.failedLogins >= MAX_FAILED_LOGINS) {
      throw new HttpException('Demasiados intentos. Vuelva a intentar en un minuto.', HttpStatus.TOO_MANY_REQUESTS);
    }
    const validPassword = timingSafeEqual(digest(password), digest(configured.password));
    if (username !== configured.username || !validPassword) {
      this.failedLogins += 1;
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(now + SESSION_DURATION_MS);
    await this.prisma.authSession.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
    await this.prisma.authSession.create({
      data: { tokenHash: hashToken(token, configured.password), username, expiresAt },
    });
    return { token, username, expiresAt };
  }

  async authenticate(authorization?: string) {
    const token = /^Bearer ([\w-]{43})$/i.exec(authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException('Inicie sesión para continuar.');

    const configured = this.credentials();
    const tokenHash = hashToken(token, configured.password);
    const session = await this.prisma.authSession.findUnique({ where: { tokenHash } });
    if (!session || session.expiresAt <= new Date() ||
        session.username !== configured.username) {
      throw new UnauthorizedException('La sesión ya no es válida.');
    }
    return session;
  }

  async logout(tokenHash: string): Promise<void> {
    await this.prisma.authSession.deleteMany({ where: { tokenHash } });
  }

  private credentials() {
    const username = this.config.get<string>('AUTH_USERNAME')?.trim();
    const password = this.config.get<string>('AUTH_PASSWORD');
    const allowShortLocalPassword = this.config.get<string>('HOST') === '127.0.0.1' &&
      this.config.get<string>('AUTH_ALLOW_SHORT_LOCAL_PASSWORD') === 'true';
    const minimumLength = allowShortLocalPassword ? LOOPBACK_MIN_PASSWORD_LENGTH : MIN_PASSWORD_LENGTH;
    if (!username || username.length > 80 || !password || password.length < minimumLength || password.length > 200) {
      throw new ServiceUnavailableException('Configure AUTH_USERNAME y AUTH_PASSWORD para habilitar el acceso.');
    }
    return { username, password };
  }
}
