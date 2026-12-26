import { Injectable } from "@nestjs/common";
import type { SessionUser } from "../../common/request-types";
import { PrismaService } from "../../infra/prisma.service";

export interface NotificationItem {
  key: string;
  kind: "notice" | "notes" | "account";
  category: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  unread: boolean;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(user?: SessionUser) {
    const items: NotificationItem[] = [];
    const readKeys = new Set<string>();

    const notices = await this.prisma.notice.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      take: 30,
    });

    let examSlugs: string[] = [];
    let examNames = new Map<string, string>();
    if (user) {
      const reads = await this.prisma.notificationRead.findMany({
        where: { userId: user.id },
        select: { key: true },
      });
      for (const row of reads) readKeys.add(row.key);

      const userExams = await this.prisma.userExam.findMany({
        where: { userId: user.id },
        select: { exam: { select: { slug: true, name: true } } },
      });
      examSlugs = userExams.map((entry) => entry.exam.slug);
      examNames = new Map(userExams.map((entry) => [entry.exam.slug, entry.exam.name]));
    }

    for (const notice of notices) {
      const key = `notice:${notice.id}`;
      items.push({
        key,
        kind: "notice",
        category: notice.category,
        title: notice.title,
        body: notice.body,
        href: "/notices",
        createdAt: (notice.publishedAt ?? notice.createdAt).toISOString(),
        unread: !readKeys.has(key),
      });
    }

    if (user) {
      if (examSlugs.length > 0) {
        const notes = await this.prisma.examNote.findMany({
          where: { examSlug: { in: examSlugs }, isPublished: true },
          orderBy: { createdAt: "desc" },
          take: 30,
        });
        for (const note of notes) {
          const key = `note:${note.id}`;
          const examName = examNames.get(note.examSlug) ?? note.examSlug;
          items.push({
            key,
            kind: "notes",
            category: note.category,
            title: `New note: ${note.title}`,
            body: note.description ?? `New study material was uploaded for ${examName}.`,
            href: `/exams/${note.examSlug}#notes`,
            createdAt: note.createdAt.toISOString(),
            unread: !readKeys.has(key),
          });
        }
      }

      const userNotifications = await this.prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
      for (const entry of userNotifications) {
        const key = `account:${entry.id}`;
        items.push({
          key,
          kind: "account",
          category: entry.type,
          title: entry.title,
          body: entry.body,
          href: "/dashboard",
          createdAt: entry.createdAt.toISOString(),
          unread: !entry.readAt && !readKeys.has(key),
        });
      }
    }

    items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const trimmed = items.slice(0, 40);
    return {
      signedIn: Boolean(user),
      items: trimmed,
      unreadCount: trimmed.filter((item) => item.unread).length,
    };
  }

  async markRead(userId: string, keys: string[]) {
    const unique = [...new Set(keys.map((key) => key.trim()).filter(Boolean))].slice(0, 200);
    if (unique.length > 0) {
      await this.prisma.notificationRead.createMany({
        data: unique.map((key) => ({ userId, key })),
        skipDuplicates: true,
      });
    }
    return { ok: true };
  }

  async markAllRead(user: SessionUser) {
    const feed = await this.feed(user);
    const keys = feed.items.filter((item) => item.unread).map((item) => item.key);
    await this.markRead(user.id, keys);
    if (keys.length > 0) {
      await this.prisma.notification.updateMany({
        where: { userId: user.id, readAt: null },
        data: { readAt: new Date() },
      });
    }
    return { ok: true, marked: keys.length };
  }
}
