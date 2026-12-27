import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CuratorPredicate, Role, SubmissionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AssessSubmissionDto } from './dto/assess-submission.dto';

const DEFAULT_PREDICATE_SCORE: Record<CuratorPredicate, number> = {
  kurang_baik: 25,
  cukup: 50,
  baik: 75,
  baik_sekali: 100,
};

@Injectable()
export class CuratorService {
  constructor(private readonly prisma: PrismaService) {}

  async listPesertaSubmissions(curatorId: number) {
    const submissions = await this.prisma.filmSubmission.findMany({
      where: {
        ownerRole: { in: [Role.peserta_umum, Role.peserta_pelajar] },
      },
      include: {
        creator: {
          select: {
            id: true,
            fullName: true,
            phName: true,
            schoolName: true,
            roleTarget: true,
          },
        },
        assessments: {
          include: {
            curator: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });

    return submissions.map((sub) => {
      const myAssessment = sub.assessments.find((a) => a.curatorId === curatorId) || null;
      return {
        ...sub,
        maxPossibleScore: 400,
        maxCurators: 4,
        myAssessment,
      };
    });
  }

  async passAdministration(submissionId: number, curatorId: number) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
    });

    if (!sub) {
      throw new NotFoundException('Pengajuan film peserta tidak ditemukan.');
    }

    if (
      sub.ownerRole !== Role.peserta_umum &&
      sub.ownerRole !== Role.peserta_pelajar
    ) {
      throw new ForbiddenException(
        'Hanya pengajuan film Peserta yang melalui tahap lolos administrasi kurator.',
      );
    }

    if (sub.adminPassed) {
      return {
        message: 'Film sudah berstatus Lolos Administrasi.',
        submission: sub,
      };
    }

    const nextStatus =
      sub.status === SubmissionStatus.SUBMITTED
        ? SubmissionStatus.UNDER_REVIEW
        : sub.status;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          adminPassed: true,
          adminPassedBy: curatorId,
          adminPassedAt: new Date(),
          status: nextStatus,
        },
      });

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: nextStatus,
          note: 'Film dinyatakan Lolos Administrasi oleh kurator dan masuk tahap penilaian kurasi.',
          actorId: curatorId,
        },
      });

      return saved;
    });

    return {
      message: 'Film berhasil ditetapkan Lolos Administrasi.',
      submission: updated,
    };
  }

  async assessSubmission(submissionId: number, curatorId: number, dto: AssessSubmissionDto) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      include: { assessments: true },
    });

    if (!sub) {
      throw new NotFoundException('Pengajuan film peserta tidak ditemukan.');
    }

    if (sub.ownerRole !== Role.peserta_umum && sub.ownerRole !== Role.peserta_pelajar) {
      throw new ForbiddenException('Kurator FFAB hanya menilai pengajuan film dari Peserta.');
    }

    if (!sub.adminPassed) {
      throw new BadRequestException(
        'Film harus dinyatakan Lolos Administrasi terlebih dahulu sebelum dapat dinilai.',
      );
    }

    const existingOwn = sub.assessments.find((a) => a.curatorId === curatorId);
    if (!existingOwn && sub.assessments.length >= 4) {
      throw new BadRequestException('Kuota penilaian 4 kurator untuk film ini sudah penuh.');
    }

    const resolvedScore =
      typeof dto.score === 'number'
        ? dto.score
        : DEFAULT_PREDICATE_SCORE[dto.predicate as CuratorPredicate];

    const result = await this.prisma.$transaction(async (tx) => {
      const assessment = await tx.curatorAssessment.upsert({
        where: {
          submissionId_curatorId: { submissionId, curatorId },
        },
        create: {
          submissionId,
          curatorId,
          predicate: dto.predicate as CuratorPredicate,
          score: resolvedScore,
          notes: dto.notes?.trim() || null,
        },
        update: {
          predicate: dto.predicate as CuratorPredicate,
          score: resolvedScore,
          notes: dto.notes?.trim() || null,
        },
      });

      const allAssessments = await tx.curatorAssessment.findMany({
        where: { submissionId },
      });

      const totalCuratorScore = allAssessments.reduce((sum, item) => sum + item.score, 0);
      const curatorCount = allAssessments.length;
      const nextStatus =
        sub.status === SubmissionStatus.PUBLISHED
          ? SubmissionStatus.PUBLISHED
          : sub.curationPassed
          ? SubmissionStatus.ACCEPTED
          : SubmissionStatus.UNDER_REVIEW;

      const updatedSub = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          totalCuratorScore,
          curatorCount,
          status: nextStatus,
        },
      });

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: nextStatus,
          note: `Penilaian kurator (${curatorCount}/4): ${dto.predicate} (Skor: ${resolvedScore}/100). Total sementara: ${totalCuratorScore}/400.`,
          actorId: curatorId,
        },
      });

      return {
        assessment,
        totalCuratorScore,
        maxPossibleScore: 400,
        curatorCount,
        status: updatedSub.status,
      };
    });

    return {
      message: 'Penilaian kurator berhasil disimpan.',
      ...result,
    };
  }

  async approveCuration(submissionId: number, curatorId: number) {
    const sub = await this.prisma.filmSubmission.findUnique({
      where: { id: submissionId },
      include: { assessments: true },
    });

    if (!sub) {
      throw new NotFoundException('Pengajuan film peserta tidak ditemukan.');
    }

    if (!sub.adminPassed) {
      throw new BadRequestException(
        'Film belum dinyatakan Lolos Administrasi.',
      );
    }

    if (sub.assessments.length < 4) {
      throw new BadRequestException(
        `Seluruh 4 kurator harus memberi bintang terlebih dahulu (${sub.assessments.length}/4 selesai).`,
      );
    }

    if (sub.curationPassed) {
      return {
        message: 'Film sudah berstatus Lolos Kurasi.',
        submission: sub,
      };
    }

    const nextStatus = sub.publishedFilmId
      ? SubmissionStatus.PUBLISHED
      : SubmissionStatus.ACCEPTED;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          curationPassed: true,
          curationPassedBy: curatorId,
          curationPassedAt: new Date(),
          status: nextStatus,
        },
      });

      // Jika film sudah terlanjur diupload oleh admin Sinea ke katalog,
      // pindahkan kategorinya dari "dalam-masa-kurasi" ke "lolos-kurasi"
      if (sub.publishedFilmId) {
        const dalamKurasiCat = await tx.category.findFirst({
          where: {
            OR: [
              { slug: 'dalam-masa-kurasi' },
              { name: { equals: 'Film dalam Masa Kurasi', mode: 'insensitive' } },
            ],
          },
        });
        let lolosKurasiCat = await tx.category.findFirst({
          where: {
            OR: [
              { slug: 'lolos-kurasi' },
              { name: { equals: 'Film Lolos Kurasi', mode: 'insensitive' } },
            ],
          },
        });
        if (!lolosKurasiCat) {
          lolosKurasiCat = await tx.category.create({
            data: { name: 'Film Lolos Kurasi', slug: 'lolos-kurasi' },
          });
        }

        await tx.film.update({
          where: { id: sub.publishedFilmId },
          data: {
            categories: {
              ...(dalamKurasiCat
                ? { disconnect: [{ id: dalamKurasiCat.id }] }
                : {}),
              connect: [{ id: lolosKurasiCat.id }],
            },
          },
        });
      }

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: nextStatus,
          note: 'PIC Kurator menyetujui & meloloskan film menjadi Lolos Kurasi.',
          actorId: curatorId,
        },
      });

      return saved;
    });

    return {
      message: 'Film berhasil disetujui dan dinyatakan Lolos Kurasi.',
      submission: updated,
    };
  }
}

