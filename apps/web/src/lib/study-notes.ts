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
  if (!isNotesFirstExam(slug)) return false;
  // Flip NEXT_PUBLIC_ENABLE_NOTES_FIRST_MOCKS=1 to open mock tests for these exams once ready.
  return process.env.NEXT_PUBLIC_ENABLE_NOTES_FIRST_MOCKS !== "1";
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
      slug: "nepal-geography-revision",
      title: "Nepal Geography — Quick Revision & Practice",
      description:
        "One-sheet revision of provinces, physical regions, rivers and lakes, plus 10 check-yourself questions with answers.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["nepal-geography"],
      fileName: "loksewa-nepal-geography-revision.pdf",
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
      slug: "nepal-history-revision",
      title: "Nepal History — Quick Revision & Practice",
      description:
        "Unification timeline, Sugauli Treaty, Rana period and modern milestones, with 10 practice questions and answers.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["nepal-history"],
      fileName: "loksewa-nepal-history-revision.pdf",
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
      slug: "constitution-governance-revision",
      title: "Constitution and Governance — Quick Revision & Practice",
      description:
        "Constitution facts, fundamental rights, federal structure and constitutional organs, with 10 practice questions and answers.",
      subjectSlug: "general-knowledge",
      sectionSlugs: ["constitution"],
      fileName: "loksewa-constitution-governance-revision.pdf",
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
    {
      slug: "quantitative-aptitude-revision",
      title: "Quantitative Aptitude — Formula Sheet & Practice",
      description:
        "Profit/loss, interest, speed, time and work and mensuration formulas, plus 10 worked practice questions.",
      subjectSlug: "aptitude",
      sectionSlugs: ["quantitative"],
      fileName: "loksewa-quantitative-aptitude-revision.pdf",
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
      slug: "data-structures-trees-revision",
      title: "Data Structures: Trees — Quick Revision & Practice",
      description:
        "Tree properties, traversals, BST operations, AVL rotations and heaps, with 10 check-yourself questions.",
      subjectSlug: "data-structures",
      sectionSlugs: ["trees"],
      fileName: "computer-engineering-data-structures-trees-revision.pdf",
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
      slug: "computer-networks-protocols-revision",
      title: "Computer Networks: Protocols — Quick Revision & Practice",
      description:
        "OSI and TCP/IP layers, TCP vs UDP, well-known ports, addressing and subnetting, with 10 practice questions.",
      subjectSlug: "computer-networks",
      sectionSlugs: ["protocols"],
      fileName: "computer-engineering-computer-networks-protocols-revision.pdf",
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
    {
      slug: "dbms-design-revision",
      title: "Database Systems: Design — Quick Revision & Practice",
      description:
        "Keys, normalization forms, ER basics, SQL joins, transactions, indexing and 10 practice questions with answers.",
      subjectSlug: "dbms",
      sectionSlugs: ["design"],
      fileName: "computer-engineering-dbms-design-revision.pdf",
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
