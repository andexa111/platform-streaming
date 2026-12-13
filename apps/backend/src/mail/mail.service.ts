import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly resend: Resend;
  private readonly logger = new Logger(MailService.name);

  private readonly fromEmail =
    process.env.RESEND_FROM_EMAIL || 'Sinea <onboarding@resend.dev>';

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  /**
   * Kirim email notifikasi: akun disetujui admin
   */
  async sendApprovalEmail(email: string, name: string): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Akun Anda Disetujui — Sinea',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a1a2e;">Selamat, ${name}! 🎉</h2>
            <p>Kabar baik! Akun Sinea Anda telah <strong>disetujui</strong> oleh admin.</p>
            <p>Sekarang Anda dapat login dan mulai menikmati berbagai tayangan eksklusif di platform kami.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/login" 
                 style="background-color: #024D94; color: white; padding: 14px 28px; 
                        text-decoration: none; border-radius: 8px; font-weight: bold;
                        display: inline-block;">
                Login Sekarang
              </a>
            </div>
            <p style="color: #999; font-size: 12px;">
              Jika Anda tidak merasa mendaftar, abaikan email ini.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #999; font-size: 12px; text-align: center;">
              &copy; 2026 Sinea. All rights reserved.
            </p>
          </div>
        `,
      });

      this.logger.log(`Email approval terkirim ke ${email}`);
    } catch (error) {
      this.logger.error(`Gagal kirim email approval ke ${email}:`, error);
      throw error;
    }
  }

  /**
   * Kirim email notifikasi: akun ditolak
   */
  async sendRejectionEmail(email: string, name: string): Promise<void> {
    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Pendaftaran Ditolak — Sinea',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a1a2e;">Mohon Maaf, ${name}</h2>
            <p>Pendaftaran akun Anda di Sinea <strong>tidak dapat kami setujui</strong> saat ini.</p>
            <p>Jika Anda merasa ini adalah kesalahan, silakan hubungi tim kami untuk informasi lebih lanjut.</p>
            <p style="color: #999; font-size: 12px;">
              Terima kasih atas minat Anda terhadap Sinea.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #999; font-size: 12px; text-align: center;">
              &copy; 2026 Sinea. All rights reserved.
            </p>
          </div>
        `,
      });

      this.logger.log(`Email rejection terkirim ke ${email}`);
    } catch (error) {
      this.logger.error(`Gagal kirim email rejection ke ${email}:`, error);
      throw error;
    }
  }

  /**
   * Kirim email reset password
   */
  async sendPasswordResetEmail(
    email: string,
    name: string,
    token: string,
  ): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Reset Password — Sinea',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a1a2e;">Reset Password</h2>
            <p>Halo <strong>${name}</strong>,</p>
            <p>Kami menerima permintaan untuk mereset password akun Sinea kamu. Klik tombol di bawah untuk melanjutkan:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" 
                 style="background-color: #024D94; color: white; padding: 14px 28px; 
                        text-decoration: none; border-radius: 8px; font-weight: bold;
                        display: inline-block;">
                Reset Password
              </a>
            </div>
            <p style="color: #666; font-size: 14px;">
              Atau copy link berikut ke browser:<br/>
              <a href="${resetLink}">${resetLink}</a>
            </p>
            <p style="color: #999; font-size: 12px;">
              Link ini berlaku selama 1 jam. Jika kamu tidak meminta reset password, abaikan email ini.
            </p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #999; font-size: 12px; text-align: center;">
              &copy; 2026 Sinea. All rights reserved.
            </p>
          </div>
        `,
      });

      this.logger.log(`Email reset password terkirim ke ${email}`);
    } catch (error) {
      this.logger.error(`Gagal kirim email reset password ke ${email}:`, error);
      throw error;
    }
  }

  /**
   * Kirim email support / bantuan ke sinea.hub@gmail.com
   */
  async sendSupportEmail(
    senderName: string,
    senderEmail: string,
    messageContent: string,
  ): Promise<void> {
    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to: 'sinea.hub@gmail.com',
        subject: `Pusat Bantuan: Laporan dari ${senderName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
            <h2 style="color: #024D94; border-bottom: 2px solid #024D94; padding-bottom: 10px; margin-top: 0;">Laporan Pusat Bantuan Baru</h2>
            <p><strong>Nama Pengirim:</strong> ${senderName}</p>
            <p><strong>Email Pengirim:</strong> <a href="mailto:${senderEmail}">${senderEmail}</a></p>
            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 6px; margin-top: 20px; border-left: 4px solid #024D94;">
              <p style="white-space: pre-wrap; margin: 0; color: #333; font-size: 14px; line-height: 1.6;">${messageContent}</p>
            </div>
            <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;" />
            <p style="color: #999; font-size: 11px; text-align: center; margin: 0;">
              Pesan ini dikirimkan secara otomatis dari sistem Pusat Bantuan Sinea.
            </p>
          </div>
        `,
      });

      this.logger.log(`Email support dari ${senderEmail} terkirim ke sinea.hub@gmail.com`);
    } catch (error) {
      this.logger.error(`Gagal kirim email support dari ${senderEmail}:`, error);
      throw error;
    }
  }

  private async safeSendEmail(to: string, subject: string, html: string): Promise<void> {
    if (!process.env.RESEND_API_KEY) {
      this.logger.warn(`RESEND_API_KEY kosong — skip kirim email "${subject}" ke ${to}`);
      return;
    }
    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to,
        subject,
        html,
      });
      this.logger.log(`Email "${subject}" terkirim ke ${to}`);
    } catch (error: any) {
      this.logger.error(`Gagal kirim email "${subject}" ke ${to}: ${error?.message || error}`);
    }
  }

  async sendCreatorDocsApprovedEmail(email: string, name: string, amount: number): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const formattedAmount = amount.toLocaleString('id-ID');
    await this.safeSendEmail(
      email,
      'Dokumen Terverifikasi — Lanjutkan Pembayaran | Sinea',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #024D94;">Dokumen Anda Telah Diverifikasi! ✅</h2>
        <p>Halo <strong>${name}</strong>,</p>
        <p>Dokumen pendaftaran dan Surat Pernyataan Anda telah <strong>disetujui</strong> oleh tim Admin Sinea.</p>
        <p>Silakan lanjutkan ke tahap pembayaran sebesar <strong>Rp ${formattedAmount}</strong> melalui portal dashboard Anda.</p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${frontendUrl}/deskripsi" style="background-color: #024D94; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Lanjutkan Pembayaran</a>
        </div>
        <p style="color: #999; font-size: 12px;">&copy; 2026 Sinea. All rights reserved.</p>
      </div>`,
    );
  }

  async sendCreatorDocsRejectedEmail(email: string, name: string, reason: string): Promise<void> {
    await this.safeSendEmail(
      email,
      'Dokumen Pendaftaran Perlu Diperbaiki — Sinea',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #b91c1c;">Dokumen Pendaftaran Ditolak</h2>
        <p>Halo <strong>${name}</strong>,</p>
        <p>Mohon maaf, dokumen pendaftaran Anda belum dapat kami verifikasi dengan alasan:</p>
        <blockquote style="background: #fef2f2; border-left: 4px solid #b91c1c; padding: 12px 16px; margin: 16px 0;">${reason}</blockquote>
        <p>Silakan masuk kembali ke portal pendaftaran untuk mengunggah ulang dokumen yang sesuai.</p>
        <p style="color: #999; font-size: 12px;">&copy; 2026 Sinea. All rights reserved.</p>
      </div>`,
    );
  }

  async sendCreatorPaymentConfirmedEmail(email: string, name: string, amount: number): Promise<void> {
    const formattedAmount = amount.toLocaleString('id-ID');
    await this.safeSendEmail(
      email,
      'Pembayaran Berhasil Diverifikasi — Sinea',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #059669;">Pembayaran Berhasil! 🎉</h2>
        <p>Halo <strong>${name}</strong>,</p>
        <p>Pembayaran registrasi Anda sebesar <strong>Rp ${formattedAmount}</strong> telah berhasil dikonfirmasi oleh sistem.</p>
        <p>Langkah berikutnya: silakan lengkapi <strong>Formulir Lanjutan Festival</strong> pada halaman dashboard Anda agar tim Admin dapat melakukan aktivasi akhir akun Anda.</p>
        <p style="color: #999; font-size: 12px;">&copy; 2026 Sinea. All rights reserved.</p>
      </div>`,
    );
  }

  async sendCreatorFinalUnlockedEmail(email: string, name: string, role: string): Promise<void> {
    await this.safeSendEmail(
      email,
      'Selamat! Akun Anda Kini Aktif Penuh — Sinea',
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #024D94;">Akun Resmi Dibuka (Unlocked)! 🚀</h2>
        <p>Halo <strong>${name}</strong>,</p>
        <p>Selamat! Seluruh tahapan verifikasi untuk peran <strong>${role}</strong> telah disetujui Admin.</p>
        <p>Seluruh fitur dashboard (<strong>My Film, Submit Film, dan History</strong>) kini sudah aktif dan siap digunakan.</p>
        <p style="color: #999; font-size: 12px;">&copy; 2026 Sinea. All rights reserved.</p>
      </div>`,
    );
  }

  async sendSubmissionStatusEmail(
    email: string,
    name: string,
    filmTitle: string,
    status: 'ACCEPTED' | 'REVISION_REQUIRED',
    note?: string,
  ): Promise<void> {
    const isAccepted = status === 'ACCEPTED';
    const subject = isAccepted
      ? `Selamat! Film "${filmTitle}" Disetujui (ACC) — Sinea`
      : `Film "${filmTitle}" Memerlukan Revisi — Sinea`;

    const bodyHtml = isAccepted
      ? `<h2 style="color: #059669;">Pengajuan Film Disetujui (ACC)! 🎬</h2>
         <p>Halo <strong>${name}</strong>,</p>
         <p>Kabar gembira! Pengajuan film Anda berjudul <strong>"${filmTitle}"</strong> telah lolos verifikasi dan berstatus <strong>ACC</strong>.</p>
         <p>Tim kami akan memproses tahap kompresi dan penayangan sesuai jadwal festival.</p>`
      : `<h2 style="color: #d97706;">Pengajuan Film Memerlukan Revisi</h2>
         <p>Halo <strong>${name}</strong>,</p>
         <p>Pengajuan film Anda berjudul <strong>"${filmTitle}"</strong> memerlukan perbaikan pada data/materinya dengan catatan berikut:</p>
         <blockquote style="background: #fffbeb; border-left: 4px solid #d97706; padding: 12px 16px; margin: 16px 0;">${note || 'Mohon periksa kelengkapan data film Anda.'}</blockquote>
         <p>Silakan buka menu <strong>History</strong> di Dashboard Kontributor Anda untuk melakukan revisi dan mengirim ulang.</p>`;

    await this.safeSendEmail(
      email,
      subject,
      `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        ${bodyHtml}
        <p style="color: #999; font-size: 12px; margin-top: 24px;">&copy; 2026 Sinea. All rights reserved.</p>
      </div>`,
    );
  }
}
