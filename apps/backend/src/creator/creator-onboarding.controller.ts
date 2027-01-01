import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreatorOnboardingService } from './creator-onboarding.service';
import { AcceptTosDto, FinalFormDto, OnboardingProfileDto } from './dto/creator.dto';

@Controller('onboarding')
@UseGuards(JwtAuthGuard)
export class CreatorOnboardingController {
  constructor(private readonly onboardingService: CreatorOnboardingService) {}

  @Get('status')
  getStatus(@Req() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.getStatus(userId);
  }

  @Post('profile')
  saveProfile(@Req() req: any, @Body() dto: OnboardingProfileDto) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.saveProfile(userId, dto);
  }

  @Post('accept-tos')
  acceptTos(@Req() req: any, @Body() dto: AcceptTosDto) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.acceptTosAndGenerateAgreement(userId, dto.agreed);
  }

  @Get('agreement')
  getAgreement(@Req() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.getAgreement(userId);
  }

  @Get('invoice')
  getInvoice(@Req() req: any) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.getInvoice(userId);
  }

  @Post('upload-documents')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'ktp', maxCount: 1 },
        { name: 'supporting', maxCount: 1 },
      ],
      {
        limits: { fileSize: 22 * 1024 * 1024 },
      },
    ),
  )
  uploadDocuments(
    @Req() req: any,
    @UploadedFiles()
    files: {
      ktp?: Express.Multer.File[];
      supporting?: Express.Multer.File[];
    },
  ) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.uploadDocuments(
      userId,
      files?.ktp?.[0],
      files?.supporting?.[0],
    );
  }

  @Post('final-form')
  submitFinalForm(@Req() req: any, @Body() dto: FinalFormDto) {
    const userId = req.user.id || req.user.sub;
    return this.onboardingService.submitFinalForm(userId, dto.extraFormData);
  }
}

