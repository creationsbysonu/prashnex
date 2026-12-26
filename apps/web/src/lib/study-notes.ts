/**
 * Study notes catalog.
 *
 * PDFs live in the public Supabase Storage bucket `study-notes` (see
 * scripts/upload-study-notes.ts). The catalog maps each file to its exam, subject and section so
 * the site can show notes per syllabus section and say "coming soon" where no note exists yet.
 */

export type StudyNoteCategory =
  | "notes"
  | "revision"
  | "syllabus"
  | "question-bank"
  | "past-papers"
  | "guide";

export interface NotePlacement {
  subjectSlug: string;
  /** Omit to apply the note to every section of the subject. */
  sectionSlugs?: string[];
}

export interface StudyNote {
  slug: string;
  title: string;
  description: string;
  fileName: string;
  category: StudyNoteCategory;
  /** Path inside the public `study-notes` storage bucket. */
  storagePath: string;
  /** Local source in the repository's notes/ folder (or legacy public/notes/). */
  sourceFile: string;
  /** True when the note applies to every subject of the exam. */
  allSubjects?: boolean;
  /** Places the note inside one or more syllabus sections. */
  placements?: NotePlacement[];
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

/** Fixed card order requested by the product owner. */
export const EXAM_ORDER = [
  "computer-engineering",
  "nec-license",
  "loksewa",
  "toefl",
  "gre",
] as const;

export function examOrderIndex(slug?: string | null): number {
  if (!slug) return EXAM_ORDER.length;
  const index = EXAM_ORDER.indexOf(slug as (typeof EXAM_ORDER)[number]);
  return index === -1 ? EXAM_ORDER.length : index;
}

export function sortByExamOrder<T extends { slug: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => examOrderIndex(a.slug) - examOrderIndex(b.slug));
}

const NOTES_BASE_URL = (
  process.env.NEXT_PUBLIC_NOTES_BASE_URL ??
  "https://oszuowrmqgvpxjvxegpl.supabase.co/storage/v1/object/public/study-notes"
).replace(/\/+$/, "");

function note(
  slug: string,
  title: string,
  description: string,
  storagePath: string,
  sourceFile: string,
  options: {
    category?: StudyNoteCategory;
    fileName?: string;
    allSubjects?: boolean;
    placements?: NotePlacement[];
  } = {},
): StudyNote {
  return {
    slug,
    title,
    description,
    fileName: options.fileName ?? (storagePath.split("/").pop() ?? `${slug}.pdf`),
    category: options.category ?? "notes",
    storagePath,
    sourceFile,
    allSubjects: options.allSubjects,
    placements: options.placements,
  };
}

const PSC_REVISION_SOURCE = "notes/loksewa_computer_engineering/notes_psc/notes_revision";
const CE_FUNDAMENTALS_SOURCE = "notes/computer_engineering/notes_psc_web";
const PSC_SYLLABUS_SOURCE = "notes/loksewa_computer_engineering/Syllabus";
const PSC_BANK_SOURCE = "notes/loksewa_computer_engineering/question_bank";
const NEC_SOURCE = "notes/nec_license";
const NEC_GATEWAY_SOURCE = `${NEC_SOURCE}/gateway_to_engineering_full_book_chapter_wise`;
const TOEFL_SOURCE = "notes/toefl";
const GRE_SOURCE = "notes/gre";
const PUBLIC_NOTES = "apps/web/public/notes";
const OFFICIAL_SOURCE = "notes/official";

