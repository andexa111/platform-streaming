import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  HomeSectionService,
  CreateHomeSectionDto,
  UpdateHomeSectionDto,
} from './home-section.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller(['home-sections', 'home-section'])
export class HomeSectionController {
  constructor(private service: HomeSectionService) {}

  /** GET /home-sections/content — Public & Members */
  @Get('content')
  getContent() {
    return this.service.getContent();
  }

  /** GET /home-sections — Admin & Superadmin: list all configurations */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Get()
  findAll() {
    return this.service.findAll();
  }

  /** POST /home-sections — Superadmin only: add new section (4, 5, dst.) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('superadmin')
  @Post()
  create(@Body() dto: CreateHomeSectionDto) {
    return this.service.create(dto);
  }

  /** PUT /home-sections/:sectionNum — Admin & Superadmin: update title, description, and category */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Put(':sectionNum')
  update(
    @Param('sectionNum', ParseIntPipe) sectionNum: number,
    @Body() dto: UpdateHomeSectionDto,
    @Req() req: any,
  ) {
    return this.service.update(sectionNum, dto, req.user?.role);
  }

  /** DELETE /home-sections/:sectionNum — Superadmin only: remove extra section (> 3) */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('superadmin')
  @Delete(':sectionNum')
  remove(@Param('sectionNum', ParseIntPipe) sectionNum: number) {
    return this.service.remove(sectionNum);
  }
}
