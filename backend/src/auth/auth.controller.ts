import { Body, Controller, Delete, Get, Header, HttpCode, Post, Req } from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { AllowSupervisor, AuthenticatedRequest, Public } from './auth.guard';
import { AuthService } from './auth.service';

class LoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  username!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.username.trim(), dto.password);
  }

  @AllowSupervisor()
  @Get('session')
  @Header('Cache-Control', 'no-store')
  session(@Req() request: AuthenticatedRequest) {
    const { username, expiresAt, role } = request.session;
    return { username, expiresAt, role };
  }

  @AllowSupervisor()
  @Delete('session')
  @HttpCode(204)
  logout(@Req() request: AuthenticatedRequest) {
    return this.auth.logout(request.session.tokenHash);
  }
}
