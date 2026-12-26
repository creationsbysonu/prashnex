import type { Dictionary } from "@/i18n";
import type { NoticeDto } from "@/lib/types";

function formatNoticeDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function NoticeCard({
  notice,
  dict,
  compact = false,
}: {
  notice: NoticeDto;
  dict: Dictionary;
  compact?: boolean;
}) {
  const labels = dict.notices;
  const categoryLabels: Record<string, string> = {
    UPDATE: labels.categoryUpdate,
    BLOG: labels.categoryBlog,
    ANNOUNCEMENT: labels.categoryAnnouncement,
  };
  const categoryLabel = categoryLabels[notice.category] ?? notice.category;
  const isImage = Boolean(notice.attachmentMime?.startsWith("image/"));
  return (
    <article className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em]">
        <span className="rounded-sm border border-brand-700/25 px-1.5 py-0.5 text-brand-800 dark:border-brand-200/25 dark:text-brand-200">
          {categoryLabel}
        </span>
        {notice.pinned ? (
          <span className="rounded-sm border border-line px-1.5 py-0.5 text-ink-muted">
            {labels.pinned}
          </span>
        ) : null}
        <time dateTime={notice.publishedAt ?? notice.createdAt} className="font-normal text-ink-muted">
          {formatNoticeDate(notice.publishedAt ?? notice.createdAt)}
        </time>
      </div>
      <h3 className="mt-2 font-display text-xl leading-snug tracking-[-0.015em] text-ink">
        {notice.title}
      </h3>
      <p
        className={
          compact
            ? "mt-2 line-clamp-3 whitespace-pre-line text-sm leading-7 text-ink-muted"
            : "mt-3 whitespace-pre-line text-sm leading-7 text-ink-muted"
        }
      >
        {notice.body}
      </p>
      {notice.attachmentUrl ? (
        <div className="mt-4">
          {isImage && !compact ? (
            <a href={notice.attachmentUrl} target="_blank" rel="noopener noreferrer" className="block">
              <img
                src={notice.attachmentUrl}
                alt={notice.attachmentName ?? notice.title}
                className="max-h-96 w-auto rounded-md border border-line"
                loading="lazy"
              />
            </a>
          ) : null}
          <a
            href={notice.attachmentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
          >
            {labels.openAttachment}
            {notice.attachmentName ? `: ${notice.attachmentName}` : ""} →
          </a>
        </div>
      ) : null}
    </article>
  );
}
