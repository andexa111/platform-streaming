import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';

const FESTIVAL_BANNER_KEY = 'festival_banner';
const PORTAL_TUTORIALS_KEY = 'portal_tutorials';

export interface TutorialConfigItem {
  type: 'youtube' | 'pdf';
  url: string;
  fileName?: string;
}

export interface PortalTutorialsPayload {
  kontributor: TutorialConfigItem;
  peserta: TutorialConfigItem;
  updatedAt?: string;
}

@Injectable()
export class BannerAdService {
  constructor(
    private prisma: PrismaService,
    private r2: R2Service,
  ) {}

  async getPortalTutorials(): Promise<PortalTutorialsPayload> {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: PORTAL_TUTORIALS_KEY },
    });
    const defaultVal: PortalTutorialsPayload = {
      kontributor: { type: 'youtube', url: '' },
      peserta: { type: 'youtube', url: '' },
    };
    if (!setting || !setting.value || typeof setting.value !== 'object') {
      return defaultVal;
    }
    const val = setting.value as any;
    return {
      kontributor: {
        type: val.kontributor?.type === 'pdf' ? 'pdf' : 'youtube',
        url: typeof val.kontributor?.url === 'string' ? val.kontributor.url : '',
        fileName: typeof val.kontributor?.fileName === 'string' ? val.kontributor.fileName : undefined,
      },
      peserta: {
        type: val.peserta?.type === 'pdf' ? 'pdf' : 'youtube',
        url: typeof val.peserta?.url === 'string' ? val.peserta.url : '',
        fileName: typeof val.peserta?.fileName === 'string' ? val.peserta.fileName : undefined,
      },
      updatedAt: val.updatedAt,
    };
  }

  async savePortalTutorials(dto: {
    kontributor?: Partial<TutorialConfigItem>;
    peserta?: Partial<TutorialConfigItem>;
  }) {
    const current = await this.getPortalTutorials();
    const payload: PortalTutorialsPayload = {
      kontributor: {
        type: dto.kontributor?.type === 'pdf' ? 'pdf' : 'youtube',
        url: (dto.kontributor?.url ?? current.kontributor.url ?? '').trim(),
        fileName: dto.kontributor?.fileName ?? current.kontributor.fileName,
      },
      peserta: {
        type: dto.peserta?.type === 'pdf' ? 'pdf' : 'youtube',
        url: (dto.peserta?.url ?? current.peserta.url ?? '').trim(),
        fileName: dto.peserta?.fileName ?? current.peserta.fileName,
      },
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
      where: { key: PORTAL_TUTORIALS_KEY },
      create: { key: PORTAL_TUTORIALS_KEY, value: payload as any },
      update: { value: payload as any },
    });

    return saved.value;
  }

  async uploadTutorialPdf(file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File PDF tutorial wajib dipilih.');
    }
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('File tutorial harus berformat PDF (.pdf).');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file PDF tutorial maksimal 10 MB.');
    }

    const fileName = `tutorial-${Date.now()}.pdf`;
    const url = await this.r2.uploadToStorage(
      'uploads/tutorials',
      fileName,
      file.buffer,
      file.mimetype,
    );
    return { url, fileName: file.originalname || fileName };
  }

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