const COMPUTER_ENGINEERING_NOTES: StudyNote[] = [
  note(
    "data-structures-trees",
    "Data Structures: Trees",
    "Binary trees, binary search trees, traversals, balancing, heaps and complexity summaries.",
    "computer-engineering/data-structures-trees.pdf",
    `${PUBLIC_NOTES}/computer-engineering-data-structures-trees.pdf`,
    { fileName: "computer-engineering-data-structures-trees.pdf", placements: [{ subjectSlug: "data-structures", sectionSlugs: ["trees"] }] },
  ),
  note(
    "data-structures-trees-revision",
    "Data Structures: Trees — Quick Revision & Practice",
    "Tree properties, traversals, BST operations, AVL rotations and heaps, with 10 check-yourself questions.",
    "computer-engineering/data-structures-trees-revision.pdf",
    `${PUBLIC_NOTES}/computer-engineering-data-structures-trees-revision.pdf`,
    { category: "revision", fileName: "computer-engineering-data-structures-trees-revision.pdf", placements: [{ subjectSlug: "data-structures", sectionSlugs: ["trees"] }] },
  ),
  note(
    "computer-networks-protocols",
    "Computer Networks: Protocols",
    "OSI and TCP/IP models, TCP vs UDP, well-known ports, addressing, subnetting and supporting protocols.",
    "computer-engineering/computer-networks-protocols.pdf",
    `${PUBLIC_NOTES}/computer-engineering-computer-networks-protocols.pdf`,
    { fileName: "computer-engineering-computer-networks-protocols.pdf", placements: [{ subjectSlug: "computer-networks", sectionSlugs: ["protocols"] }] },
  ),
  note(
    "computer-networks-protocols-revision",
    "Computer Networks: Protocols — Quick Revision & Practice",
    "OSI and TCP/IP layers, TCP vs UDP, well-known ports, addressing and subnetting, with 10 practice questions.",
    "computer-engineering/computer-networks-protocols-revision.pdf",
    `${PUBLIC_NOTES}/computer-engineering-computer-networks-protocols-revision.pdf`,
    { category: "revision", fileName: "computer-engineering-computer-networks-protocols-revision.pdf", placements: [{ subjectSlug: "computer-networks", sectionSlugs: ["protocols"] }] },
  ),
  note(
    "dbms-design",
    "Database Systems: Design and Normalization",
    "Keys, normal forms up to BCNF, ER modelling, SQL joins, transactions, indexing and concurrency basics.",
    "computer-engineering/dbms-design.pdf",
    `${PUBLIC_NOTES}/computer-engineering-dbms-design.pdf`,
    { fileName: "computer-engineering-dbms-design.pdf", placements: [{ subjectSlug: "dbms", sectionSlugs: ["design"] }] },
  ),
  note(
    "dbms-design-revision",
    "Database Systems: Design — Quick Revision & Practice",
    "Keys, normalization forms, ER basics, SQL joins, transactions, indexing and 10 practice questions with answers.",
    "computer-engineering/dbms-design-revision.pdf",
    `${PUBLIC_NOTES}/computer-engineering-dbms-design-revision.pdf`,
    { category: "revision", fileName: "computer-engineering-dbms-design-revision.pdf", placements: [{ subjectSlug: "dbms", sectionSlugs: ["design"] }] },
  ),
  note(
    "computer-engineering-psc-syllabus-1",
    "Official PSC Computer Engineer — 1st Paper Syllabus",
    "Public Service Commission (PSC) official syllabus for the first paper of Computer Engineer.",
    "computer-engineering/official-psc-syllabus-1st-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_engineer_1st_paper_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "computer-engineering-psc-syllabus-2",
    "Official PSC Computer Engineer — 2nd Paper Syllabus",
    "Public Service Commission (PSC) official syllabus for the second paper of Computer Engineer.",
    "computer-engineering/official-psc-syllabus-2nd-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_engineer_2nd_paper_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "ce-notes-computer-networks",
    "Computer Networks — Complete Notes",
    "Full PSC Computer Networks notes: network models, layers, addressing, routing, transport protocols and network security.",
    "computer-engineering/fundamentals/01-computer-networks.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/01_Insights_on_Computer_Networks_1680315871004.pdf`,
    { placements: [{ subjectSlug: "computer-networks", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-computer-organization-architecture",
    "Computer Organization and Architecture — Complete Notes",
    "CPU organization, instruction sets, computer arithmetic, memory hierarchy, pipelining, I/O and multiprocessor basics.",
    "computer-engineering/fundamentals/02-computer-organization-architecture.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/02_computer_organization_and_architecture_notes.pdf`,
    { placements: [{ subjectSlug: "computer-organization-architecture", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-digital-logic",
    "Digital Logic — Complete Notes",
    "Number systems, Boolean algebra, logic gates, K-maps, combinational and sequential circuits, flip-flops and counters.",
    "computer-engineering/fundamentals/03-digital-logic.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/03_Insights-on-Digital-Logic-1.pdf`,
    { placements: [{ subjectSlug: "digital-logic", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-basic-electrical-engineering",
    "Basic Electrical Engineering — Complete Notes",
    "Circuit laws, network theorems, AC fundamentals, transformers, machines and worked numerical solutions.",
    "computer-engineering/fundamentals/04-basic-electrical-engineering.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/04_Basic Electrical Engineering Solution Book _ Notes IOE.pdf`,
    { placements: [{ subjectSlug: "basic-electrical-engineering", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-data-communication",
    "Data Communication — Complete Notes",
    "Signals, modulation, multiplexing, transmission media, switching, error control and data communication systems.",
    "computer-engineering/fundamentals/05-data-communication.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/05_Data Communication Insight IOE _ Notes IOE.pdf`,
    { placements: [{ subjectSlug: "data-communication", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-oop-cpp",
    "Structured and Object-Oriented Programming (C++) — Complete Notes",
    "Structured programming, pointers, structures, C++ classes, inheritance, polymorphism, operator overloading and exceptions.",
    "computer-engineering/fundamentals/06-oop-cpp.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/06_OOP (C++) Insight.pdf`,
    { placements: [{ subjectSlug: "oop-cpp", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-data-structures-algorithms",
    "Data Structures and Algorithms — Complete Notes",
    "Arrays, stacks, queues, linked lists, trees, graphs, searching, sorting, hashing and complexity analysis.",
    "computer-engineering/fundamentals/07-dsa.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/07_DSA Insight.pdf`,
    { placements: [{ subjectSlug: "data-structures", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-software-engineering",
    "Software Engineering — Complete Notes",
    "Process models, requirements, system analysis and design, testing, maintenance and project management.",
    "computer-engineering/fundamentals/08-software-engineering.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/08_software_engineering.pdf`,
    { placements: [{ subjectSlug: "software-engineering", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-dbms",
    "Database Management System — Complete Notes",
    "Data models, ER diagrams, relational algebra, normalization, SQL, transactions, recovery and concurrency control.",
    "computer-engineering/fundamentals/09-dbms.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/09_dbms.pdf`,
    { placements: [{ subjectSlug: "dbms", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-operating-system",
    "Operating System — Complete Notes",
    "Processes, threads, scheduling, synchronization, deadlock, memory management, file systems and I/O.",
    "computer-engineering/fundamentals/10-operating-system.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/10_operating_system.pdf`,
    { placements: [{ subjectSlug: "operating-system", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-artificial-intelligence",
    "Artificial Intelligence — Complete Notes",
    "AI foundations, search and game playing, knowledge representation, reasoning, learning and neural networks.",
    "computer-engineering/fundamentals/11-artificial-intelligence.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/11_Artificial Intelligence AI Insight.pdf`,
    { placements: [{ subjectSlug: "artificial-intelligence", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-theory-of-computation",
    "Theory of Computation — Complete Notes",
    "Finite automata, regular languages, context-free grammars, pushdown automata, Turing machines and decidability.",
    "computer-engineering/fundamentals/12-theory-of-computation.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/12_theory_of_computation.pdf`,
    { placements: [{ subjectSlug: "theory-of-computation", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-compiler-design",
    "Compiler Design and Construction — Complete Notes",
    "Lexical analysis, parsing, syntax-directed translation, intermediate code, code generation and optimization.",
    "computer-engineering/fundamentals/13-compiler-design.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/13_Compiler Design and Construction Note.pdf`,
    { placements: [{ subjectSlug: "compiler-design", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-compiler-design-handwritten",
    "Compiler Design and Construction — Handwritten Notes",
    "Handwritten compiler construction notes covering analysis, parsing techniques, translation and optimization.",
    "computer-engineering/fundamentals/13-compiler-design-handwritten.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/13_Compiler Design and Construction Handwritten Note.pdf`,
    { placements: [{ subjectSlug: "compiler-design", sectionSlugs: ["complete-notes"] }] },
  ),
  note(
    "ce-notes-computer-graphics",
    "Computer Graphics — Complete Notes",
    "Graphics hardware, rasterization, transformations, clipping, projections, curves and hidden-surface removal.",
    "computer-engineering/fundamentals/14-computer-graphics.pdf",
    `${CE_FUNDAMENTALS_SOURCE}/14_computer_graphics.pdf`,
    { placements: [{ subjectSlug: "computer-graphics", sectionSlugs: ["complete-notes"] }] },
  ),
];

const LOKSEWA_GENERAL_NOTES: StudyNote[] = [
  note(
    "nepal-geography",
    "Nepal Geography",
    "The seven provinces, administrative divisions, physical regions, major rivers and lakes, with common exam traps.",
    "loksewa/nepal-geography.pdf",
    `${PUBLIC_NOTES}/loksewa-nepal-geography.pdf`,
    { fileName: "loksewa-nepal-geography.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["nepal-geography"] }] },
  ),
  note(
    "nepal-geography-revision",
    "Nepal Geography — Quick Revision & Practice",
    "One-sheet revision of provinces, physical regions, rivers and lakes, plus 10 check-yourself questions with answers.",
    "loksewa/nepal-geography-revision.pdf",
    `${PUBLIC_NOTES}/loksewa-nepal-geography-revision.pdf`,
    { category: "revision", fileName: "loksewa-nepal-geography-revision.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["nepal-geography"] }] },
  ),
  note(
    "nepal-history",
    "Nepal History",
    "Unification, the Anglo-Nepal War, the Sugauli Treaty, the Rana period and modern political milestones.",
    "loksewa/nepal-history.pdf",
    `${PUBLIC_NOTES}/loksewa-nepal-history.pdf`,
    { fileName: "loksewa-nepal-history.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["nepal-history"] }] },
  ),
  note(
    "nepal-history-revision",
    "Nepal History — Quick Revision & Practice",
    "Unification timeline, Sugauli Treaty, Rana period and modern milestones, with 10 practice questions and answers.",
    "loksewa/nepal-history-revision.pdf",
    `${PUBLIC_NOTES}/loksewa-nepal-history-revision.pdf`,
    { category: "revision", fileName: "loksewa-nepal-history-revision.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["nepal-history"] }] },
  ),
  note(
    "constitution-governance",
    "Constitution and Governance",
    "Fundamental rights, the federal structure, key constitutional organs and constitutional bodies.",
    "loksewa/constitution-governance.pdf",
    `${PUBLIC_NOTES}/loksewa-constitution-governance.pdf`,
    { fileName: "loksewa-constitution-governance.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["constitution"] }] },
  ),
  note(
    "constitution-governance-revision",
    "Constitution and Governance — Quick Revision & Practice",
    "Constitution facts, fundamental rights, federal structure and constitutional organs, with 10 practice questions and answers.",
    "loksewa/constitution-governance-revision.pdf",
    `${PUBLIC_NOTES}/loksewa-constitution-governance-revision.pdf`,
    { category: "revision", fileName: "loksewa-constitution-governance-revision.pdf", placements: [{ subjectSlug: "general-knowledge", sectionSlugs: ["constitution"] }] },
  ),
  note(
    "quantitative-aptitude",
    "Quantitative Aptitude",
    "Arithmetic formulas, shortcuts and worked examples for percentage, interest, time and work, and mensuration.",
    "loksewa/quantitative-aptitude.pdf",
    `${PUBLIC_NOTES}/loksewa-quantitative-aptitude.pdf`,
    { fileName: "loksewa-quantitative-aptitude.pdf", placements: [{ subjectSlug: "aptitude", sectionSlugs: ["quantitative"] }] },
  ),
  note(
    "quantitative-aptitude-revision",
    "Quantitative Aptitude — Formula Sheet & Practice",
    "Profit/loss, interest, speed, time and work and mensuration formulas, plus 10 worked practice questions.",
    "loksewa/quantitative-aptitude-revision.pdf",
    `${PUBLIC_NOTES}/loksewa-quantitative-aptitude-revision.pdf`,
    { category: "revision", fileName: "loksewa-quantitative-aptitude-revision.pdf", placements: [{ subjectSlug: "aptitude", sectionSlugs: ["quantitative"] }] },
  ),
];

const LOKSEWA_PSC_NOTES: StudyNote[] = [
  note(
    "psc-revision-computer-networks",
    "Computer Networks — Revision Notes",
    "Concise revision of network models, layers, addressing, routing and security for Loksewa Computer Engineer.",
    "loksewa/psc/revision/computer-networks.pdf",
    `${PSC_REVISION_SOURCE}/01_computer_networks_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-computer-organization",
    "Computer Organization and Architecture — Revision Notes",
    "CPU organization, memory hierarchy, instruction cycles, pipelining and I/O basics.",
    "loksewa/psc/revision/computer-organization-architecture.pdf",
    `${PSC_REVISION_SOURCE}/02_computer_organization_and_architecture_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-digital-design",
    "Digital Logic Design — Revision Notes",
    "Number systems, Boolean algebra, K-maps, combinational circuits, flip-flops and counters.",
    "loksewa/psc/revision/digital-design.pdf",
    `${PSC_REVISION_SOURCE}/03_digital_design_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-basic-electrical",
    "Basic Electrical and Electronics — Revision Notes",
    "Circuit laws, network theorems, AC fundamentals, diodes, transistors and op-amps.",
    "loksewa/psc/revision/basic-electrical-electronics.pdf",
    `${PSC_REVISION_SOURCE}/04_basic_electrical___electronics_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-electronic-communications",
    "Principles of Electronic Communications — Revision Notes",
    "Modulation, multiplexing, transmission media, antennas and communication systems.",
    "loksewa/psc/revision/electronic-communications.pdf",
    `${PSC_REVISION_SOURCE}/05_principles_of_electronic_communications_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-cpp-oop",
    "Structured and Object-Oriented Programming — Revision Notes",
    "Structured programming, pointers, classes, inheritance, polymorphism and exception handling in C/C++.",
    "loksewa/psc/revision/structured-oop.pdf",
    `${PSC_REVISION_SOURCE}/06_structured_and_object_oriented_programming_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-data-structures",
    "Data Structures — Revision Notes",
    "Stacks, queues, linked lists, trees, graphs, searching, sorting, hashing and complexity.",
    "loksewa/psc/revision/data-structures.pdf",
    `${PSC_REVISION_SOURCE}/07_data_structures_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-software-engineering",
    "Software Engineering, System Analysis and Design — Revision Notes",
    "Process models, requirements, system design, testing, maintenance and project management.",
    "loksewa/psc/revision/software-engineering.pdf",
    `${PSC_REVISION_SOURCE}/08_software_engineering_principles__system_analysis___design__psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-dbms",
    "Database Management System — Revision Notes",
    "Data models, ER diagrams, normalization, SQL, transactions, recovery and concurrency control.",
    "loksewa/psc/revision/dbms.pdf",
    `${PSC_REVISION_SOURCE}/09_database_management_system_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-operating-system",
    "Operating System — Revision Notes",
    "Processes, threads, scheduling, synchronization, deadlock, memory management and file systems.",
    "loksewa/psc/revision/operating-system.pdf",
    `${PSC_REVISION_SOURCE}/10_operating_system_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-artificial-intelligence",
    "Artificial Intelligence — Revision Notes",
    "AI foundations, search, knowledge representation, reasoning, learning and neural networks.",
    "loksewa/psc/revision/artificial-intelligence.pdf",
    `${PSC_REVISION_SOURCE}/11_artificial_intelligence_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-theory-of-computation",
    "Theory of Computation — Revision Notes",
    "Finite automata, regular languages, context-free grammars, PDA, Turing machines and decidability.",
    "loksewa/psc/revision/theory-of-computation.pdf",
    `${PSC_REVISION_SOURCE}/12_theory_of_computation_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-compiler-design",
    "Compiler Design and Construction — Revision Notes",
    "Lexical analysis, parsing, syntax-directed translation, code generation and optimization.",
    "loksewa/psc/revision/compiler-design.pdf",
    `${PSC_REVISION_SOURCE}/13_compiler_design_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-computer-graphics",
    "Computer Graphics — Revision Notes",
    "Graphics hardware, rasterization, transformations, clipping, projections and hidden-surface removal.",
    "loksewa/psc/revision/computer-graphics.pdf",
    `${PSC_REVISION_SOURCE}/14_computer_graphics_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-emerging-technologies",
    "Emerging Technologies and Electives — Revision Notes",
    "Cloud, edge, blockchain, IoT, data science and other current computing topics.",
    "loksewa/psc/revision/emerging-technologies.pdf",
    `${PSC_REVISION_SOURCE}/15_emerging_technologies_and_electives_psc.pdf`,
    { category: "revision" },
  ),
  note(
    "psc-revision-technical-writing",
    "Technical Writing and Case Study — Revision Notes",
    "Technical reports, proposals, documentation, presentation and case-study answers.",
    "loksewa/psc/revision/technical-writing-case-study.pdf",
    `${PSC_REVISION_SOURCE}/16_technical_writing_and_case_study.pdf`,
    { category: "revision" },
  ),
];

const LOKSEWA_SYLLABUS_NOTES: StudyNote[] = [
  note(
    "psc-syllabus-computer-engineer-1",
    "Official PSC Computer Engineer — 1st Paper Syllabus",
    "Public Service Commission (PSC) official syllabus for the first paper of Computer Engineer.",
    "loksewa/psc/syllabus/psc-computer-engineer-1st-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_engineer_1st_paper_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-computer-engineer-2",
    "Official PSC Computer Engineer — 2nd Paper Syllabus",
    "Public Service Commission (PSC) official syllabus for the second paper of Computer Engineer.",
    "loksewa/psc/syllabus/psc-computer-engineer-2nd-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_engineer_2nd_paper_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-computer-adhikrit-1",
    "Official PSC Computer Adhikrit — 1st Paper Syllabus",
    "Syllabus for the first paper of Computer Adhikrit.",
    "loksewa/psc/syllabus/psc-computer-adhikrit-1st-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_adhikrit_1st_paper.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-computer-adhikrit-2",
    "Official PSC Computer Adhikrit — 2nd Paper Syllabus",
    "Syllabus for the second paper of Computer Adhikrit.",
    "loksewa/psc/syllabus/psc-computer-adhikrit-2nd-paper.pdf",
    `${PSC_SYLLABUS_SOURCE}/psc_computer_adhikrit_2nd_paper.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-nea-computer-engineer",
    "Official NEA Computer Engineer Syllabus",
    "Syllabus for the Nepal Electricity Authority Computer Engineer examination.",
    "loksewa/psc/syllabus/nea-computer-engineer.pdf",
    `${PSC_SYLLABUS_SOURCE}/nea_syllabus_computer_engineer.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-ntc-computer-engineer",
    "Official NTC Computer Engineer Syllabus",
    "Syllabus for the Nepal Telecom Computer Engineer examination.",
    "loksewa/psc/syllabus/ntc-computer-engineer.pdf",
    `${PSC_SYLLABUS_SOURCE}/ntc_computer_engineer_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-ntc-sahayak",
    "Official NTC Sahayak Prasasakiya Adhikrit Syllabus",
    "Syllabus for the NTC Sahayak Prasasakiya Adhikrit examination.",
    "loksewa/psc/syllabus/ntc-sahayak-prasasakiya-adhikrit.pdf",
    `${PSC_SYLLABUS_SOURCE}/ntc_sahayak_prasasakiya_adhikrit_syllabus.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-ntc-electronics-7",
    "Official NTC 7th Level Electronics Engineering Syllabus",
    "Syllabus for the NTC seventh-level Electronics Engineering examination.",
    "loksewa/psc/syllabus/ntc-electronics-engineering-7th-level.pdf",
    `${PSC_SYLLABUS_SOURCE}/syllabus_ntc_7th_level_electronics_engineering.pdf`,
    { category: "syllabus" },
  ),
  note(
    "psc-syllabus-nrb-it-director",
    "Official NRB IT Director Syllabus",
    "Syllabus for the Nepal Rastra Bank IT Director examination.",
    "loksewa/psc/syllabus/nrb-it-director.pdf",
    `${PSC_SYLLABUS_SOURCE}/nrb_IT_director_syllabus.pdf`,
    { category: "syllabus" },
  ),
];

const LOKSEWA_QUESTION_BANK_NOTES: StudyNote[] = [
  note(
    "psc-question-bank",
    "Computer Engineer Question Bank",
    "Large collection of previous Loksewa Computer Engineer questions.",
    "loksewa/psc/question-bank/computer-engineer-question-bank.pdf",
    `${PSC_BANK_SOURCE}/computer_engineer_question bank.pdf`,
    { category: "question-bank" },
  ),
  note(
    "psc-level7-question-sets",
    "PSC Computer Engineer Level 7 — Question Sets",
    "Question sets for the PSC Computer Engineer Level 7 examination.",
    "loksewa/psc/question-bank/level7-question-sets.pdf",
    `${PSC_BANK_SOURCE}/PSC_Computer_Engineer_Level7_Question_Sets.pdf`,
    { category: "question-bank" },
  ),
  note(
    "psc-level7-10-model-sets",
    "PSC Computer Engineer Level 7 — 10 Model Sets (Paper 1 & 2)",
    "Ten model question sets covering both papers of the Computer Engineer examination.",
    "loksewa/psc/question-bank/level7-10-model-sets.pdf",
    `${PSC_BANK_SOURCE}/PSC_Computer_Engineer_Level7_10_Model_Sets_Paper1_Paper2.pdf`,
    { category: "question-bank" },
  ),
  ...[
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
  ].map((number) =>
    note(
      `psc-set-${number}`,
      `PSC Computer Engineer — MCQ Set ${number}`,
      `Practice MCQ set ${number} with questions in the PSC Computer Engineer exam style.`,
      `loksewa/psc/question-bank/set-${number}.pdf`,
      `${PSC_BANK_SOURCE}/psc_computer_engineer_set_collection/set_${number}_psc.pdf`,
      { category: "question-bank" },
    ),
  ),
  note(
    "psc-mcq-answer-key",
    "PSC Computer Engineer MCQ Sets — Answer Key",
    "Answer key for the ten PSC Computer Engineer MCQ practice sets.",
    "loksewa/psc/question-bank/mcq-answer-key.pdf",
    `${PSC_BANK_SOURCE}/psc_computer_engineer_set_collection/mcq_answer_key_psc.pdf`,
    { category: "question-bank" },
  ),
];

interface NecChapter {
  number: number;
  topic: string;
  description: string;
  subjectSlug: string;
  sectionSlug: string;
  source: string;
  gatewaySource?: string;
  gatewayTitle?: string;
}

const NEC_CHAPTERS: NecChapter[] = [
  {
    number: 1,
    topic: "Basic Electrical and Electronics",
    description:
      "Circuit laws, network theorems, AC fundamentals, semiconductor diodes, BJT and MOSFET, oscillators, amplifiers and op-amps.",
    subjectSlug: "fundamentals",
    sectionSlug: "basic-electrical-electronics",
    source: "chapter-1_basic_electrical_and_electronics.pdf",
    gatewaySource: "U1-Electrical_ElectronicsEngineering-1.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 1: Electrical and Electronics Engineering",
  },
  {
    number: 2,
    topic: "Digital Logic and Microprocessor",
    description:
      "Number systems, Boolean algebra, K-maps, combinational and sequential logic, microprocessor architecture, interrupts and DMA.",
    subjectSlug: "fundamentals",
    sectionSlug: "digital-logic-microprocessor",
    source: "chapter-2_digital_logic_and_microprocesoor.pdf",
    gatewaySource: "U2-DigitalLogic_Microprpcessor.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 2: Digital Logic and Microprocessor",
  },
  {
    number: 3,
    topic: "Programming Language and Its Applications",
    description:
      "C basics, pointers, structures, files, C++ classes, inheritance, polymorphism, operator overloading, templates and exceptions.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "programming-language",
    source: "chapter-3_programming_language_and_its_applications.pdf",
    gatewaySource: "U3-ProgrammingLanguage_Application.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 3: Programming Language and Applications",
  },
  {
    number: 4,
    topic: "Computer Organization and Embedded System",
    description:
      "Control unit and CPU, computer arithmetic, memory systems, I/O organization, multiprocessors, embedded design, RTOS and VHDL.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "computer-organization",
    source: "chapter-4_computer_organization_and_embedded_system.pdf",
    gatewaySource: "U4-ComputerOrganization_EmbeddedSystem.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 4: Computer Organization and Embedded Systems",
  },
  {
    number: 5,
    topic: "Concept of Computer Network and Network Security System",
    description:
      "Network models, physical, data link, network, transport and application layers, plus cryptography and network security.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "computer-networks",
    source: "chapter-5_concept_of_computer_network_and_network_security_system.pdf",
    gatewaySource: "U5-CompyterNetwork_SecuritySystem.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 5: Computer Network and Security System",
  },
  {
    number: 6,
    topic: "Theory of Computation and Computer Graphics",
    description:
      "Finite automata, regular languages, context-free languages and PDA, Turing machines, 2D/3D graphics transformations and projections.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "theory-of-computation",
    source: "chapter-6-theory_of_computation_and_computer_graphics.pdf",
    gatewaySource: "U6-TheoryOfComputation_ComputerGraphics.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 6: Theory of Computation and Computer Graphics",
  },
  {
    number: 7,
    topic: "Data Structures, Database Systems and Operating Systems",
    description:
      "Complexity, trees, sorting, hashing, graphs, data models, normalization, SQL, transactions, process scheduling and memory management.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "data-structures-database-os",
    source: "chapter-7_dsa_ds_and_os.pdf",
    gatewaySource: "U7-DSA,DB_OS.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 7: Data Structures, Database and OS",
  },
  {
    number: 8,
    topic: "Software Engineering and OOAD",
    description:
      "Software process, requirements, design and architecture, testing and quality, OO fundamentals, object-oriented design and implementation.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "software-engineering",
    source: "chapter-8_software_engineering_and_ooad.pdf",
  },
  {
    number: 9,
    topic: "Artificial Intelligence and Neural Networks",
    description:
      "AI foundations and agents, search and game playing, knowledge representation, expert systems, NLP, machine learning and neural networks.",
    subjectSlug: "computer-engineering-practice",
    sectionSlug: "artificial-intelligence",
    source: "chapter-9_aritficial_intelligence_and_neural_networks.pdf",
    gatewaySource: "U9-AI_NN.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 9: Artificial Intelligence and Neural Networks",
  },
  {
    number: 10,
    topic: "Project Planning, Design and Implementation",
    description:
      "Engineering drawings, engineering economics, project planning and scheduling, project management, professional practice and NEC Act.",
    subjectSlug: "project-planning",
    sectionSlug: "project-planning-design",
    source: "chapter-10_project_planning_design_and_implementation.pdf",
    gatewaySource: "U10 NEC License Computer Engineering Chapter-10 - sample model questions.pdf",
    gatewayTitle: "Gateway to Engineering — Chapter 10: Sample Model Questions",
  },
];

const NEC_NOTES: StudyNote[] = [
  ...NEC_CHAPTERS.flatMap((chapter) => {
    const placements: NotePlacement[] = [
      { subjectSlug: chapter.subjectSlug, sectionSlugs: [chapter.sectionSlug] },
    ];
    const chapterNumber = String(chapter.number).padStart(2, "0");
    const entries: StudyNote[] = [
      note(
        `nec-chapter-${chapterNumber}`,
        `Chapter ${chapter.number}: ${chapter.topic}`,
        chapter.description,
        `nec-license/chapters/chapter-${chapterNumber}.pdf`,
        `${NEC_SOURCE}/${chapter.source}`,
        { fileName: `nec-chapter-${chapterNumber}-${chapter.sectionSlug}.pdf`, placements },
      ),
    ];
    if (chapter.gatewaySource && chapter.gatewayTitle) {
      entries.push(
        note(
          `nec-gateway-${chapterNumber}`,
          chapter.gatewayTitle,
          `Full-book chapter-wise reading material for Chapter ${chapter.number} — ${chapter.topic}.`,
          `nec-license/gateway/chapter-${chapterNumber}.pdf`,
          `${NEC_GATEWAY_SOURCE}/${chapter.gatewaySource}`,
          { fileName: `nec-gateway-chapter-${chapterNumber}.pdf`, placements },
        ),
      );
    }
    return entries;
  }),
  note(
    "nec-syllabus",
    "Official NEC Computer Engineering Syllabus",
    "Nepal Engineering Council (NEC) official syllabus for the Computer Engineering licence examination.",
    "nec-license/syllabus.pdf",
    `${OFFICIAL_SOURCE}/nec-computer-engineering-syllabus-2026.pdf`,
    { category: "syllabus" },
  ),
  note(
    "nec-model-questions",
    "NEC Model Questions — Computer Engineering",
    "Model questions published for the NEC Computer Engineering licence examination.",
    "nec-license/model-questions.pdf",
    `${NEC_SOURCE}/model_questions_computer_engineering_nec.pdf`,
    { category: "question-bank" },
  ),
  note(
    "nec-past-questions",
    "NEC Computer Engineering — Past Questions",
    "Previous NEC Computer Engineering licence examination questions.",
    "nec-license/past-questions.pdf",
    `${NEC_SOURCE}/Computer-Engineering-Nec-Past-Questions.pdf`,
    { category: "past-papers" },
  ),
  note(
    "nec-computer-model-test",
    "NEC Computer Model Test",
    "Short model test paper for NEC Computer Engineering.",
    "nec-license/computer-model-test.pdf",
    `${NEC_SOURCE}/Computer Model Test.pdf`,
    { category: "question-bank" },
  ),
  note(
    "nec-mock-test-10",
    "NEC Mock Test 10 (Final)",
    "Full-length NEC Computer Engineering mock paper.",
    "nec-license/mock-test-10-final.pdf",
    `${NEC_SOURCE}/Mock Test 10 Final.pdf`,
    { category: "question-bank" },
  ),
];

const TOEFL_NOTES: StudyNote[] = [
  note(
    "toefl-official-guide",
    "TOEFL Official Guide (4th Edition)",
    "Official ETS guide with all four skills, question types, sample answers and scoring guidance.",
    "toefl/official-guide-4e.pdf",
    `${TOEFL_SOURCE}/eBook_TOEFL_Official_Guide_4e.pdf`,
    { allSubjects: true },
  ),
  note(
    "toefl-third-edition",
    "TOEFL iBT 3rd Edition",
    "Full preparation book with skill lessons, practice exercises and full tests.",
    "toefl/toefl-3rd-edition.pdf",
    `${TOEFL_SOURCE}/TOEFL 3RD EDITION.pdf`,
    { allSubjects: true },
  ),
  note(
    "toefl-sample-questions",
    "TOEFL Sample Questions",
    "Official sample questions for Reading, Listening, Speaking and Writing.",
    "toefl/sample-questions.pdf",
    `${TOEFL_SOURCE}/SampleQuestions TOEFL.pdf`,
    { allSubjects: true },
  ),
  note(
    "toefl-400-words",
    "400 Must-Have Words for the TOEFL",
    "High-value academic vocabulary with meanings, examples and practice.",
    "toefl/400-must-have-words.pdf",
    `${TOEFL_SOURCE}/400.pdf`,
    { allSubjects: true },
  ),
  note(
    "toefl-kaplan",
    "Kaplan TOEFL iBT (2010–2011)",
    "Skill strategies and practice sets for all four TOEFL sections.",
    "toefl/kaplan-toefl-ibt.pdf",
    `${TOEFL_SOURCE}/kapland-toefl-ibt-2010-2011_1421246946.pdf`,
    { category: "guide", allSubjects: true },
  ),
  note(
    "toefl-registration-guide",
    "TOEFL Registration and Test Guide",
    "Test format, registration steps, test-day rules and score reporting.",
    "toefl/registration-guide.pdf",
    `${TOEFL_SOURCE}/4677_TOEFL_Reg_Guide.pdf`,
    { category: "guide", allSubjects: true },
  ),
  note(
    "toefl-prep-planner",
    "TOEFL Student Test Prep Planner",
    "Week-by-week study planner with checklists and practice planning.",
    "toefl/prep-planner.pdf",
    `${TOEFL_SOURCE}/toefl_student_test_prep_planner(1).pdf`,
    { category: "guide", allSubjects: true },
  ),
  note(
    "toefl-ets-specifications-2026",
    "Official ETS TOEFL iBT Test Specifications (2026)",
    "ETS blueprint and test specifications for the 2026 TOEFL iBT: sections, task types, item counts, timing and scoring.",
    "toefl/official-ets-test-specifications-2026.pdf",
    `${OFFICIAL_SOURCE}/ets-toefl-ibt-test-specifications-2026.pdf`,
    { category: "syllabus", allSubjects: true },
  ),
  note(
    "toefl-ets-overview",
    "Official ETS TOEFL iBT Test Overview",
    "ETS overview of the TOEFL iBT test sections, scoring and what to expect on test day.",
    "toefl/official-ets-test-overview.pdf",
    `${OFFICIAL_SOURCE}/ets-toefl-ibt-test-overview.pdf`,
    { category: "syllabus", allSubjects: true },
  ),
];

const GRE_NOTES: StudyNote[] = [
  note(
    "gre-ets-information-bulletin",
    "Official ETS GRE Information Bulletin",
    "ETS bulletin with the GRE General Test content, structure, timing, scoring and test-day policies.",
    "gre/official-ets-information-bulletin.pdf",
    `${OFFICIAL_SOURCE}/ets-gre-information-bulletin.pdf`,
    { category: "syllabus", allSubjects: true },
  ),
  note(
    "gre-official-guide",
    "The Official Guide to the GRE General Test",
    "Official ETS guide covering Analytical Writing, Verbal Reasoning and Quantitative Reasoning.",
    "gre/official-guide.pdf",
    `${GRE_SOURCE}/The-Official-Guide-to-the-GRE-General-Test.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-cracking",
    "Cracking the GRE (2013)",
    "Full strategy and practice book for all GRE sections.",
    "gre/cracking-the-gre.pdf",
    `${GRE_SOURCE}/Cracking the GRE 2013.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-kaplan",
    "Kaplan GRE Prep",
    "Comprehensive GRE preparation book with lesson reviews and practice questions.",
    "gre/kaplan-gre.pdf",
    `${GRE_SOURCE}/4_KapGRE.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-barrons",
    "Barron's GRE",
    "Full GRE review covering verbal, quantitative and analytical writing.",
    "gre/barrons-gre.pdf",
    `${GRE_SOURCE}/Baron GRE new.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-magoosh-ebook",
    "Magoosh GRE eBook",
    "Concise GRE strategy guide from Magoosh.",
    "gre/magoosh-gre-ebook.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/Magoosh GRE eBook.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-magoosh-2017",
    "GRE Prep by Magoosh (2017)",
    "Magoosh preparation guide with explanations and practice advice.",
    "gre/magoosh-gre-prep-2017.pdf",
    `${GRE_SOURCE}/More GRE resources/4 NEW GRE Prep By Magoosh 2017.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-princeton-1014",
    "1014 GRE Practice Questions (Princeton Review Excerpt)",
    "Mixed practice questions across verbal and quantitative reasoning.",
    "gre/princeton-1014-questions.pdf",
    `${GRE_SOURCE}/18241588-1014-GRE-Practice-Questions-by-The-Princeton-Review-Excerpt.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-manhattan-5lb",
    "5 lb. Book of GRE Practice Problems (Manhattan Prep)",
    "Large problem bank with worked solutions for verbal and quantitative reasoning.",
    "gre/manhattan-5lb.pdf",
    `${GRE_SOURCE}/5 lb. Book of GRE Practice Problems - Manhattan Prep.pdf`,
    { allSubjects: true },
  ),
  note(
    "gre-ets-verbal",
    "ETS Verbal Reasoning Practice Questions",
    "Official verbal practice questions with explanations.",
    "gre/ets-verbal.pdf",
    `${GRE_SOURCE}/ETS-GRE-Verbal-practice-questions-2014.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning" }] },
  ),
  note(
    "gre-official-verbal",
    "Official GRE Verbal Reasoning",
    "ETS verbal reasoning review and practice for all verbal question types.",
    "gre/official-verbal.pdf",
    `${GRE_SOURCE}/More GRE resources/OFFICIAL GRE VERBAL REASONING.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning" }] },
  ),
  note(
    "gre-barrons-essential-words",
    "Barron's Essential Words for the GRE",
    "High-frequency GRE vocabulary with definitions, examples and review exercises.",
    "gre/barrons-essential-words.pdf",
    `${GRE_SOURCE}/11_Barrons_Essential words for GRE_2nd ed.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning", sectionSlugs: ["vocabulary"] }] },
  ),
  note(
    "gre-500-advanced-words",
    "500 Advanced Words — GRE Vocabulary Flashcards",
    "Advanced vocabulary flash cards for GRE verbal preparation.",
    "gre/500-advanced-words.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/500 Advanced Words GRE Vocabulary Flash Cards.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning", sectionSlugs: ["vocabulary"] }] },
  ),
  note(
    "gre-500-essential-words",
    "500 Essential Words — GRE Vocabulary Flashcards",
    "Essential high-frequency vocabulary flash cards.",
    "gre/500-essential-words.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/500 Essential Words GRE Vocabulary Flash Cards.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning", sectionSlugs: ["vocabulary"] }] },
  ),
  note(
    "gre-magoosh-vocab",
    "Magoosh GRE Vocabulary eBook",
    "Vocabulary building guide with memory tricks and examples.",
    "gre/magoosh-vocab-ebook.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/Magoosh-GRE-Vocab-eBook.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning", sectionSlugs: ["vocabulary"] }] },
  ),
  note(
    "gre-magoosh-vocab-flashcards",
    "Magoosh Vocabulary Flashcard eBook",
    "Large set of GRE vocabulary flash cards with definitions and usage.",
    "gre/magoosh-vocab-flashcards.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/Magoosh_Vocab_Flashcard_eBook.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning", sectionSlugs: ["vocabulary"] }] },
  ),
  note(
    "gre-big-book",
    "GRE Big Book — Verbal Practice",
    "Classic GRE verbal practice collection with reading comprehension and analogies/antonyms style questions.",
    "gre/big-book.pdf",
    `${GRE_SOURCE}/GRE-Big-Book-1.pdf`,
    { placements: [{ subjectSlug: "verbal-reasoning" }] },
  ),
  note(
    "gre-read-compre-essay",
    "GRE Reading Comprehension and Essay Writing",
    "Reading comprehension passages and analytical writing guidance.",
    "gre/reading-comprehension-essay.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/7.ReadCompre_Essay.pdf`,
    {
      placements: [
        { subjectSlug: "verbal-reasoning", sectionSlugs: ["reading-comprehension"] },
        { subjectSlug: "analytical-writing", sectionSlugs: ["issue-task"] },
      ],
    },
  ),
  note(
    "gre-ets-quant",
    "ETS Quantitative Reasoning Practice Questions",
    "Official quantitative practice questions with full explanations.",
    "gre/ets-quant.pdf",
    `${GRE_SOURCE}/ETS-GRE Quantitative Reasoning.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-official-quant",
    "Official GRE Quantitative Reasoning Practice Questions (2nd Edition, Volume 1)",
    "Official ETS quantitative practice book with topic-wise questions and explanations.",
    "gre/official-quant-volume-1.pdf",
    `${GRE_SOURCE}/_OceanofPDF.com_Official_GRE_Quantitative_Reasoning_Practice_Questions_Second_Edition_Volume_1_-_Educational_Testing_Service.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-nova-math-bible",
    "Nova GRE Math Bible",
    "Quantitative reasoning lessons, formulas and practice problems.",
    "gre/nova-math-bible.pdf",
    `${GRE_SOURCE}/nova-gre-math-bible.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-nova-prep-course",
    "Nova's GRE Math Prep Course",
    "Structured quantitative course with worked examples and drills.",
    "gre/nova-math-prep-course.pdf",
    `${GRE_SOURCE}/Nova_s_GRE_Maths_Prep_Course_e3499d8519f26163d39ba67906edbf2c.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-algebra",
    "GRE Algebra",
    "Algebra review and practice questions for GRE quantitative reasoning.",
    "gre/algebra.pdf",
    `${GRE_SOURCE}/New_Materials_GRE/GRE/1.Algebra.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning", sectionSlugs: ["algebra"] }] },
  ),
  note(
    "gre-geometry",
    "GRE Geometry",
    "Geometry concepts, formulas and practice questions for GRE quantitative reasoning.",
    "gre/geometry.pdf",
    `${GRE_SOURCE}/More GRE resources/GRE 3 Geometry.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning", sectionSlugs: ["geometry"] }] },
  ),
  note(
    "gre-520-quant",
    "520 Quantitative Reasoning Practice Questions",
    "Topic-wise quantitative practice questions with answers.",
    "gre/520-quant-questions.pdf",
    `${GRE_SOURCE}/488571051-GRE-Quantitative-Reasoning-520-Practice-Questions.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-math-conventions",
    "GRE Math Conventions",
    "Official notation, conventions and assumptions used in GRE quantitative questions.",
    "gre/math-conventions.pdf",
    `${GRE_SOURCE}/More GRE resources/gre_math_conventions.pdf`,
    { placements: [{ subjectSlug: "quantitative-reasoning" }] },
  ),
  note(
    "gre-essay-pool",
    "GRE Essay Pool",
    "Collection of GRE Analytical Writing issue prompts for practice.",
    "gre/essay-pool.pdf",
    `${GRE_SOURCE}/More GRE resources/Essay Pool GRE.pdf`,
    { placements: [{ subjectSlug: "analytical-writing", sectionSlugs: ["issue-task"] }] },
  ),
  note(
    "gre-study-plan",
    "GRE Study Plan",
    "Short study plan template to structure GRE preparation.",
    "gre/study-plan.pdf",
    `${GRE_SOURCE}/More GRE resources/INIJESUNIMI_S_GRE_STUDY_PLAN 1.pdf`,
    { category: "guide" },
  ),
  note(
    "gre-how-i-got-331",
    "How I Got 331 in GRE",
    "A student's first-hand GRE preparation notes and score strategy.",
    "gre/how-i-got-331.pdf",
    `${GRE_SOURCE}/How I got 331 in GRE.pdf`,
    { category: "guide" },
  ),
];

const NOTES: Record<string, StudyNote[]> = {
  "computer-engineering": COMPUTER_ENGINEERING_NOTES,
  loksewa: [
    ...LOKSEWA_GENERAL_NOTES,
    ...LOKSEWA_PSC_NOTES,
    ...LOKSEWA_SYLLABUS_NOTES,
    ...LOKSEWA_QUESTION_BANK_NOTES,
  ],
  "nec-license": NEC_NOTES,
  toefl: TOEFL_NOTES,
  gre: GRE_NOTES,
};

export function studyNotesForExam(slug?: string | null): StudyNote[] {
  if (!slug) return [];
  return NOTES[slug] ?? [];
}

export function studyNoteHref(note: StudyNote): string {
  return `${NOTES_BASE_URL}/${note.storagePath}`;
}

export function studyNoteDownloadHref(note: StudyNote): string {
  return `${studyNoteHref(note)}?download=${encodeURIComponent(note.fileName)}`;
}

export interface ClientStudyNote {
  slug: string;
  title: string;
  description: string;
  fileName: string;
  category: StudyNoteCategory;
  href: string;
  downloadHref: string;
}

export function toClientStudyNote(note: StudyNote): ClientStudyNote {
  return {
    slug: note.slug,
    title: note.title,
    description: note.description,
    fileName: note.fileName,
    category: note.category,
    href: studyNoteHref(note),
    downloadHref: studyNoteDownloadHref(note),
  };
}

/**
 * Notes attached to one syllabus section. Exam-wide books (`allSubjects`) and subject-wide
 * notes are not repeated here, so each note is shown only once in the notes library.
 */
export function studyNotesForSection(
  examSlug: string,
  subjectSlug: string,
  sectionSlug: string,
): StudyNote[] {
  return studyNotesForExam(examSlug).filter((note) =>
    (note.placements ?? []).some(
      (placement) =>
        placement.subjectSlug === subjectSlug &&
        Boolean(placement.sectionSlugs?.includes(sectionSlug)),
    ),
  );
}

/** Notes attached to a whole subject (no section given). */
export function studyNotesForSubject(examSlug: string, subjectSlug: string): StudyNote[] {
  return studyNotesForExam(examSlug).filter((note) =>
    (note.placements ?? []).some(
      (placement) => placement.subjectSlug === subjectSlug && !placement.sectionSlugs?.length,
    ),
  );
}

/** Exam-wide materials that are not tied to a subject or section (includes `allSubjects` books). */
export function extraStudyNotesForExam(examSlug: string): StudyNote[] {
  return studyNotesForExam(examSlug).filter((note) => (note.placements?.length ?? 0) === 0);
}

/** True when at least one note exists for every section of the exam. */
export function studyNotesCoverage(
  examSlug: string,
  subjects: Array<{ slug: string; sections: Array<{ slug: string }> }>,
): { covered: number; total: number; missing: Array<{ subjectSlug: string; sectionSlug: string }> } {
  const missing: Array<{ subjectSlug: string; sectionSlug: string }> = [];
  let covered = 0;
  let total = 0;
  for (const subject of subjects) {
    for (const section of subject.sections) {
      total += 1;
      if (studyNotesForSection(examSlug, subject.slug, section.slug).length > 0) {
        covered += 1;
      } else {
        missing.push({ subjectSlug: subject.slug, sectionSlug: section.slug });
      }
    }
  }
  return { covered, total, missing };
}
