import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';

const FESTIVAL_BANNER_KEY = 'festival_banner';

@Injectable()
export class BannerAdService {
  constructor(
    private prisma: PrismaService,
    private r2: R2Service,
  ) {}

  async getFestivalBanner() {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: FESTIVAL_BANNER_KEY },
    });
    if (!setting) {
      return {
        enabled: true,
        desktop: '',
        mobile: '',
        ctaText: 'Pelajari & Daftar',
      };
    }
    return setting.value;
  }

  async saveFestivalBanner(dto: {
    enabled: boolean;
    desktop?: string;
    mobile?: string;
    ctaText?: string;
  }) {
    const payload = {
      enabled: dto.enabled ?? true,
      desktop: dto.desktop || '',
      mobile: dto.mobile || '',
      ctaText: dto.ctaText || 'Pelajari & Daftar',
      updatedAt:
        new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB',
    };

    const saved = await this.prisma.siteSetting.upsert({
      where: { key: FESTIVAL_BANNER_KEY },
      create: { key: FESTIVAL_BANNER_KEY, value: payload },
      update: { value: payload },
    });

    return saved.value;
  }

  async uploadFestivalBannerImage(file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File gambar banner wajib dipilih.');
    }
    const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype)) {
      throw new BadRequestException('Banner harus berformat JPG, PNG, atau WebP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file banner maksimal 5 MB.');
    }

    const ext =
      file.mimetype === 'image/png'
        ? 'png'
        : file.mimetype === 'image/webp'
        ? 'webp'
        : 'jpg';
    const fileName = `festival-banner-${Date.now()}.${ext}`;
    const url = await this.r2.uploadToStorage(
      'uploads/posters',
      fileName,
      file.buffer,
      file.mimetype,
    );
    return { url };
  }

  async findAll() {
    return this.prisma.bannerAd.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActive() {
    return this.prisma.bannerAd.findMany({
      where: { is_active: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const bannerAd = await this.prisma.bannerAd.findUnique({
      where: { id },
    });
    if (!bannerAd) {
      throw new NotFoundException(`Banner Ad dengan ID ${id} tidak ditemukan`);
    }
    return bannerAd;
  }

  async create(data: { title: string; image_url: string; link_url?: string; is_active?: boolean }) {
    return this.prisma.bannerAd.create({
      data: {
        title: data.title,
        image_url: data.image_url,
        link_url: data.link_url || null,
        is_active: data.is_active ?? true,
      },
    });
  }

  async update(id: number, data: { title?: string; image_url?: string; link_url?: string; is_active?: boolean }) {
    await this.findOne(id);
    return this.prisma.bannerAd.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.bannerAd.delete({
      where: { id },
    });
  }
}
