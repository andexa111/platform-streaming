import * as dotenv from 'dotenv';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const PROTECTED_TITLES = new Set(['tari caping kalo', 'confessio']);

async function main() {
  const dryRun = process.env.DRY_RUN !== '0';

  const films = await prisma.film.findMany({
    select: { id: true, title: true, is_published: true, is_deleted: true },
    orderBy: { id: 'asc' },
  });
  const protectedFilmIds = new Set(
    films
      .filter((f) => PROTECTED_TITLES.has(f.title.trim().toLowerCase()))
      .map((f) => f.id),
  );

  console.log('=== FILM KATALOG AKTIF (TIDAK DIHAPUS) ===');
  console.table(films);

  const submissions = await prisma.filmSubmission.findMany({
    select: {
      id: true,
      title: true,
      ownerRole: true,
      status: true,
      adminPassed: true,
      curationPassed: true,
      publishedFilmId: true,
    },
    orderBy: { id: 'asc' },
  });

  const targetSubmissions = submissions.filter((s) => {
    const isProtectedTitle = PROTECTED_TITLES.has(s.title.trim().toLowerCase());
    const isProtectedPublished =
      s.publishedFilmId !== null && protectedFilmIds.has(s.publishedFilmId);
    return !isProtectedTitle && !isProtectedPublished;
  });

  console.log('\n=== FILM SUBMISSION PERCOBAAN / DUMMY (TARGET HAPUS) ===');
  if (targetSubmissions.length === 0) {
    console.log('(Kosong — tidak ada submission percobaan yang perlu dihapus)');
  } else {
    console.table(targetSubmissions);
  }

  const myFilms = await prisma.myFilm.findMany({
    select: { id: true, title: true, creatorId: true },
    orderBy: { id: 'asc' },
  });
  const targetMyFilms = myFilms.filter(
    (m) => !PROTECTED_TITLES.has(m.title.trim().toLowerCase()),
  );

  console.log('\n=== MY FILM PERCOBAAN / DUMMY (TARGET HAPUS) ===');
  if (targetMyFilms.length === 0) {
    console.log('(Kosong — tidak ada MyFilm percobaan)');
  } else {
    console.table(targetMyFilms);
  }

  if (dryRun) {
    console.log(
      '\n[DRY RUN] Tidak ada data yang dihapus. Akun Peserta, KTP/Surat Sekolah, Tari Caping Kalo, dan CONFESSIO aman.',
    );
    console.log('Jalankan dengan DRY_RUN=0 untuk mengeksekusi penghapusan.');
    return;
  }

  if (targetSubmissions.length > 0) {
    const delSubs = await prisma.filmSubmission.deleteMany({
      where: { id: { in: targetSubmissions.map((s) => s.id) } },
    });
    console.log(`✅ Dihapus ${delSubs.count} submission percobaan (beserta riwayat & nilai kurator).`);
  }

  if (targetMyFilms.length > 0) {
    const delMy = await prisma.myFilm.deleteMany({
      where: { id: { in: targetMyFilms.map((m) => m.id) } },
    });
    console.log(`✅ Dihapus ${delMy.count} entri MyFilm percobaan.`);
  }

  console.log(
    '\nSelesai! Data Kurasi Film sekarang bersih (0), sementara Tari Caping Kalo, CONFESSIO, dan seluruh akun Peserta tetap utuh.',
  );
}

main()
  .catch((e) => {
    console.error('❌ Cleanup gagal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

