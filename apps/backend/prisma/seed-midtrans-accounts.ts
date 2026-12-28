import * as dotenv from 'dotenv';
import * as path from 'path';
import { OnboardingStatus, PaymentStatus, PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TEST_PASSWORD = process.env.MIDTRANS_SEED_PASSWORD || 'MidtransTest@2026';

function buildAgreementHtml(agreementNumber: string, fullName: string, roleLabel: string) {
  const dateFormatted = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  return `
    <div style="font-family: 'Times New Roman', serif; max-width: 720px; margin: 0 auto; padding: 32px; line-height: 1.65; color: #111;">
      <h2 style="text-align: center; text-transform: uppercase; margin-bottom: 4px;">SURAT PERNYATAAN &amp; PERSETUJUAN</h2>
      <p style="text-align: center; font-size: 13px; margin-top: 0;">Nomor: <strong>${agreementNumber}</strong></p>
      <hr style="margin: 20px 0;" />
      <p>Pada hari ini, tanggal <strong>${dateFormatted}</strong>, PIHAK KEDUA (<strong>${fullName}</strong> — ${roleLabel}) menyetujui syarat dan ketentuan Platform Streaming <strong>SINEA.ID</strong>.</p>
    </div>
  `.trim();
}

interface AccountSeedSpec {
  email: string;
  name: string;
  role: Role;
  condition: 'POLOS' | 'APPROVED_FOR_PAYMENT' | 'ACTIVE_UNLOCKED';
  phone?: string;
  agreementNumber?: string;
  invoiceNo?: string;
  amount?: number;
  quota?: number;
}

const ACCOUNTS: AccountSeedSpec[] = [
  // ==================== 3 AKUN KONTRIBUTOR ====================
  {
    email: 'midtrans.kontributor1@sinea.id',
    name: 'Midtrans Kontributor 1 (Baru)',
    role: Role.kontributor,
    condition: 'POLOS',
  },
  {
    email: 'midtrans.kontributor2@sinea.id',
    name: 'Midtrans Kontributor 2 (Siap Bayar)',
    role: Role.kontributor,
    condition: 'APPROVED_FOR_PAYMENT',
    phone: '081234560002',
    agreementNumber: 'SP-SINEA-MT-K2',
    quota: 2,
  },
  {
    email: 'midtrans.kontributor3@sinea.id',
    name: 'Midtrans Kontributor 3 (Unlocked)',
    role: Role.kontributor,
    condition: 'ACTIVE_UNLOCKED',
    phone: '081234560003',
    agreementNumber: 'SP-SINEA-MT-K3',
    invoiceNo: 'INV-SINEA-MT-K3',
    amount: 500000,
    quota: 2,
  },

  // ==================== 3 AKUN PESERTA ====================
  {
    email: 'midtrans.peserta1@sinea.id',
    name: 'Midtrans Peserta 1 (Baru)',
    role: Role.peserta_umum,
    condition: 'POLOS',
  },
  {
    email: 'midtrans.peserta2@sinea.id',
    name: 'Midtrans Peserta 2 (Siap Bayar)',
    role: Role.peserta_umum,
    condition: 'APPROVED_FOR_PAYMENT',
    phone: '081234560005',
    agreementNumber: 'SP-SINEA-MT-P2',
    quota: 1,
  },
  {
    email: 'midtrans.peserta3@sinea.id',
    name: 'Midtrans Peserta 3 (Unlocked)',
    role: Role.peserta_umum,
    condition: 'ACTIVE_UNLOCKED',
    phone: '081234560006',
    agreementNumber: 'SP-SINEA-MT-P3',
    invoiceNo: 'INV-SINEA-MT-P3',
    amount: 200000,
    quota: 1,
  },
];

async function main() {
  console.log('\n🧪 Seeding 6 akun verifikasi Midtrans (3 Kontributor + 3 Peserta)...\n');
  const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 10);
  const now = new Date();

  for (const acc of ACCOUNTS) {
    const user = await prisma.user.upsert({
      where: { email: acc.email },
      update: {
        name: acc.name,
        password: hashedPassword,
        role: acc.role,
        email_verified_at: now,
      },
      create: {
        name: acc.name,
        email: acc.email,
        password: hashedPassword,
        role: acc.role,
        email_verified_at: now,
      },
    });

    if (acc.condition === 'POLOS') {
      await prisma.creatorProfile.deleteMany({ where: { userId: user.id } });
      console.log(`   ✅ [POLOS]    ${acc.email} (${acc.role})`);
      continue;
    }

    const roleLabel =
      acc.role === Role.kontributor
        ? 'Kontributor Sinea'
        : 'Peserta Umum Festival Film (FFAB)';

    const isUnlocked = acc.condition === 'ACTIVE_UNLOCKED';
    const agreementHtml = buildAgreementHtml(
      acc.agreementNumber!,
      acc.name,
      roleLabel,
    );

    const profile = await prisma.creatorProfile.upsert({
      where: { userId: user.id },
      update: {
        roleTarget: acc.role,
        fullName: acc.name,
        phone: acc.phone!,
        phName: null,
        schoolName: null,
        tosAcceptedAt: now,
        agreementNumber: acc.agreementNumber!,
        agreementHtml,
        ktpDocKey: 'uploads/test/midtrans-dummy-ktp.pdf',
        supportingDocKey: null,
        onboardingStatus: isUnlocked
          ? OnboardingStatus.ACTIVE_UNLOCKED
          : OnboardingStatus.APPROVED_FOR_PAYMENT,
        rejectionReason: null,
        submissionQuota: acc.quota!,
        extraSlots: 0,
        verifiedDocsAt: now,
        finalApprovedAt: isUnlocked ? now : null,
      },
      create: {
        userId: user.id,
        roleTarget: acc.role,
        fullName: acc.name,
        phone: acc.phone!,
        phName: null,
        schoolName: null,
        tosAcceptedAt: now,
        agreementNumber: acc.agreementNumber!,
        agreementHtml,
        ktpDocKey: 'uploads/test/midtrans-dummy-ktp.pdf',
        supportingDocKey: null,
        onboardingStatus: isUnlocked
          ? OnboardingStatus.ACTIVE_UNLOCKED
          : OnboardingStatus.APPROVED_FOR_PAYMENT,
        submissionQuota: acc.quota!,
        extraSlots: 0,
        verifiedDocsAt: now,
        finalApprovedAt: isUnlocked ? now : null,
      },
    });

    await prisma.registrationPayment.deleteMany({
      where: { creatorId: profile.id },
    });

    if (isUnlocked && acc.invoiceNo && acc.amount) {
      await prisma.registrationPayment.create({
        data: {
          order_id: acc.invoiceNo,
          creatorId: profile.id,
          userId: user.id,
          paymentType: 'registration',
          slotsAdded: acc.quota!,
          amount: acc.amount,
          status: PaymentStatus.paid,
          paidAt: now,
        },
      });
      console.log(`   ✅ [UNLOCKED] ${acc.email} (${acc.role}) -> Lunas Rp${acc.amount}`);
    } else {
      console.log(`   ✅ [PAY-NOW]  ${acc.email} (${acc.role}) -> Siap bayar`);
    }
  }

  console.log(`\n✅ Selesai! Password semua akun: ${TEST_PASSWORD}\n`);
}

main()
  .catch((err) => {
    console.error('❌ Seed Midtrans accounts failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

