import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OnboardingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';
import { MailService } from '../mail/mail.service';
import { OnboardingProfileDto } from './dto/creator.dto';

const ALLOWED_DOC_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

@Injectable()
export class CreatorOnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2: R2Service,
    private readonly mail: MailService,
  ) {}

  async getStatus(userId: number) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!profile) {
      return {
        started: false,
        onboardingStatus: null,
      };
    }

    return {
      started: true,
      id: profile.id,
      roleTarget: profile.roleTarget,
      fullName: profile.fullName,
      phone: profile.phone,
      phName: profile.phName,
      schoolName: profile.schoolName,
      tosAcceptedAt: profile.tosAcceptedAt,
      agreementNumber: profile.agreementNumber,
      onboardingStatus: profile.onboardingStatus,
      rejectionReason: profile.rejectionReason,
      hasKtpDoc: !!profile.ktpDocKey,
      hasSupportingDoc: !!profile.supportingDocKey,
      submissionQuota: profile.submissionQuota,
      extraSlots: profile.extraSlots,
      recentPayments: profile.payments,
    };
  }

  async saveProfile(userId: number, dto: OnboardingProfileDto) {
    if (dto.roleTarget === 'peserta_pelajar' && !dto.schoolName?.trim()) {
      throw new BadRequestException('Nama sekolah/kampus wajib diisi untuk Peserta Pelajar.');
    }

    const defaultQuota = dto.roleTarget === 'kontributor' ? 2 : 1;

    const existing = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    if (existing && existing.onboardingStatus === OnboardingStatus.ACTIVE_UNLOCKED) {
      throw new BadRequestException('Akun Anda sudah aktif dan terverifikasi penuh.');
    }

    const profile = await this.prisma.creatorProfile.upsert({
      where: { userId },
      create: {
        userId,
        roleTarget: dto.roleTarget as Role,
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        phName: dto.phName?.trim() || null,
        schoolName: dto.schoolName?.trim() || null,
        submissionQuota: defaultQuota,
        onboardingStatus: OnboardingStatus.STEP_AGREEMENT,
      },
      update: {
        roleTarget: dto.roleTarget as Role,
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        phName: dto.phName?.trim() || null,
        schoolName: dto.schoolName?.trim() || null,
        submissionQuota: defaultQuota,
        onboardingStatus: OnboardingStatus.STEP_AGREEMENT,
        rejectionReason: null,
      },
    });

    return {
      message: 'Data diri tersimpan. Silakan baca Terms & Conditions untuk menerbitkan Surat Pernyataan.',
      onboardingStatus: profile.onboardingStatus,
    };
  }

  async acceptTosAndGenerateAgreement(userId: number, agreed: boolean) {
    if (!agreed) {
      throw new BadRequestException('Anda wajib menyetujui Terms & Conditions.');
    }

    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Silakan isi data diri terlebih dahulu.');
    }

    const now = new Date();
    const dateFormatted = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const agreementNumber =
      profile.agreementNumber || `SP-SINEA-${now.getFullYear()}-${String(profile.id).padStart(4, '0')}`;
    const partyName = profile.fullName || profile.user.name;
    const roleLabel =
      profile.roleTarget === 'kontributor'
        ? 'Kontributor (Investor Film Sinea)'
        : profile.roleTarget === 'peserta_pelajar'
        ? 'Peserta Pelajar Festival Film (FFAB)'
        : 'Peserta Umum Festival Film (FFAB)';

    const agreementHtml = `
      <div style="font-family: 'Times New Roman', serif; max-width: 720px; margin: 0 auto; padding: 32px; line-height: 1.65; color: #111;">
        <h2 style="text-align: center; text-transform: uppercase; margin-bottom: 4px;">SURAT PERNYATAAN &amp; PERSETUJUAN</h2>
        <p style="text-align: center; font-size: 13px; margin-top: 0;">Nomor: <strong>${agreementNumber}</strong></p>
        <hr style="margin: 20px 0;" />
        <p>Pada hari ini, tanggal <strong>${dateFormatted}</strong>, kedua belah pihak sepakat mengikatkan diri dalam perjanjian berikut:</p>
        <p><strong>PIHAK PERTAMA:</strong> Manajemen Platform Streaming <strong>SINEA.ID</strong> (diwakili oleh Admin Sinea).</p>
        <p><strong>PIHAK KEDUA:</strong> <strong>${partyName}</strong> (${profile.user.email}${profile.phName ? ` / ${profile.phName}` : ''}), bertindak sebagai <strong>${roleLabel}</strong>.</p>
        <ol>
          <li>Pihak Kedua menjamin bahwa seluruh dokumen identitas (KTP/Kartu Pelajar) dan karya film yang diajukan adalah asli serta tidak melanggar hak cipta pihak mana pun.</li>
          <li>Pihak Kedua menyetujui masa penayangan karya di platform Sinea sesuai ketentuan peran (Januari–September untuk Kontributor; Januari–Juli untuk Peserta).</li>
          <li>Pihak Kedua tunduk pada proses verifikasi administrasi, kurasi, dan kebijakan Terms &amp; Conditions yang berlaku di Sinea.id.</li>
        </ol>
        <p style="margin-top: 28px;">Surat pernyataan ini diterbitkan secara elektronik dan sah setelah disetujui oleh Pihak Kedua.</p>
        <div style="display: flex; justify-content: space-between; margin-top: 40px;">
          <div>
            <p><strong>PIHAK PERTAMA</strong></p>
            <p style="margin-top: 40px;"><em>Admin Sinea.id</em></p>
          </div>
          <div>
            <p><strong>PIHAK KEDUA</strong></p>
            <p style="margin-top: 40px;"><strong>${partyName}</strong></p>
          </div>
        </div>
      </div>
    `.trim();

    await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        tosAcceptedAt: now,
        agreementNumber,
        agreementHtml,
      },
    });

    return {
      message: 'Surat Pernyataan berhasil diterbitkan.',
      agreementNumber,
      agreementHtml,
      tosAcceptedAt: now,
    };
  }

  async getAgreement(userId: number) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    if (!profile || !profile.agreementHtml) {
      throw new NotFoundException('Surat pernyataan belum diterbitkan. Setujui Terms & Conditions terlebih dahulu.');
    }

    return {
      agreementNumber: profile.agreementNumber,
      agreementHtml: profile.agreementHtml,
      tosAcceptedAt: profile.tosAcceptedAt,
    };
  }

  async uploadDocuments(
    userId: number,
    ktpFile?: Express.Multer.File,
    supportingFile?: Express.Multer.File,
  ) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profil pra-daftar tidak ditemukan.');
    }
    if (!profile.tosAcceptedAt) {
      throw new BadRequestException('Silakan setujui Terms & Conditions terlebih dahulu.');
    }
    if (!ktpFile) {
      throw new BadRequestException('Foto KTP wajib diunggah.');
    }

    this.validateUploadedDoc(ktpFile, 'KTP');
    if (supportingFile) {
      this.validateUploadedDoc(supportingFile, 'Dokumen Pendukung');
    }

    const watermarkedKtp = await this.r2.watermarkKtpBuffer(ktpFile.buffer, ktpFile.mimetype);
    const ktpExt = ktpFile.mimetype.startsWith('image/') ? 'jpg' : 'pdf';
    const ktpKey = `private-docs/ktp/user-${userId}-${Date.now()}.${ktpExt}`;
    await this.r2.uploadPrivateBuffer(
      ktpKey,
      watermarkedKtp,
      ktpExt === 'jpg' ? 'image/jpeg' : ktpFile.mimetype,
    );

    let supportingKey = profile.supportingDocKey;
    if (supportingFile) {
      const ext = supportingFile.originalname.split('.').pop() || 'bin';
      supportingKey = `private-docs/supporting/user-${userId}-${Date.now()}.${ext}`;
      await this.r2.uploadPrivateBuffer(supportingKey, supportingFile.buffer, supportingFile.mimetype);
    }

    await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        ktpDocKey: ktpKey,
        supportingDocKey: supportingKey,
        onboardingStatus: OnboardingStatus.PENDING_DOCS,
        rejectionReason: null,
      },
    });

    return {
      message: 'Dokumen berhasil diunggah secara aman. Menunggu verifikasi tahap 1 oleh Admin.',
      onboardingStatus: OnboardingStatus.PENDING_DOCS,
    };
  }

  async submitFinalForm(userId: number, extraFormData: Record<string, any>) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profil tidak ditemukan.');
    }
    if (profile.onboardingStatus !== OnboardingStatus.PAID_FILLING_FORM) {
      throw new BadRequestException('Formulir lanjutan hanya dapat diisi setelah pembayaran berhasil.');
    }

    await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        extraFormData,
        onboardingStatus: OnboardingStatus.PENDING_FINAL_ACC,
      },
    });

    return {
      message: 'Formulir lanjutan tersimpan. Menunggu persetujuan akhir (Final ACC) dari Admin.',
      onboardingStatus: OnboardingStatus.PENDING_FINAL_ACC,
    };
  }

  private validateUploadedDoc(file: Express.Multer.File, label: string) {
    if (!ALLOWED_DOC_MIMES.has(file.mimetype)) {
      throw new BadRequestException(`${label} harus berformat JPG, PNG, WebP, atau PDF.`);
    }
    if (file.size > MAX_DOC_BYTES) {
      throw new BadRequestException(`Ukuran ${label} maksimal 5 MB.`);
    }
  }
}

