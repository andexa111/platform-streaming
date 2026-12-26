import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { R2Module } from '../r2/r2.module';
import { MailModule } from '../mail/mail.module';
import { CreatorOnboardingService } from './creator-onboarding.service';
import { CreatorOnboardingController } from './creator-onboarding.controller';
import { CreatorPortalService } from './creator-portal.service';
import { CreatorPortalController } from './creator-portal.controller';
import { AdminCreatorController } from './admin-creator.controller';
import { PublicContributorsController } from './public-contributors.controller';
import { ActiveCreatorGuard } from './guards/active-creator.guard';

@Module({
  imports: [PrismaModule, R2Module, MailModule],
  controllers: [
    CreatorOnboardingController,
    CreatorPortalController,
    AdminCreatorController,
    PublicContributorsController,
  ],
  providers: [CreatorOnboardingService, CreatorPortalService, ActiveCreatorGuard],
  exports: [CreatorOnboardingService, CreatorPortalService],
})
export class CreatorModule {}

