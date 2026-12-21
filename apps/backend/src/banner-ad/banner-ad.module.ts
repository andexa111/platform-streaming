import { Module } from '@nestjs/common';
import { BannerAdService } from './banner-ad.service';
import { BannerAdController } from './banner-ad.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { R2Module } from '../r2/r2.module';

@Module({
  imports: [PrismaModule, R2Module],
  controllers: [BannerAdController],
  providers: [BannerAdService],
  exports: [BannerAdService],
})
export class BannerAdModule {}
