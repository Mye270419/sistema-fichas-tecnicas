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

export type AccountRole = 'OPERATOR' | 'SUPERVISOR';

interface Account {
  username: string;
  password: string;
  role: AccountRole;
}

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
      this.accounts();
    }
  }

  async login(username: string, password: string) {
    const accounts = this.accounts();
    const now = Date.now();
    if (now >= this.loginWindowEndsAt) {
      this.loginWindowEndsAt = now + LOGIN_WINDOW_MS;
      this.failedLogins = 0;
    }

    if (this.failedLogins >= MAX_FAILED_LOGINS) {
      throw new HttpException('Demasiados intentos. Vuelva a intentar en un minuto.', HttpStatus.TOO_MANY_REQUESTS);
    }
    const account = accounts.find((entry) => entry.username === username);
    const validPassword = timingSafeEqual(digest(password), digest((account ?? accounts[0]).password));
    if (!account || !validPassword) {
      this.failedLogins += 1;
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(now + SESSION_DURATION_MS);
    await this.prisma.authSession.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
    await this.prisma.authSession.create({
      data: { tokenHash: hashToken(token, account.password), username, expiresAt },
    });
    return { token, username, expiresAt, role: account.role };
  }

  async authenticate(authorization?: string) {
    const token = /^Bearer ([\w-]{43})$/i.exec(authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException('Inicie sesión para continuar.');

    const accounts = this.accounts().map((account) => ({
      username: account.username,
      role: account.role,
      tokenHash: hashToken(token, account.password),
    }));
    const session = await this.prisma.authSession.findFirst({
      where: {
        OR: accounts.map(({ tokenHash, username }) => ({ tokenHash, username })),
        expiresAt: { gt: new Date() },
      },
    });
    const account = accounts.find(({ tokenHash, username }) =>
      tokenHash === session?.tokenHash && username === session.username);
    if (!session || !account) {
      throw new UnauthorizedException('La sesión ya no es válida.');
    }
    return { ...session, role: account.role };
  }

  async logout(tokenHash: string): Promise<void> {
    await this.prisma.authSession.deleteMany({ where: { tokenHash } });
  }

  private accounts(): [Account, ...Account[]] {
    const username = this.config.get<string>('AUTH_USERNAME')?.trim();
    const password = this.config.get<string>('AUTH_PASSWORD');
    const allowShortLocalPassword = this.config.get<string>('HOST') === '127.0.0.1' &&
      this.config.get<string>('AUTH_ALLOW_SHORT_LOCAL_PASSWORD') === 'true';
    const minimumLength = allowShortLocalPassword ? LOOPBACK_MIN_PASSWORD_LENGTH : MIN_PASSWORD_LENGTH;
    if (!username || username.length > 80 || !password || password.length < minimumLength || password.length > 200) {
      throw new ServiceUnavailableException('Configure AUTH_USERNAME y AUTH_PASSWORD para habilitar el acceso.');
    }
    const operator: Account = { username, password, role: 'OPERATOR' };
    const supervisorName = this.config.get<string>('AUTH_SUPERVISOR_USERNAME')?.trim();
    const supervisorPassword = this.config.get<string>('AUTH_SUPERVISOR_PASSWORD');
    if (!supervisorName && !supervisorPassword) return [operator];
    if (!supervisorName || supervisorName.length > 80 || supervisorName === username ||
        !supervisorPassword || supervisorPassword.length < MIN_PASSWORD_LENGTH ||
        supervisorPassword.length > 200 || supervisorPassword === password) {
      throw new ServiceUnavailableException('Configure una cuenta de supervisión con usuario y contraseña propios.');
    }
    return [operator, { username: supervisorName, password: supervisorPassword, role: 'SUPERVISOR' }];
  }
}
