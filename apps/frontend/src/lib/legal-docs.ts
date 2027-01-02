import { api } from './api';

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  numbered?: string[];
}

export interface TableData {
  headers: string[];
  rows: string[][];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const SINEA_COMPANY = {
  brandName: 'Sinea.id',
  tagline: 'Storyteller of Vision',
  companyName: 'PT Garam Serta Terang',
  shortDescription: 'Platform tontonan film karya sineas independen Indonesia. Dikelola oleh PT Garam Serta Terang untuk mempertemukan pembuat film independen dan penonton.',
  address: 'Jalan Kelapa Sawit V/6, Perum Megawon RT 002/RW 004, Megawon, Jati, Kabupaten Kudus, Jawa Tengah',
  email: 'sinea.hub@gmail.com',
  phone: '083867893009',
  instagramUrl: 'https://www.instagram.com/sinea.id/',
  hours: 'Senin - Jumat pukul 08.00-20.00 WIB dan Sabtu - Minggu (atau hari libur) pukul 08.00-17.00 WIB',
  lastUpdated: '12 Desember 2026',
  version: 'v1.0',
} as const;

export interface SineaCompanyConfig {
  brandName: string;
  tagline: string;
  companyName: string;
  shortDescription: string;
  address: string;
  email: string;
  phone: string;
  instagramUrl: string;
  hours: string;
  lastUpdated: string;
  version: string;
}

export interface LegalPdfArchiveItem {
  key: 'tor' | 'agreement_peserta' | 'agreement_kontributor';
  title: string;
  description: string;
  storageKey: string;
  defaultUrl: string;
  updatedAt?: string;
  fileName?: string;
}

export const TOR_STORAGE_KEY = 'sinea_kurator_tor_url';
export const AGREEMENT_PESERTA_STORAGE_KEY = 'sinea_agreement_peserta_url';
export const AGREEMENT_KONTRIBUTOR_STORAGE_KEY = 'sinea_agreement_kontributor_url';
export const PDF_ARCHIVE_META_KEY = 'sinea_pdf_archive_meta_v1';
export const SINEA_COMPANY_STORAGE_KEY = 'sinea_company_override_v1';
export const SINEA_LEGAL_OVERRIDES_STORAGE_KEY = 'sinea_legal_overrides_v1';
export const SINEA_LEGAL_UPDATED_EVENT = 'sinea-legal-docs-updated';

export const DEFAULT_TOR_PDF_URL = '/docs/ToR.pdf';

export type EditableLegalSlug = 'copyright' | 'terms' | 'privacy' | 'refund' | 'payment';

export interface LegalPageOverride {
  intro?: string;
  sections?: LegalSection[];
  updatedAt?: string;
}

/**
 * Mengambil URL dokumen PDF ToR aktif.
 * Jika Admin telah mengunggah URL/PDF baru di localStorage, URL tersebut diprioritaskan.
 */
export function getTorPdfUrl(): string {
  if (typeof window !== 'undefined') {
    const customUrl = window.localStorage.getItem(TOR_STORAGE_KEY);
    if (customUrl && customUrl.trim().length > 0) {
      return customUrl.trim();
    }
  }
  return DEFAULT_TOR_PDF_URL;
}

export function getPdfArchiveUrl(storageKey: string, fallbackUrl: string): string {
  if (typeof window !== 'undefined') {
    const customUrl = window.localStorage.getItem(storageKey);
    if (customUrl && customUrl.trim().length > 0) {
      return customUrl.trim();
    }
  }
  return fallbackUrl;
}

export function getSineaCompany(): SineaCompanyConfig {
  if (typeof window === 'undefined') return { ...SINEA_COMPANY };
  try {
    const raw = window.localStorage.getItem(SINEA_COMPANY_STORAGE_KEY);
    if (!raw) return { ...SINEA_COMPANY };
    const parsed = JSON.parse(raw) as Partial<SineaCompanyConfig>;
    return {
      ...SINEA_COMPANY,
      ...parsed,
    };
  } catch {
    return { ...SINEA_COMPANY };
  }
}

export function saveSineaCompany(override: Partial<SineaCompanyConfig>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...getSineaCompany(), ...override };
    window.localStorage.setItem(SINEA_COMPANY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getLegalOverrides(): Partial<Record<EditableLegalSlug, LegalPageOverride>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SINEA_LEGAL_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<EditableLegalSlug, LegalPageOverride>>;
  } catch {
    return {};
  }
}

