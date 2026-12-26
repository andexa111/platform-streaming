import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { CreatorPortalService } from './creator-portal.service';

@Controller('contributors')
export class PublicContributorsController {
  constructor(private readonly portalService: CreatorPortalService) {}

  @Get()
  listContributors(
    @Query('random') random?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : undefined;
    return this.portalService.getPublicContributors({
      random: random === 'true',
      limit: parsedLimit && !isNaN(parsedLimit) ? parsedLimit : undefined,
    });
  }

  @Get(':id')
  async getContributorDetail(@Param('id') id: string) {
    const found = await this.portalService.getPublicContributorById(id);
    if (!found) {
      throw new NotFoundException('Kontributor tidak ditemukan.');
    }
    return found;
  }
}

