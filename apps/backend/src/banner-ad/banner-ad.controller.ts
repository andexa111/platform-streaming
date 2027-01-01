import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Res,
  UseGuards,
  ParseIntPipe,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import * as express from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { BannerAdService } from './banner-ad.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('banner-ad')
export class BannerAdController {
  constructor(private readonly bannerAdService: BannerAdService) {}

  // Endpoint publik untuk mengambil banner iklan yang aktif di homepage
  @Get('active')
  findActive() {
    return this.bannerAdService.findActive();
  }

  @Get('festival')
  getFestivalBanner() {
    return this.bannerAdService.getFestivalBanner();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('festival')
  saveFestivalBanner(
    @Body()
    dto: {
      enabled: boolean;
      desktop?: string;
      mobile?: string;
      ctaText?: string;
    },
  ) {
    return this.bannerAdService.saveFestivalBanner(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('festival/upload')
  @UseInterceptors(FileInterceptor('image'))
  uploadFestivalBannerImage(@UploadedFile() file?: Express.Multer.File) {
    return this.bannerAdService.uploadFestivalBannerImage(file);
  }

  @Get('tutorials')
  getPortalTutorials() {
    return this.bannerAdService.getPortalTutorials();
  }

  @Get('tutorials/:role/file')
  async getTutorialPdfFile(
    @Param('role') role: string,
    @Query('download') download: string | undefined,
    @Res() res: express.Response,
  ) {
    const normalizedRole = role === 'peserta' ? 'peserta' : 'kontributor';
    const result = await this.bannerAdService.getTutorialPdfBuffer(normalizedRole);
    if (!result.buffer) {
      return res.redirect(result.redirectUrl || '/');
    }
    const disposition = download === '1' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${result.fileName}"`,
      'Cache-Control': 'no-cache, must-revalidate',
    });
    return res.send(result.buffer);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('tutorials')
  savePortalTutorials(
    @Body()
    dto: {
      kontributor?: { type?: 'youtube' | 'pdf'; url?: string; fileName?: string; r2Key?: string };
      peserta?: { type?: 'youtube' | 'pdf'; url?: string; fileName?: string; r2Key?: string };
    },
  ) {
    return this.bannerAdService.savePortalTutorials(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('tutorials/upload')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 22 * 1024 * 1024 } }),
  )
  uploadTutorialPdf(@UploadedFile() file?: Express.Multer.File) {
    return this.bannerAdService.uploadTutorialPdf(file);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Delete('tutorials/:role/pdf')
  deleteTutorialPdf(@Param('role') role: string) {
    const normalizedRole = role === 'peserta' ? 'peserta' : 'kontributor';
    return this.bannerAdService.deleteTutorialPdf(normalizedRole);
  }

  @Get('tor')
  getTorDocument() {
    return this.bannerAdService.getTorDocument();
  }

  @Get('tor/file')
  async getTorPdfFile(
    @Query('download') download: string | undefined,
    @Res() res: express.Response,
  ) {
    const result = await this.bannerAdService.getTorPdfBuffer();
    if (!result.buffer) {
      return res.redirect(result.redirectUrl || '/docs/ToR.pdf');
    }
    const disposition = download === '1' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${result.fileName}"`,
      'Cache-Control': 'no-cache, must-revalidate',
    });
    return res.send(result.buffer);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('tor/upload')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 22 * 1024 * 1024 } }),
  )
  uploadTorDocument(@UploadedFile() file?: Express.Multer.File) {
    return this.bannerAdService.uploadTorDocument(file);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Delete('tor')
  deleteTorDocument() {
    return this.bannerAdService.deleteTorDocument();
  }

  @Get('footer-contact')
  getFooterCompany() {
    return this.bannerAdService.getFooterCompany();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post('footer-contact')
  saveFooterCompany(@Body() dto: any) {
    return this.bannerAdService.saveFooterCompany(dto);
  }

  // Endpoint kelola admin/superadmin
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Get()
  findAll() {
    return this.bannerAdService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bannerAdService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Post()
  create(
    @Body()
    dto: {
      title: string;
      image_url: string;
      link_url?: string;
      is_active?: boolean;
    },
  ) {
    return this.bannerAdService.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    dto: {
      title?: string;
      image_url?: string;
      link_url?: string;
      is_active?: boolean;
    },
  ) {
    return this.bannerAdService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.bannerAdService.remove(id);
  }
}
