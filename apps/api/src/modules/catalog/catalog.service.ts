import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../infra/prisma.service";
import { SupabaseStorageService } from "../../infra/supabase-storage.service";

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
  ) {}

  async listExams() {
    const exams = await this.prisma.exam.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        versions: {
          where: { isActive: true },
          select: {
            id: true,
            version: true,
            subjects: {
              where: { isActive: true },
              select: {
                id: true,
                sections: {
                  where: { isActive: true },
                  select: {
                    id: true,
                    topics: {
                      where: { isActive: true },
                      select: {
                        id: true,
                        nameNe: true,
                        _count: {
                          select: {
                            questions: { where: { status: "PUBLISHED", deletedAt: null } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    return exams.map((exam) => {
      const topics = exam.versions.flatMap((version) =>
        version.subjects.flatMap((subject) =>
          subject.sections.flatMap((section) => section.topics),
        ),
      );
      const hasNepali =
        Boolean(exam.nameNe) || topics.some((topic) => Boolean(topic.nameNe));
      return {
        id: exam.id,
        slug: exam.slug,
        name: exam.name,
        nameNe: exam.nameNe,
        tagline: exam.tagline,
        description: exam.description,
        version: exam.versions[0]?.version ?? null,
        questionCount: topics.reduce((sum, topic) => sum + topic._count.questions, 0),
        topicCount: topics.length,
        languages: hasNepali ? ["en", "ne"] : ["en"],
      };
    });
  }

  async getExam(slug: string) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug, isActive: true },
      include: {
        versions: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          include: {
            subjects: {
              where: { isActive: true },
              orderBy: { sortOrder: "asc" },
              include: {
                sections: {
                  where: { isActive: true },
                  orderBy: { sortOrder: "asc" },
                  include: {
                    topics: {
                      where: { isActive: true },
                      orderBy: { sortOrder: "asc" },
                      include: {
                        _count: {
                          select: {
                            questions: { where: { status: "PUBLISHED", deletedAt: null } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        templates: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          include: { sections: { select: { questionCount: true, durationMinutes: true } } },
        },
      },
    });

    if (!exam) throw new NotFoundException("Exam not found.");

    const examNotes = await this.prisma.examNote.findMany({
      where: { examSlug: exam.slug, isPublished: true },
      orderBy: { createdAt: "asc" },
    });

    const version = exam.versions[0];
    const subjects =
      version?.subjects.map((subject) => ({
        slug: subject.slug,
        name: subject.name,
        nameNe: subject.nameNe,
        sections: subject.sections.map((section) => ({
          slug: section.slug,
          name: section.name,
          nameNe: section.nameNe,
          topics: section.topics.map((topic) => ({
            id: topic.id,
            slug: topic.slug,
            name: topic.name,
            nameNe: topic.nameNe,
            questionCount: topic._count.questions,
          })),
        })),
      })) ?? [];

    const topics = subjects.flatMap((subject) => subject.sections.flatMap((section) => section.topics));
    const totalQuestions = topics.reduce((sum, topic) => sum + topic.questionCount, 0);
    const hasNepali = Boolean(exam.nameNe) || topics.some((topic) => Boolean(topic.nameNe));

    return {
      id: exam.id,
      slug: exam.slug,
      name: exam.name,
      nameNe: exam.nameNe,
      tagline: exam.tagline,
      description: exam.description,
      descriptionNe: exam.descriptionNe,
      version: version?.version ?? null,
      languages: hasNepali ? ["en", "ne"] : ["en"],
      totalQuestions,
      topicCount: topics.length,
      subjects,
      notes: examNotes.map((note) => ({
        id: note.id,
        title: note.title,
        description: note.description,
        category: note.category,
        subjectSlug: note.subjectSlug,
        sectionSlug: note.sectionSlug,
        fileName: note.fileName,
        mimeType: note.mimeType,
        size: note.size,
        url: this.storage.publicObjectUrl(note.storageKey),
        createdAt: note.createdAt,
      })),
      templates: exam.templates.map((template) => ({
        slug: template.slug,
        name: template.name,
        description: template.description,
        durationMinutes: template.durationMinutes,
        questionCount: template.sections.reduce((sum, section) => sum + section.questionCount, 0),
        releasePolicy: template.releasePolicy,
        proctoringSignals: template.proctoringSignals,
      })),
    };
  }
}
