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
          : curatorCount >= 4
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
}

