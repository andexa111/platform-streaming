import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

// Setup Prisma client dengan adapter pg (Prisma v7)
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ==================== DATA ====================

const genres = [
  { name: 'Comedy', slug: 'comedy' },
  { name: 'Horror', slug: 'horror' },
  { name: 'Action', slug: 'action' },
  { name: 'Historical', slug: 'historical' },
  { name: 'Drama', slug: 'drama' },
  { name: 'Romance', slug: 'romance' },
  { name: 'Thriller', slug: 'thriller' },
  { name: 'Documentary', slug: 'documentary' },
];

const membershipPlans = [
  {
    slug: 'paket_1',
    name: 'Paket 1 Bulan',
    price: 50000,
    duration_months: 1,
    benefits: ['Akses Semua Film', 'Kualitas 4K HDR', 'Tanpa Iklan', 'Bisa Didownload', 'Akses Semua Perangkat'],
    max_devices: 4,
    quality: '4K HDR',
  },
  {
    slug: 'paket_2',
    name: 'Paket 3 Bulan',
    price: 150000,
    duration_months: 3,
    benefits: ['Akses Semua Film', 'Kualitas 4K HDR', 'Tanpa Iklan', 'Bisa Didownload', 'Akses Semua Perangkat'],
    max_devices: 4,
    quality: '4K HDR',
  },
  {
    slug: 'paket_3',
    name: 'Paket 6 Bulan',
    price: 300000,
    duration_months: 6,
    benefits: ['Akses Semua Film', 'Kualitas 4K HDR', 'Tanpa Iklan', 'Bisa Didownload', 'Akses Semua Perangkat'],
    max_devices: 4,
    quality: '4K HDR',
  },
  {
    slug: 'paket_4',
    name: 'Paket 1 Tahun',
    price: 600000,
    duration_months: 12,
    benefits: ['Akses Semua Film', 'Kualitas 4K HDR', 'Tanpa Iklan', 'Bisa Didownload', 'Akses Semua Perangkat'],
    max_devices: 4,
    quality: '4K HDR',
  },
];

// ==================== SEED FUNCTIONS ====================

async function seedGenres() {
  console.log('🎬 Seeding genres...');
  for (const genre of genres) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: {},
      create: genre,
    });
  }
  console.log(`   ✅ ${genres.length} genres seeded`);
}

async function seedSuperAdmin() {
  console.log('👑 Seeding super admin...');

  const email = 'superadmin@sinea.id';
  const password = 'SuperAdmin@2026';
  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
    },
    create: {
      name: 'Super Admin',
      email,
      password: hashedPassword,
      role: 'superadmin',
      email_verified_at: new Date(),
    },
  });

  console.log(`   ✅ Super admin seeded (${email})`);
}

async function seedAdmin() {
  console.log('👤 Seeding admin biasa...');

  const email = 'admin@sinea.id';
  const password = 'Admin@2026';
  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Admin',
      email,
      password: hashedPassword,
      role: 'admin',
      email_verified_at: new Date(),
    },
  });

  console.log(`   ✅ Admin seeded (${email})`);
}

async function seedMembershipPlans() {
  console.log('💳 Seeding membership plans...');

  for (const plan of membershipPlans) {
    await prisma.membershipPlan.upsert({
      where: { slug: plan.slug },
      update: {
        name: plan.name,
        price: plan.price,
        duration_months: plan.duration_months,
        benefits: plan.benefits,
        max_devices: plan.max_devices,
        quality: plan.quality,
      },
      create: plan,
    });
  }

  console.log(`   ✅ ${membershipPlans.length} membership plans seeded`);
}

async function seedDummyUsers() {
  console.log('👥 Seeding dummy test users...');
  for (let i = 1; i <= 10; i++) {
    const email = `dummy.sinea${i}@gmail.com`;
    const password = `dummysinea${i}`;
    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { email },
      update: {
        password: hashedPassword,
        role: 'subscriber', // subscriber so they can stream without paying
        email_verified_at: new Date(),
      },
      create: {
        name: `Dummy Sinea ${i}`,
        email,
        password: hashedPassword,
        role: 'subscriber',
        email_verified_at: new Date(),
      },
    });
  }
  console.log('   ✅ 10 dummy test users seeded (dummy.sinea1@gmail.com s/d dummy.sinea10@gmail.com)');
}

