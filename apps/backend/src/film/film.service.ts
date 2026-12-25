import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFilmDto } from './dto/create-film.dto';
import { UpdateFilmDto } from './dto/update-film.dto';
import { R2Service } from '../r2/r2.service';

@Injectable()
export class FilmService {
  private readonly logger = new Logger(FilmService.name);

  constructor(
    private prisma: PrismaService,
    private r2Service: R2Service,
  ) {}

  private slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/(^-+|-+$)/g, '');
  }

  private async resolveNamedRelations(
    rawNames: string[] | undefined,
    fallbackPrefix: string,
    initialIds: number[] | undefined,
    findExisting: (name: string, slug: string) => Promise<{ id: number } | null>,
  ) {
    const connectIds = new Set<number>(initialIds || []);
    const toCreate: { name: string; slug: string }[] = [];
    const seenSlugs = new Set<string>();

    for (const rawName of rawNames || []) {
      const name = (rawName || '').trim();
      if (!name) continue;
      const slug = this.slugify(name) || `${fallbackPrefix}-${Date.now()}`;
      if (seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      const existing = await findExisting(name, slug);
      if (existing) {
        connectIds.add(existing.id);
      } else {
        toCreate.push({ name, slug });
      }
    }

    return {
      connect: Array.from(connectIds).map((id) => ({ id })),
      ...(toCreate.length > 0 ? { create: toCreate } : {}),
    };
  }

  private resolveGenreRelations(genreIds?: number[], genreNames?: string[]) {
    return this.resolveNamedRelations(genreNames, 'genre', genreIds, (name, slug) =>
      this.prisma.genre.findFirst({
        where: { OR: [{ slug }, { name: { equals: name, mode: 'insensitive' } }] },
        select: { id: true },
      }),
    );
  }

  private resolveCategoryRelations(categoryNames: string[]) {
    return this.resolveNamedRelations(categoryNames, 'kategori', undefined, (name, slug) =>
      this.prisma.category.findFirst({
        where: { OR: [{ slug }, { name: { equals: name, mode: 'insensitive' } }] },
        select: { id: true },
      }),
    );
  }

  // ==================== CREATE ====================

  /**
   * Admin buat film baru
   * - Genre dihubungkan via genreIds (many-to-many)
   * - Actor dibuat baru jika belum ada (connectOrCreate)
   */
  async create(dto: CreateFilmDto) {
    const { genreIds, genreNames, actorNames, categoryNames, scheduled_at, published_start, published_end, directorsInput, actorsInput, producersInput, productionHousesInput, ...filmData } = dto;

    const genreRelation = (genreIds?.length || genreNames?.length)
      ? await this.resolveGenreRelations(genreIds, genreNames)
      : undefined;
    const categoryRelation = categoryNames?.length
      ? await this.resolveCategoryRelations(categoryNames)
      : undefined;

    if (directorsInput?.length) {
      filmData.director = directorsInput.map(d => d.name).join(', ');
    }

    if (producersInput?.length) {
      filmData.producer = producersInput.map(p => p.name).join(', ');
    }

    if (productionHousesInput?.length) {
      filmData.production_house = productionHousesInput.map(ph => ph.name).join(', ');
      filmData.production_house_logo = productionHousesInput[0]?.logo_url || undefined;
    }

    const film = await this.prisma.film.create({
      data: {
        ...filmData,
        scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
        published_start: published_start ? this.getWibStart(published_start) : null,
        published_end: published_end ? this.getWibEnd(published_end) : null,

        // Hubungkan genre (bisa pilih yang ada atau buat baru tanpa bentrok slug/case)
        genres: genreRelation,

        // Hubungkan/buat directors
        directors: directorsInput?.length
          ? {
              create: directorsInput.map((dir) => ({
                name: dir.name,
                photo_url: dir.photo_url,
              })),
            }
          : undefined,

        // Hubungkan/buat producers
        producers: producersInput?.length
          ? {
              create: producersInput.map((prod) => ({
                name: prod.name,
                photo_url: prod.photo_url,
              })),
            }
          : undefined,

        // Buat actor baru atau hubungkan yang sudah ada
        actors: actorsInput?.length
          ? {
              create: actorsInput.map((act) => ({
                name: act.name,
                photo_url: act.photo_url,
              })),
            }
          : actorNames?.length
          ? {
              connectOrCreate: actorNames.map((name) => ({
                where: { id: 0 }, // Force create karena actor tidak punya unique name
                create: { name },
              })),
            }
          : undefined,

        // Buat kategori baru atau hubungkan yang sudah ada
        categories: categoryRelation,

        // Hubungkan/buat production houses
        production_houses: productionHousesInput?.length
          ? {
              create: productionHousesInput.map((ph) => ({
                name: ph.name,
                logo_url: ph.logo_url,
              })),
            }
          : undefined,
      },
      include: {
        genres: true,
        directors: true,
        actors: true,
        producers: true,
        categories: true,
        production_houses: true,
      },
    });

    this.logger.log(`Film created: ${film.title} (ID: ${film.id})`);
    return film;
  }

  // ==================== FIND ALL (User) ====================

  /**
   * User lihat daftar film (hanya yang published & tidak dihapus)
   * Support: search, filter genre, pagination
   */
  async findAll(query: {
    search?: string;
    genre?: string;
    category?: string;
    page?: number;
    limit?: number;
    upcoming?: boolean;
  }) {
    const { search, genre, category, page = 1, limit = 10, upcoming = false } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      is_published: true,
      is_deleted: false,
    };

    const now = new Date();

    if (upcoming) {
      // Hanya film yang dijadwalkan di masa depan (Coming Soon)
      where.OR = [
        { scheduled_at: { gt: now } },
        { published_start: { gt: now } }
      ];
    } else {
      // Hanya film yang sedang aktif tayang
      where.AND = [
        {
          OR: [
            { scheduled_at: null },
            { scheduled_at: { lte: now } }
          ]
        },
        {
          OR: [
            { published_start: null },
            { published_start: { lte: now } }
          ]
        },
        {
          OR: [
            { published_end: null },
            { published_end: { gte: now } }
          ]
        }
      ];
    }

    // Filter pencarian berdasarkan judul
    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    // Filter berdasarkan genre slug
    if (genre) {
      where.genres = { some: { slug: genre } };
    }

    // Filter berdasarkan category name / slug
    if (category) {
      where.categories = {
        some: {
          OR: [
            { slug: category },
            { name: category }
          ]
        }
      };
    }

    const [films, total] = await Promise.all([
      this.prisma.film.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          genres: true,
          directors: true,
          actors: true,
          producers: true,
          categories: true,
          production_houses: true,
        },
      }),
      this.prisma.film.count({ where }),
    ]);

    return {
      data: films,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ==================== FIND ALL (Admin) ====================

  /**
   * Admin lihat semua film (termasuk draft & deleted)
   */
  async findAllAdmin(query: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const { search, status, page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    // Filter status: published, draft, deleted
    if (status === 'published') {
      where.is_published = true;
      where.is_deleted = false;
    } else if (status === 'draft') {
      where.is_published = false;
      where.is_deleted = false;
    } else if (status === 'deleted') {
      where.is_deleted = true;
    }

    const [films, total] = await Promise.all([
      this.prisma.film.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          genres: true,
          directors: true,
          actors: true,
          producers: true,
          categories: true,
          production_houses: true,
        },
      }),
      this.prisma.film.count({ where }),
    ]);

    return {
      data: films,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ==================== FIND ONE ====================

  /**
   * Ambil detail 1 film berdasarkan ID
   */
  async findOne(id: number) {
    const film = await this.prisma.film.findUnique({
      where: { id },
      include: {
        genres: true,
        directors: true,
        actors: true,
        producers: true,
        categories: true,
        production_houses: true,
      },
    });

    if (!film) {
      throw new NotFoundException(`Film dengan ID ${id} tidak ditemukan`);
    }

    // User biasa tidak boleh lihat film yang belum published / sudah dihapus
    return film;
  }

  /**
   * Ambil detail 1 film berdasarkan slug judul atau ID numerik
   */
  async findOneBySlugOrId(identifier: string) {
    const trimmed = decodeURIComponent(identifier || '').trim();
    if (/^\d+$/.test(trimmed)) {
      return this.findOne(Number(trimmed));
    }

    const targetSlug = this.slugify(trimmed);
    if (!targetSlug) {
      throw new NotFoundException(`Film "${identifier}" tidak ditemukan`);
    }

    const candidates = await this.prisma.film.findMany({
      where: { is_deleted: false },
      select: { id: true, title: true, is_published: true },
      orderBy: [{ is_published: 'desc' }, { createdAt: 'desc' }],
    });

    const matched = candidates.find((film) => {
      const baseSlug = this.slugify(film.title);
      return baseSlug === targetSlug || `${baseSlug}-${film.id}` === targetSlug;
    });

    if (!matched) {
      throw new NotFoundException(`Film "${identifier}" tidak ditemukan`);
    }

    return this.findOne(matched.id);
  }

  // ==================== UPDATE ====================

  /**
   * Admin update data film
   * - Bisa update sebagian field saja (partial update)
   * - Genre di-replace (disconnect semua, connect yang baru)
   */
  async update(id: number, dto: UpdateFilmDto) {
    // Pastikan film ada
    await this.findOne(id);

    const { genreIds, genreNames, actorNames, categoryNames, scheduled_at, published_start, published_end, directorsInput, actorsInput, producersInput, productionHousesInput, ...filmData } = dto;

    const updateData: any = {
      ...filmData,
    };

    if (directorsInput?.length) {
      updateData.director = directorsInput.map(d => d.name).join(', ');
    }

    if (producersInput?.length) {
      updateData.producer = producersInput.map(p => p.name).join(', ');
    }

    if (productionHousesInput !== undefined) {
      if (productionHousesInput.length > 0) {
        updateData.production_house = productionHousesInput.map(ph => ph.name).join(', ');
        updateData.production_house_logo = productionHousesInput[0]?.logo_url || null;
      } else {
        updateData.production_house = null;
        updateData.production_house_logo = null;
      }
      updateData.production_houses = {
        set: [],
        ...(productionHousesInput.length > 0 && {
          create: productionHousesInput.map((ph) => ({
            name: ph.name,
            logo_url: ph.logo_url,
          })),
        }),
      };
    }

    if (scheduled_at !== undefined) {
      updateData.scheduled_at = scheduled_at ? new Date(scheduled_at) : null;
    }

    if (published_start !== undefined) {
      updateData.published_start = published_start ? this.getWibStart(published_start) : null;
    }

    if (published_end !== undefined) {
      updateData.published_end = published_end ? this.getWibEnd(published_end) : null;
    }

    // Update genre: hapus semua relasi lama, hubungkan yang baru
    if (genreIds !== undefined || genreNames !== undefined) {
      const genreRelation = await this.resolveGenreRelations(genreIds, genreNames);
      updateData.genres = {
        set: [], // Disconnect semua genre lama
        ...genreRelation,
      };
    }

    // Update directors: hapus semua relasi lama, buat yang baru
    if (directorsInput !== undefined) {
      updateData.directors = {
        set: [],
        ...(directorsInput.length > 0 && {
          create: directorsInput.map((dir) => ({
            name: dir.name,
            photo_url: dir.photo_url,
          })),
        }),
      };
    }

    // Update producers: hapus semua relasi lama, buat yang baru
    if (producersInput !== undefined) {
      updateData.producers = {
        set: [],
        ...(producersInput.length > 0 && {
          create: producersInput.map((prod) => ({
            name: prod.name,
            photo_url: prod.photo_url,
          })),
        }),
      };
    }

    // Update actor: hapus semua relasi lama, buat/hubungkan yang baru
    if (actorsInput !== undefined) {
      updateData.actors = {
        set: [],
        ...(actorsInput.length > 0 && {
          create: actorsInput.map((act) => ({
            name: act.name,
            photo_url: act.photo_url,
          })),
        }),
      };
    } else if (actorNames !== undefined) {
      updateData.actors = {
        set: [], // Disconnect semua actor lama
        ...(actorNames.length > 0 && {
          connectOrCreate: actorNames.map((name) => ({
            where: { id: 0 },
            create: { name },
          })),
        }),
      };
    }

    // Update kategori: hapus semua relasi lama, buat/hubungkan yang baru
    if (categoryNames !== undefined) {
      const categoryRelation = await this.resolveCategoryRelations(categoryNames);
      updateData.categories = {
        set: [], // Disconnect semua kategori lama
        ...categoryRelation,
      };
    }

    const film = await this.prisma.film.update({
      where: { id },
      data: updateData,
      include: {
        genres: true,
        directors: true,
        actors: true,
        producers: true,
        categories: true,
        production_houses: true,
      },
    });

    // Log update operation completion
    this.logger.log(`Film updated: ${film.title} (ID: ${film.id})`);
    return film;
  }

  // ==================== HARD DELETE ====================

  /**
   * Helper untuk menghapus file lokal
   */
  private deleteLocalFile(relativeUrl: string | null) {
    if (!relativeUrl) return;
    if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) return;

    const absolutePath = path.resolve('./public', relativeUrl);
    if (fs.existsSync(absolutePath)) {
      try {
        fs.unlinkSync(absolutePath);
        this.logger.log(`Deleted local file: ${absolutePath}`);

        // Bersihkan klip trailer jika menghapus trailer asli
        if (relativeUrl.includes('uploads/trailers/')) {
          const ext = path.extname(absolutePath);
          const base = path.basename(absolutePath, ext);
          const clipPath = path.join(path.dirname(absolutePath), `${base}-clip${ext}`);
          if (fs.existsSync(clipPath)) {
            fs.unlinkSync(clipPath);
            this.logger.log(`Deleted local trailer clip: ${clipPath}`);
          }
        }
      } catch (err: any) {
        this.logger.error(`Failed to delete local file ${absolutePath}: ${err.message}`);
      }
    }
  }

  /**
   * Hard Delete — Hapus film permanen dari database
   * sekaligus membersihkan file video di Cloudflare R2
   * dan file lokal (poster, trailer, logo)
   */
  async remove(id: number) {
    const film = await this.findOne(id);

    // 1. Hapus file lokal (poster, trailer, logo)
    this.deleteLocalFile(film.poster_url);
    this.deleteLocalFile(film.trailer_url);
    this.deleteLocalFile(film.production_house_logo);

    // 2. Hapus file video di Cloudflare R2
    // Hapus folder HLS 'films/<id>/'
    await this.r2Service.deleteHlsFolder(`films/${id}`);
    // Hapus key dekripsi 'keys/film-<id>.key'
    try {
      await this.r2Service.deleteFromStorage('keys', `film-${id}.key`);
    } catch (e: any) {
      this.logger.warn(`Could not delete key film-${id}.key from R2: ${e.message}`);
    }

    // 3. Bersihkan data relasi di database untuk menghindari foreign key constraint error
    await this.prisma.filmView.deleteMany({ where: { filmId: id } });
    await this.prisma.watchHistory.deleteMany({ where: { filmId: id } });
    await this.prisma.featuredFilm.deleteMany({ where: { filmId: id } });

    // 4. Hapus record film itu sendiri
    await this.prisma.film.delete({
      where: { id },
    });

    this.logger.log(`Film hard deleted: ${film.title} (ID: ${film.id})`);
    return { message: `Film "${film.title}" berhasil dihapus secara permanen` };
  }

  // ==================== VIEWS ====================

  /**
   * Rekam view pengguna untuk sebuah film
   * - Minimal 300 detik (5 menit)
   * - 1 user = 1 view per film per 24 jam
   */
  async recordView(filmId: number, userId: number, watched_seconds: number) {
    await this.findOne(filmId);

    // Syarat 1: Nonton minimal 5 menit (300 detik)
    if (watched_seconds < 300) {
      return { message: 'View not counted (watched less than 5 minutes)', counted: false };
    }

    // Syarat 2: Belum ada view dalam 24 jam terakhir
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const recentView = await this.prisma.filmView.findFirst({
      where: {
        filmId,
        userId,
        createdAt: {
          gte: yesterday
        }
      }
    });

    if (recentView) {
      return { message: 'View already counted in the last 24 hours', counted: false };
    }

    // Lolos kedua syarat, catat sebagai view
    await this.prisma.filmView.create({
      data: {
        filmId,
        userId,
        watched_seconds,
        counted: true
      }
    });

    return { message: 'View successfully counted', counted: true };
  }

  // ==================== FILM PURCHASE / ACCESS ====================

  async getFilmAccess(filmId: number, userId: number) {
    const film = await this.findOne(filmId);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      return {
        has_access: false,
        expires_at: null,
        coin_price: film.coin_price || 15,
        user_coins: 0,
        is_admin: false,
      };
    }

    // Admin / Superadmin always have access
    if (user.role === 'admin' || user.role === 'superadmin') {
      return {
        has_access: true,
        expires_at: null,
        coin_price: film.coin_price || 15,
        user_coins: user.coins,
        is_admin: true,
      };
    }

    const access = await this.prisma.userFilmAccess.findUnique({
      where: {
        userId_filmId: { userId, filmId },
      },
    });

    const now = new Date();
    const hasAccess = !!access && access.expires_at > now;

    return {
      has_access: hasAccess,
      expires_at: access ? access.expires_at : null,
      coin_price: film.coin_price || 15,
      user_coins: user.coins,
      is_admin: false,
    };
  }

  async getMyPurchasedFilms(userId: number) {
    const now = new Date();
    const accesses = await this.prisma.userFilmAccess.findMany({
      where: {
        userId,
        expires_at: { gt: now },
      },
      include: {
        film: {
          include: {
            genres: true,
            directors: true,
            actors: true,
            production_houses: true,
          },
        },
      },
      orderBy: { purchased_at: 'desc' },
    });

    return accesses.map((acc) => ({
      ...acc.film,
      purchased_at: acc.purchased_at,
    }));
  }

  async buyFilm(filmId: number, userId: number) {
    const film = await this.findOne(filmId);
    const coinPrice = film.coin_price || 15;

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException('User tidak ditemukan');
      }

      // Cek apakah sudah punya akses aktif
      const existingAccess = await tx.userFilmAccess.findUnique({
        where: {
          userId_filmId: { userId, filmId },
        },
      });

      const now = new Date();
      if (existingAccess && existingAccess.expires_at > now) {
        return {
          message: 'Anda sudah memiliki akses ke film ini.',
          expires_at: existingAccess.expires_at,
          coins_remaining: user.coins,
        };
      }

      // Potong koin HANYA JIKA coins >= coinPrice secara atomic di level SQL
      const updateResult = await tx.user.updateMany({
        where: {
          id: userId,
          coins: { gte: coinPrice },
        },
        data: {
          coins: {
            decrement: coinPrice,
          },
        },
      });

      if (updateResult.count === 0) {
        throw new BadRequestException(
          `Koin Anda tidak cukup (${user.coins} koin). Harga film ini adalah ${coinPrice} koin. Silakan top up koin dahulu.`
        );
      }

      // 30 hari akses
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      const userAccess = await tx.userFilmAccess.upsert({
        where: {
          userId_filmId: { userId, filmId },
        },
        create: {
          userId,
          filmId,
          coins_spent: coinPrice,
          expires_at: expiresAt,
        },
        update: {
          coins_spent: coinPrice,
          expires_at: expiresAt,
          purchased_at: now,
        },
      });

      const updatedUser = await tx.user.findUnique({ where: { id: userId } });

      this.logger.log(`User ${userId} bought film ${filmId} for ${coinPrice} coins. Expires at ${expiresAt}`);

      return {
        success: true,
        message: `Berhasil membeli akses film "${film.title}" selama 30 hari!`,
        expires_at: userAccess.expires_at,
        coins_remaining: updatedUser?.coins ?? 0,
      };
    });
  }

  // ==================== LIKES (PRIVAT UNTUK PENONTON, STATISTIK UNTUK ADMIN) ====================

  async toggleLike(filmId: number, userId: number) {
    await this.findOne(filmId);

    const existing = await this.prisma.filmLike.findUnique({
      where: { userId_filmId: { userId, filmId } },
    });

    if (existing) {
      await this.prisma.filmLike.delete({
        where: { id: existing.id },
      });
      return { liked: false };
    }

    await this.prisma.filmLike.create({
      data: { userId, filmId },
    });
    return { liked: true };
  }

  async getLikeStatus(filmId: number, userId: number) {
    const existing = await this.prisma.filmLike.findUnique({
      where: { userId_filmId: { userId, filmId } },
    });
    return { liked: !!existing };
  }

  async getAdminFilmLikes() {
    const films = await this.prisma.film.findMany({
      where: { is_deleted: false },
      select: {
        id: true,
        title: true,
        source_type: true,
        is_published: true,
        _count: {
          select: { likes: true },
        },
      },
      orderBy: { id: 'desc' },
    });

    return films.map((f) => ({
      filmId: f.id,
      title: f.title,
      source_type: f.source_type,
      is_published: f.is_published,
      total_likes: f._count.likes,
    }));
  }

  private getWibStart(dateInput: string | Date): Date {
    const dateStr = typeof dateInput === 'string' ? dateInput : dateInput.toISOString();
    const datePart = dateStr.substring(0, 10);
    return new Date(`${datePart}T00:01:00+07:00`);
  }

  private getWibEnd(dateInput: string | Date): Date {
    const dateStr = typeof dateInput === 'string' ? dateInput : dateInput.toISOString();
    const datePart = dateStr.substring(0, 10);
    const [year, month, day] = datePart.split('-').map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    d.setUTCDate(d.getUTCDate() - 1);
    const prevYear = d.getUTCFullYear();
    const prevMonth = String(d.getUTCMonth() + 1).padStart(2, '0');
    const prevDay = String(d.getUTCDate()).padStart(2, '0');
    const prevDatePart = `${prevYear}-${prevMonth}-${prevDay}`;
    return new Date(`${prevDatePart}T23:59:59+07:00`);
  }
}

