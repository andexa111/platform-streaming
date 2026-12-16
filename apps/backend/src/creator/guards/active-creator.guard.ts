import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OnboardingStatus } from '@prisma/client';

@Injectable()
export class ActiveCreatorGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id || request.user?.sub;

    if (!userId) {
      throw new ForbiddenException('Autentikasi diperlukan.');
    }

    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    if (!profile || profile.onboardingStatus !== OnboardingStatus.ACTIVE_UNLOCKED) {
      throw new ForbiddenException(
        'Akun Anda belum aktif sepenuhnya (masih menunggu verifikasi/pembayaran/final ACC Admin).',
      );
    }

    request.creatorProfile = profile;
    return true;
  }
}

