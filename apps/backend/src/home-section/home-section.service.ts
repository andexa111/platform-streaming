import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateHomeSectionDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama section wajib diisi.' })
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  categorySlug?: string | null;
}

export class UpdateHomeSectionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  categorySlug?: string | null;
}

@Injectable()
export class HomeSectionService {
  constructor(private prisma: PrismaService) {}

  /** Admin & Superadmin: get all section configurations ordered by sectionNum */
  async findAll() {
    return this.prisma.homeSection.findMany({
      orderBy: { sectionNum: 'asc' },
    });
  }

  /** Superadmin: create a new dynamic section (4, 5, ...) */
  async create(dto: CreateHomeSectionDto) {
    const title = dto.title?.trim();
    if (!title) {
      throw new BadRequestException('Nama section wajib diisi.');
    }

    const lastSection = await this.prisma.homeSection.findFirst({
      orderBy: { sectionNum: 'desc' },
    });
    const nextNum = lastSection ? Math.max(lastSection.sectionNum + 1, 4) : 4;

    return this.prisma.homeSection.create({
      data: {
        sectionNum: nextNum,
        title,
        description: dto.description?.trim() || null,
        categorySlug: dto.categorySlug?.trim() || null,
      },
    });
  }

  private isComingSoonSlug(slug?: string | null): boolean {
    const normalized = (slug || '').trim().toLowerCase();
    return normalized === 'coming-soon' || normalized === 'segera-hadir';
  }

  /** Admin & Superadmin: update title, description, and categorySlug (creating new section requires Superadmin) */
  async update(
    sectionNum: number,
    dto: UpdateHomeSectionDto,
    userRole?: string,
  ) {
    const section = await this.prisma.homeSection.findUnique({
      where: { sectionNum },
    });

    const isSuperAdmin = userRole === 'superadmin';

    if (!section && !isSuperAdmin) {
      throw new ForbiddenException(
        'Hanya Superadmin yang dapat membuat section baru.',
      );
    }

    const trimmedTitle = dto.title?.trim();
    let titleToSave =
      trimmedTitle || (section ? section.title : '');

    if (!titleToSave) {
      titleToSave = `Section ${sectionNum}`;
    }

    const descriptionToSave =
      dto.description !== undefined
        ? dto.description?.trim() || null
        : section?.description ?? null;

    const categorySlugToSave =
      dto.categorySlug !== undefined
        ? dto.categorySlug?.trim() || null
        : section?.categorySlug ?? null;

    return this.prisma.homeSection.upsert({
      where: { sectionNum },
      update: {
        title: titleToSave,
        description: descriptionToSave,
        categorySlug: categorySlugToSave,
      },
      create: {
        sectionNum,
        title: titleToSave,
        description: descriptionToSave,
        categorySlug: categorySlugToSave,
      },
    });
  }

  /** Superadmin: delete added section (sectionNum > 3) */
  async remove(sectionNum: number) {
    if (sectionNum <= 3) {
      throw new BadRequestException(
        'Section utama (1–3) tidak dapat dihapus.',
      );
    }

    const section = await this.prisma.homeSection.findUnique({
      where: { sectionNum },
    });
    if (!section) {
      throw new NotFoundException(`Section ${sectionNum} tidak ditemukan.`);
    }

    await this.prisma.homeSection.delete({ where: { sectionNum } });
    return { message: `Section ${sectionNum} berhasil dihapus.` };
  }

  /** Public/Member: Get populated content with active films */
  async getContent() {
    const sectionsConfig = await this.findAll();
    const now = new Date();

    const filmSelect = {
      id: true,
      title: true,
      description: true,
      producer: true,
      director: true,
      duration: true,
      release_year: true,
      poster_url: true,
      trailer_url: true,
      video_id: true,
      clip_start: true,
      clip_end: true,
      is_published: true,
      published_start: true,
      published_end: true,
      production_house: true,
      production_house_logo: true,
      genres: { select: { name: true, slug: true } },
      categories: { select: { name: true, slug: true } },
    };

    const activeFilter = {
      is_published: true,
      is_deleted: false,
      AND: [
        {
          OR: [
            { published_start: null },
            { published_start: { lte: now } },
          ],
        },
        {
          OR: [
            { published_end: null },
            { published_end: { gte: now } },
          ],
        },
      ],
    };

    const results = [];

    for (const config of sectionsConfig) {
      let films: any[] = [];
      const title = config.title;

      if (this.isComingSoonSlug(config.categorySlug)) {
        // Logic Coming Soon aktif hanya jika section memakai kategori coming-soon / segera-hadir:
        // Menampilkan film berstatus published dengan jadwal rilis besok (H-1 WIB),
        // atau film yang ditandai kategori coming-soon sebelum/menjelang tayang.
        const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
        const nowUtc = new Date();
        const nowWib = new Date(nowUtc.getTime() + WIB_OFFSET_MS);

        const y = nowWib.getUTCFullYear();
        const m = nowWib.getUTCMonth();
        const d = nowWib.getUTCDate();

        const tomorrowStartUtc = new Date(Date.UTC(y, m, d + 1, 0, 0, 0, 0) - WIB_OFFSET_MS);
        const tomorrowEndUtc = new Date(Date.UTC(y, m, d + 1, 23, 59, 59, 999) - WIB_OFFSET_MS);

        films = await this.prisma.film.findMany({
          where: {
            is_published: true,
            is_deleted: false,
            OR: [
              {
                published_start: {
                  gte: tomorrowStartUtc,
                  lte: tomorrowEndUtc,
                },
              },
              {
                categories: {
                  some: { slug: config.categorySlug! },
                },
                OR: [
                  { published_start: null },
                  { published_start: { gt: now } },
                ],
              },
            ],
          },
          select: filmSelect,
          orderBy: { published_start: 'asc' },
        });
      } else if (config.categorySlug) {
        films = await this.prisma.film.findMany({
          where: {
            ...activeFilter,
            categories: {
              some: {
                slug: config.categorySlug,
              },
            },
          },
          select: filmSelect,
          orderBy: { createdAt: 'desc' },
        });
      }

      results.push({
        sectionNum: config.sectionNum,
        title,
        description: config.description,
        categorySlug: config.categorySlug,
        films,
      });
    }

    return results;
  }
}
