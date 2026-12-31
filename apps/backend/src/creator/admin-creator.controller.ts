import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import * as express from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreatorPortalService } from './creator-portal.service';
import { PublishSubmissionDto, ReviewSubmissionDto, VerifyDocsDto } from './dto/creator.dto';

@Controller('admin/creator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'superadmin')
export class AdminCreatorController {
  constructor(private readonly portalService: CreatorPortalService) {}

  @Get('registrations')
  @Roles('kurator', 'admin', 'superadmin')
  listRegistrations(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('portal') portal?: 'kontributor' | 'peserta',
  ) {
    return this.portalService.adminListRegistrations(status, portal, req.user.role);
  }

  @Get('manual-access-users')
  @Roles('kurator', 'admin', 'superadmin')
  listManualAccessUsers(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('portal') portal?: 'kontributor' | 'peserta' | 'all',
  ) {
    const callerRole = req.user.role;
    return this.portalService.adminListManualAccessUsers(search, portal, callerRole);
  }

  @Post('manual-access')
  @Roles('kurator', 'admin', 'superadmin')
  grantManualAccess(
    @Req() req: any,
    @Body()
    body: {
      userId: number;
      roleTarget?: 'kontributor' | 'peserta_umum' | 'peserta_pelajar';
      action?: 'unlock' | 'lock';
      extraSlots?: number;
    },
  ) {
    const adminId = req.user.id || req.user.sub;
    const callerRole = req.user.role;
    return this.portalService.adminSetManualAccess(adminId, body, callerRole);
  }

  @Get('registrations/:id/documents')
  @Roles('kurator', 'admin', 'superadmin')
  getDocumentUrls(@Param('id', ParseIntPipe) id: number) {
    return this.portalService.adminGetDocumentUrls(id);
  }

  @Patch('registrations/:id/verify-docs')
  @Roles('kurator', 'admin', 'superadmin')
  verifyDocs(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: VerifyDocsDto,
  ) {
    const adminId = req.user.id || req.user.sub;
    return this.portalService.adminVerifyDocs(id, adminId, dto);
  }

  @Patch('registrations/:id/final-approve')
  finalApprove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: VerifyDocsDto,
  ) {
    const adminId = req.user.id || req.user.sub;
    return this.portalService.adminFinalApprove(id, adminId, dto);
  }

  @Get('submissions')
  listContributorSubmissions() {
    return this.portalService.adminListContributorSubmissions();
  }

  @Get('submissions/:id/originality-doc')
  @Roles('kurator', 'admin', 'superadmin')
  async getSubmissionOriginalityDoc(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: express.Response,
  ) {
    const doc = await this.portalService.getSubmissionOriginalityDoc(id);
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

  @Get('submissions/:id/payment-proof')
  @Roles('kurator', 'admin', 'superadmin')
  async getSubmissionPaymentProof(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: express.Response,
  ) {
    const doc = await this.portalService.getSubmissionPaymentProof(id);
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

  @Get('peserta-submissions')
  listPesertaSubmissions() {
    return this.portalService.adminListPesertaSubmissions();
  }

  @Patch('submissions/:id/review')
  reviewSubmission(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: ReviewSubmissionDto,
  ) {
    const adminId = req.user.id || req.user.sub;
    return this.portalService.adminReviewSubmission(id, adminId, dto);
  }

  @Post('submissions/:id/publish')
  publishToCatalog(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: PublishSubmissionDto,
  ) {
    const adminId = req.user.id || req.user.sub;
    return this.portalService.adminPublishSubmissionToCatalog(id, adminId, dto);
  }
}

