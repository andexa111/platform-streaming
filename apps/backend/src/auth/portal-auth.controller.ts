import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Controller()
export class PortalAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('kontributor/auth/register')
  registerKontributor(@Body() dto: RegisterDto) {
    return this.authService.registerPortal(dto, 'kontributor');
  }

  @Post('kontributor/auth/login')
  loginKontributor(@Body() dto: LoginDto) {
    return this.authService.loginPortal(dto, 'kontributor');
  }

  @Post('peserta/auth/register')
  registerPeserta(@Body() dto: RegisterDto) {
    return this.authService.registerPortal(dto, 'peserta');
  }

  @Post('peserta/auth/login')
  loginPeserta(@Body() dto: LoginDto) {
    return this.authService.loginPortal(dto, 'peserta');
  }
}

