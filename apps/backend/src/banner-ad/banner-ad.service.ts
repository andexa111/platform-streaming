import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';

const FESTIVAL_BANNER_KEY = 'festival_banner';
const PORTAL_TUTORIALS_KEY = 'portal_tutorials';
const TOR_DOCUMENT_KEY = 'tor_document';
const FOOTER_COMPANY_KEY = 'footer_company';

export interface TorDocumentConfig {
  url: string;
  r2Key?: string;
  fileName: string;
  updatedAt?: string;
  isCustom?: boolean;
}

export interface FooterCompanyPayload {
  brandName: string;
  tagline: string;
  companyName: string;
  shortDescription: string;
  address: string;
  email: string;
  phone: string;
  instagramUrl: string;
  hours: string;
  lastUpdated: string;
  version: string;
}

export interface TutorialConfigItem {
  type: 'youtube' | 'pdf';
  url: string;
  fileName?: string;
  r2Key?: string;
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
        r2Key: typeof val.kontributor?.r2Key === 'string' ? val.kontributor.r2Key : undefined,
      },
      peserta: {
        type: val.peserta?.type === 'pdf' ? 'pdf' : 'youtube',
        url: typeof val.peserta?.url === 'string' ? val.peserta.url : '',
        fileName: typeof val.peserta?.fileName === 'string' ? val.peserta.fileName : undefined,
        r2Key: typeof val.peserta?.r2Key === 'string' ? val.peserta.r2Key : undefined,
      },
      updatedAt: val.updatedAt,
    };
  }

  async savePortalTutorials(dto: {
    kontributor?: Partial<TutorialConfigItem>;
    peserta?: Partial<TutorialConfigItem>;
  }) {
    const current = await this.getPortalTutorials();
    const buildItem = (
      incoming: Partial<TutorialConfigItem> | undefined,
      existing: TutorialConfigItem,
    ): TutorialConfigItem => {
      const nextType = incoming?.type === 'pdf' ? 'pdf' : 'youtube';
      if (nextType === 'youtube') {
        return {
          type: 'youtube',
          url: (incoming?.url ?? existing.url ?? '').trim(),
        };
      }
      return {
        type: 'pdf',
        url: (incoming?.url ?? existing.url ?? '').trim(),
        fileName: incoming && 'fileName' in incoming ? incoming.fileName : existing.fileName,
        r2Key: incoming && 'r2Key' in incoming ? incoming.r2Key : existing.r2Key,
      };
    };

    const payload: PortalTutorialsPayload = {
      kontributor: buildItem(dto.kontributor, current.kontributor),
      peserta: buildItem(dto.peserta, current.peserta),
      updatedAt: this.formatWibNow(),
    };

    const saved = await this.prisma.siteSetting.upsert({
      where: { key: PORTAL_TUTORIALS_KEY },
      create: { key: PORTAL_TUTORIALS_KEY, value: payload as any },
      update: { value: payload as any },
    });

    if (
      current.kontributor.type === 'pdf' &&
      current.kontributor.r2Key &&
      (payload.kontributor.type !== 'pdf' || payload.kontributor.r2Key !== current.kontributor.r2Key)
    ) {
      await this.deleteStoredFile(current.kontributor.r2Key, current.kontributor.url);
    }
    if (
      current.peserta.type === 'pdf' &&
      current.peserta.r2Key &&
      (payload.peserta.type !== 'pdf' || payload.peserta.r2Key !== current.peserta.r2Key)
    ) {
      await this.deleteStoredFile(current.peserta.r2Key, current.peserta.url);
    }

    return saved.value;
  }

  async uploadTutorialPdf(file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File PDF tutorial wajib dipilih.');
    }
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = (file.originalname || '').toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      throw new BadRequestException('File tutorial harus berformat PDF (.pdf).');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file PDF tutorial maksimal 20 MB.');
    }

    const storedName = `tutorial-${Date.now()}.pdf`;
    const r2Key = `uploads/tutorials/${storedName}`;
    let url: string;
    try {
      url = await this.r2.uploadToStorage(
        'uploads/tutorials',
        storedName,
        file.buffer,
        'application/pdf',
      );
    } catch {
      url = this.saveLocalDocFallback('tutorials', storedName, file.buffer);
    }
    return { url, r2Key, fileName: file.originalname || storedName };
  }

  async getTutorialPdfBuffer(role: 'kontributor' | 'peserta'): Promise<{
    buffer: Buffer | null;
    fileName: string;
    redirectUrl?: string;
  }> {
    const tutorials = await this.getPortalTutorials();
    const item = role === 'kontributor' ? tutorials.kontributor : tutorials.peserta;
    if (!item || item.type !== 'pdf' || !item.url) {
      throw new NotFoundException('PDF tutorial belum tersedia.');
    }

    const safeName = (item.fileName || `tutorial-${role}.pdf`).replace(/["\r\n]/g, '');
    let r2Key = item.r2Key;
    if (!r2Key && item.url) {
      const idx = item.url.indexOf('uploads/');
      if (idx >= 0) {
        r2Key = item.url.slice(idx);
      }
    }

    if (r2Key) {
      try {
        const buffer = await this.r2.getFromStorage(r2Key);
        return { buffer, fileName: safeName };
      } catch {
        // Fallback to local disk below
      }
    }

    const rel = item.url.replace(/^\/+/, '');
    const candidates = [
      path.resolve(process.cwd(), 'apps', 'backend', 'public', rel),
      path.resolve(process.cwd(), 'public', rel),
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return { buffer: fs.readFileSync(p), fileName: safeName };
      }
    }

    return { buffer: null, fileName: safeName, redirectUrl: item.url };
  }

  private async deleteStoredFile(r2Key?: string, url?: string) {
    if (r2Key) {
      const idx = r2Key.lastIndexOf('/');
      if (idx > 0) {
        try {
          await this.r2.deleteFromStorage(r2Key.slice(0, idx), r2Key.slice(idx + 1));
        } catch {
          // ignore R2 deletion errors
        }
      }
    }
    if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
      const rel = url.replace(/^\/+/, '');
      const candidates = [
        path.resolve(process.cwd(), 'apps', 'backend', 'public', rel),
        path.resolve(process.cwd(), 'public', rel),
      ];
      for (const p of candidates) {
        if (fs.existsSync(p)) {
          try {
            fs.unlinkSync(p);
          } catch {
            // ignore
          }
        }
      }
    }
  }

  private saveLocalDocFallback(subFolder: string, fileName: string, buffer: Buffer): string {
    const monorepoBackendDir = path.resolve(process.cwd(), 'apps', 'backend', 'public', 'uploads', subFolder);
    const localBackendDir = path.resolve(process.cwd(), 'public', 'uploads', subFolder);
    const dir = fs.existsSync(path.resolve(process.cwd(), 'apps', 'backend'))
      ? monorepoBackendDir
      : localBackendDir;
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(path.join(dir, fileName), buffer);
    return `uploads/${subFolder}/${fileName}`;
  }

  private formatWibNow(): string {
    return (
      new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    );
  }

  async getTorDocument(): Promise<TorDocumentConfig> {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: TOR_DOCUMENT_KEY },
    });
    if (!setting || !setting.value || typeof setting.value !== 'object') {
      return {
        url: '/docs/ToR.pdf',
        fileName: 'ToR.pdf',
        isCustom: false,
      };
    }
    const val = setting.value as any;
    const url = typeof val.url === 'string' && val.url.trim() ? val.url.trim() : '/docs/ToR.pdf';
    return {
      url,
      r2Key: typeof val.r2Key === 'string' ? val.r2Key : undefined,
      fileName: typeof val.fileName === 'string' && val.fileName.trim() ? val.fileName.trim() : 'ToR.pdf',
      updatedAt: typeof val.updatedAt === 'string' ? val.updatedAt : undefined,
      isCustom: Boolean(val.r2Key || (url !== '/docs/ToR.pdf')),
    };
  }

  async uploadTorDocument(file?: Express.Multer.File): Promise<TorDocumentConfig> {
    if (!file) {
      throw new BadRequestException('File PDF ToR wajib dipilih.');
    }
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = (file.originalname || '').toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      throw new BadRequestException('Format file ToR harus PDF (.pdf).');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file PDF ToR maksimal 20 MB.');
    }

    const previous = await this.getTorDocument();
    const storedName = `tor-${Date.now()}.pdf`;
    const r2Key = `uploads/docs/${storedName}`;
    let url: string;
    try {
      url = await this.r2.uploadToStorage(
        'uploads/docs',
        storedName,
        file.buffer,
        'application/pdf',
      );
    } catch {
      url = this.saveLocalDocFallback('docs', storedName, file.buffer);
    }

    const payload: TorDocumentConfig = {
      url,
      r2Key,
      fileName: file.originalname || storedName,
      updatedAt: this.formatWibNow(),
      isCustom: true,
    };

    await this.prisma.siteSetting.upsert({
      where: { key: TOR_DOCUMENT_KEY },
      create: { key: TOR_DOCUMENT_KEY, value: payload as any },
      update: { value: payload as any },
    });

    if (previous.isCustom) {
      await this.deleteStoredFile(previous.r2Key, previous.url);
    }

    return payload;
  }

  async deleteTorDocument(): Promise<TorDocumentConfig> {
    const current = await this.getTorDocument();
    if (current.isCustom) {
      await this.deleteStoredFile(current.r2Key, current.url);
    }
    await this.prisma.siteSetting.deleteMany({
      where: { key: TOR_DOCUMENT_KEY },
    });
    return {
      url: '/docs/ToR.pdf',
      fileName: 'ToR.pdf',
      isCustom: false,
    };
  }

  async deleteTutorialPdf(role: 'kontributor' | 'peserta'): Promise<PortalTutorialsPayload> {
    const current = await this.getPortalTutorials();
    const target = role === 'kontributor' ? current.kontributor : current.peserta;
    if (target && target.type === 'pdf') {
      const derivedKey =
        target.r2Key ||
        (target.url && target.url.includes('uploads/')
          ? target.url.slice(target.url.indexOf('uploads/'))
          : undefined);
      await this.deleteStoredFile(derivedKey, target.url);
    }

    const emptyPdfItem: TutorialConfigItem = {
      type: 'pdf',
      url: '',
      fileName: undefined,
      r2Key: undefined,
    };

    const payload: PortalTutorialsPayload = {
      kontributor: role === 'kontributor' ? emptyPdfItem : current.kontributor,
      peserta: role === 'peserta' ? emptyPdfItem : current.peserta,
      updatedAt: this.formatWibNow(),
    };

    const saved = await this.prisma.siteSetting.upsert({
      where: { key: PORTAL_TUTORIALS_KEY },
      create: { key: PORTAL_TUTORIALS_KEY, value: payload as any },
      update: { value: payload as any },
    });

    return saved.value as unknown as PortalTutorialsPayload;
  }

  async getTorPdfBuffer(): Promise<{ buffer: Buffer | null; fileName: string; redirectUrl?: string }> {
    const config = await this.getTorDocument();
    const safeName = (config.fileName || 'ToR.pdf').replace(/["\r\n]/g, '');

    if (!config.isCustom) {
      return { buffer: null, fileName: safeName, redirectUrl: '/docs/ToR.pdf' };
    }

    if (config.r2Key) {
      try {
        const buffer = await this.r2.getFromStorage(config.r2Key);
        return { buffer, fileName: safeName };
      } catch {
        // Fallback to local disk below if uploaded via local fallback
      }
    }

    const rel = config.url.replace(/^\/+/, '');
    const candidates = [
      path.resolve(process.cwd(), 'apps', 'backend', 'public', rel),
      path.resolve(process.cwd(), 'public', rel),
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        return { buffer: fs.readFileSync(p), fileName: safeName };
      }
    }

    return { buffer: null, fileName: safeName, redirectUrl: config.url };
  }

  async getFooterCompany(): Promise<Partial<FooterCompanyPayload> | null> {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: FOOTER_COMPANY_KEY },
    });
    if (!setting || !setting.value || typeof setting.value !== 'object') {
      return null;
    }
    return setting.value as Partial<FooterCompanyPayload>;
  }

  async saveFooterCompany(dto: Partial<FooterCompanyPayload>) {
    const current = (await this.getFooterCompany()) || {};
    const payload = {
      ...current,
      ...(dto.brandName !== undefined && { brandName: String(dto.brandName).trim() }),
      ...(dto.tagline !== undefined && { tagline: String(dto.tagline).trim() }),
      ...(dto.companyName !== undefined && { companyName: String(dto.companyName).trim() }),
      ...(dto.shortDescription !== undefined && { shortDescription: String(dto.shortDescription).trim() }),
      ...(dto.address !== undefined && { address: String(dto.address).trim() }),
      ...(dto.email !== undefined && { email: String(dto.email).trim() }),
      ...(dto.phone !== undefined && { phone: String(dto.phone).trim() }),
      ...(dto.instagramUrl !== undefined && { instagramUrl: String(dto.instagramUrl).trim() }),
      ...(dto.hours !== undefined && { hours: String(dto.hours).trim() }),
      updatedAt: this.formatWibNow(),
    };

    const saved = await this.prisma.siteSetting.upsert({
      where: { key: FOOTER_COMPANY_KEY },
      create: { key: FOOTER_COMPANY_KEY, value: payload as any },
      update: { value: payload as any },
    });

    return saved.value;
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
