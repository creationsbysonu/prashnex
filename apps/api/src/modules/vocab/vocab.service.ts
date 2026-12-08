import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../infra/prisma.service";

@Injectable()
export class VocabService {
  constructor(private readonly prisma: PrismaService) {}

  async listExams() {
    const exams = await this.prisma.exam.findMany({
      where: { isActive: true, vocabEntries: { some: {} } },
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        name: true,
        nameNe: true,
        _count: { select: { vocabEntries: true } },
      },
    });
    return exams.map((exam) => ({
      slug: exam.slug,
      name: exam.name,
      nameNe: exam.nameNe,
      wordCount: exam._count.vocabEntries,
    }));
  }

  async listWords(examSlug: string) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      select: { slug: true, name: true, nameNe: true },
    });
    if (!exam) throw new NotFoundException("Exam not found.");

    const words = await this.prisma.vocabEntry.findMany({
      where: { exam: { slug: examSlug } },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        word: true,
        partOfSpeech: true,
        definition: true,
        example: true,
        tip: true,
        topic: true,
      },
    });

    return { exam, words };
  }
}
