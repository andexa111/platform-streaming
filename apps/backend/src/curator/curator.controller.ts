import { Body, Controller, Get, Param, ParseIntPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CuratorService } from './curator.service';
import { AssessSubmissionDto } from './dto/assess-submission.dto';

@Controller('curator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('kurator', 'admin', 'superadmin')
export class CuratorController {
  constructor(private readonly curatorService: CuratorService) {}

  @Get('submissions')
  listSubmissions(@Req() req: any) {
    const curatorId = req.user.id || req.user.sub;
    return this.curatorService.listPesertaSubmissions(
      curatorId,
      req.user.email,
      req.user.role,
    );
  }

  @Post('submissions/:id/pass-admin')
  passAdministration(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const curatorId = req.user.id || req.user.sub;
    return this.curatorService.passAdministration(
      id,
      curatorId,
      req.user.email,
      req.user.role,
    );
  }

  @Post('submissions/:id/assess')
  assessSubmission(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: AssessSubmissionDto,
  ) {
    const curatorId = req.user.id || req.user.sub;
    return this.curatorService.assessSubmission(id, curatorId, dto);
  }

  @Post('submissions/:id/approve-curation')
  approveCuration(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const curatorId = req.user.id || req.user.sub;
    return this.curatorService.approveCuration(
      id,
      curatorId,
      req.user.email,
      req.user.role,
    );
  }

  @Post('submissions/:id/reject-curation')
  rejectCuration(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
    @Body() body?: { note?: string },
  ) {
    const curatorId = req.user.id || req.user.sub;
    return this.curatorService.rejectCuration(
      id,
      curatorId,
      req.user.email,
      req.user.role,
      body?.note,
    );
  }
}

