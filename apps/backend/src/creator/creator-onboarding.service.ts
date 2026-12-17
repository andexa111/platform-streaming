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
        <p><strong>PIHAK PERTAMA:</strong> <strong>PT Gama Serta Terang</strong> (Pengelola Platform Streaming <strong>SINEA.ID</strong>), berkedudukan di JALAN KELAPA SAWIT V/6, PERUM MEGAWON RT. 002 RW. 004, MEGAWON, JATI, KAB. KUDUS, JAWA TENGAH.</p>
        <p><strong>PIHAK KEDUA:</strong> <strong>${partyName}</strong> (${profile.user.email}${profile.phone ? ` / ${profile.phone}` : ''}${profile.schoolName ? ` / ${profile.schoolName}` : profile.phName ? ` / ${profile.phName}` : ''}), bertindak sebagai <strong>${roleLabel}</strong>.</p>
        <ol>
          <li>Pihak Kedua menjamin bahwa seluruh dokumen verifikasi (KTP / Surat Keterangan Kepala Sekolah) dan karya film yang diajukan adalah asli serta tidak melanggar hak cipta pihak mana pun.</li>
          <li>Pihak Kedua telah membaca dan menyetujui Terms &amp; Conditions, Privacy Policy, serta Juknis dan Terms of Reference (ToR) festival yang berlaku.</li>
          <li>Pihak Kedua menyetujui masa penayangan karya di platform Sinea.id sesuai ketentuan peran (Januari–September untuk Kontributor; Januari–Juli untuk Peserta Festival).</li>
        </ol>
        <p style="margin-top: 28px;">Surat pernyataan ini diterbitkan secara elektronik dan sah setelah disetujui oleh Pihak Kedua.</p>
        <div style="display: flex; justify-content: space-between; margin-top: 40px;">
          <div>
            <p><strong>PIHAK PERTAMA</strong></p>
            <p style="margin-top: 40px;"><strong>PT Gama Serta Terang</strong><br /><span style="font-size: 12px;">Manajemen Sinea.id</span></p>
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

  async getInvoice(userId: number) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
      include: {
        user: true,
        payments: {
          where: { paymentType: 'registration' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Data pendaftaran belum tersedia.');
    }

    const latestPayment = profile.payments[0] || null;
    const baseAmount =
      profile.roleTarget === Role.kontributor
        ? 300000
        : profile.roleTarget === Role.peserta_pelajar
        ? 100000
        : 200000;
    const amount = latestPayment?.amount ?? baseAmount;
    const packageName =
      profile.roleTarget === Role.kontributor
        ? 'Paket Pendaftaran Kontributor Sinea.id (Kuota 2 Slot Film)'
        : profile.roleTarget === Role.peserta_pelajar
        ? 'Paket Pendaftaran Peserta Pelajar Festival Film FFAB (Kuota 1 Slot Film)'
        : 'Paket Pendaftaran Peserta Umum Festival Film FFAB (Kuota 1 Slot Film)';

    const isPaid =
      latestPayment?.status === 'paid' ||
      profile.onboardingStatus === OnboardingStatus.ACTIVE_UNLOCKED ||
      profile.onboardingStatus === OnboardingStatus.PAID_FILLING_FORM ||
      profile.onboardingStatus === OnboardingStatus.PENDING_FINAL_ACC;

    const statusLabel = isPaid ? 'PAID (LUNAS)' : 'UNPAID (MENUNGGU PEMBAYARAN)';
    const issuedDate = (latestPayment?.createdAt || profile.createdAt || new Date()).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const paidDate = latestPayment?.paidAt
      ? latestPayment.paidAt.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : isPaid
      ? issuedDate
      : null;

    const invoiceNumber =
      latestPayment?.order_id ||
      `INV-SINEA-${new Date().getFullYear()}-${String(profile.id).padStart(4, '0')}`;
    const customerName = profile.fullName || profile.user.name;
    const formattedAmount = `Rp ${amount.toLocaleString('id-ID')}`;

    const issuer = {
      companyName: 'PT Gama Serta Terang',
      brandName: 'SINEA.ID',
      address:
        'JALAN KELAPA SAWIT V/6, PERUM MEGAWON RT. 002 RW. 004, MEGAWON, JATI, KAB. KUDUS, JAWA TENGAH',
    };

    const invoiceHtml = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 760px; margin: 0 auto; padding: 32px; color: #111827; border: 1px solid #e5e7eb; border-radius: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 20px; margin-bottom: 24px;">
          <div>
            <h1 style="margin: 0; font-size: 24px; letter-spacing: 0.05em;">INVOICE</h1>
            <p style="margin: 4px 0 0; font-size: 13px; color: #4b5563;">Nomor: <strong>${invoiceNumber}</strong></p>
            <p style="margin: 2px 0 0; font-size: 12px; color: #6b7280;">Tanggal Terbit: ${issuedDate}</p>
            ${paidDate ? `<p style="margin: 2px 0 0; font-size: 12px; color: #059669;">Tanggal Lunas: <strong>${paidDate}</strong></p>` : ''}
          </div>
          <div style="text-align: right;">
            <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; font-size: 12px; font-weight: bold; background: ${isPaid ? '#d1fae5' : '#fef3c7'}; color: ${isPaid ? '#065f46' : '#92400e'};">
              ${statusLabel}
            </span>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; gap: 24px; margin-bottom: 28px; font-size: 13px; line-height: 1.6;">
          <div style="flex: 1;">
            <p style="margin: 0 0 4px; font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: bold;">Diterbitkan Oleh (Pihak Pertama)</p>
            <p style="margin: 0; font-weight: bold; font-size: 14px;">${issuer.companyName}</p>
            <p style="margin: 2px 0 0; color: #374151;">Platform Streaming ${issuer.brandName}</p>
            <p style="margin: 4px 0 0; color: #4b5563; font-size: 12px;">${issuer.address}</p>
          </div>
          <div style="flex: 1;">
            <p style="margin: 0 0 4px; font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: bold;">Ditagihkan Kepada (Pihak Kedua)</p>
            <p style="margin: 0; font-weight: bold; font-size: 14px;">${customerName}</p>
            <p style="margin: 2px 0 0; color: #374151;">${profile.user.email}</p>
            <p style="margin: 2px 0 0; color: #4b5563;">${profile.phone}</p>
            ${profile.schoolName ? `<p style="margin: 2px 0 0; color: #4b5563;">Instansi/Sekolah: ${profile.schoolName}</p>` : ''}
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
          <thead>
            <tr style="background: #f3f4f6; text-align: left;">
              <th style="padding: 12px; border-bottom: 1px solid #d1d5db;">Deskripsi Paket</th>
              <th style="padding: 12px; border-bottom: 1px solid #d1d5db; text-align: center;">Qty</th>
              <th style="padding: 12px; border-bottom: 1px solid #d1d5db; text-align: right;">Harga</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb;">
                <strong>${packageName}</strong>
              </td>
              <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">1</td>
              <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">${formattedAmount}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 14px 12px; text-align: right; font-weight: bold; font-size: 14px;">TOTAL</td>
              <td style="padding: 14px 12px; text-align: right; font-weight: bold; font-size: 16px;">${formattedAmount}</td>
            </tr>
          </tfoot>
        </table>

        <p style="margin: 24px 0 0; font-size: 12px; color: #6b7280; text-align: center;">
          Invoice ini diterbitkan secara otomatis oleh sistem SINEA.ID (${issuer.companyName}) dan sah tanpa tanda tangan basah.
        </p>
      </div>
    `.trim();

    return {
      invoiceNumber,
      status: isPaid ? 'paid' : 'pending',
      statusLabel,
      issuedDate,
      paidDate,
      issuer,
      customer: {
        name: customerName,
        email: profile.user.email,
        phone: profile.phone,
        schoolName: profile.schoolName,
      },
      packageName,
      amount,
      formattedAmount,
      invoiceHtml,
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
    const primaryFile = ktpFile || supportingFile;
    if (!primaryFile) {
      const docLabel =
        profile.roleTarget === Role.peserta_pelajar
          ? 'Surat Keterangan Kepala Sekolah'
          : 'Dokumen KTP';
      throw new BadRequestException(`${docLabel} wajib diunggah.`);
    }

    if (ktpFile) {
      this.validateUploadedDoc(ktpFile, 'Dokumen Verifikasi');
    }
    if (supportingFile) {
      this.validateUploadedDoc(supportingFile, 'Dokumen Pendukung');
    }

    let ktpKey = profile.ktpDocKey;
    if (ktpFile) {
      const watermarkedKtp = await this.r2.watermarkKtpBuffer(ktpFile.buffer, ktpFile.mimetype);
      const ktpExt = ktpFile.mimetype.startsWith('image/') ? 'jpg' : 'pdf';
      ktpKey = `private-docs/ktp/user-${userId}-${Date.now()}.${ktpExt}`;
      await this.r2.uploadPrivateBuffer(
        ktpKey,
        watermarkedKtp,
        ktpExt === 'jpg' ? 'image/jpeg' : ktpFile.mimetype,
      );
    }

    let supportingKey = profile.supportingDocKey;
    if (supportingFile) {
      const watermarkedSup = await this.r2.watermarkKtpBuffer(
        supportingFile.buffer,
        supportingFile.mimetype,
      );
      const ext = supportingFile.mimetype.startsWith('image/') ? 'jpg' : 'pdf';
      supportingKey = `private-docs/supporting/user-${userId}-${Date.now()}.${ext}`;
      await this.r2.uploadPrivateBuffer(
        supportingKey,
        watermarkedSup,
        ext === 'jpg' ? 'image/jpeg' : supportingFile.mimetype,
      );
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

