import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
    private readonly mail: MailService,
  ) {}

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

  // ==================== MY FILM CRUD ====================

  async uploadCreatorPoster(creatorId: number, file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File poster wajib dipilih.');
    }
    const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.mimetype)) {
      throw new BadRequestException('Poster harus berformat JPG, PNG, atau WebP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Ukuran file poster maksimal 5 MB.');
    }

    const ext =
      file.mimetype === 'image/png'
        ? 'png'
        : file.mimetype === 'image/webp'
        ? 'webp'
        : 'jpg';
    const fileName = `creator-${creatorId}-${Date.now()}.${ext}`;
    const posterUrl = await this.r2.uploadToStorage(
      'uploads/posters',
      fileName,
      file.buffer,
      file.mimetype,
    );

    return {
      message: 'Poster berhasil diunggah ke R2.',
      posterUrl,
    };
  }

  async getMyFilms(creatorId: number) {
    return this.prisma.myFilm.findMany({
      where: { creatorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createMyFilm(creatorId: number, dto: CreateMyFilmDto) {
    this.validateGdriveUrl(dto.gdriveUrl);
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
        gdriveUrl: dto.gdriveUrl.trim(),
      },
    });
  }

  async updateMyFilm(creatorId: number, id: number, dto: UpdateMyFilmDto) {
    const film = await this.prisma.myFilm.findUnique({ where: { id } });
    if (!film || film.creatorId !== creatorId) {
      throw new NotFoundException('Film di My Film tidak ditemukan.');
    }
    if (dto.durationMinutes !== undefined && dto.durationMinutes > 30) {
      throw new BadRequestException('Durasi film kurasi Kontributor maksimal 30 menit.');
    }
    if (dto.gdriveUrl !== undefined) {
      this.validateGdriveUrl(dto.gdriveUrl);
    }

    return this.prisma.myFilm.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.synopsis !== undefined && { synopsis: dto.synopsis?.trim() || null }),
        ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
        ...(dto.genre !== undefined && { genre: dto.genre?.trim() || null }),
        ...(dto.releaseYear !== undefined && { releaseYear: dto.releaseYear }),
        ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl?.trim() || null }),
        ...(dto.trailerUrl !== undefined && { trailerUrl: dto.trailerUrl?.trim() || null }),
        ...(dto.gdriveUrl !== undefined && { gdriveUrl: dto.gdriveUrl.trim() }),
      },
    });
  }

  async deleteMyFilm(creatorId: number, id: number) {
    const film = await this.prisma.myFilm.findUnique({ where: { id } });
    if (!film || film.creatorId !== creatorId) {
      throw new NotFoundException('Film di My Film tidak ditemukan.');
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
    if (dto.gdriveUrl !== undefined) {
      this.validateGdriveUrl(dto.gdriveUrl);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          ...(dto.title !== undefined && { title: dto.title.trim() }),
          ...(dto.synopsis !== undefined && { synopsis: dto.synopsis?.trim() || null }),
          ...(dto.durationMinutes !== undefined && { durationMinutes: dto.durationMinutes }),
          ...(dto.genre !== undefined && { genre: dto.genre?.trim() || null }),
          ...(dto.releaseYear !== undefined && { releaseYear: dto.releaseYear }),
          ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl?.trim() || null }),
          ...(dto.trailerUrl !== undefined && { trailerUrl: dto.trailerUrl?.trim() || null }),
          ...(dto.gdriveUrl !== undefined && { gdriveUrl: dto.gdriveUrl.trim() }),
          status: SubmissionStatus.SUBMITTED,
          revisionNote: null,
        },
      });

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
    portal?: 'kontributor' | 'peserta',
    callerRole?: string,
  ) {
    const q = (search || '').trim();
    const effectivePortal =
      callerRole === 'kurator'
        ? 'peserta'
        : callerRole === 'admin'
        ? 'kontributor'
        : portal;

    const allowedRoles =
      effectivePortal === 'kontributor'
        ? [Role.user, Role.kontributor]
        : effectivePortal === 'peserta'
        ? [Role.user, Role.peserta_umum, Role.peserta_pelajar]
        : [Role.user, Role.kontributor, Role.peserta_umum, Role.peserta_pelajar];

    const users = await this.prisma.user.findMany({
      where: {
        role: { in: allowedRoles },
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
                { creatorProfile: { fullName: { contains: q, mode: 'insensitive' } } },
              ],
            }
          : {}),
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
      take: 100,
    });

    if (effectivePortal === 'kontributor') {
      return users.filter(
        (u) => !u.creatorProfile || u.creatorProfile.roleTarget === Role.kontributor,
      );
    }
    if (effectivePortal === 'peserta') {
      return users.filter(
        (u) =>
          !u.creatorProfile ||
          u.creatorProfile.roleTarget === Role.peserta_umum ||
          u.creatorProfile.roleTarget === Role.peserta_pelajar,
      );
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
        : callerRole === 'admin'
        ? 'kontributor'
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
    if (callerRole === 'admin' && targetRoleStr !== 'kontributor') {
      throw new ForbiddenException('Admin Sinea hanya dapat mengelola akses Kontributor.');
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

      const existingPaid = await tx.registrationPayment.findFirst({
        where: { creatorId: profile.id, paymentType: 'registration', status: PaymentStatus.paid },
      });
      if (!existingPaid) {
        await tx.registrationPayment.create({
          data: {
            order_id: `MANUAL-${Date.now()}-U${userId}`,
            creatorId: profile.id,
            userId,
            paymentType: 'registration',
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
    if (sub.status !== SubmissionStatus.ACCEPTED) {
      throw new BadRequestException('Hanya film berstatus ACCEPTED yang dapat dipublikasikan.');
    }

    const now = new Date();
    const year = now.getFullYear();
    const isKontributor = sub.ownerRole === Role.kontributor;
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
      const film = await tx.film.create({
        data: {
          title: sub.title,
          description: sub.synopsis,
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
          note: `Film resmi tayang di katalog Sinea (ID Film: ${film.id}).`,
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
}

