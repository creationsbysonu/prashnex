export interface StudyNote {
  slug: string;
  title: string;
  description: string;
  subjectSlug: string;
  sectionSlugs: string[];
  fileName: string;
}

/**
 * Exams whose main offering is the notes library. Their mock tests are not open yet, so
 * every surface that advertises a mock test should say "Coming soon" instead of linking to one.
 */
const NOTES_FIRST_EXAMS = new Set(["loksewa", "computer-engineering"]);

export function isNotesFirstExam(slug?: string | null): boolean {
  return Boolean(slug && NOTES_FIRST_EXAMS.has(slug));
}

export function mockTestsComingSoon(slug?: string | null): boolean {
  return isNotesFirstExam(slug);
}

const NOTES: Record<string, StudyNote[]> = {
  loksewa: [
    {
      slug: "nepal-geography",
      title: "Nepal Geography",
      description:
        "The seven provinces, administrative divisions, physical regions, major rivers and lakes, with common exam traps.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["nepal-geography"],
      fileName: "loksewa-nepal-geography.pdf",
    },
    {
      slug: "nepal-history",
      title: "Nepal History",
      description:
        "Unification, the Anglo-Nepal War, the Sugauli Treaty, the Rana period and modern political milestones.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["nepal-history"],
      fileName: "loksewa-nepal-history.pdf",
    },
    {
      slug: "constitution-governance",
      title: "Constitution and Governance",
      description:
        "Fundamental rights, the federal structure, key constitutional organs and constitutional bodies.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["constitution"],
      fileName: "loksewa-constitution-governance.pdf",
    },
    {
      slug: "quantitative-aptitude",
      title: "Quantitative Aptitude",
      description:
        "Arithmetic formulas, shortcuts and worked examples for percentage, interest, time and work, and mensuration.",
      subjectSlug: "aptitude",
      sectionSlugs: ["quantitative"],
      fileName: "loksewa-quantitative-aptitude.pdf",
    },
  ],
  "computer-engineering": [
    {
      slug: "data-structures-trees",
      title: "Data Structures: Trees",
      description:
        "Binary trees, binary search trees, traversals, balancing, heaps and complexity summaries.",
      subjectSlug: "data-structures",
      sectionSlugs: ["trees"],
      fileName: "computer-engineering-data-structures-trees.pdf",
    },
    {
      slug: "computer-networks-protocols",
      title: "Computer Networks: Protocols",
      description:
        "OSI and TCP/IP models, TCP vs UDP, well-known ports, addressing, subnetting and supporting protocols.",
      subjectSlug: "computer-networks",
      sectionSlugs: ["protocols"],
      fileName: "computer-engineering-computer-networks-protocols.pdf",
    },
    {
      slug: "dbms-design",
      title: "Database Systems: Design and Normalization",
      description:
        "Keys, normal forms up to BCNF, ER modelling, SQL joins, transactions, indexing and concurrency basics.",
      subjectSlug: "dbms",
      sectionSlugs: ["design"],
      fileName: "computer-engineering-dbms-design.pdf",
    },
  ],
};

export function studyNotesForExam(slug?: string | null): StudyNote[] {
  if (!slug) return [];
  return NOTES[slug] ?? [];
}

export function studyNoteHref(note: StudyNote): string {
  return `/notes/${note.fileName}`;
}
