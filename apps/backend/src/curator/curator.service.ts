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

const LEAD_CURATOR_EMAIL = 'melly@sinea.id';
const TOTAL_CURATORS = 3;
const MAX_CURATOR_SCORE = 300;

@Injectable()
export class CuratorService {
  constructor(private readonly prisma: PrismaService) {}

  private canVerifyAdministration(email?: string, role?: string): boolean {
    if (role === Role.admin || role === Role.superadmin) return true;
    return (email || '').trim().toLowerCase() === LEAD_CURATOR_EMAIL;
  }

  async listPesertaSubmissions(
    curatorId: number,
    curatorEmail?: string,
    callerRole?: string,
  ) {
    const canVerifyAdmin = this.canVerifyAdministration(curatorEmail, callerRole);
    const submissions = await this.prisma.filmSubmission.findMany({
      where: {
        ownerRole: { in: [Role.peserta_umum, Role.peserta_pelajar] },
        // Film yang belum diverifikasi administrasi oleh Kurator 1 (Melly) disembunyikan dari Kurator 2 & 3
        ...(canVerifyAdmin ? {} : { adminPassed: true }),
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
        maxPossibleScore: MAX_CURATOR_SCORE,
        maxCurators: TOTAL_CURATORS,
        canVerifyAdmin,
        myAssessment,
      };
    });
  }

  async passAdministration(
    submissionId: number,
    curatorId: number,
    curatorEmail?: string,
    callerRole?: string,
  ) {
    if (!this.canVerifyAdministration(curatorEmail, callerRole)) {
      throw new ForbiddenException(
        'Hanya Kurator 1 (melly@sinea.id) yang memiliki akses cek dan verifikasi administrasi film.',
      );
    }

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
    if (!existingOwn && sub.assessments.length >= TOTAL_CURATORS) {
      throw new BadRequestException(
        `Kuota penilaian ${TOTAL_CURATORS} kurator untuk film ini sudah penuh.`,
      );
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
          note: `Penilaian kurator (${curatorCount}/${TOTAL_CURATORS}): ${dto.predicate} (Skor: ${resolvedScore}/100). Total sementara: ${totalCuratorScore}/${MAX_CURATOR_SCORE}.`,
          actorId: curatorId,
        },
      });

      return {
        assessment,
        totalCuratorScore,
        maxPossibleScore: MAX_CURATOR_SCORE,
        curatorCount,
        status: updatedSub.status,
      };
    });

    return {
      message: 'Penilaian kurator berhasil disimpan.',
      ...result,
    };
  }

  async approveCuration(
    submissionId: number,
    curatorId: number,
    curatorEmail?: string,
    callerRole?: string,
  ) {
    if (!this.canVerifyAdministration(curatorEmail, callerRole)) {
      throw new ForbiddenException(
        'Hanya Kurator 1 (melly@sinea.id) yang dapat menetapkan kelolosan akhir kurasi.',
      );
    }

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

    if (sub.assessments.length < TOTAL_CURATORS) {
      throw new BadRequestException(
        `Seluruh ${TOTAL_CURATORS} kurator harus memberi bintang terlebih dahulu (${sub.assessments.length}/${TOTAL_CURATORS} selesai).`,
      );
    }

    if (sub.curationPassed) {
      return {
        message: 'Film sudah berstatus Lolos Kurasi.',
        submission: sub,
      };
    }

    if (sub.status === SubmissionStatus.REJECTED) {
      throw new BadRequestException(
        'Film ini sudah ditetapkan Tidak Lolos Kurasi.',
      );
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
          note: 'Kurator 1 (Melly) menyetujui & menetapkan film Lolos Kurasi.',
          actorId: curatorId,
        },
      });

      return saved;
    });

    return {
      message: 'Film berhasil dipastikan Lolos Kurasi.',
      submission: updated,
    };
  }

  async rejectCuration(
    submissionId: number,
    curatorId: number,
    curatorEmail?: string,
    callerRole?: string,
    note?: string,
  ) {
    if (!this.canVerifyAdministration(curatorEmail, callerRole)) {
      throw new ForbiddenException(
        'Hanya Kurator 1 (melly@sinea.id) yang dapat menetapkan keputusan kurasi.',
      );
    }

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

    if (sub.assessments.length < TOTAL_CURATORS) {
      throw new BadRequestException(
        `Seluruh ${TOTAL_CURATORS} kurator harus memberi penilaian terlebih dahulu (${sub.assessments.length}/${TOTAL_CURATORS} selesai).`,
      );
    }

    if (sub.curationPassed) {
      throw new BadRequestException(
        'Film ini sudah ditetapkan Lolos Kurasi.',
      );
    }

    if (sub.status === SubmissionStatus.REJECTED) {
      return {
        message: 'Film sudah berstatus Tidak Lolos Kurasi.',
        submission: sub,
      };
    }

    const cleanNote =
      note?.trim() || 'Kurator 1 (Melly) menetapkan film Tidak Lolos Kurasi.';

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.filmSubmission.update({
        where: { id: submissionId },
        data: {
          curationPassed: false,
          status: SubmissionStatus.REJECTED,
          revisionNote: cleanNote,
          reviewedBy: curatorId,
          reviewedAt: new Date(),
        },
      });

      if (sub.publishedFilmId) {
        await tx.film.update({
          where: { id: sub.publishedFilmId },
          data: { is_published: false },
        });
      }

      await tx.submissionHistory.create({
        data: {
          submissionId,
          status: SubmissionStatus.REJECTED,
          note: cleanNote,
          actorId: curatorId,
        },
      });

      return saved;
    });

    return {
      message: 'Film ditetapkan Tidak Lolos Kurasi.',
      submission: updated,
    };
  }
}

