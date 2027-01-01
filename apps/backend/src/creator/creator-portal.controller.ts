import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import * as express from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ActiveCreatorGuard } from './guards/active-creator.guard';
import { CreatorPortalService } from './creator-portal.service';
import { CreateMyFilmDto, CreateSubmissionDto, UpdateMyFilmDto, UpdatePortalProfileDto } from './dto/creator.dto';

@Controller('creator')
@UseGuards(JwtAuthGuard, ActiveCreatorGuard)
export class CreatorPortalController {
  constructor(private readonly portalService: CreatorPortalService) {}

  @Get('profile')
  getProfile(@Req() req: any) {
    return this.portalService.getPortalProfile(req.creatorProfile);
  }

  @Patch('profile')
  updateProfile(@Req() req: any, @Body() dto: UpdatePortalProfileDto) {
    return this.portalService.updatePortalProfile(req.creatorProfile, dto);
  }

  @Get('transactions')
  getTransactions(@Req() req: any) {
    return this.portalService.getTransactions(req.creatorProfile);
  }

  @Post('upload-poster')
  @UseInterceptors(
    FileInterceptor('poster', {
      limits: { fileSize: 22 * 1024 * 1024 },
    }),
  )
  uploadPoster(@Req() req: any, @UploadedFile() file?: Express.Multer.File) {
    return this.portalService.uploadCreatorPoster(req.creatorProfile.id, file);
  }

  @Post('upload-originality-doc')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 22 * 1024 * 1024 },
    }),
  )
  uploadOriginalityDoc(@Req() req: any, @UploadedFile() file?: Express.Multer.File) {
    return this.portalService.uploadOriginalityDoc(req.creatorProfile.id, file);
  }

  @Post('upload-payment-proof')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 22 * 1024 * 1024 },
    }),
  )
  uploadPaymentProof(@Req() req: any, @UploadedFile() file?: Express.Multer.File) {
    return this.portalService.uploadPaymentProof(req.creatorProfile.id, file);
  }

  @Get('originality-doc')
  async getOwnOriginalityDoc(
    @Req() req: any,
    @Query('url') url: string,
    @Res() res: express.Response,
  ) {
    const doc = await this.portalService.getCreatorOriginalityDoc(req.creatorProfile.id, url);
    if (doc.redirectUrl) {
      return res.redirect(doc.redirectUrl);
    }
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${doc.fileName}"`,
      'Cache-Control': 'private, max-age=300',
    });
    return res.send(doc.buffer);
  }

  @Get('payment-proof')
  async getOwnPaymentProof(
    @Req() req: any,
    @Query('url') url: string,
    @Res() res: express.Response,
  ) {
    const doc = await this.portalService.getCreatorPaymentProof(req.creatorProfile.id, url);
    if (doc.redirectUrl) {
      return res.redirect(doc.redirectUrl);
    }
    res.set({
      'Content-Type': doc.contentType,
      'Content-Disposition': `inline; filename="${doc.fileName}"`,
      'Cache-Control': 'private, max-age=300',
    });
    return res.send(doc.buffer);
  }

  @Get('my-films')
  getMyFilms(@Req() req: any) {
    return this.portalService.getMyFilms(req.creatorProfile.id);
  }

  @Post('my-films')
  createMyFilm(@Req() req: any, @Body() dto: CreateMyFilmDto) {
    return this.portalService.createMyFilm(req.creatorProfile.id, dto);
  }

  @Patch('my-films/:id')
  updateMyFilm(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyFilmDto,
  ) {
    return this.portalService.updateMyFilm(req.creatorProfile.id, id, dto);
  }

  @Delete('my-films/:id')
  deleteMyFilm(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.portalService.deleteMyFilm(req.creatorProfile.id, id);
  }

  @Post('submissions')
  createSubmission(@Req() req: any, @Body() dto: CreateSubmissionDto) {
    return this.portalService.createSubmission(req.creatorProfile, dto);
  }

  @Get('submissions/history')
  getHistory(@Req() req: any) {
    return this.portalService.getSubmissionHistory(req.creatorProfile.id);
  }

  @Patch('submissions/:id')
  updateSubmission(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyFilmDto,
  ) {
    return this.portalService.updateSubmission(req.creatorProfile, id, dto);
  }

  @Patch('submissions/:id/revise')
  reviseSubmission(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyFilmDto,
  ) {
    return this.portalService.reviseSubmission(req.creatorProfile, id, dto);
  }
}

