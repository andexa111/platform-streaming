import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CuratorService } from './curator.service';
import { CuratorController } from './curator.controller';

@Module({
  imports: [PrismaModule],
  controllers: [CuratorController],
  providers: [CuratorService],
  exports: [CuratorService],
})
export class CuratorModule {}