export function saveLegalOverride(slug: EditableLegalSlug, data: LegalPageOverride) {
  if (typeof window === 'undefined') return;
  try {
    const current = getLegalOverrides();
    current[slug] = {
      ...data,
      updatedAt: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    };
    window.localStorage.setItem(SINEA_LEGAL_OVERRIDES_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event(SINEA_LEGAL_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export async function fetchSineaCompany(): Promise<SineaCompanyConfig> {
  const base = getSineaCompany();
  if (typeof window === 'undefined') return base;
  try {
    const res = await api.get('/banner-ad/footer-contact');
    if (res.data && typeof res.data === 'object') {
      const merged: SineaCompanyConfig = { ...SINEA_COMPANY, ...res.data };
      saveSineaCompany(merged);
      return merged;
    }
  } catch {
    // fallback to local/default
  }
  return base;
}

export const COPYRIGHT_INTRO =
  'Sinea.id menghormati hak kekayaan intelektual setiap pembuat film dan pihak ketiga. Halaman ini menjelaskan kepemilikan karya, batasan penggunaan oleh penonton, serta prosedur pelaporan pelanggaran hak cipta.';

export const COPYRIGHT_SECTIONS: LegalSection[] = [
  {
    title: '1. Kepemilikan Film',
    paragraphs: [
      'Film yang tayang di Sinea.id adalah karya pembuat filmnya. Hak cipta atas film, termasuk naskah, gambar, dan musik di dalamnya, tetap dimiliki pembuat film atau pemegang hak yang sah. Sinea.id hanya menayangkan film berdasarkan lisensi non-eksklusif yang diberikan pembuat film (lihat Terms & Conditions).',
      'Tampilan, nama, logo, dan desain platform Sinea.id adalah milik Sinea.id. Pengguna dilarang menyalin atau memakainya tanpa izin tertulis.',
    ],
  },
  {
    title: '2. Penggunaan Film oleh Penonton',
    paragraphs: ['Film hanya untuk ditonton pribadi di Sinea.id. Dilarang menyalin, merekam, mengunduh, menayangkan ulang, atau menyebarkan film tanpa izin pemilik hak. Penonton boleh membagikan tautan halaman film melalui fitur berbagi.'],
  },
  {
    title: '3. Jaminan dari Pembuat Film',
    paragraphs: [
      'Pembuat film menjamin bahwa film merupakan karya orisinal dan ia berhak penuh mendaftarkannya (dibuktikan dengan Surat Pernyataan Keaslian Karya yang ditandatangani minimal oleh Produser dan Sutradara), termasuk izin tertulis penggunaan musik, naskah, aset visual, font, dan materi pihak ketiga, serta izin pihak yang tampil dalam film.',
    ],
  },
  {
    title: '4. Pemberitahuan Pelanggaran Hak Cipta',
    paragraphs: [
      'Jika Anda menilai ada konten di Sinea.id yang melanggar hak cipta Anda, kirim pemberitahuan ke Copyright Agent kami di sinea.hub@gmail.com atau ke alamat Jalan Kelapa Sawit V/6, Perum Megawon RT 002/RW 004, Megawon, Jati, Kab. Kudus, Jawa Tengah.',
      'Pemberitahuan memuat identitas Anda, karya yang dilanggar, lokasi konten di Sinea.id, pernyataan bahwa Anda pemilik atau wakil pemilik hak, dan tanda tangan.',
      'Bila ada klaim pihak ketiga, Sinea.id dan penyelenggara festival berhak menurunkan film sementara atau permanen.',
    ],
  },
  {
    title: '5. Pemberitahuan Balik (Counter-Notice)',
    paragraphs: [
      'Jika Anda meyakini bahwa konten Anda yang diturunkan atau dinonaktifkan aksesnya tidak melanggar hak cipta, atau Anda memiliki otorisasi yang sah dari pemilik hak cipta, agen pemilik hak, maupun ketentuan hukum yang berlaku untuk menayangkan materi tersebut, Anda dapat mengirimkan pemberitahuan balik (counter-notice) beserta bukti pendukung ke Copyright Agent kami.',
    ],
  },
  {
    title: '6. Kebijakan Pelanggar Berulang (Repeat Infringer Policy)',
    paragraphs: ['Sesuai ketentuan hukum yang berlaku, Sinea.id berhak membatasi akses atau menghentikan akun pengguna yang terbukti melakukan pelanggaran hak cipta secara berulang maupun pelanggaran hak kekayaan intelektual pihak lain.'],
  },
];

export const TERMS_INTRO =
  'Dengan mendaftar atau menggunakan Sinea.id, Anda menyetujui syarat ini, Privacy Policy, Payment Policy, dan Refund Policy. Jika Anda tidak setuju, jangan gunakan Sinea.id. Sinea.id adalah program yang dikelola oleh PT Garam Serta Terang, beralamat di Jalan Kelapa Sawit V/6, Perum Megawon RT 002/RW 004, Megawon, Jati, Kabupaten Kudus, Jawa Tengah. Kontak: sinea.hub@gmail.com.';

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: '1. Tentang Sinea.id',
    paragraphs: [
      'Sinea.id adalah platform tontonan film karya sineas independen Indonesia. Pembuat film menayangkan film melalui festival yang tayang di Sinea.id atau melalui jalur Kontributor, dengan tiga jalur: Peserta Umum, Peserta Pelajar, dan Kontributor.',
    ],
  },
  {
    title: '2. Akun',
    bullets: [
      'Penonton, Kontributor, dan Peserta masuk melalui sistem login yang terpisah. Satu akun hanya untuk satu peran. Jika Anda berperan lebih dari satu, buat akun terpisah untuk tiap peran.',
      'Data pendaftaran harus benar dan terbaru. Anda bertanggung jawab atas kerahasiaan kata sandi dan seluruh aktivitas di akun Anda.',
      'Kontributor dan Peserta Umum wajib memverifikasi identitas dengan KTP. Peserta Pelajar wajib mengirim surat pengantar sekolah.',
      'Alur aktivasi akun mengikuti urutan: buat akun dan pilih jalur, bayar biaya pendaftaran, tunggu aktivasi/verifikasi pembayaran oleh admin, lalu isi data diri, unggah dokumen verifikasi, dan lengkapi data film. Terdapat 2 tahap verifikasi: verifikasi pembayaran dan verifikasi data/dokumen.',
      'Akun Kontributor dan Peserta terbuka penuh setelah pembayaran terverifikasi dan dokumen dinyatakan valid. Sebelum itu akun berstatus menunggu.',
      'Saat mendaftar, Anda menyetujui syarat ini. Sinea.id mencatat persetujuan tersebut beserta identitas, waktu, dan versi syaratnya.',
    ],
  },
  {
    title: '3. Penonton',
    paragraphs: ['Menonton gratis dan wajib login. Penonton tidak boleh mengunduh, menyalin, merekam, atau menyebarkan film di luar fitur berbagi tautan yang disediakan.'],
  },
  {
    title: '4. Pendaftaran dan Biaya Pembuat Film',
    bullets: [
      'Peserta Umum membayar Rp200.000 per film. Peserta Umum adalah masyarakat umum, termasuk mahasiswa.',
      'Peserta Pelajar membayar Rp100.000 per film. Peserta Pelajar adalah siswa SD, SMP, SMA, SMK, atau sederajat, dan harus berstatus pelajar aktif saat mendaftar.',
      'Peserta boleh mengirim lebih dari satu film. Setiap film yang didaftarkan dibayar terpisah.',
      'Kontributor membayar Rp500.000 dengan kuota 2 film. Biaya ini adalah biaya pendaftaran dan layanan penayangan, bukan investasi, dan tidak ada bagi hasil atau imbal balik keuangan.',
      'Biaya pendaftaran tidak menjamin film lolos verifikasi atau penjurian.',
    ],
  },
  {
    title: '5. Hak Kontributor',
    paragraphs: ['Kontributor adalah pembuat film yang filmnya ditayangkan tanpa mengikuti penjurian. Film Kontributor tidak dinilai juri dan tidak berhak atas hadiah. Kontributor mendapat:'],
    bullets: [
      'Sertifikat Kontributor.',
      'Penayangan film di Sinea.id selama Masa Penayangan dan masuk katalog.',
      'Kesempatan film diputar di program screening Penyelenggara atau Sinea.id (misalnya ruang pelajar, komunitas, kedai kopi) bila ada dan sesuai kurasi.',
      'Publikasi nama dan film di website dan media sosial Sinea.id atau Penyelenggara.',
      'Hadir dan berdiskusi di Bincang Film.',
    ],
  },
  {
    title: '6. Syarat Film',
    paragraphs: ['Seluruh film yang dikirim wajib memenuhi syarat berikut:'],
    bullets: [
      'Bagi Peserta (Umum dan Pelajar), genre, tema, durasi (10–20 menit), tahun produksi, bahasa, serta format dan resolusi file mengikuti ketentuan Festival yang diikuti. Bagi Kontributor, tidak terikat dengan festival: tema dan genre bebas (termasuk dokumenter dan animasi), dengan batas durasi maksimal 30 menit. Film wajib dilengkapi subtitle Bahasa Indonesia bila menggunakan bahasa selain Bahasa Indonesia.',
      'Kelengkapan data film: judul, sinopsis, produser, penulis naskah, sutradara, rumah produksi (PH), nama pemain utama, poster, materi promosi, dan kontak.',
      'Karya orisinal milik peserta, dibuktikan dengan Surat Pernyataan Keaslian Karya yang ditandatangani minimal oleh Produser dan Sutradara.',
      'Film tidak boleh memuat unsur SARA, rasisme, pornografi, ujaran kebencian, kekerasan berlebihan, atau pelanggaran hak pihak lain.',
    ],
  },
  {
    title: '7. Verifikasi, Penjurian, dan Hadiah',
    bullets: [
      'Film Peserta diperiksa oleh panitia festival dan Admin Sinea; film yang lolos verifikasi ditayangkan di Sinea.id. Film Kontributor melewati kurasi durasi (maksimal 30 menit) terlebih dahulu oleh panitia kontributor. Lolos kurasi tidak selalu berarti langsung tayang. Panitia dapat meminta revisi atau menolak film yang tidak memenuhi syarat, tanpa pengembalian biaya.',
      'Kontributor yang lolos kurasi tidak dinilai juri atau ikut penjurian festival. Jadwal tayang diatur panitia kontributor. Termasuk ruang untuk dokumenter dan animasi.',
      'Bila Festival memiliki penjurian, film Peserta Umum dan Pelajar dinilai dewan juri yang ditetapkan panitia. Keputusan juri mutlak dan tidak dapat diganggu gugat. Kriteria penilaian mengacu pada Juknis Festival.',
      'Penghargaan dan hadiah, bila ada, diumumkan pada Juknis atau halaman Festival.',
      'Lolos verifikasi tidak menjamin film menang, dan mengikuti festival tidak menjamin kemenangan.',
    ],
  },
  {
    title: '8. Lisensi Penayangan',
    bullets: [
      'Pemilik film tetap pemilik hak cipta atas filmnya. Pendaftaran tidak mengalihkan hak cipta kepada Penyelenggara (FFAB) maupun Sinea.id.',
      'Dengan mendaftar, Anda memberi Penyelenggara dan Sinea.id lisensi non-eksklusif, tanpa royalti, dan tanpa imbalan, untuk menayangkan, mempertunjukkan, dan menyiarkan cuplikan dan/atau keseluruhan film serta materi promosi film selama Masa Penayangan (Peserta: 7 Januari 2027 sampai 30 Juni 2027, atau sejak film lolos verifikasi bila lebih lambat dari 7 Januari 2027; Kontributor: 7 bulan sejak tanggal tayang hari pertama) melalui platform Sinea (sinea.id), media sosial resmi FFAB (Website, Instagram, Facebook, YouTube, TikTok), program screening FFAB termasuk di Ruang Pelajar dan di komunitas, serta program workshop dan awarding FFAB.',
      'Anda tetap bebas menayangkan film di tempat lain selama tidak bertentangan dengan lisensi ini.',
      'Setelah Masa Penayangan berakhir (setelah 30 Juni 2027 untuk Peserta, atau setelah 7 bulan sejak tanggal tayang hari pertama untuk Kontributor), film diturunkan dari Sinea.id dan website FFAB. Penayangan di luar Masa Penayangan memerlukan persetujuan tertulis baru dari Anda.',
      'Penyelenggara dan Sinea.id boleh menyimpan arsip film untuk dokumentasi internal dan kepentingan juri, tanpa menayangkannya kepada publik setelah Masa Penayangan berakhir.',
    ],
  },
  {
    title: '9. Penarikan dan Penurunan Film',
    bullets: [
      'Masa Penayangan film Peserta ditetapkan oleh Penyelenggara (7 Januari 2027 sampai 30 Juni 2027, atau sejak film lolos verifikasi bila lebih lambat), dan Masa Penayangan film Kontributor adalah 7 bulan sejak tanggal tayang hari pertama yang ditetapkan oleh Sinea.id. Masa Penayangan tidak dapat diubah oleh pembuat film, kecuali karena penarikan film.',
      'Penyelenggara dan Sinea.id dapat memperpendek Masa Penayangan bila terjadi keluhan hukum, gangguan teknis, atau alasan lain yang wajar, tanpa kewajiban ganti rugi. Pembuat film akan diberi tahu melalui email atau pemberitahuan di platform.',
      'Untuk menarik film sebelum Masa Penayangan berakhir (sebelum 30 Juni 2027 untuk Peserta, atau sebelum 7 bulan sejak tanggal tayang hari pertama untuk Kontributor), kirim permintaan tertulis ke sinea.hub@gmail.com dari email yang terdaftar di akun Anda. Film diturunkan paling lambat 3 hari kerja setelah permintaan terverifikasi. Biaya pendaftaran tidak dikembalikan, dan film Peserta yang ditarik dapat dicoret dari penjurian.',
      'Bila ada klaim pihak ketiga, Penyelenggara dan Sinea.id berhak menurunkan film sementara atau permanen tanpa pemberitahuan lebih dulu. Pembuat film akan diberi tahu setelahnya beserta alasan penurunan, dan dapat menanggapi sesuai prosedur di halaman Copyright.',
    ],
  },
  {
    title: '10. Pernyataan dan Jaminan Pembuat Film',
    paragraphs: ['Dengan mengirim film, Anda menyatakan dan menjamin bahwa:'],
    bullets: [
      'Film adalah karya orisinal dan Anda berhak penuh mendaftarkannya, yang dibuktikan dengan Surat Pernyataan Keaslian Karya yang ditandatangani minimal oleh Produser dan Sutradara.',
      'Seluruh unsur dalam film (musik, gambar, naskah, rekaman, aset visual, font, dan lainnya) bebas hak cipta atau telah memperoleh izin tertulis dari pemegang haknya, termasuk izin penayangan daring dan publik.',
      'Seluruh pemeran, narasumber, dan pihak yang tampil telah memberi persetujuan penayangan.',
      'Film tidak melanggar hukum, hak pribadi, atau hak pihak ketiga.',
      'Seluruh informasi yang Anda berikan saat pendaftaran benar.',
    ],
  },
  {
    title: '11. Data Pribadi dan Dokumentasi',
    paragraphs: [
      'Data peserta digunakan untuk pendaftaran, penjurian, komunikasi, dan publikasi Festival. Anda setuju nama, nama sekolah atau institusi, serta foto atau dokumentasi kegiatan dipublikasikan oleh Penyelenggara dan Sinea.id. Rincian pengelolaan data ada di Privacy Policy.',
    ],
  },
  {
    title: '12. Pembayaran dan Pengembalian Dana',
    paragraphs: ['Biaya, metode, dan status pembayaran diatur dalam Payment Policy. Pengembalian dana diatur dalam Refund Policy.'],
  },
  {
    title: '13. Penghentian dan Pembatasan Akun',
    paragraphs: [
      'Sinea.id dapat membatasi atau menghentikan akun yang melanggar syarat ini, misalnya memberikan data atau dokumen palsu, melanggar hak cipta, atau mengunggah konten terlarang. Sinea.id memberi tahu Anda lewat email terdaftar, kecuali jika hukum melarangnya. Anda dapat menutup akun dengan menghubungi dukungan.',
    ],
  },
  {
    title: '14. Tanggung Jawab',
    paragraphs: [
      'Sinea.id berupaya menjaga layanan tetap tersedia, tetapi dapat terjadi gangguan karena pemeliharaan atau hal di luar kendali kami. Sinea.id bertanggung jawab atas kerugian yang timbul akibat kesalahan atau kelalaian Sinea.id sesuai hukum yang berlaku.',
      'Pembuat film bertanggung jawab penuh atas isi dan keaslian filmnya, termasuk klaim hak cipta, pencemaran nama baik, hak potret, dan hak pihak ketiga lainnya. Penyelenggara dan Sinea.id tidak menanggung akibat hukum dari film yang didaftarkan. Pembuat film membebaskan Penyelenggara, Sinea.id, panitia, juri, dan mitra dari tuntutan, gugatan, kerugian, dan biaya hukum yang timbul akibat film atau pernyataan pembuat film, dan wajib membantu menyelesaikan klaim, termasuk menyediakan bukti izin. Sinea.id tidak bertanggung jawab atas komentar yang dibuat pihak lain, selama Sinea.id telah menindaklanjuti laporan sesuai prosedur.',
    ],
  },
  {
    title: '15. Hukum yang Berlaku',
    paragraphs: ['Syarat ini tunduk pada hukum Republik Indonesia. Sengketa diselesaikan melalui musyawarah.'],
  },
  {
    title: '16. Perubahan Syarat dan Kontak',
    paragraphs: [
      'Sinea.id dan Penyelenggara dapat memperbarui syarat, jadwal, dan ketentuan dengan pengumuman resmi di website Festival dan Sinea.id, beserta versi dan tanggal pembaruannya. Perubahan penting diberitahukan lewat email atau pemberitahuan di platform. Pertanyaan: sinea.hub@gmail.com.',
    ],
  },
];

export const PRIVACY_INTRO =
  'Kebijakan ini menjelaskan data pribadi apa yang dikumpulkan Sinea.id, untuk apa digunakan, dan hak Anda atas data tersebut. Pengendali data adalah PT. GARAM SERTA TERANG, alamat: Jalan Kelapa Sawit V/6, Perum Megawon RT. 002 RW. 004, Megawon, Jati, Kab. Kudus, Jawa Tengah, email: sinea.hub@gmail.com. Data peserta juga digunakan oleh Penyelenggara festival yang Anda ikuti untuk penjurian, komunikasi, dan publikasi festival.';

export const PRIVACY_COLLECTED_TABLE: TableData = {
  headers: ['Pengguna', 'Data'],
  rows: [
    ['Semua pengguna', 'Nama, alamat email, kata sandi (disimpan terenkripsi), atau akun Google jika Anda masuk dengan Google'],
    ['Penonton', 'Like dan aktivitas menonton'],
    [
      'Kontributor dan Peserta',
      'Salinan KTP (Kontributor dan Peserta Umum), Surat Keterangan Kepala Sekolah yang ditandatangani kepala sekolah (Peserta Pelajar), Surat Pernyataan Keaslian Karya (ditandatangani minimal oleh Produser dan Sutradara), nama sekolah atau institusi, data film (judul, sinopsis, produser, penulis naskah, sutradara, rumah produksi, nama pemain utama, kontak, berkas film, poster, materi promosi), foto atau dokumentasi kegiatan, riwayat dan status pembayaran, catatan persetujuan syarat (identitas, waktu, versi)',
    ],
    ['Semua pengguna', 'Data teknis seperti alamat IP, jenis perangkat dan browser, serta cookie'],
  ],
};

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: '1. Data yang Kami Kumpulkan',
    paragraphs: ['Sinea.id tidak meminta nomor kartu, PIN, atau kata sandi dompet digital. Data pembayaran tersebut diproses langsung oleh penyedia layanan pembayaran resmi (payment gateway).'],
  },
  {
    title: '2. Tujuan Penggunaan',
    bullets: [
      'Membuat dan mengelola akun, serta mengizinkan penonton menonton.',
      'Memverifikasi identitas Kontributor dan Peserta, serta status pelajar.',
      'Memproses pembayaran, menerbitkan invoice, dan menangani klaim pengembalian dana.',
      'Mengelola kurasi, penjurian, dan penayangan film.',
      'Moderasi komentar, keamanan platform, dan pencegahan penyalahgunaan.',
      'Menghubungi Anda terkait akun, pembayaran, dan layanan.',
    ],
  },
  {
    title: '3. Pembagian Data kepada Pihak Lain',
    paragraphs: ['Sinea.id tidak menjual data pribadi Anda. Data dibagikan hanya kepada:'],
    bullets: [
      'Penyedia layanan pembayaran resmi (payment gateway), untuk memproses pembayaran.',
      'Google, jika Anda memilih masuk dengan Google.',
      'Penyelenggara festival dan dewan juri, sebatas data peserta dan film yang diperlukan untuk penjurian dan komunikasi.',
      'Penyedia hosting dan infrastruktur yang kami gunakan untuk menjalankan platform (VPS Hostinger, Cloudflare).',
      'Pihak berwenang jika diwajibkan oleh hukum.',
    ],
  },
  {
    title: '4. Tampilan Data Publik dan Privasi Dokumen',
    paragraphs: [
      'Judul, sinopsis, poster, dan film peserta ditampilkan secara publik kepada penonton terdaftar sesuai Terms & Conditions. KTP dan surat sekolah hanya dapat dilihat oleh Admin Sinea yang berwenang dan tidak ditampilkan di publik.',
    ],
  },
  {
    title: '5. Cookie',
    paragraphs: ['Sinea.id memakai cookie untuk menjaga sesi login dan keamanan. Anda dapat mengatur atau menghapus cookie melalui browser, tetapi sebagian fitur dapat tidak berfungsi.'],
  },
  {
    title: '6. Penyimpanan dan Keamanan',
    paragraphs: [
      'Data disimpan selama akun Anda aktif dan selama diperlukan untuk tujuan di atas, termasuk kewajiban pencatatan transaksi. Masa simpan dokumen identitas: 12 bulan setelah festival atau periode tayang berakhir. Kami menerapkan pengamanan yang wajar, seperti enkripsi kata sandi, pembatasan akses internal, dan koneksi aman (HTTPS). Tidak ada sistem yang sepenuhnya bebas risiko.',
    ],
  },
  {
    title: '7. Hak Anda',
    paragraphs: [
      'Sesuai peraturan perlindungan data pribadi di Indonesia, Anda dapat meminta akses, perbaikan, atau penghapusan data Anda, serta menarik persetujuan pemrosesan. Kirim permintaan ke sinea.hub@gmail.com dari email yang terdaftar di akun Anda. Kami memproses permintaan Anda paling lambat 3x24 jam setelah identitas Anda terverifikasi. Beberapa data tetap disimpan jika hukum mewajibkannya, misalnya catatan transaksi.',
    ],
  },
  {
    title: '8. Anak di Bawah Umur',
    paragraphs: ['Peserta Pelajar adalah siswa SD, SMP, SMA, SMK, atau sederajat dan dapat berusia di bawah 18 tahun. Mereka wajib didampingi sekolah melalui surat keterangan kepala sekolah (lihat Terms & Conditions).'],
  },
  {
    title: '9. Perubahan Kebijakan',
    paragraphs: ['Perubahan kebijakan ditampilkan di halaman ini dengan tanggal pembaruan. Perubahan penting diberitahukan lewat email atau pemberitahuan di platform.'],
  },
];

