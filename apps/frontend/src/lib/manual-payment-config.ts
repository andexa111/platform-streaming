/**
 * Konfigurasi sementara pembayaran transfer manual (pengganti Midtrans sebelum production aktif).
 * Ubah nilai di sini sesuai rekening resmi PT & nomor WhatsApp masing-masing admin.
 */
export const MANUAL_PAYMENT_CONFIG = {
  bankName: 'Bank BCA',
  accountNumber: '0313012741',
  accountHolder: 'Garam Serta Terang',
  /** Nomor WhatsApp Admin SINEA untuk konfirmasi Kontributor (format 628xxx). Kosongkan untuk fallback ke nomor WA Footer resmi. */
  kontributorAdminWhatsapp: '',
  /** Nomor WhatsApp Admin/Kurator untuk konfirmasi Peserta FFAB (format 628xxx). Kosongkan untuk fallback ke nomor WA Footer resmi. */
  pesertaAdminWhatsapp: '6287735345333',
} as const;

export function formatWhatsappNumber(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildPaymentConfirmationWaText(username: string): string {
  const cleanName = (username || '').trim() || 'Pengguna';
  return `Halo dengan tim FFAB, disini saya atas nama "${cleanName}" memberi tahu bahwa transaksi sudah berhasil dilakukan dan mohon untuk aktivasi payment nya`;
}

export function buildExtraQuotaWaText(
  username: string,
  addedSlots: number,
  amountLabel: string,
): string {
  const cleanName = (username || '').trim() || 'Pengguna';
  return `Halo dengan tim FFAB, disini saya atas nama "${cleanName}" telah melakukan transfer tambah kuota ${addedSlots} slot film (${amountLabel}) dan mohon untuk aktivasi kuota nya`;
}

