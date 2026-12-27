export function forumExamName(
  exam: { name: string; nameNe?: string | null },
  locale: string,
): string {
  return locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
}

export function forumDate(value: string, locale: string, withTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localeTag = locale === "ne" ? "ne-NP" : "en-GB";
  if (!withTime) {
    return date.toLocaleDateString(localeTag, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return date.toLocaleString(localeTag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
