import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OnboardingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { R2Service } from '../r2/r2.service';
import { MailService } from '../mail/mail.service';
import { OnboardingProfileDto } from './dto/creator.dto';

const ALLOWED_DOC_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_DOC_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf']);
const MAX_DOC_BYTES = 20 * 1024 * 1024; // 20 MB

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

    const existingUser = await this.prisma.user.findUnique({ where: { id: userId } });
    const existing = await this.prisma.creatorProfile.findUnique({
      where: { userId },
    });

    const lockedRole = existing?.roleTarget || existingUser?.role;
    if (lockedRole === Role.kontributor && dto.roleTarget !== 'kontributor') {
      throw new ForbiddenException(
        'Akun Anda telah terdaftar sebagai Kontributor. Silakan gunakan akun lain untuk mendaftar sebagai Peserta.',
      );
    }
    if (
      (lockedRole === Role.peserta_umum || lockedRole === Role.peserta_pelajar) &&
      dto.roleTarget === 'kontributor'
    ) {
      throw new ForbiddenException(
        'Akun Anda telah terdaftar sebagai Peserta. Silakan gunakan akun lain untuk mendaftar sebagai Kontributor.',
      );
    }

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
        <p><strong>PIHAK PERTAMA:</strong> <strong>PT. GARAM SERTA TERANG</strong> (Pengelola Platform Streaming <strong>SINEA.ID</strong>), berkedudukan di JALAN KELAPA SAWIT V/6, PERUM MEGAWON RT. 002 RW. 004, MEGAWON, JATI, KAB. KUDUS, JAWA TENGAH.</p>
        <p><strong>PIHAK KEDUA:</strong> <strong>${partyName}</strong> (${profile.user.email}${profile.phone ? ` / ${profile.phone}` : ''}${profile.schoolName ? ` / ${profile.schoolName}` : profile.phName ? ` / ${profile.phName}` : ''}), bertindak sebagai <strong>${roleLabel}</strong>.</p>
        <ol>
          <li>Pihak Kedua menjamin bahwa seluruh dokumen verifikasi (KTP / Surat Keterangan Kepala Sekolah) dan karya film yang diajukan adalah asli serta tidak melanggar hak cipta pihak mana pun.</li>
          <li>Pihak Kedua telah membaca dan menyetujui Terms &amp; Conditions, Privacy Policy, serta Juknis dan Terms of Reference (ToR) festival yang berlaku.</li>
          <li>Pihak Kedua menyetujui masa penayangan karya di platform Sinea.id sesuai ketentuan peran (7 bulan / 210 hari sejak film ditayangkan oleh admin untuk Kontributor; Januari–Juli untuk Peserta Festival).</li>
        </ol>
        <p style="margin-top: 28px;">Surat pernyataan ini diterbitkan secara elektronik dan sah setelah disetujui oleh Pihak Kedua.</p>
        <div style="display: flex; justify-content: space-between; margin-top: 40px;">
          <div>
            <p><strong>PIHAK PERTAMA</strong></p>
            <p style="margin-top: 40px;"><strong>PT. GARAM SERTA TERANG</strong><br /><span style="font-size: 12px;">Manajemen Sinea.id</span></p>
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
        ? 500000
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
      companyName: 'PT. GARAM SERTA TERANG',
      brandName: 'SINEA.ID',
      address:
        'JALAN KELAPA SAWIT V/6, PERUM MEGAWON RT. 002 RW. 004, MEGAWON, JATI, KAB. KUDUS, JAWA TENGAH',
    };

    const invoiceHtml = `
      <div style="font-family: 'Segoe UI', Arial, Helvetica, sans-serif; max-width: 780px; margin: 0 auto; background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0b1c30 0%, #024d94 100%); color: #ffffff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div style="font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #93c5fd; font-weight: 700;">Official Payment Receipt &amp; Invoice</div>
            <h1 style="margin: 6px 0 0; font-size: 28px; font-weight: 800; letter-spacing: 0.04em;">INVOICE</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #e2e8f0;">No. Invoice: <strong style="color: #ffffff;">${invoiceNumber}</strong></p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 20px; font-weight: 800; letter-spacing: 0.08em;">${issuer.brandName}</div>
            <div style="font-size: 12px; color: #cbd5e1; margin-top: 2px;">${issuer.companyName}</div>
            <div style="margin-top: 12px;">
              <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; background: ${isPaid ? '#10b981' : '#f59e0b'}; color: #ffffff;">
                ${statusLabel}
              </span>
            </div>
          </div>
        </div>

        <div style="padding: 28px 32px;">
          <div style="display: flex; justify-content: space-between; gap: 24px; padding-bottom: 22px; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px; font-size: 13px; line-height: 1.6;">
            <div style="flex: 1;">
              <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Diterbitkan Oleh (Pihak Pertama)</div>
              <div style="font-weight: 700; font-size: 14px; color: #0f172a;">${issuer.companyName}</div>
              <div style="color: #334155; font-size: 12px; margin-top: 2px;">Pengelola Platform ${issuer.brandName}</div>
              <div style="color: #475569; font-size: 12px; margin-top: 4px;">${issuer.address}</div>
            </div>
            <div style="flex: 1;">
              <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Ditagihkan Kepada (Pihak Kedua)</div>
              <div style="font-weight: 700; font-size: 14px; color: #0f172a;">${customerName}</div>
              <div style="color: #334155; font-size: 12px; margin-top: 2px;">${profile.user.email}</div>
              ${profile.phone ? `<div style="color: #475569; font-size: 12px; margin-top: 2px;">WhatsApp: ${profile.phone}</div>` : ''}
              ${profile.schoolName ? `<div style="color: #475569; font-size: 12px; margin-top: 2px;">Instansi/Sekolah: ${profile.schoolName}</div>` : ''}
            </div>
            <div style="min-width: 170px; text-align: right;">
              <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; margin-bottom: 6px;">Detail Tanggal</div>
              <div style="font-size: 12px; color: #334155;">Tanggal Terbit:<br /><strong>${issuedDate}</strong></div>
              ${paidDate ? `<div style="font-size: 12px; color: #047857; margin-top: 8px;">Tanggal Lunas:<br /><strong>${paidDate}</strong></div>` : ''}
            </div>
          </div>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1;">
                <th style="padding: 12px 14px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Deskripsi Layanan / Paket</th>
                <th style="padding: 12px 14px; text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Qty</th>
                <th style="padding: 12px 14px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Harga Satuan</th>
                <th style="padding: 12px 14px; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0;">
                  <div style="font-weight: 700; color: #0f172a;">${packageName}</div>
                  <div style="font-size: 12px; color: #64748b; margin-top: 3px;">Biaya pendaftaran resmi &amp; aktivasi portal SINEA.ID</div>
                </td>
                <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: center;">1</td>
                <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: right;">${formattedAmount}</td>
                <td style="padding: 16px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700;">${formattedAmount}</td>
              </tr>
            </tbody>
          </table>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-top: 12px;">
            <div style="flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 12px; color: #475569; line-height: 1.55;">
              <strong style="color: #0f172a;">Catatan Pembayaran:</strong><br />
              Pembayaran diproses secara elektronik melalui payment gateway resmi mitra SINEA.ID. Simpan invoice ini sebagai bukti transaksi yang sah.
            </div>
            <div style="width: 260px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; background: #f8fafc;">
              <div style="display: flex; justify-content: space-between; font-size: 12px; color: #475569; margin-bottom: 8px;">
                <span>Subtotal</span>
                <span>${formattedAmount}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 12px; color: #475569; padding-bottom: 10px; border-bottom: 1px solid #cbd5e1;">
                <span>Biaya Admin</span>
                <span>Rp 0</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 800; color: #024d94; padding-top: 10px;">
                <span>TOTAL</span>
                <span>${formattedAmount}</span>
              </div>
            </div>
          </div>

          <div style="margin-top: 28px; padding-top: 16px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #64748b;">
            <span>Dokumen ini diterbitkan secara elektronik oleh ${issuer.companyName} dan sah tanpa tanda tangan basah.</span>
            <strong style="color: #0f172a;">${issuer.brandName}</strong>
          </div>
        </div>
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
    const extLower = (file.originalname?.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_DOC_MIMES.has(file.mimetype) && !ALLOWED_DOC_EXTS.has(extLower)) {
      throw new BadRequestException(`${label} harus berformat JPG, PNG, WebP, atau PDF.`);
    }
    if (file.size > MAX_DOC_BYTES) {
      throw new BadRequestException(`Ukuran ${label} maksimal 20 MB.`);
    }
  }
}