async function seedCategories() {
  console.log('🏷️ Seeding categories...');
  const categories = [
    { name: 'FFAB 2026', slug: 'lolos-kurasi-ffab-2026' },
    { name: 'Film Terpopuler', slug: 'film-terpopuler' },
    { name: 'Sedang Tayang', slug: 'sedang-tayang' },
  ];
  for (const cat of categories) {
    const existing = await prisma.category.findFirst({
      where: { OR: [{ slug: cat.slug }, { name: cat.name }] },
    });
    if (!existing) {
      await prisma.category.create({ data: cat });
    }
  }
  console.log(`   ✅ ${categories.length} categories checked/seeded`);
}

async function seedHomeSections() {
  console.log('🏠 Seeding home sections...');
  const sections = [
    {
      sectionNum: 1,
      title: 'FFAB 2026',
      description: 'Koleksi film pilihan FFAB 2026',
      categorySlug: 'lolos-kurasi-ffab-2026',
    },
    {
      sectionNum: 2,
      title: 'Segera Hadir',
      description: 'Film-film menarik yang akan segera tayang di Sinea',
      categorySlug: null,
    },
    {
      sectionNum: 3,
      title: 'Film Pilihan',
      description: 'Rekomendasi film terbaik minggu ini',
      categorySlug: 'lolos-kurasi-ffab-2026',
    },
  ];
  for (const sec of sections) {
    await prisma.homeSection.upsert({
      where: { sectionNum: sec.sectionNum },
      update: {
        title: sec.title,
        description: sec.description,
        categorySlug: sec.categorySlug,
      },
      create: sec,
    });
  }
  console.log('   ✅ 3 home sections seeded');
}

const coinPackages = [
  {
    slug: 'coin_50',
    name: 'Paket Basic (50 Koin)',
    coins_amount: 50,
    price: 20000,
    description: 'Cukup untuk menonton 3-4 film pilihan',
  },
  {
    slug: 'coin_120',
    name: 'Paket Popular (120 Koin)',
    coins_amount: 120,
    price: 45000,
    description: 'Hemat 25%! Cukup untuk menonton 8 film pilihan',
  },
  {
    slug: 'coin_300',
    name: 'Paket Super (300 Koin)',
    coins_amount: 300,
    price: 100000,
    description: 'Bonus Koin terbanyak! Nonton puasa sebulan penuh',
  },
  {
    slug: 'coin_700',
    name: 'Paket Sultan (700 Koin)',
    coins_amount: 700,
    price: 200000,
    description: 'Akses tanpa batas, paling hemat untuk penikmat film',
  },
];

async function seedCoinPackages() {
  console.log('🪙 Seeding coin packages...');
  for (const pkg of coinPackages) {
    await prisma.coinPackage.upsert({
      where: { slug: pkg.slug },
      update: {
        name: pkg.name,
        coins_amount: pkg.coins_amount,
        price: pkg.price,
        description: pkg.description,
      },
      create: pkg,
    });
  }
  console.log(`   ✅ ${coinPackages.length} coin packages seeded`);
}

async function seedKurators() {
  console.log('🎬 Seeding 3 kurator resmi...');

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          'kurator1@sinea.id',
          'kurator2@sinea.id',
          'kurator3@sinea.id',
          'kurator4@sinea.id',
        ],
      },
    },
  });

  const kurators = [
    { email: 'melly@sinea.id', name: 'Melly', password: process.env.KURATOR1_PASSWORD || 'melly2027' },
    { email: 'elang@sinea.id', name: 'Elang', password: process.env.KURATOR2_PASSWORD || 'elang2027' },
    { email: 'agam@sinea.id', name: 'Agam', password: process.env.KURATOR3_PASSWORD || 'agam2027' },
  ];

  for (const k of kurators) {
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
  }

  console.log('   ✅ Kurator seeded (melly@sinea.id, elang@sinea.id, agam@sinea.id)');
}

// ==================== MAIN ====================

async function main() {
  console.log('\n🌱 Starting seed...\n');

  await seedGenres();
  await seedCategories();
  await seedSuperAdmin();
  await seedAdmin();
  await seedKurators();
  await seedMembershipPlans();
  await seedCoinPackages();
  await seedDummyUsers();
  await seedHomeSections();

  console.log('\n✅ Seed completed!\n');
  console.log('📋 Akun yang tersedia:');
  console.log('   Super Admin : superadmin@sinea.id / SuperAdmin@2026');
  console.log('   Admin Biasa : admin@sinea.id / Admin@2026');
  console.log('   Kurator 1-3 : melly@sinea.id / elang@sinea.id / agam@sinea.id');
  console.log('   Dummy Users : dummy.sinea1@gmail.com (dummysinea1) s/d dummy.sinea10@gmail.com (dummysinea10)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

