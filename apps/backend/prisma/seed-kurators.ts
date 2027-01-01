import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const LEGACY_KURATOR_EMAILS = [
  'kurator1@sinea.id',
  'kurator2@sinea.id',
  'kurator3@sinea.id',
  'kurator4@sinea.id',
];

const OFFICIAL_KURATORS = [
  { email: 'melly@sinea.id', name: 'Melly', password: process.env.KURATOR1_PASSWORD || 'melly2027' },
  { email: 'elang@sinea.id', name: 'Elang', password: process.env.KURATOR2_PASSWORD || 'elang2027' },
  { email: 'agam@sinea.id', name: 'Agam', password: process.env.KURATOR3_PASSWORD || 'agam2027' },
];

async function main() {
  console.log('🎬 Memperbarui akun Kurator resmi (3 kurator)...');

  const deleted = await prisma.user.deleteMany({
    where: { email: { in: LEGACY_KURATOR_EMAILS } },
  });
  console.log(`   - Menghapus ${deleted.count} akun kurator lama (kurator1..4@sinea.id)`);

  // Sinkronkan kembali skor & jumlah kurator pada submission jika ada vote kurator lama yang ikut terhapus
  const submissions = await prisma.filmSubmission.findMany({
    include: { assessments: true },
  });
  for (const sub of submissions) {
    const curatorCount = sub.assessments.length;
    const totalCuratorScore = sub.assessments.reduce((sum, a) => sum + a.score, 0);
    if (sub.curatorCount !== curatorCount || sub.totalCuratorScore !== totalCuratorScore) {
      await prisma.filmSubmission.update({
        where: { id: sub.id },
        data: { curatorCount, totalCuratorScore },
      });
    }
  }

  for (const k of OFFICIAL_KURATORS) {
    const hashedPassword = await bcrypt.hash(k.password, 10);
    await prisma.user.upsert({
      where: { email: k.email },
      update: {
        name: k.name,
        password: hashedPassword,
        role: 'kurator',
        email_verified_at: new Date(),
      },
      create: {
        name: k.name,
        email: k.email,
        password: hashedPassword,
        role: 'kurator',
        email_verified_at: new Date(),
      },
    });
    console.log(`   ✅ ${k.email} (${k.name}) siap`);
  }

  console.log('Selesai memperbarui 3 akun kurator resmi.');
}

main()
  .catch((e) => {
    console.error('❌ Seed kurator gagal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