export const REFUND_INTRO =
  'Biaya yang sudah dibayar tidak dapat dikembalikan, kecuali terjadi kesalahan dari pihak Sinea.id sebagaimana dijelaskan di bawah ini. Kebijakan ini berlaku untuk biaya pendaftaran Kontributor (Rp500.000), biaya pendaftaran Peserta Umum (Rp200.000), Peserta Pelajar (Rp100.000), dan kuota tambahan Kontributor dan Peserta. Menonton di Sinea.id gratis, sehingga tidak ada refund untuk penonton.';

export const REFUND_SECTIONS: LegalSection[] = [
  {
    title: '1. Pengembalian Dana Diberikan Jika',
    bullets: [
      'Pembayaran berstatus Paid, tetapi akun atau kuota Anda tidak aktif karena kesalahan sistem Sinea.id dan tidak dapat diperbaiki dalam 3x24 jam.',
      'Terjadi pembayaran ganda atau salah tagih. Yang dikembalikan adalah selisih atau kelebihan pembayaran.',
      'Festival dibatalkan oleh penyelenggara sebelum film Peserta dinilai (khusus Peserta; jalur Kontributor tidak terikat dengan festival).',
    ],
  },
  {
    title: '2. Pengembalian Dana Tidak Diberikan Jika',
    bullets: [
      'Anda berubah pikiran, atau salah memilih peran atau kategori saat mendaftar.',
      'Film tidak lolos syarat teknis, atau ditolak panitia karena memuat unsur SARA, rasisme, pornografi, atau ujaran kebencian.',
      'Pendaftaran atau dokumen Anda tidak lolos verifikasi, termasuk dokumen palsu atau status pelajar yang tidak terpenuhi.',
      'Kuota film sudah terpakai.',
      'Terjadi pelanggaran aturan, misalnya pelanggaran hak cipta, dokumen palsu, atau tidak memenuhi syarat pelajar.',
      'Peserta tidak menang atau tidak terpilih dalam penjurian.',
      'Anda menarik film atau mengundurkan diri setelah pendaftaran selesai.',
    ],
  },
  {
    title: '3. Cara Mengajukan Klaim',
    numbered: [
      'Kirim email ke sinea.hub@gmail.com paling lambat 7 hari setelah pembayaran.',
      'Sertakan nama akun, peran, waktu dan nominal pembayaran, bukti bayar, dan penjelasan masalah.',
      'Sinea.id menjawab dalam 1x24 jam dan menyelesaikan peninjauan dalam 7 hari kerja.',
    ],
  },
  {
    title: '4. Urutan Penyelesaian',
    paragraphs: [
      'Untuk kegagalan sistem, Sinea.id lebih dulu memperbaiki atau mengaktifkan ulang akun atau kuota Anda dalam 3x24 jam. Jika tidak berhasil, Sinea.id mengembalikan dana. Untuk Festival yang dibatalkan, pengembalian dana dilakukan penuh.',
    ],
  },
  {
    title: '5. Cara dan Estimasi Pengembalian Dana',
    paragraphs: [
      'Sistem pengembalian dana melalui penyedia layanan pembayaran resmi (payment gateway) bergantung pada metode pembayaran yang digunakan pelanggan. Untuk pembayaran menggunakan kartu kredit, e-wallet (GoPay, DANA, OVO, dan ShopeePay), serta QRIS, refund dapat diproses melalui penyedia layanan pembayaran sesuai ketentuan masing-masing penyedia. Sementara itu, pembayaran melalui transfer bank atau Virtual Account perlu dikembalikan secara manual oleh pihak Sinea ke rekening pelanggan.',
      'Estimasi waktu pengembalian dana berbeda-beda, yaitu sekitar 7-14 hari kerja untuk kartu kredit, hingga 20 hari kerja untuk e-wallet, dan sekitar 15-20 hari kerja untuk QRIS. Untuk transfer bank atau Virtual Account, waktunya bergantung pada proses pengembalian manual oleh Sinea.',
      'Terkait biaya, ketentuannya mengikuti metode pembayaran yang digunakan. Sebagai kebijakan Sinea, biaya refund ditanggung oleh pihak Sinea sehingga pelanggan menerima pengembalian dana secara penuh apabila klaim disetujui.',
    ],
  },
];

