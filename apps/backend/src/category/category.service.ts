import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoryService {
  constructor(private prisma: PrismaService) {}

  private slugify(text: string) {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-')
      .replace(/(^-+|-+$)/g, '');
  }

  async findAll() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { films: true },
        },
      },
    });
  }

  async findOne(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        films: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
    if (!category) throw new NotFoundException('Kategori tidak ditemukan');
    return category;
  }

  async create(data: { name: string; slug?: string }) {
    const trimmedName = (data.name || '').trim();
    if (!trimmedName) {
      throw new BadRequestException('Nama kategori wajib diisi');
    }

    const rawSlug = data.slug ? this.slugify(data.slug) : this.slugify(trimmedName);
    const slug = rawSlug || `kategori-${Date.now()}`;

    const existing = await this.prisma.category.findFirst({
      where: {
        OR: [
          { slug },
          { name: { equals: trimmedName, mode: 'insensitive' } },
        ],
      },
    });
    if (existing) {
      throw new ConflictException('Kategori dengan nama atau slug ini sudah ada');
    }

    return this.prisma.category.create({
      data: {
        name: trimmedName,
        slug,
      },
      include: {
        _count: {
          select: { films: true },
        },
      },
    });
  }

  async update(id: number, data: { name?: string; slug?: string }) {
    const current = await this.prisma.category.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    const updateData: { name?: string; slug?: string } = {};

    if (data.name !== undefined) {
      const trimmedName = data.name.trim();
      if (!trimmedName) {
        throw new BadRequestException('Nama kategori tidak boleh kosong');
      }
      updateData.name = trimmedName;
      updateData.slug = data.slug ? this.slugify(data.slug) : this.slugify(trimmedName);
    } else if (data.slug !== undefined) {
      updateData.slug = this.slugify(data.slug);
    }

    if (updateData.slug === '') {
      throw new BadRequestException('Slug kategori tidak valid');
    }

    if (updateData.name || updateData.slug) {
      const conflict = await this.prisma.category.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(updateData.slug ? [{ slug: updateData.slug }] : []),
            ...(updateData.name ? [{ name: { equals: updateData.name, mode: 'insensitive' as const } }] : []),
          ],
        },
      });
      if (conflict) {
        throw new ConflictException('Kategori dengan nama atau slug ini sudah ada');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({
        where: { id },
        data: updateData,
        include: {
          _count: {
            select: { films: true },
          },
        },
      });

      if (updateData.slug && updateData.slug !== current.slug) {
        await tx.homeSection.updateMany({
          where: { categorySlug: current.slug },
          data: { categorySlug: updated.slug },
        });
      }

      return updated;
    });
  }

  async remove(id: number) {
    const current = await this.prisma.category.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.homeSection.updateMany({
        where: { categorySlug: current.slug },
        data: { categorySlug: null },
      });
      return tx.category.delete({ where: { id } });
    });
  }
}
