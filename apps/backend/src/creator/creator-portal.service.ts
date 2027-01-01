import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import {
  CreatorProfile,
  FilmSourceType,
  OnboardingStatus,
  PaymentStatus,
  Role,
  SubmissionStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';
import { MailService } from '../mail/mail.service';
import {
  CreateMyFilmDto,
  CreateSubmissionDto,
  PublishSubmissionDto,
  ReviewSubmissionDto,
  UpdateMyFilmDto,
  VerifyDocsDto,
} from './dto/creator.dto';

@Injectable()
export class CreatorPortalService {
  private readonly logger = new Logger(CreatorPortalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
    private readonly mail: MailService,
  ) {}

  private saveLocalFallback(subFolder: string, fileName: string, buffer: Buffer): string {
    const monorepoBackendDir = path.resolve(
      process.cwd(),
      'apps',
      'backend',
      'public',
      'uploads',
      subFolder,
    );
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

  private validateGdriveUrl(url: string) {
    const trimmed = (url || '').trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      throw new BadRequestException('Link Google Drive video master harus berupa URL yang valid.');
    }
  }

  // ==================== CREATOR PROFILE & QUOTA ====================

  async getPortalProfile(profile: CreatorProfile) {
    const usedQuota = await this.prisma.filmSubmission.count({
      where: {
        creatorId: profile.id,
        status: { not: SubmissionStatus.REJECTED },
      },
    });
    const totalQuota = profile.submissionQuota + profile.extraSlots;

    return {
      id: profile.id,
      userId: profile.userId,
      roleTarget: profile.roleTarget,
      fullName: profile.fullName,
      phone: profile.phone,
      phName: profile.phName,
      schoolName: profile.schoolName,
      onboardingStatus: profile.onboardingStatus,
      submissionQuota: profile.submissionQuota,
      extraSlots: profile.extraSlots,
      totalQuota,
      usedQuota,
      remainingQuota: Math.max(0, totalQuota - usedQuota),
      activatedAt: profile.finalApprovedAt || profile.verifiedDocsAt || profile.createdAt,
    };
  }

  async updatePortalProfile(
    profile: CreatorProfile,
    dto: { fullName?: string; phone?: string; phName?: string; schoolName?: string },
  ) {
    const updated = await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        ...(dto.fullName !== undefined && dto.fullName.trim() && { fullName: dto.fullName.trim() }),
        ...(dto.phone !== undefined && dto.phone.trim() && { phone: dto.phone.trim() }),
        ...(dto.phName !== undefined && { phName: dto.phName.trim() || null }),
        ...(dto.schoolName !== undefined && { schoolName: dto.schoolName.trim() || null }),
      },
    });

    if (dto.fullName && dto.fullName.trim()) {
      await this.prisma.user
        .update({
          where: { id: profile.userId },
          data: { name: dto.fullName.trim() },
        })
        .catch(() => undefined);
    }

    return this.getPortalProfile(updated);
  }

  private async generateNextInvoiceNo(
    tx: { registrationPayment: PrismaService['registrationPayment'] },
    date = new Date(),
  ) {
    const lastPayment = await tx.registrationPayment.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const nextSeq = (lastPayment?.id ?? 0) + 1;
    return `INV-SINEA-${date.getFullYear()}-${String(nextSeq).padStart(4, '0')}`;
  }

  async getTransactions(profile: CreatorProfile) {
    const user = await this.prisma.user.findUnique({
      where: { id: profile.userId },
      select: { id: true, name: true, email: true },
    });

    let payments = await this.prisma.registrationPayment.findMany({
      where: { creatorId: profile.id },
      orderBy: { createdAt: 'desc' },
    });

    // Jika akun sudah ACTIVE_UNLOCKED (misal via backdoor/seed lama) tetapi belum punya record transaksi,
    // buatkan record invoice otomatis berdasarkan ID terakhir di database.
    if (
      payments.length === 0 &&
      profile.onboardingStatus === OnboardingStatus.ACTIVE_UNLOCKED
    ) {
      const now = profile.finalApprovedAt || profile.createdAt || new Date();
      const amount =
        profile.roleTarget === Role.kontributor
          ? 500000
          : profile.roleTarget === Role.peserta_pelajar
          ? 100000
          : 200000;
      const invoiceNo = await this.generateNextInvoiceNo(this.prisma, now);
      const created = await this.prisma.registrationPayment.create({
        data: {
          order_id: invoiceNo,
          creatorId: profile.id,
          userId: profile.userId,
          paymentType: 'registration',
          slotsAdded: profile.submissionQuota,
          amount,
          status: PaymentStatus.paid,
          paidAt: now,
        },
      });
      payments = [created];
    }

    const portal: 'kontributor' | 'peserta' =
      profile.roleTarget === Role.kontributor ? 'kontributor' : 'peserta';

    const formatWib = (d: Date) =>
      `${d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}, ${d.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })} WIB`;

    const hasPaidRegistration = payments.some(
      (p) => p.paymentType === 'registration' && p.status === PaymentStatus.paid,
    );
    const visiblePayments = hasPaidRegistration
      ? payments.filter(
          (p) =>
            !(
              p.paymentType === 'registration' &&
              p.status === PaymentStatus.pending
            ),
        )
      : payments;

    return visiblePayments.map((p) => {
      const isExtra = p.paymentType === 'extra_slot';
      const title = isExtra
        ? `Penambahan ${p.slotsAdded || 1} Kuota Film`
        : profile.roleTarget === Role.kontributor
        ? 'Aktivasi Akun Kontributor Sinea'
        : profile.roleTarget === Role.peserta_pelajar
        ? 'Aktivasi Akun Peserta Pelajar FFAB'
        : 'Aktivasi Akun Peserta Umum FFAB';

      return {
        id: String(p.id),
        invoiceNo: p.order_id,
        portal,
        type: isExtra ? 'tambah_kuota' : 'aktivasi',
        title,
        quotaAdded: isExtra ? p.slotsAdded || 1 : profile.submissionQuota,
        amount: p.amount,
        status:
          p.status === PaymentStatus.paid
            ? 'paid'
            : p.status === PaymentStatus.cancelled
            ? 'failed'
            : 'pending',
        paymentMethod: p.snapToken
          ? 'Midtrans Payment Gateway'
          : 'Aktivasi Manual Admin',
        snapToken: p.snapToken || undefined,
        customerName: profile.fullName || user?.name || '-',
        customerEmail: user?.email || '-',
        customerPhone: profile.phone || '-',
        institutionOrPh: profile.phName || profile.schoolName || '-',
        createdAt: formatWib(p.createdAt),
        paidAt: p.paidAt ? formatWib(p.paidAt) : undefined,
      };
    });
  }

  // ==================== MY FILM CRUD ====================

  async uploadCreatorPoster(creatorId: number, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File poster wajib dipilih.');
    }
    const allowedMimes = new Set([
      'image/jpeg',
      'image/jpg',
      'image/pjpeg',
      'image/png',
      'image/webp',
    ]);
    const extLower = (file.originalname?.split('.').pop() || '').toLowerCase();
    const allowedExts = new Set(['jpg', 'jpeg', 'png', 'webp']);
    if (!allowedMimes.has(file.mimetype) && !allowedExts.has(extLower)) {
      throw new BadRequestException('Poster harus berformat JPG, PNG, atau WebP.');
    }
    const MAX_POSTER_BYTES = 20 * 1024 * 1024;
    if (file.size > MAX_POSTER_BYTES) {
      throw new BadRequestException('Ukuran file poster maksimal 20 MB.');
    }

    const isPng = file.mimetype === 'image/png' || extLower === 'png';
    const isWebp = file.mimetype === 'image/webp' || extLower === 'webp';
    const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
    const outMime = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';

    let outputBuffer = file.buffer;
    try {
      let pipeline = sharp(file.buffer)
        .rotate()
        .resize({ width: 1200, height: 1600, fit: 'inside', withoutEnlargement: true });
      if (isPng) {
        pipeline = pipeline.png({ compressionLevel: 8, palette: true });
      } else if (isWebp) {
        pipeline = pipeline.webp({ quality: 82 });
      } else {
        pipeline = pipeline.jpeg({ quality: 82, progressive: true });
      }
      outputBuffer = await pipeline.toBuffer();
    } catch {
      outputBuffer = file.buffer;
    }

    const fileName = `creator-${creatorId}-${Date.now()}.${ext}`;
    let posterUrl: string;
    if (!process.env.S3_ENDPOINT) {
      posterUrl = this.saveLocalFallback('posters', fileName, outputBuffer);
    } else {
      try {
        posterUrl = await this.r2.uploadToStorage(
          'uploads/posters',
          fileName,
          outputBuffer,
          outMime,
        );
      } catch (err: any) {
        this.logger.warn(
          `R2 poster upload gagal (${err?.message || err}); fallback ke penyimpanan lokal VPS.`,
        );
        posterUrl = this.saveLocalFallback('posters', fileName, outputBuffer);
      }
    }

    return {
      message: 'Poster berhasil diunggah.',
      posterUrl,
    };
  }

  async uploadOriginalityDoc(creatorId: number, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File surat originalitas wajib dipilih.');
    }
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname?.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      throw new BadRequestException('Surat originalitas harus berformat PDF.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file surat originalitas maksimal 10 MB.');
    }

    const fileName = `creator-${creatorId}-${Date.now()}.pdf`;
    let originalityDocUrl: string;
    try {
      originalityDocUrl = await this.r2.uploadToStorage(
        'uploads/originality-docs',
        fileName,
        file.buffer,
        'application/pdf',
      );
    } catch (err: any) {
      this.logger.warn(
        `R2 originality doc upload gagal (${err?.message || err}); fallback ke penyimpanan lokal VPS.`,
      );
      originalityDocUrl = this.saveLocalFallback('originality-docs', fileName, file.buffer);
    }

    return {
      message: 'Surat originalitas berhasil diunggah.',
      originalityDocUrl,
    };
  }

  async uploadPaymentProof(creatorId: number, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File bukti pembayaran wajib dipilih.');
    }

    const allowedMimes = new Set([
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/pjpeg',
      'image/png',
      'image/webp',
    ]);
    const extLower = (file.originalname?.split('.').pop() || '').toLowerCase();
    const allowedExts = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp']);

    if (!allowedMimes.has(file.mimetype) && !allowedExts.has(extLower)) {
      throw new BadRequestException('Bukti pembayaran harus berformat JPG, PNG, WebP, atau PDF.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file bukti pembayaran maksimal 10 MB.');
    }

    const isPdf = file.mimetype === 'application/pdf' || extLower === 'pdf';
    const isPng = file.mimetype === 'image/png' || extLower === 'png';
    const isWebp = file.mimetype === 'image/webp' || extLower === 'webp';
    const ext = isPdf ? 'pdf' : isPng ? 'png' : isWebp ? 'webp' : 'jpg';
    const contentType = isPdf
      ? 'application/pdf'
      : isPng
      ? 'image/png'
      : isWebp
      ? 'image/webp'
      : 'image/jpeg';

    const fileName = `creator-${creatorId}-${Date.now()}.${ext}`;
    let paymentProofUrl: string;
    if (!process.env.S3_ENDPOINT) {
      paymentProofUrl = this.saveLocalFallback('payment-proofs', fileName, file.buffer);
    } else {
      try {
        paymentProofUrl = await this.r2.uploadToStorage(
          'uploads/payment-proofs',
          fileName,
          file.buffer,
          contentType,
        );
      } catch (err: any) {
        this.logger.error(`R2 payment proof upload gagal: ${err?.message || err}`);
        throw new InternalServerErrorException(
          'Gagal mengunggah bukti pembayaran ke Cloudflare R2. Silakan coba lagi.',
        );
      }
    }

    return {
      message: 'Bukti pembayaran berhasil diunggah.',
      paymentProofUrl,
    };
  }

  private extractUploadKey(rawUrl: string, requiredPrefix: string): string | null {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return null;
    const mediaHost = (process.env.MEDIA_HOST || 'https://media.sinea.id').replace(/\/+$/, '');

    let candidate = '';
    if (trimmed.startsWith(mediaHost)) {
      candidate = trimmed.slice(mediaHost.length);
    } else if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.hostname === 'media.sinea.id' || parsed.pathname.startsWith('/uploads/')) {
          candidate = parsed.pathname;
        } else {
          return null;
        }
      } catch {
        return null;
      }
    } else {
      candidate = trimmed;
    }

    const cleanKey = candidate.replace(/^\/+/, '').split('?')[0];
    if (!cleanKey.startsWith(requiredPrefix) || cleanKey.includes('..')) {
      return null;
    }
    return cleanKey;
  }

  private inferDocumentMimeType(fileName: string): string {
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    if (ext === 'pdf') return 'application/pdf';
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    return 'image/jpeg';
  }

  private extractOriginalityDocKey(rawUrl: string): string | null {
    return this.extractUploadKey(rawUrl, 'uploads/originality-docs/');
  }

  private extractPaymentProofKey(rawUrl: string): string | null {
    return this.extractUploadKey(rawUrl, 'uploads/payment-proofs/');
  }

  private async readStoredFileBuffer(r2Key: string): Promise<Buffer> {
    try {
      return await this.r2.getFromStorage(r2Key);
    } catch {
      const candidates = [
        path.resolve(process.cwd(), 'apps', 'backend', 'public', r2Key),
        path.resolve(process.cwd(), 'public', r2Key),
      ];
      for (const localPath of candidates) {
        if (fs.existsSync(localPath)) {
          return fs.readFileSync(localPath);
        }
      }
      throw new NotFoundException('Berkas dokumen tidak ditemukan.');
    }
  }

  async getSubmissionOriginalityDoc(submissionId: number): Promise<{
    buffer?: Buffer;
    redirectUrl?: string;
    fileName: string;
  }> {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      select: { id: true, originalityDocUrl: true },
    });
    if (!sub || !sub.originalityDocUrl) {
      throw new NotFoundException('Surat originalitas belum diunggah.');
    }

    const r2Key = this.extractOriginalityDocKey(sub.originalityDocUrl);
    if (!r2Key) {
      return { redirectUrl: sub.originalityDocUrl, fileName: `surat-originalitas-${submissionId}.pdf` };
    }

    const buffer = await this.readStoredFileBuffer(r2Key);
    return {
      buffer,
      fileName: path.basename(r2Key) || `surat-originalitas-${submissionId}.pdf`,
    };
  }

  async getCreatorOriginalityDoc(creatorId: number, rawUrl: string): Promise<{
    buffer?: Buffer;
    redirectUrl?: string;
    fileName: string;
  }> {
    const r2Key = this.extractOriginalityDocKey(rawUrl);
    if (!r2Key) {
      if (/^https?:\/\//i.test(rawUrl || '')) {
        return { redirectUrl: rawUrl, fileName: 'surat-originalitas.pdf' };
      }
      throw new BadRequestException('Path dokumen tidak valid.');
    }

    const expectedPrefix = `uploads/originality-docs/creator-${creatorId}-`;
    if (!r2Key.startsWith(expectedPrefix)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke dokumen ini.');
    }

    const buffer = await this.readStoredFileBuffer(r2Key);
    return {
      buffer,
      fileName: path.basename(r2Key) || 'surat-originalitas.pdf',
    };
  }

  async getSubmissionPaymentProof(submissionId: number): Promise<{
    buffer?: Buffer;
    redirectUrl?: string;
    fileName: string;
    contentType: string;
  }> {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      select: { id: true, paymentProofUrl: true },
    });
    if (!sub || !sub.paymentProofUrl) {
      throw new NotFoundException('Bukti pembayaran belum diunggah.');
    }

    const r2Key = this.extractPaymentProofKey(sub.paymentProofUrl);
    if (!r2Key) {
      return {
        redirectUrl: sub.paymentProofUrl,
        fileName: `bukti-pembayaran-${submissionId}`,
        contentType: 'application/octet-stream',
      };
    }

    const fileName = path.basename(r2Key) || `bukti-pembayaran-${submissionId}`;
    const buffer = await this.readStoredFileBuffer(r2Key);
    return {
      buffer,
      fileName,
      contentType: this.inferDocumentMimeType(fileName),
    };
  }

  async getCreatorPaymentProof(creatorId: number, rawUrl: string): Promise<{
    buffer?: Buffer;
    redirectUrl?: string;
    fileName: string;
    contentType: string;
  }> {
    const r2Key = this.extractPaymentProofKey(rawUrl);
    if (!r2Key) {
      if (/^https?:\/\//i.test(rawUrl || '')) {
        return {
          redirectUrl: rawUrl,
          fileName: 'bukti-pembayaran',
          contentType: 'application/octet-stream',
        };
      }
      throw new BadRequestException('Path bukti pembayaran tidak valid.');
    }

    const expectedPrefix = `uploads/payment-proofs/creator-${creatorId}-`;
    if (!r2Key.startsWith(expectedPrefix)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke dokumen ini.');
    }

    const fileName = path.basename(r2Key) || 'bukti-pembayaran';
    const buffer = await this.readStoredFileBuffer(r2Key);
    return {
      buffer,
      fileName,
      contentType: this.inferDocumentMimeType(fileName),
    };
  }

  async getMyFilms(creatorId: number) {
    return this.prisma.myFilm.findMany({
      where: { creatorId },
      include: {
        submissions: {
          select: { id: true, status: true },
          orderBy: { submittedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createMyFilm(creatorId: number, dto: CreateMyFilmDto) {
    const trimmedDrive = dto.gdriveUrl?.trim() || '';
    if (trimmedDrive) {
      this.validateGdriveUrl(trimmedDrive);
    }
    return this.prisma.myFilm.create({
      data: {
        creatorId,
        title: dto.title.trim(),
        synopsis: dto.synopsis?.trim() || null,
        durationMinutes: dto.durationMinutes ?? null,
        genre: dto.genre?.trim() || null,
        releaseYear: dto.releaseYear ?? null,
        posterUrl: dto.posterUrl?.trim() || null,
        trailerUrl: dto.trailerUrl?.trim() || null,
        gdriveUrl: trimmedDrive,
        originalityDocUrl: dto.originalityDocUrl?.trim() || null,
        ...(dto.crewData !== undefined && { crewData: dto.crewData }),
      },
    });
  }

  async updateMyFilm(creatorId: number, id: number, dto: UpdateMyFilmDto) {
    const film = await this.prisma.myFilm.findUnique({ where: { id } });
    if (!film || film.creatorId !== creatorId) {
      throw new NotFoundException('Film di My Film tidak ditemukan.');
    }

    const approvedSubmission = await this.prisma.filmSubmission.findFirst({
      where: {
        myFilmId: id,
        status: { in: [SubmissionStatus.ACCEPTED, SubmissionStatus.PUBLISHED] },
      },
    });
    if (approvedSubmission) {
      throw new ForbiddenException(
        'Film sudah lolos kurasi dan tidak dapat diedit lagi.',
      );
    }

    if (dto.durationMinutes !== undefined && dto.durationMinutes > 30) {
      throw new BadRequestException('Durasi film kurasi Kontributor maksimal 30 menit.');
    }
    if (dto.gdriveUrl !== undefined && dto.gdriveUrl.trim()) {
      this.validateGdriveUrl(dto.gdriveUrl);
    }

    const updateData = {
      ...(dto.title !== undefined && { title: dto.title.trim() }),
      ...(dto.synopsis !== undefined && { synopsis: dto.synopsis?.trim() || null }),
      ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
      ...(dto.genre !== undefined && { genre: dto.genre?.trim() || null }),
      ...(dto.releaseYear !== undefined && { releaseYear: dto.releaseYear }),
      ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl?.trim() || null }),
      ...(dto.trailerUrl !== undefined && { trailerUrl: dto.trailerUrl?.trim() || null }),
      ...(dto.gdriveUrl !== undefined && { gdriveUrl: dto.gdriveUrl.trim() }),
      ...(dto.originalityDocUrl !== undefined && { originalityDocUrl: dto.originalityDocUrl?.trim() || null }),
      ...(dto.crewData !== undefined && { crewData: dto.crewData }),
    };

    const updated = await this.prisma.myFilm.update({
      where: { id },
      data: updateData,
    });

    // Sinkronkan perubahan ke submission yang masih aktif sebelum lolos kurasi
    await this.prisma.filmSubmission.updateMany({
      where: {
        myFilmId: id,
        status: {
          in: [
            SubmissionStatus.SUBMITTED,
            SubmissionStatus.UNDER_REVIEW,
            SubmissionStatus.REVISION_REQUIRED,
          ],
        },
      },
      data: updateData,
    });

    return updated;
  }

  async deleteMyFilm(creatorId: number, id: number) {
    const film = await this.prisma.myFilm.findUnique({ where: { id } });
    if (!film || film.creatorId !== creatorId) {
      throw new NotFoundException('Film di My Film tidak ditemukan.');
    }
    const lockedSubmission = await this.prisma.filmSubmission.findFirst({
      where: {
        myFilmId: id,
        status: { in: [SubmissionStatus.ACCEPTED, SubmissionStatus.PUBLISHED] },
      },
    });
    if (lockedSubmission) {
      throw new ForbiddenException(
        'Film yang sudah lolos verifikasi/kurasi atau sudah tayang tidak dapat dihapus.',
      );
    }
    await this.prisma.myFilm.delete({ where: { id } });
    return { message: 'Film berhasil dihapus dari My Film.' };
  }

  // ==================== SUBMISSIONS & HISTORY ====================

  async createSubmission(profile: CreatorProfile, dto: CreateSubmissionDto) {
    const totalQuota = profile.submissionQuota + profile.extraSlots;
    const usedQuota = await this.prisma.filmSubmission.count({
      where: {
        creatorId: profile.id,
        status: { not: SubmissionStatus.REJECTED },
      },
    });

    if (usedQuota >= totalQuota) {
      throw new ForbiddenException(
        profile.roleTarget === Role.kontributor
          ? `Kuota submit film (${totalQuota} slot) sudah habis. Silakan tambah slot berbayar.`
          : `Kuota submit film Peserta (${totalQuota} slot) sudah terpakai.`,
      );
    }

    let filmPayload = {
      title: dto.title?.trim() || '',
      synopsis: dto.synopsis?.trim() || null,
      durationMinutes: dto.durationMinutes ?? null,
      genre: dto.genre?.trim() || null,
      releaseYear: dto.releaseYear ?? null,
      posterUrl: dto.posterUrl?.trim() || null,
      trailerUrl: dto.trailerUrl?.trim() || null,
      gdriveUrl: dto.gdriveUrl?.trim() || '',
      originalityDocUrl: dto.originalityDocUrl?.trim() || null,
      paymentProofUrl: dto.paymentProofUrl?.trim() || null,
      crewData: dto.crewData ?? undefined,
    };

    if (dto.myFilmId) {
      const bankFilm = await this.prisma.myFilm.findUnique({ where: { id: dto.myFilmId } });
      if (!bankFilm || bankFilm.creatorId !== profile.id) {
        throw new NotFoundException('Film sumber dari My Film tidak ditemukan.');
      }
      filmPayload = {
        title: dto.title?.trim() || bankFilm.title,
        synopsis: dto.synopsis?.trim() ?? bankFilm.synopsis,
        durationMinutes: dto.durationMinutes ?? bankFilm.durationMinutes,
        genre: dto.genre?.trim() ?? bankFilm.genre,
        releaseYear: dto.releaseYear ?? bankFilm.releaseYear,
        posterUrl: dto.posterUrl?.trim() ?? bankFilm.posterUrl,
        trailerUrl: dto.trailerUrl?.trim() ?? bankFilm.trailerUrl,
        gdriveUrl: dto.gdriveUrl?.trim() || bankFilm.gdriveUrl,
        originalityDocUrl: dto.originalityDocUrl?.trim() ?? bankFilm.originalityDocUrl,
        paymentProofUrl: dto.paymentProofUrl?.trim() || null,
        crewData: dto.crewData ?? bankFilm.crewData ?? undefined,
      };
    }

    if (!filmPayload.title) {
      throw new BadRequestException('Judul film wajib diisi.');
    }
    if (
      profile.roleTarget === Role.kontributor &&
      filmPayload.durationMinutes !== null &&
      filmPayload.durationMinutes > 30
    ) {
      throw new BadRequestException('Durasi film kurasi Kontributor maksimal 30 menit.');
    }
    this.validateGdriveUrl(filmPayload.gdriveUrl);

    const submission = await this.prisma.$transaction(async (tx) => {
      const created = await tx.filmSubmission.create({
        data: {
          creatorId: profile.id,
          myFilmId: dto.myFilmId ?? null,
          ownerRole: profile.roleTarget,
          ...filmPayload,
          status: SubmissionStatus.SUBMITTED,
        },
      });

      await tx.submissionHistory.create({
        data: {
          submissionId: created.id,
          status: SubmissionStatus.SUBMITTED,
          note: 'Film diajukan untuk proses verifikasi/kurasi.',
          actorId: profile.userId,
        },
      });

      return created;
    });

    return {
      message: 'Film berhasil diajukan.',
      submission,
    };
  }

  async getSubmissionHistory(creatorId: number) {
    return this.prisma.filmSubmission.findMany({
      where: { creatorId },
      include: {
        history: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async updateSubmission(
    profile: CreatorProfile,
    submissionId: number,
    dto: UpdateMyFilmDto,
  ) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
    });
    if (!sub || sub.creatorId !== profile.id) {
      throw new NotFoundException('Pengajuan film tidak ditemukan.');
    }
    if (
      sub.status === SubmissionStatus.ACCEPTED ||
      sub.status === SubmissionStatus.PUBLISHED
    ) {
      throw new ForbiddenException(
        'Film sudah lolos kurasi dan tidak dapat diedit lagi.',
      );
    }
    if (sub.status === SubmissionStatus.REJECTED) {
      throw new ForbiddenException(
        'Pengajuan yang sudah ditolak tidak dapat diedit.',
      );
    }

    if (
      profile.roleTarget === Role.kontributor &&
      dto.durationMinutes !== undefined &&
      dto.durationMinutes > 30
    ) {
      throw new BadRequestException(
        'Durasi film kurasi Kontributor maksimal 30 menit.',
      );
    }
    if (dto.gdriveUrl !== undefined && dto.gdriveUrl.trim()) {
      this.validateGdriveUrl(dto.gdriveUrl);
    }

    const updateData = {
      ...(dto.title !== undefined && { title: dto.title.trim() }),
      ...(dto.synopsis !== undefined && { synopsis: dto.synopsis?.trim() || null }),
      ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
      ...(dto.genre !== undefined && { genre: dto.genre?.trim() || null }),
      ...(dto.releaseYear !== undefined && { releaseYear: dto.releaseYear }),
      ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl?.trim() || null }),
      ...(dto.trailerUrl !== undefined && { trailerUrl: dto.trailerUrl?.trim() || null }),
      ...(dto.gdriveUrl !== undefined && { gdriveUrl: dto.gdriveUrl.trim() }),
      ...(dto.originalityDocUrl !== undefined && { originalityDocUrl: dto.originalityDocUrl?.trim() || null }),
      ...(dto.crewData !== undefined && { crewData: dto.crewData }),
    };

    const updated = await this.prisma.filmSubmission.update({
      where: { id: submissionId },
      data: {
        ...updateData,
        ...(dto.paymentProofUrl !== undefined && {
          paymentProofUrl: dto.paymentProofUrl?.trim() || null,
        }),
      },
    });

    if (sub.myFilmId) {
      await this.prisma.myFilm.update({
        where: { id: sub.myFilmId },
        data: updateData,
      }).catch(() => undefined);
    }

    return {
      message: 'Data film berhasil diperbarui.',
      submission: updated,
    };
  }

  async reviseSubmission(profile: CreatorProfile, submissionId: number, dto: UpdateMyFilmDto) {
    if (profile.roleTarget !== Role.kontributor) {
      throw new ForbiddenException('Hanya akun Kontributor yang memiliki alur revisi.');
    }

    const sub = await this.prisma.filmSubmission.findUnique({ where: { id: submissionId } });
    if (!sub || sub.creatorId !== profile.id) {
      throw new NotFoundException('Pengajuan film tidak ditemukan.');
    }
    if (sub.status !== SubmissionStatus.REVISION_REQUIRED) {
      throw new BadRequestException('Hanya film berstatus REVISI yang dapat dikirim ulang.');
    }

    if (dto.durationMinutes !== undefined && dto.durationMinutes > 30) {
      throw new BadRequestException('Durasi film kurasi Kontributor maksimal 30 menit.');
    }
    if (dto.gdriveUrl !== undefined && dto.gdriveUrl.trim()) {
      this.validateGdriveUrl(dto.gdriveUrl);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updateFields = {
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.synopsis !== undefined && { synopsis: dto.synopsis?.trim() || null }),
        ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
        ...(dto.genre !== undefined && { genre: dto.genre?.trim() || null }),
        ...(dto.releaseYear !== undefined && { releaseYear: dto.releaseYear }),
        ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl?.trim() || null }),
        ...(dto.trailerUrl !== undefined && { trailerUrl: dto.trailerUrl?.trim() || null }),
        ...(dto.gdriveUrl !== undefined && { gdriveUrl: dto.gdriveUrl.trim() }),
        ...(dto.originalityDocUrl !== undefined && { originalityDocUrl: dto.originalityDocUrl?.trim() || null }),
        ...(dto.crewData !== undefined && { crewData: dto.crewData }),
      };

      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          ...updateFields,
          ...(dto.paymentProofUrl !== undefined && {
            paymentProofUrl: dto.paymentProofUrl?.trim() || null,
          }),
          status: SubmissionStatus.SUBMITTED,
          revisionNote: null,
        },
      });

      if (sub.myFilmId) {
        await tx.myFilm.update({
          where: { id: sub.myFilmId },
          data: updateFields,
        }).catch(() => undefined);
      }

      await tx.submissionHistory.create({
        data: {
          submissionId: saved.id,
          status: SubmissionStatus.SUBMITTED,
          note: 'Revisi dikirim ulang oleh Kontributor.',
          actorId: profile.userId,
        },
      });

      return saved;
    });

    return {
      message: 'Revisi film berhasil dikirim ulang.',
      submission: updated,
    };
  }

  // ==================== ADMIN: 2-STAGE VERIFICATION & FILM REVIEW ====================

  async adminListRegistrations(
    status?: string,
    portal?: 'kontributor' | 'peserta',
    callerRole?: string,
  ) {
    const effectivePortal =
      callerRole === 'kurator'
        ? 'peserta'
        : callerRole === 'admin'
        ? 'kontributor'
        : portal;

    const roleFilter =
      effectivePortal === 'kontributor'
        ? { roleTarget: Role.kontributor }
        : effectivePortal === 'peserta'
        ? { roleTarget: { in: [Role.peserta_umum, Role.peserta_pelajar] } }
        : {};

    return this.prisma.creatorProfile.findMany({
      where: {
        ...(status ? { onboardingStatus: status as OnboardingStatus } : {}),
        ...roleFilter,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 3 },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async adminGetDocumentUrls(creatorId: number) {
    const profile = await this.prisma.creatorProfile.findUnique({ where: { id: creatorId } });
    if (!profile) {
      throw new NotFoundException('Data pendaftar tidak ditemukan.');
    }

    const ktpUrl = profile.ktpDocKey ? await this.r2.getPresignedReadUrl(profile.ktpDocKey, 300) : null;
    const supportingUrl = profile.supportingDocKey
      ? await this.r2.getPresignedReadUrl(profile.supportingDocKey, 300)
      : null;

    return {
      creatorId: profile.id,
      agreementNumber: profile.agreementNumber,
      agreementHtml: profile.agreementHtml,
      ktpUrl,
      supportingUrl,
      expiresInSeconds: 300,
    };
  }

  async adminVerifyDocs(creatorId: number, adminId: number, dto: VerifyDocsDto) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { id: creatorId },
      include: { user: true },
    });
    if (!profile) {
      throw new NotFoundException('Data pendaftar tidak ditemukan.');
    }

    if (
      profile.onboardingStatus === OnboardingStatus.APPROVED_FOR_PAYMENT ||
      profile.onboardingStatus === OnboardingStatus.PAID_FILLING_FORM ||
      profile.onboardingStatus === OnboardingStatus.PENDING_FINAL_ACC ||
      profile.onboardingStatus === OnboardingStatus.ACTIVE_UNLOCKED
    ) {
      throw new BadRequestException(
        'Verifikasi dokumen sudah disetujui dan tidak dapat diubah lagi.',
      );
    }

    if (dto.approved) {
      const updated = await this.prisma.creatorProfile.update({
        where: { id: creatorId },
        data: {
          onboardingStatus: OnboardingStatus.APPROVED_FOR_PAYMENT,
          verifiedDocsBy: adminId,
          verifiedDocsAt: new Date(),
          rejectionReason: null,
        },
      });

      const amount =
        profile.roleTarget === Role.kontributor
          ? 500000
          : profile.roleTarget === Role.peserta_pelajar
          ? 100000
          : 200000;

      await this.mail.sendCreatorDocsApprovedEmail(
        profile.user.email,
        profile.fullName || profile.user.name,
        amount,
      );

      return { message: 'Dokumen disetujui. User dapat melanjutkan pembayaran.', profile: updated };
    }

    const reason = dto.reason?.trim() || 'Dokumen kelengkapan belum memenuhi syarat.';
    const updated = await this.prisma.creatorProfile.update({
      where: { id: creatorId },
      data: {
        onboardingStatus: OnboardingStatus.REJECTED,
        rejectionReason: reason,
      },
    });

    await this.mail.sendCreatorDocsRejectedEmail(
      profile.user.email,
      profile.fullName || profile.user.name,
      reason,
    );

    return { message: 'Dokumen pendaftar ditolak.', profile: updated };
  }

  async adminFinalApprove(creatorId: number, adminId: number, dto: VerifyDocsDto) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { id: creatorId },
      include: { user: true },
    });
    if (!profile) {
      throw new NotFoundException('Data pendaftar tidak ditemukan.');
    }

    if (!dto.approved) {
      const reason = dto.reason?.trim() || 'Formulir lanjutan perlu diperbaiki.';
      const updated = await this.prisma.creatorProfile.update({
        where: { id: creatorId },
        data: {
          onboardingStatus: OnboardingStatus.PAID_FILLING_FORM,
          rejectionReason: reason,
        },
      });
      return { message: 'Formulir lanjutan dikembalikan ke user untuk diperbaiki.', profile: updated };
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const savedProfile = await tx.creatorProfile.update({
        where: { id: creatorId },
        data: {
          onboardingStatus: OnboardingStatus.ACTIVE_UNLOCKED,
          finalApprovedBy: adminId,
          finalApprovedAt: new Date(),
          rejectionReason: null,
        },
      });

      await tx.user.update({
        where: { id: profile.userId },
        data: { role: profile.roleTarget },
      });

      return savedProfile;
    });

    await this.mail.sendCreatorFinalUnlockedEmail(
      profile.user.email,
      profile.fullName || profile.user.name,
      String(profile.roleTarget),
    );

    return { message: 'Akun resmi diaktifkan (Unlocked).', profile: updated };
  }

  async adminListManualAccessUsers(
    search?: string,
    portal?: 'kontributor' | 'peserta' | 'all',
    callerRole?: string,
  ) {
    const q = (search || '').trim();
    const effectivePortal =
      callerRole === 'kurator'
        ? 'peserta'
        : portal || 'all';

    const allowedRoles =
      effectivePortal === 'kontributor'
        ? [Role.user, Role.guest, Role.kontributor]
        : effectivePortal === 'peserta'
        ? [Role.peserta_umum, Role.peserta_pelajar]
        : [Role.user, Role.guest, Role.kontributor, Role.peserta_umum, Role.peserta_pelajar];

    const roleScope =
      effectivePortal === 'peserta'
        ? {
            OR: [
              { role: { in: [Role.peserta_umum, Role.peserta_pelajar] } },
              {
                creatorProfile: {
                  roleTarget: { in: [Role.peserta_umum, Role.peserta_pelajar] },
                },
              },
            ],
          }
        : { role: { in: allowedRoles } };

    const users = await this.prisma.user.findMany({
      where: {
        AND: [
          roleScope,
          ...(q
            ? [
                {
                  OR: [
                    { name: { contains: q, mode: 'insensitive' as const } },
                    { email: { contains: q, mode: 'insensitive' as const } },
                    { creatorProfile: { fullName: { contains: q, mode: 'insensitive' as const } } },
                    { creatorProfile: { phName: { contains: q, mode: 'insensitive' as const } } },
                    { creatorProfile: { schoolName: { contains: q, mode: 'insensitive' as const } } },
                  ],
                },
              ]
            : []),
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        creatorProfile: {
          select: {
            id: true,
            roleTarget: true,
            fullName: true,
            phone: true,
            phName: true,
            schoolName: true,
            onboardingStatus: true,
            submissionQuota: true,
            extraSlots: true,
            payments: {
              where: { paymentType: 'registration' },
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });

    if (effectivePortal === 'kontributor') {
      return users.filter(
        (u) => !u.creatorProfile || u.creatorProfile.roleTarget === Role.kontributor,
      );
    }
    if (effectivePortal === 'peserta') {
      return users.filter((u) => {
        const target = u.creatorProfile?.roleTarget || u.role;
        return target === Role.peserta_umum || target === Role.peserta_pelajar;
      });
    }
    return users;
  }

  async adminSetManualAccess(
    adminId: number,
    body: {
      userId: number;
      roleTarget?: 'kontributor' | 'peserta_umum' | 'peserta_pelajar';
      action?: 'unlock' | 'lock';
      extraSlots?: number;
    },
    callerRole?: string,
  ) {
    const userId = Number(body.userId);
    if (!userId) {
      throw new BadRequestException('userId wajib diisi.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { creatorProfile: true },
    });
    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    const fallbackRole =
      callerRole === 'kurator'
        ? 'peserta_umum'
        : user.role === 'peserta_pelajar' || user.role === 'peserta_umum' || user.role === 'kontributor'
        ? user.role
        : 'kontributor';

    const targetRoleStr =
      body.roleTarget ||
      (user.creatorProfile?.roleTarget as string) ||
      fallbackRole;

    if (callerRole === 'kurator' && targetRoleStr === 'kontributor') {
      throw new ForbiddenException('Admin Kurator hanya dapat mengelola akses Peserta FFAB.');
    }

    const roleTarget = targetRoleStr as Role;
    const action = body.action === 'lock' ? 'lock' : 'unlock';
    const defaultQuota = roleTarget === Role.kontributor ? 2 : 1;
    const amount =
      roleTarget === Role.kontributor
        ? 500000
        : roleTarget === Role.peserta_pelajar
        ? 100000
        : 200000;

    if (action === 'lock') {
      if (user.creatorProfile) {
        await this.prisma.creatorProfile.update({
          where: { id: user.creatorProfile.id },
          data: { onboardingStatus: OnboardingStatus.APPROVED_FOR_PAYMENT },
        });
      }
      return { message: `Akses ${user.email} dikembalikan ke status terkunci (menunggu pembayaran).` };
    }

    const now = new Date();
    const updatedProfile = await this.prisma.$transaction(async (tx) => {
      const profile = await tx.creatorProfile.upsert({
        where: { userId },
        create: {
          userId,
          roleTarget,
          fullName: user.name,
          phone: '-',
          submissionQuota: defaultQuota,
          extraSlots: Math.max(0, Number(body.extraSlots || 0)),
          onboardingStatus: OnboardingStatus.ACTIVE_UNLOCKED,
          tosAcceptedAt: now,
          verifiedDocsBy: adminId,
          verifiedDocsAt: now,
          finalApprovedBy: adminId,
          finalApprovedAt: now,
        },
        update: {
          roleTarget,
          submissionQuota: defaultQuota,
          ...(body.extraSlots !== undefined && { extraSlots: Math.max(0, Number(body.extraSlots)) }),
          onboardingStatus: OnboardingStatus.ACTIVE_UNLOCKED,
          verifiedDocsBy: user.creatorProfile?.verifiedDocsBy ?? adminId,
          verifiedDocsAt: user.creatorProfile?.verifiedDocsAt ?? now,
          finalApprovedBy: adminId,
          finalApprovedAt: now,
          rejectionReason: null,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { role: roleTarget },
      });

      await tx.registrationPayment.deleteMany({
        where: {
          creatorId: profile.id,
          paymentType: 'registration',
          status: PaymentStatus.pending,
        },
      });

      const existingPaid = await tx.registrationPayment.findFirst({
        where: { creatorId: profile.id, paymentType: 'registration', status: PaymentStatus.paid },
      });
      if (!existingPaid) {
        const invoiceNo = await this.generateNextInvoiceNo(tx, now);
        await tx.registrationPayment.create({
          data: {
            order_id: invoiceNo,
            creatorId: profile.id,
            userId,
            paymentType: 'registration',
            slotsAdded: defaultQuota,
            amount,
            status: PaymentStatus.paid,
            paidAt: now,
          },
        });
      }

      return profile;
    });

    try {
      await this.mail.sendCreatorFinalUnlockedEmail(
        user.email,
        updatedProfile.fullName || user.name,
        String(roleTarget),
      );
    } catch {
      // Ignore email errors during manual backdoor unlock
    }

    return {
      message: `Akses manual (${roleTarget}) berhasil diberikan untuk ${user.email}.`,
      profile: updatedProfile,
    };
  }

  async adminListContributorSubmissions() {
    return this.prisma.filmSubmission.findMany({
      where: { ownerRole: Role.kontributor },
      include: {
        creator: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        history: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async adminReviewSubmission(submissionId: number, adminId: number, dto: ReviewSubmissionDto) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      include: { creator: { include: { user: true } } },
    });
    if (!sub) {
      throw new NotFoundException('Pengajuan film tidak ditemukan.');
    }

    const newStatus =
      dto.action === 'ACCEPT' ? SubmissionStatus.ACCEPTED : SubmissionStatus.REVISION_REQUIRED;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          status: newStatus,
          revisionNote: dto.action === 'REVISION_REQUIRED' ? dto.note || 'Perlu revisi data film.' : null,
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      });

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: newStatus,
          note: dto.note || (newStatus === SubmissionStatus.ACCEPTED ? 'Film disetujui (ACC).' : 'Diminta revisi.'),
          actorId: adminId,
        },
      });

      return saved;
    });

    await this.mail.sendSubmissionStatusEmail(
      sub.creator.user.email,
      sub.creator.fullName || sub.creator.user.name,
      sub.title,
      dto.action === 'ACCEPT' ? 'ACCEPTED' : 'REVISION_REQUIRED',
      dto.note,
    );

    return {
      message:
        newStatus === SubmissionStatus.ACCEPTED
          ? 'Film Kontributor berhasil di-ACC.'
          : 'Film dikembalikan ke Kontributor untuk revisi.',
      submission: updated,
    };
  }

  async adminListPesertaSubmissions() {
    return this.prisma.filmSubmission.findMany({
      where: {
        ownerRole: { in: [Role.peserta_umum, Role.peserta_pelajar] },
        status: { not: SubmissionStatus.REJECTED },
        OR: [{ adminPassed: true }, { curationPassed: true }],
      },
      include: {
        creator: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        history: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async adminPublishSubmissionToCatalog(
    submissionId: number,
    adminId: number,
    dto: PublishSubmissionDto,
  ) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      include: { creator: true },
    });
    if (!sub) {
      throw new NotFoundException('Pengajuan film tidak ditemukan.');
    }
    if (sub.publishedFilmId) {
      throw new BadRequestException('Film ini sudah dipublikasikan ke katalog.');
    }

    const isKontributor = sub.ownerRole === Role.kontributor;
    const canPublish = isKontributor
      ? sub.status === SubmissionStatus.ACCEPTED
      : sub.status !== SubmissionStatus.REJECTED &&
        (sub.status === SubmissionStatus.ACCEPTED || sub.adminPassed);

    if (!canPublish) {
      throw new BadRequestException(
        isKontributor
          ? 'Hanya film berstatus ACCEPTED yang dapat dipublikasikan.'
          : 'Film Peserta harus Lolos Administrasi terlebih dahulu sebelum dapat dipublikasikan.',
      );
    }

    const now = new Date();
    const year = now.getFullYear();
    const sourceType: FilmSourceType = isKontributor
      ? FilmSourceType.contributor
      : FilmSourceType.peserta_ffab;

    // Masa tayang: Kontributor 7 bulan (210 hari, 1 bulan = 30 hari) sejak tayang/diunggah admin; Peserta Jan-Jul (31 Jul)
    const publishedStart = isKontributor
      ? now
      : new Date(Date.UTC(year, 0, 1, 0, 0, 0));
    const publishedEnd = isKontributor
      ? new Date(now.getTime() + 210 * 24 * 60 * 60 * 1000)
      : new Date(Date.UTC(year, 6, 31, 23, 59, 59));

    const result = await this.prisma.$transaction(async (tx) => {
      let categoryConnect: { id: number } | undefined;
      if (!isKontributor) {
        const targetSlug = sub.curationPassed
          ? 'lolos-kurasi'
          : 'dalam-masa-kurasi';
        const targetName = sub.curationPassed
          ? 'Film Lolos Kurasi'
          : 'Film dalam Masa Kurasi';
        let cat = await tx.category.findFirst({
          where: {
            OR: [
              { slug: targetSlug },
              { name: { equals: targetName, mode: 'insensitive' } },
            ],
          },
        });
        if (!cat) {
          cat = await tx.category.create({
            data: { name: targetName, slug: targetSlug },
          });
        }
        categoryConnect = { id: cat.id };
      }

      const crew = (sub.crewData as any) || {};
      const crewDirectors: { name: string; photo_url?: string }[] = Array.isArray(crew.directors)
        ? crew.directors.filter((d: any) => d?.name?.trim())
        : [];
      const crewProducers: { name: string; photo_url?: string }[] = Array.isArray(crew.producers)
        ? crew.producers.filter((p: any) => p?.name?.trim())
        : [];
      const crewActors: { name: string; role?: string; photo_url?: string }[] = Array.isArray(crew.actors)
        ? crew.actors.filter((a: any) => a?.name?.trim())
        : [];
      const genreNames = sub.genre
        ? String(sub.genre)
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean)
        : [];

      const film = await tx.film.create({
        data: {
          title: sub.title,
          description: sub.synopsis,
          director: crewDirectors.map((d) => d.name.trim()).join(', ') || null,
          producer: crewProducers.map((p) => p.name.trim()).join(', ') || null,
          duration: sub.durationMinutes,
          release_year: sub.releaseYear || year,
          poster_url: sub.posterUrl,
          trailer_url: sub.trailerUrl,
          video_id: dto.video_id.trim(),
          coin_price: dto.coin_price ?? 0,
          production_house: sub.creator.phName || sub.creator.fullName || null,
          source_type: sourceType,
          is_published: true,
          published_start: publishedStart,
          published_end: publishedEnd,
          ...(categoryConnect
            ? { categories: { connect: [categoryConnect] } }
            : {}),
          ...(genreNames.length > 0
            ? {
                genres: {
                  connectOrCreate: genreNames.map((name) => {
                    const slug =
                      name
                        .toLowerCase()
                        .replace(/\s+/g, '-')
                        .replace(/[^\w\-]+/g, '')
                        .replace(/\-\-+/g, '-') || 'genre';
                    return { where: { name }, create: { name, slug } };
                  }),
                },
              }
            : {}),
          ...(crewDirectors.length > 0
            ? {
                directors: {
                  create: crewDirectors.map((d) => ({
                    name: d.name.trim(),
                    photo_url: d.photo_url || null,
                  })),
                },
              }
            : {}),
          ...(crewProducers.length > 0
            ? {
                producers: {
                  create: crewProducers.map((p) => ({
                    name: p.name.trim(),
                    photo_url: p.photo_url || null,
                  })),
                },
              }
            : {}),
          ...(crewActors.length > 0
            ? {
                actors: {
                  create: crewActors.map((a) => ({
                    name: a.name.trim(),
                    photo_url: a.photo_url || null,
                  })),
                },
              }
            : {}),
        },
      });

      const updatedSub = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          status: SubmissionStatus.PUBLISHED,
          publishedFilmId: film.id,
        },
      });

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: SubmissionStatus.PUBLISHED,
          note: isKontributor
            ? `Film resmi tayang di katalog Sinea (ID Film: ${film.id}).`
            : sub.curationPassed
            ? `Film tayang di katalog Sinea pada section Film Lolos Kurasi (ID Film: ${film.id}).`
            : `Film lolos administrasi & diupload oleh Admin ke section Film dalam Masa Kurasi (ID Film: ${film.id}).`,
          actorId: adminId,
        },
      });

      return { film, submission: updatedSub };
    });

    return {
      message: 'Film berhasil dipublikasikan ke katalog utama Sinea.',
      ...result,
    };
  }

  private slugifyName(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/(^-+|-+$)/g, '');
  }

  async getPublicContributors(options?: { random?: boolean; limit?: number }) {
    const now = new Date();
    const [films, submissions, activeProfiles] = await Promise.all([
      this.prisma.film.findMany({
        where: {
          is_published: true,
          is_deleted: false,
          AND: [
            { OR: [{ scheduled_at: null }, { scheduled_at: { lte: now } }] },
            { OR: [{ published_start: null }, { published_start: { lte: now } }] },
            { OR: [{ published_end: null }, { published_end: { gte: now } }] },
          ],
        },
        include: {
          genres: true,
          production_houses: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.filmSubmission.findMany({
        where: {
          ownerRole: Role.kontributor,
          publishedFilmId: { not: null },
        },
        include: {
          creator: {
            select: { phName: true, fullName: true },
          },
        },
      }),
      this.prisma.creatorProfile.findMany({
        where: {
          roleTarget: Role.kontributor,
          onboardingStatus: OnboardingStatus.ACTIVE_UNLOCKED,
          phName: { not: null },
        },
        select: { phName: true },
      }),
    ]);

    const submissionByFilmId = new Map<number, { phName?: string | null; fullName?: string | null }>();
    for (const sub of submissions) {
      if (sub.publishedFilmId) {
        submissionByFilmId.set(sub.publishedFilmId, sub.creator);
      }
    }

    const contributorMap = new Map<
      string,
      { id: string; name: string; logoUrl?: string; films: any[]; filmIds: Set<number> }
    >();

    const ensureBucket = (rawName: string, logoUrl?: string | null) => {
      const cleanName = rawName.trim();
      if (!cleanName || cleanName === '-') return null;
      const slug = this.slugifyName(cleanName);
      if (!slug) return null;

      let bucket = contributorMap.get(slug);
      if (!bucket) {
        bucket = {
          id: slug,
          name: cleanName,
          logoUrl: logoUrl && logoUrl.trim() ? logoUrl.trim() : undefined,
          films: [],
          filmIds: new Set<number>(),
        };
        contributorMap.set(slug, bucket);
      } else if (!bucket.logoUrl && logoUrl && logoUrl.trim()) {
        bucket.logoUrl = logoUrl.trim();
      }
      return bucket;
    };

    for (const cp of activeProfiles) {
      if (cp.phName) {
        ensureBucket(cp.phName);
      }
    }

    for (const film of films) {
      const phEntries: Array<{ name: string; logo?: string | null }> = [];
      if (film.production_houses && film.production_houses.length > 0) {
        for (const ph of film.production_houses) {
          if (ph.name?.trim()) {
            phEntries.push({
              name: ph.name,
              logo: ph.logo_url || film.production_house_logo,
            });
          }
        }
      } else if (film.production_house?.trim()) {
        phEntries.push({
          name: film.production_house,
          logo: film.production_house_logo,
        });
      } else {
        const linked = submissionByFilmId.get(film.id);
        const fallbackName = linked?.phName || linked?.fullName;
        if (fallbackName?.trim()) {
          phEntries.push({
            name: fallbackName,
            logo: film.production_house_logo,
          });
        }
      }

      for (const entry of phEntries) {
        const bucket = ensureBucket(entry.name, entry.logo);
        if (!bucket || bucket.filmIds.has(film.id)) continue;
        bucket.filmIds.add(film.id);
        bucket.films.push({
          id: film.id,
          title: film.title,
          genre: film.genres?.[0]?.name || 'Other',
          rating: '4.8',
          quality: '4K UHD',
          year: film.release_year || undefined,
          thumbnail: film.poster_url || '',
          backdrop: film.poster_url || '',
          description: film.description || '',
          trailerUrl: film.trailer_url || '',
          productionHouse: bucket.name,
          productionHouseLogo: bucket.logoUrl || '',
          publishedStart: film.published_start ? film.published_start.toISOString() : undefined,
        });
      }
    }

    let list = Array.from(contributorMap.values()).map(({ filmIds: _filmIds, ...rest }) => rest);

    if (options?.random) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } else {
      list.sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }));
    }

    if (options?.limit && options.limit > 0) {
      list = list.slice(0, options.limit);
    }

    return list;
  }

  async getPublicContributorById(identifier: string) {
    const target = this.slugifyName(decodeURIComponent(identifier || ''));
    if (!target) return null;
    const all = await this.getPublicContributors();
    return all.find((item) => item.id === target) || null;
  }
}