export const PAYMENT_INTRO =
  'Kebijakan Pembayaran ini mengatur semua transaksi pembayaran di Sinea.id, platform tontonan film karya sineas independen Indonesia. Kebijakan berlaku bagi Kontributor dan Peserta festival (kategori Umum dan Pelajar), dan dibaca bersama Terms & Conditions, Privacy Policy, dan Refund Policy. Sinea.id adalah program yang dikelola oleh PT GARAM SERTA TERANG, beralamat di Jalan Kelapa Sawit V/6, Perum Megawon RT 002/RW 004, Megawon, Jati, Kabupaten Kudus, Jawa Tengah. Email dukungan pembayaran: sinea.hub@gmail.com.';

export const PAYMENT_FEES_TABLE: TableData = {
  headers: ['Peran', 'Biaya', 'Cakupan'],
  rows: [
    ['Kontributor', 'Rp500.000', 'Biaya pendaftaran sebagai Kontributor, kuota 2 film'],
    ['Peserta Umum', 'Rp200.000', 'Biaya pendaftaran kategori Umum, 1 film per peserta'],
    ['Peserta Pelajar', 'Rp100.000', 'Biaya pendaftaran kategori Pelajar, 1 film per peserta'],
    ['Kuota tambahan', 'Sesuai tarif paket pendaftaran awal', 'Kontributor: Rp500.000 (+2 film); Peserta Umum: Rp200.000 (+1 film); Peserta Pelajar: Rp100.000 (+1 film)'],
  ],
};

export const PAYMENT_STATUS_TABLE: TableData = {
  headers: ['Status', 'Arti'],
  rows: [
    ['Pending', 'Tagihan terbit dan menunggu pembayaran'],
    ['Paid', 'Pembayaran diterima dan terkonfirmasi'],
    ['Failed', 'Pembayaran gagal diproses'],
    ['Expired', 'Batas waktu pembayaran terlewati'],
  ],
};

export const PAYMENT_SECTIONS: LegalSection[] = [
  {
    title: '1. Siapa yang Membayar',
    paragraphs: [
      'Penonton tidak dikenai biaya apa pun. Menonton gratis, dan penonton hanya perlu mendaftar dan login. Sinea.id tidak menjual langganan, koin, atau fitur berbayar kepada penonton.',
      'Biaya hanya dikenakan kepada pembuat film melalui dua jalur terpisah, masing-masing dengan sistem login sendiri:',
    ],
    bullets: [
      'Kontributor: membayar biaya pendaftaran sebagai Kontributor. Film tayang di Sinea.id sesuai periode yang ditetapkan untuk Kontributor.',
      'Peserta: membayar biaya pendaftaran festival, kategori Umum atau Pelajar. Film ditayangkan di Sinea.id sesuai jadwal festival.',
    ],
  },
  {
    title: '2. Daftar Biaya (IDR)',
    paragraphs: [
      'Biaya Kontributor adalah biaya pendaftaran dan layanan penayangan. Biaya ini bukan investasi, tidak menghasilkan bagi hasil atau imbal balik keuangan, dan tidak menjadikan Kontributor pemilik atau pemegang saham Sinea.id.',
      'Nominal tagihan ditetapkan oleh sistem Sinea.id dan tidak dapat diubah oleh pengguna. Jika ada pajak atau biaya layanan penyedia pembayaran yang dibebankan, jumlahnya tercantum pada rincian tagihan sebelum pembayaran.',
    ],
  },
  {
    title: '3. Penyedia dan Metode Pembayaran',
    paragraphs: [
      'Sistem pembayaran Sinea.id bekerja sama dengan penyedia layanan pembayaran resmi (payment gateway) untuk memproses transaksi online. Pengguna dapat melakukan pembayaran melalui beberapa metode, seperti transfer bank atau Virtual Account (BCA, BNI, BRI, Mandiri, dan Permata), dompet digital (GoPay, ShopeePay, DANA, dan OVO), QRIS. Ketersediaan metode pembayaran mengikuti metode yang telah diaktifkan pada sistem pembayaran Sinea.id.',
      'Sinea.id tidak menyimpan nomor kartu, PIN, atau kata sandi dompet digital Anda. Data tersebut diproses langsung oleh penyedia layanan pembayaran resmi (payment gateway) dan penyedia metode pembayaran yang Anda pilih.',
    ],
  },
  {
    title: '4. Alur dan Status Pembayaran',
    paragraphs: [
      'Alur pendaftaran: buat akun dan pilih jalur, lakukan pembayaran, tunggu aktivasi atau verifikasi admin, isi data peserta dan dokumen pendukung (KTP; untuk Pelajar, surat pendampingan kepala sekolah), setujui form agreement, lalu tunggu verifikasi dari panitia.',
      'Status Paid ditetapkan setelah Sinea.id menerima konfirmasi pembayaran dari penyedia layanan pembayaran resmi (payment gateway) dan memverifikasinya. Bukti transfer atau tangkapan layar saja tidak mengubah status transaksi.',
    ],
  },
  {
    title: '5. Tagihan Kedaluwarsa dan Tagihan Ulang',
    paragraphs: [
      'Tagihan yang melewati batas waktu berstatus Expired. Anda dapat meminta tagihan ulang dari akun Anda selama pendaftaran masih dibuka. Batas waktu pembayaran: 72 jam. Pembayaran setelah tagihan Expired tidak otomatis mengaktifkan akun. Hubungi dukungan pembayaran dengan bukti bayar agar dapat ditinjau.',
    ],
  },
  {
    title: '6. Invoice, Riwayat, dan Aktivasi Akun',
    paragraphs: [
      'Setelah pembayaran berstatus Paid, Anda dapat mengunduh invoice dan melihat riwayat pembayaran dari akun Anda. Akun berstatus menunggu sampai verifikasi dokumen dan pembayaran valid selesai. Setelah keduanya terpenuhi, akun terbuka dan Anda dapat mengirim film sesuai kuota.',
    ],
  },
  {
    title: '7. Pembayaran Ganda, Salah Tagih, dan Gangguan Sistem',
    paragraphs: [
      'Jika terjadi pembayaran ganda, salah tagih, atau pembayaran berhasil tetapi akun atau kuota tidak aktif karena gangguan sistem, hubungi dukungan pembayaran dengan nama akun, waktu pembayaran, dan bukti bayar. Sinea.id meninjau laporan dalam 3x24 jam. Jika masalah tidak dapat diselesaikan dalam waktu itu, pembayaran Anda dikembalikan sesuai Refund Policy.',
    ],
  },
  {
    title: '8. Keamanan',
    paragraphs: [
      'Nominal tagihan dikunci di sisi server, sehingga tidak dapat diubah dari browser Anda. Sinea.id hanya menerima konfirmasi pembayaran yang lolos verifikasi tanda tangan (signature) dari penyedia layanan pembayaran resmi (payment gateway). Sinea.id tidak pernah meminta PIN, OTP, atau kata sandi Anda. Bayar hanya melalui halaman pembayaran resmi di sinea.id.',
    ],
  },
  {
    title: '9. Perubahan Kebijakan dan Kontak',
    paragraphs: [
      'Sinea.id dapat memperbarui kebijakan ini. Versi terbaru ditampilkan di halaman ini beserta tanggal pembaruannya, dan perubahan tidak berlaku surut untuk transaksi yang sudah dibayar. Pertanyaan tentang pembayaran: sinea.hub@gmail.com.',
    ],
  },
];

export const HELP_FAQS: FaqItem[] = [
  {
    question: 'Apakah menonton di Sinea.id berbayar?',
    answer: 'Tidak. Menonton gratis. Anda hanya perlu mendaftar dan login. Tamu (guest) tidak dapat menonton.',
  },
  {
    question: 'Siapa yang perlu membayar?',
    answer: 'Hanya pembuat film yang mendaftar sebagai Kontributor atau Peserta festival.',
  },
  {
    question: 'Berapa biayanya?',
    answer: 'Kontributor Rp500.000 (kuota 2 film). Peserta Umum Rp200.000 per film. Peserta Pelajar Rp100.000 per film.',
  },
  {
    question: 'Bagaimana cara mendaftar?',
    answer: 'Buka halaman pendaftaran di sinea.id. Pilih jalur, bayar, tunggu aktivasi atau verifikasi admin, isi data, unggah film dan dokumen, setujui form agreement, lalu tunggu verifikasi panitia.',
  },
  {
    question: 'Kapan pendaftaran dibuka dan ditutup?',
    answer: 'Jadwal tiap festival tercantum pada halaman pendaftaran dan Juknis festival tersebut.',
  },
  {
    question: 'Film seperti apa yang bisa didaftarkan?',
    answer: 'Untuk Peserta, syarat film (tema, genre fiksi, durasi 10–20 menit, tahun produksi, bahasa, format file) mengikuti Juknis festival. Untuk Kontributor, tidak terikat festival: tema dan genre bebas (termasuk dokumenter dan animasi), dengan batas durasi maksimal 30 menit. Film tidak boleh memuat unsur SARA, pornografi, ujaran kebencian, atau pelanggaran hak pihak lain.',
  },
  {
    question: 'Dokumen apa yang diperlukan?',
    answer: 'KTP (untuk Kontributor dan Peserta Umum), surat pendampingan yang ditandatangani kepala sekolah (untuk Peserta Pelajar), serta Surat Pernyataan Keaslian Karya yang ditandatangani minimal oleh Produser dan Sutradara.',
  },
  {
    question: 'Kapan film saya tayang?',
    answer: 'Peserta: setelah lolos verifikasi panitia, selama 7 Januari 2027 sampai 30 Juni 2027 (atau sejak film lolos verifikasi bila lebih lambat dari 7 Januari 2027). Kontributor: setelah lolos kurasi panitia kontributor, tayang selama 7 bulan sejak tanggal tayang hari pertama. Film diturunkan setelah Masa Penayangan berakhir.',
  },
  {
    question: 'Apakah hak cipta film saya berpindah ke Sinea.id?',
    answer: 'Tidak. Hak cipta tetap milik pembuat film. Sinea.id dan penyelenggara festival hanya memegang lisensi penayangan non-eksklusif tanpa royalti selama Masa Penayangan.',
  },
  {
    question: 'Apakah ada hadiah?',
    answer: 'Bila festival memberikan hadiah, rinciannya tercantum pada Juknis festival tersebut.',
  },
  {
    question: 'Apakah Kontributor ikut dinilai juri?',
    answer: 'Tidak. Kontributor tidak dinilai dan tidak berhak atas hadiah.',
  },
  {
    question: 'Saya sudah membayar tetapi akun belum aktif.',
    answer: 'Tunggu aktivasi admin. Jika lebih dari 1x24 jam, hubungi dukungan pembayaran dengan bukti bayar.',
  },
  {
    question: 'Tagihan saya kedaluwarsa.',
    answer: 'Minta tagihan ulang dari akun Anda selama pendaftaran masih dibuka. Batas pembayaran 72 jam.',
  },
  {
    question: 'Bisakah saya meminta refund?',
    answer: 'Biaya tidak dapat dikembalikan, kecuali ada kesalahan dari pihak Sinea.id atau festival dibatalkan secara keseluruhan. Lihat Refund Policy.',
  },
  {
    question: 'Bagaimana jika saya menarik film?',
    answer: 'Film dapat diturunkan atas permintaan, tetapi biaya tidak dikembalikan.',
  },
  {
    question: 'Ada pelanggaran hak cipta pada film di Sinea.id.',
    answer: 'Kirim laporan ke Copyright Agent sesuai halaman Copyright. Film dapat diturunkan sementara selama klaim ditinjau.',
  },
  {
    question: 'Bagaimana data pribadi saya digunakan?',
    answer: 'Lihat Privacy Policy. Permintaan akses atau penghapusan data dikirim ke sinea.hub@gmail.com.',
  },
];
