/**
 * Development/demo seed. Idempotent: upserts by stable slugs/public ids.
 * NEVER run against production content: demo rows are flagged `isDemo` and the script
 * refuses to run when NODE_ENV=production unless ALLOW_PROD_SEED is explicitly set.
 */
import "../src/config/env";
import { PrismaClient } from "@prisma/client";
import { ROLE_PERMISSIONS, ROLE_LABELS, ROLES } from "@prashnex/types";
import { TOEFL_QUESTIONS, TOEFL_SETS, TOEFL_SUBJECTS } from "./toefl-content";
import { GRE_MOCKS, GRE_QUESTIONS, GRE_SUBJECTS } from "./gre-content";
import { NEC_MOCKS, NEC_QUESTIONS, NEC_SUBJECTS } from "./nec-content";
import {
  TOEFL_BUILD_SENTENCE,
  TOEFL_INTERVIEW,
  TOEFL_LISTEN_REPEAT,
  TOEFL_LISTENING_EXTRA,
  TOEFL_MOCKS,
  TOEFL_OPEN_QUESTIONS,
} from "./toefl-mocks";
import { VOCAB } from "./vocab-content";
import type { ContentQuestion } from "./content-types";

const prisma = new PrismaClient();

if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_SEED !== "true") {
  throw new Error(
    "Refusing to seed demo content in production. Set ALLOW_PROD_SEED=true only for a disposable environment.",
  );
}

type DemoQuestion = ContentQuestion;

interface TopicSeed {
  slug: string;
  name: string;
  nameNe?: string;
}

interface SectionSeed {
  slug: string;
  name: string;
  nameNe?: string;
  topics: TopicSeed[];
}

interface SubjectSeed {
  slug: string;
  name: string;
  nameNe?: string;
  sections: SectionSeed[];
}

interface ExamSeed {
  slug: string;
  name: string;
  nameNe?: string;
  tagline: string;
  description: string;
  descriptionNe?: string;
  version: string;
  subjects: SubjectSeed[];
}

interface TemplateSectionSeed {
  name: string;
  instructions?: string;
  questionCount: number;
  marksPerQuestion: number;
  negativeMarksPerWrong: number;
  topicKeys: string[];
  durationMinutes?: number;
  /** When present the section is a fixed form and uses exactly these questions. */
  questionPublicIds?: string[];
  /** Official score scale and adaptivity for this section, stored in the template configuration. */
  scoring?: { scale: string; adaptive: boolean };
}

interface TemplateSeed {
  slug: string;
  examSlug: string;
  name: string;
  description: string;
  durationMinutes: number;
  sections: TemplateSectionSeed[];
}

const EXAMS: ExamSeed[] = [
  {
    slug: "loksewa",
    name: "Loksewa (Public Service)",
    nameNe: "लोकसेवा",
    tagline: "General and technical public service examinations",
    description:
      "Prepare for Nepal's Public Service Commission examinations with syllabus-aligned practice and full-length mocks.",
    descriptionNe: "नेपालको लोकसेवा आयोगको परीक्षाका लागि पाठ्यक्रमअनुसार अभ्यास र पूर्ण मोक परीक्षा।",
    version: "2082-BS",
    subjects: [
      {
        slug: "general-knowledge",
        name: "General Knowledge",
        nameNe: "सामान्य ज्ञान",
        sections: [
          {
            slug: "nepal-geography",
            name: "Nepal Geography",
            nameNe: "नेपालको भूगोल",
            topics: [
              { slug: "provinces", name: "Provinces", nameNe: "प्रदेशहरू" },
              { slug: "physical-geography", name: "Physical Geography", nameNe: "भौतिक भूगोल" },
            ],
          },
          {
            slug: "nepal-history",
            name: "Nepal History",
            nameNe: "नेपालको इतिहास",
            topics: [{ slug: "unification", name: "Unification", nameNe: "एकीकरण" }],
          },
          {
            slug: "constitution",
            name: "Constitution and Governance",
            nameNe: "संविधान र शासन",
            topics: [
              { slug: "fundamental-rights", name: "Fundamental Rights", nameNe: "मौलिक हक" },
            ],
          },
        ],
      },
      {
        slug: "aptitude",
        name: "General Aptitude",
        nameNe: "सामान्य बौद्धिक",
        sections: [
          {
            slug: "quantitative",
            name: "Quantitative Aptitude",
            nameNe: "गणितीय क्षमता",
            topics: [{ slug: "arithmetic", name: "Arithmetic", nameNe: "अंकगणित" }],
          },
        ],
      },
    ],
  },
  {
    slug: "computer-engineering",
    name: "Computer Engineering",
    nameNe: "कम्प्युटर इन्जिनियरिङ",
    tagline: "License and competitive examinations for computer engineers",
    description:
      "Core computer engineering practice: data structures, networks, databases, and operating systems.",
    version: "2026",
    subjects: [
      {
        slug: "data-structures",
        name: "Data Structures",
        nameNe: "डेटा स्ट्रक्चर",
        sections: [
          {
            slug: "trees",
            name: "Trees",
            nameNe: "रूखहरू",
            topics: [
              {
                slug: "binary-search-trees",
                name: "Binary Search Trees",
                nameNe: "बाइनरी सर्च ट्री",
              },
              { slug: "traversals", name: "Traversals", nameNe: "ट्राभर्सल" },
            ],
          },
          {
            slug: "complete-notes",
            name: "Complete Notes",
            topics: [],
          },
        ],
      },
      {
        slug: "computer-networks",
        name: "Computer Networks",
        nameNe: "कम्प्युटर नेटवर्क",
        sections: [
          {
            slug: "protocols",
            name: "Protocols",
            nameNe: "प्रोटोकल",
            topics: [{ slug: "tcp-ip", name: "TCP/IP", nameNe: "टीसीपी/आईपी" }],
          },
          {
            slug: "complete-notes",
            name: "Complete Notes",
            topics: [],
          },
        ],
      },
      {
        slug: "dbms",
        name: "Database Systems",
        nameNe: "डेटाबेस प्रणाली",
        sections: [
          {
            slug: "design",
            name: "Database Design",
            nameNe: "डेटाबेस डिजाइन",
            topics: [{ slug: "normalization", name: "Normalization", nameNe: "सामान्यीकरण" }],
          },
          {
            slug: "complete-notes",
            name: "Complete Notes",
            topics: [],
          },
        ],
      },
      {
        slug: "computer-organization-architecture",
        name: "Computer Organization and Architecture",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "digital-logic",
        name: "Digital Logic",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "basic-electrical-engineering",
        name: "Basic Electrical Engineering",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "data-communication",
        name: "Data Communication",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "oop-cpp",
        name: "OOP with C++",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "software-engineering",
        name: "Software Engineering",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "operating-system",
        name: "Operating System",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "artificial-intelligence",
        name: "Artificial Intelligence",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "theory-of-computation",
        name: "Theory of Computation",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "compiler-design",
        name: "Compiler Design and Construction",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
      {
        slug: "computer-graphics",
        name: "Computer Graphics",
        sections: [{ slug: "complete-notes", name: "Complete Notes", topics: [] }],
      },
    ],
  },
  {
    slug: "gre",
    name: "GRE",
    nameNe: "जीआरई",
    tagline: "Graduate Record Examinations",
    description:
      "Full ETS-format GRE mocks with analytical writing, verbal reasoning and quantitative reasoning, plus topic practice and vocabulary flashcards.",
    version: "2026",
    subjects: GRE_SUBJECTS,
  },
  {
    slug: "toefl",
    name: "TOEFL",
    nameNe: "टोफेल",
    tagline: "Test of English as a Foreign Language",
    description:
      "Ten fixed practice sets plus five full ETS-format mocks covering reading, listening, writing (sentence building, email and academic discussion) and speaking (listen and repeat, interview) with microphone practice. Listening and speaking items include generated audio and transcripts; open speaking and writing responses are saved but not auto-scored.",
    version: "2026",
    subjects: TOEFL_SUBJECTS,
  },
  {
    slug: "nec-license",
    name: "NEC License Preparation",
    nameNe: "एनईसी लाइसेन्स तयारी",
    tagline: "Nepal Engineering Council Registration Examination",
    description:
      "Ten full NEC Licence Examination mocks for Computer Engineering (ACtE): 100 multiple-choice questions of 1 mark each, 2 hours, pass mark 50/100, no negative marking. Covers all 10 syllabus chapters and their 60 sub-sections, with topic practice and worked explanations.",
    descriptionNe:
      "कम्प्युटर इन्जिनियरिङ (ACtE) का लागि दस पूर्ण NEC लाइसेन्स परीक्षा मोक: १०० बहुवैकल्पिक प्रश्न, प्रत्येक १ अंक, २ घण्टा, उत्तीर्ण अंक ५०/१००, नेगेटिभ मार्किङ छैन। पाठ्यक्रमका सबै १० अध्याय र ६० उपखण्ड समेटिएको।",
    version: "2026",
    subjects: NEC_SUBJECTS,
  },
];

const QUESTIONS: DemoQuestion[] = [
  {
    publicId: "DEMO-LOK-001",
    topicKey: "loksewa:provinces",
    difficulty: "MEDIUM",
    stem: "Which province of Nepal has the highest number of districts?",
    explanation:
      "Koshi Province has 14 districts, the highest of any province. Bagmati has 13 and Lumbini has 12.",
    options: ["Koshi Province", "Bagmati Province", "Karnali Province", "Sudurpashchim Province"],
    correctIndex: 0,
    translation: {
      locale: "ne",
      stem: "नेपालको कुन प्रदेशमा सबैभन्दा बढी जिल्ला छन्?",
      explanation: "कोशी प्रदेशमा १४ जिल्ला छन्, जुन सबैभन्दा बढी हो। बागमतीमा १३ र लुम्बिनीमा १२ जिल्ला छन्।",
    },
    source: {
      title: "Constitution of Nepal, Schedule 4",
      publisher: "Government of Nepal",
      year: 2015,
    },
    tags: ["provinces", "districts"],
  },
  {
    publicId: "DEMO-LOK-002",
    topicKey: "loksewa:provinces",
    difficulty: "EASY",
    stem: "Which is the largest province of Nepal by land area?",
    explanation:
      "Karnali Province is the largest by area (about 27,984 km²), despite having the smallest population.",
    options: ["Karnali Province", "Sudurpashchim Province", "Bagmati Province", "Gandaki Province"],
    correctIndex: 0,
    tags: ["provinces", "area"],
  },
  {
    publicId: "DEMO-LOK-003",
    topicKey: "loksewa:provinces",
    difficulty: "MEDIUM",
    stem: "The capital of Lumbini Province is:",
    explanation:
      "Lumbini Province's capital is Deukhuri (Dang district). Butwal is a major city but not the provincial capital.",
    options: ["Butwal", "Deukhuri", "Ghorahi", "Nepalgunj"],
    correctIndex: 1,
    tags: ["provinces", "capitals"],
  },
  {
    publicId: "DEMO-LOK-004",
    topicKey: "loksewa:provinces",
    difficulty: "HARD",
    stem: "Which province shares a border with both India and China?",
    explanation:
      "Bagmati Province borders China to the north (Sindhupalchok and Rasuwa) and India to the south (through Chitwan and Makwanpur districts).",
    options: ["Bagmati Province", "Karnali Province", "Madhesh Province", "Lumbini Province"],
    correctIndex: 0,
    tags: ["provinces", "borders"],
  },
  {
    publicId: "DEMO-LOK-005",
    topicKey: "loksewa:provinces",
    difficulty: "EASY",
    stem: "How many local levels (palikas) are there in Nepal?",
    explanation:
      "Nepal has 753 local levels: 6 metropolitan cities, 11 sub-metropolitan cities, 276 municipalities, and 460 rural municipalities.",
    options: ["731", "753", "775", "691"],
    correctIndex: 1,
    tags: ["local-government"],
  },
  {
    publicId: "DEMO-LOK-006",
    topicKey: "loksewa:provinces",
    difficulty: "MEDIUM",
    stem: "Which province is popularly known as the 'province of lakes'?",
    explanation:
      "Gandaki Province, home to Pokhara and many lakes including Phewa, Begnas, and Rupa, is known as the province of lakes.",
    options: ["Gandaki Province", "Karnali Province", "Koshi Province", "Madhesh Province"],
    correctIndex: 0,
    tags: ["provinces", "lakes"],
  },
  {
    publicId: "DEMO-LOK-007",
    topicKey: "loksewa:physical-geography",
    difficulty: "EASY",
    stem: "What is the official height of Mount Everest (Sagarmatha)?",
    explanation:
      "Nepal and China jointly announced the revised height of 8,848.86 metres in December 2020.",
    options: ["8,848.86 metres", "8,844.43 metres", "8,850 metres", "8,846.86 metres"],
    correctIndex: 0,
    source: {
      title: "Survey Department of Nepal joint announcement",
      publisher: "Government of Nepal",
      year: 2020,
    },
  },
  {
    publicId: "DEMO-LOK-008",
    topicKey: "loksewa:physical-geography",
    difficulty: "MEDIUM",
    stem: "The Terai region of Nepal generally lies at an elevation of:",
    explanation:
      "The Terai plain lies roughly between 60 and 300 metres above sea level along the southern border.",
    options: ["0–60 metres", "60–300 metres", "300–1,000 metres", "1,000–2,000 metres"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-LOK-009",
    topicKey: "loksewa:physical-geography",
    difficulty: "MEDIUM",
    stem: "Which is the largest river of Nepal by volume of water?",
    explanation:
      "The Saptakoshi carries the greatest volume among Nepal's river systems, fed by seven major tributaries.",
    options: ["Saptakoshi", "Karnali", "Narayani", "Mahakali"],
    correctIndex: 0,
  },
  {
    publicId: "DEMO-LOK-010",
    topicKey: "loksewa:physical-geography",
    difficulty: "HARD",
    stem: "Which is the deepest lake in Nepal?",
    explanation:
      "Shey Phoksundo Lake in Dolpa is the deepest lake in Nepal, with a depth of about 145 metres.",
    options: ["Rara Lake", "Phewa Lake", "Shey Phoksundo Lake", "Tilicho Lake"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-LOK-011",
    topicKey: "loksewa:unification",
    difficulty: "EASY",
    stem: "In which year was the Sugauli Treaty signed between Nepal and the British East India Company?",
    explanation: "The Sugauli Treaty was signed in 1816 AD (1872 BS) after the Anglo-Nepalese War.",
    options: ["1814 AD", "1816 AD", "1846 AD", "1923 AD"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-LOK-012",
    topicKey: "loksewa:unification",
    difficulty: "EASY",
    stem: "Who is credited with the unification of modern Nepal?",
    explanation:
      "King Prithvi Narayan Shah of Gorkha began the unification campaign in the 18th century.",
    options: [
      "Prithvi Narayan Shah",
      "Jung Bahadur Rana",
      "Bhimsen Thapa",
      "Mahendra Bir Bikram Shah",
    ],
    correctIndex: 0,
  },
  {
    publicId: "DEMO-LOK-013",
    topicKey: "loksewa:fundamental-rights",
    difficulty: "MEDIUM",
    stem: "How many fundamental rights are guaranteed by the Constitution of Nepal 2015?",
    explanation: "Part 3 of the Constitution (Articles 16–46) guarantees 31 fundamental rights.",
    options: ["25", "28", "31", "34"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-LOK-014",
    topicKey: "loksewa:arithmetic",
    difficulty: "EASY",
    stem: "A shopkeeper buys an item for NPR 800 and sells it for NPR 1,000. What is the profit percentage?",
    explanation: "Profit = 200. Profit percentage = 200 / 800 × 100 = 25%.",
    options: ["20%", "25%", "30%", "12.5%"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-CE-001",
    topicKey: "computer-engineering:binary-search-trees",
    difficulty: "EASY",
    stem: "What is the worst-case time complexity of searching in an unbalanced binary search tree?",
    explanation:
      "An unbalanced BST can degenerate into a linked list, so the worst case is O(n). Balanced trees guarantee O(log n).",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-CE-002",
    topicKey: "computer-engineering:binary-search-trees",
    difficulty: "MEDIUM",
    stem: "Which traversal of a binary search tree visits keys in ascending order?",
    explanation:
      "In-order traversal (left, root, right) of a BST yields keys in sorted ascending order.",
    options: ["Pre-order", "In-order", "Post-order", "Level-order"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-CE-003",
    topicKey: "computer-engineering:binary-search-trees",
    difficulty: "EASY",
    stem: "In a binary search tree, the minimum key is found at:",
    explanation:
      "Starting at the root and repeatedly following left children leads to the minimum key.",
    options: ["The root", "The leftmost node", "The rightmost node", "Any leaf node"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-CE-004",
    topicKey: "computer-engineering:traversals",
    difficulty: "MEDIUM",
    stem: "Which traversal visits the root node after both its left and right subtrees?",
    explanation: "Post-order traversal visits left, then right, then root.",
    options: ["Pre-order", "In-order", "Post-order", "Level-order"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-CE-005",
    topicKey: "computer-engineering:traversals",
    difficulty: "HARD",
    stem: "A binary tree has pre-order traversal A B D E C F and in-order traversal D B E A C F. Which node is the root?",
    explanation: "The first node of pre-order is always the root of the tree: A.",
    options: ["A", "B", "C", "D"],
    correctIndex: 0,
  },
  {
    publicId: "DEMO-CE-006",
    topicKey: "computer-engineering:tcp-ip",
    difficulty: "EASY",
    stem: "Which OSI layer is responsible for logical addressing and routing?",
    explanation: "The network layer handles logical addressing (IP) and routing between networks.",
    options: ["Data link layer", "Network layer", "Transport layer", "Session layer"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-CE-007",
    topicKey: "computer-engineering:tcp-ip",
    difficulty: "MEDIUM",
    stem: "Which transport protocol provides reliable, ordered delivery of a byte stream?",
    explanation:
      "TCP provides connection-oriented, reliable, ordered delivery with acknowledgements and retransmission.",
    options: ["UDP", "TCP", "ICMP", "ARP"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-CE-008",
    topicKey: "computer-engineering:tcp-ip",
    difficulty: "EASY",
    stem: "What is the default port number for HTTPS?",
    explanation: "HTTPS uses TCP port 443 by default; HTTP uses port 80.",
    options: ["21", "80", "443", "8080"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-CE-009",
    topicKey: "computer-engineering:normalization",
    difficulty: "MEDIUM",
    stem: "Which normal form removes transitive dependencies on non-key attributes?",
    explanation:
      "Third normal form (3NF) requires no transitive dependencies: every non-key attribute depends only on candidate keys.",
    options: ["1NF", "2NF", "3NF", "BCNF"],
    correctIndex: 2,
  },
  {
    publicId: "DEMO-GRE-001",
    topicKey: "gre:equations",
    difficulty: "EASY",
    stem: "If 2x + 3 = 11, what is the value of x?",
    explanation: "2x = 8, so x = 4.",
    options: ["3", "4", "5", "7"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-GRE-002",
    topicKey: "gre:equations",
    difficulty: "MEDIUM",
    stem: "What are the solutions to x² − 5x + 6 = 0?",
    explanation: "Factor as (x − 2)(x − 3) = 0, giving x = 2 or x = 3.",
    options: ["x = 1 or x = 6", "x = 2 or x = 3", "x = −2 or x = −3", "x = 5 or x = 6"],
    correctIndex: 1,
  },
  {
    publicId: "DEMO-GRE-003",
    topicKey: "gre:context-clues",
    difficulty: "MEDIUM",
    stem: "The professor's explanation was so ______ that students needed no further clarification.",
    explanation: "The sentence implies clarity; 'lucid' means clear and easy to understand.",
    options: ["lucid", "tedious", "tentative", "obscure"],
    correctIndex: 0,
  },
  // GRE verbal, quantitative and analytical writing content lives in ./gre-content.ts.
  ...GRE_QUESTIONS,
  // Ten ETS-aligned TOEFL sets (100 items) live in ./toefl-content.ts.
  ...TOEFL_QUESTIONS,
  // Open speaking/writing tasks used by the five full TOEFL mocks live in ./toefl-mocks.ts.
  ...TOEFL_OPEN_QUESTIONS,
  // Official-form building blocks: Build a Sentence, Listen and Repeat and Take an Interview items.
  ...TOEFL_BUILD_SENTENCE,
  ...TOEFL_LISTEN_REPEAT,
  ...TOEFL_LISTENING_EXTRA,
  ...TOEFL_INTERVIEW,
  // NEC Licence Computer Engineering bank: 120 items covering all 60 syllabus sub-sections.
  ...NEC_QUESTIONS,
];

const TEMPLATES: TemplateSeed[] = [
  {
    slug: "loksewa-general-mock",
    examSlug: "loksewa",
    name: "Loksewa General Knowledge Mock",
    description: "A timed mock covering geography, history, and the constitution.",
    durationMinutes: 20,
    sections: [
      {
        name: "General Knowledge",
        questionCount: 10,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0.25,
        topicKeys: [
          "loksewa:provinces",
          "loksewa:physical-geography",
          "loksewa:unification",
          "loksewa:fundamental-rights",
          "loksewa:arithmetic",
        ],
      },
    ],
  },
  {
    slug: "computer-engineering-mock",
    examSlug: "computer-engineering",
    name: "Computer Engineering Core Mock",
    description: "Data structures and networks under exam conditions.",
    durationMinutes: 15,
    sections: [
      {
        name: "Core",
        questionCount: 6,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0.25,
        topicKeys: [
          "computer-engineering:binary-search-trees",
          "computer-engineering:traversals",
          "computer-engineering:tcp-ip",
          "computer-engineering:normalization",
        ],
      },
    ],
  },
  {
    slug: "gre-quant-algebra",
    examSlug: "gre",
    name: "GRE Algebra Set",
    description: "Short timed algebra set with explanations.",
    durationMinutes: 10,
    sections: [
      {
        name: "Quantitative",
        questionCount: 2,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: ["gre:equations"],
      },
    ],
  },
  // Ten fixed TOEFL sets aligned to the ETS 2026 blueprint. Each section pins its own
  // questions, so every learner receives the same form for a given set.
  ...TOEFL_SETS.map((set) => ({
    slug: set.slug,
    examSlug: "toefl",
    name: set.name,
    description: set.description,
    durationMinutes: set.durationMinutes,
    sections: [
      {
        name: "Reading",
        instructions:
          "Complete the Words, Read in Daily Life, and Read an Academic Passage. Choose the best answer for each item.",
        questionCount: set.reading.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: [
          "toefl:complete-the-words",
          "toefl:read-in-daily-life",
          "toefl:academic-passage",
        ],
        questionPublicIds: set.reading,
      },
      {
        name: "Listening",
        instructions:
          "Listen and Choose a Response, Listen to a Conversation, Listen to an Announcement, and Listen to an Academic Talk. Play the audio, then use the transcript if needed.",
        questionCount: set.listening.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: [
          "toefl:choose-a-response",
          "toefl:listen-to-a-conversation",
          "toefl:listen-to-an-announcement",
          "toefl:listen-to-an-academic-talk",
        ],
        questionPublicIds: set.listening,
      },
      {
        name: "Writing",
        instructions: "Build a Sentence: choose the grammatically correct sentence.",
        questionCount: set.writing.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: ["toefl:build-a-sentence"],
        questionPublicIds: set.writing,
      },
    ],
  })),
  // Five GRE General Test forms on the official blueprint: 5 sections, 55 items, 1h58m.
  ...GRE_MOCKS.map((mock) => ({
    slug: mock.slug,
    examSlug: "gre",
    name: mock.name,
    description: mock.description,
    durationMinutes: mock.durationMinutes,
    sections: mock.sections.map((section) => ({
      name: section.name,
      instructions: section.instructions,
      questionCount: section.questionPublicIds.length,
      marksPerQuestion: 1,
      negativeMarksPerWrong: 0,
      topicKeys: section.topicKeys,
      questionPublicIds: section.questionPublicIds,
      durationMinutes: section.durationMinutes,
      scoring: section.scoring,
    })),
  })),
  // Ten NEC Licence Examination forms: 100 MCQs of 1 mark each, 2 hours, pass mark 50/100.
  ...NEC_MOCKS.map((mock) => ({
    slug: mock.slug,
    examSlug: "nec-license",
    name: mock.name,
    description: mock.description,
    durationMinutes: mock.durationMinutes,
    sections: mock.sections.map((section) => ({
      name: section.name,
      instructions: section.instructions,
      questionCount: section.questionPublicIds.length,
      marksPerQuestion: 1,
      negativeMarksPerWrong: 0,
      topicKeys: section.topicKeys,
      questionPublicIds: section.questionPublicIds,
      durationMinutes: section.durationMinutes,
      scoring: section.scoring,
    })),
  })),
  // Five TOEFL iBT 2026 forms on the official blueprint: Reading and Listening in two adaptive
  // modules each, then Writing and Speaking, 90 minutes total with no scheduled break.
  ...TOEFL_MOCKS.map((mock) => ({
    slug: mock.slug,
    examSlug: "toefl",
    name: mock.name,
    description: mock.description,
    durationMinutes: mock.durationMinutes,
    sections: [
      {
        name: "Reading — Module 1",
        instructions:
          "Adaptive module 1. Complete the Words, Read in Daily Life and Read an Academic Passage. 15 minutes; Module 2 adapts to your performance. Scored 1.0–6.0.",
        questionCount: mock.readingM1.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: ["toefl:complete-the-words", "toefl:read-in-daily-life", "toefl:academic-passage"],
        questionPublicIds: mock.readingM1,
        durationMinutes: 15,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: true },
      },
      {
        name: "Reading — Module 2",
        instructions:
          "Adaptive module 2, matched to Module 1. 15 minutes. Scored 1.0–6.0, averaged with Module 1 into the Reading section band.",
        questionCount: mock.readingM2.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: ["toefl:complete-the-words", "toefl:read-in-daily-life", "toefl:academic-passage"],
        questionPublicIds: mock.readingM2,
        durationMinutes: 15,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: true },
      },
      {
        name: "Listening — Module 1",
        instructions:
          "Adaptive module 1. Listen and Choose a Response, Listen to a Conversation, Listen to an Announcement and Listen to an Academic Talk. 15 minutes; audio scripts stand in for playback.",
        questionCount: mock.listeningM1.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: [
          "toefl:choose-a-response",
          "toefl:listen-to-a-conversation",
          "toefl:listen-to-an-announcement",
          "toefl:listen-to-an-academic-talk",
        ],
        questionPublicIds: mock.listeningM1,
        durationMinutes: 15,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: true },
      },
      {
        name: "Listening — Module 2",
        instructions:
          "Adaptive module 2, matched to Module 1. 14 minutes. Scored 1.0–6.0, averaged with Module 1 into the Listening section band.",
        questionCount: mock.listeningM2.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: [
          "toefl:choose-a-response",
          "toefl:listen-to-a-conversation",
          "toefl:listen-to-an-announcement",
          "toefl:listen-to-an-academic-talk",
        ],
        questionPublicIds: mock.listeningM2,
        durationMinutes: 14,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: true },
      },
      {
        name: "Writing",
        instructions:
          "12 items in 23 minutes: ten Build a Sentence items, one Write an Email (about 120 words) and one Write for an Academic Discussion (at least 100 words). Open responses are saved for review.",
        questionCount: mock.writing.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: [
          "toefl:build-a-sentence",
          "toefl:write-an-email",
          "toefl:write-for-an-academic-discussion",
        ],
        questionPublicIds: mock.writing,
        durationMinutes: 23,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: false },
      },
      {
        name: "Speaking",
        instructions:
          "11 items in 8 minutes: seven Listen and Repeat sentences, then four Take an Interview questions answered in 45 seconds with no preparation. Recordings stay on your device.",
        questionCount: mock.speaking.length,
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        topicKeys: ["toefl:listen-and-repeat", "toefl:take-an-interview"],
        questionPublicIds: mock.speaking,
        durationMinutes: 8,
        scoring: { scale: "1.0–6.0 (0.5 increments)", adaptive: false },
      },
    ],
  })),
];

async function seedRoles() {
  const permissionKeys = [...new Set(Object.values(ROLE_PERMISSIONS).flatMap((set) => [...set]))];
  const permissionIds = new Map<string, string>();

  for (const key of permissionKeys) {
    const permission = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key },
    });
    permissionIds.set(key, permission.id);
  }

  for (const roleName of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description: ROLE_LABELS[roleName] },
      create: { name: roleName, description: ROLE_LABELS[roleName] },
    });
    for (const permission of ROLE_PERMISSIONS[roleName]) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permissionIds.get(permission) as string,
          },
        },
        update: {},
        create: { roleId: role.id, permissionId: permissionIds.get(permission) as string },
      });
    }
  }
}

const EXAM_SORT_ORDER = ["computer-engineering", "nec-license", "loksewa", "toefl", "gre"];

async function seedCatalog() {
  for (const exam of EXAMS) {
    const orderIndex = EXAM_SORT_ORDER.indexOf(exam.slug);
    const examIndex = orderIndex === -1 ? EXAM_SORT_ORDER.length : orderIndex;
    const examRow = await prisma.exam.upsert({
      where: { slug: exam.slug },
      update: {
        name: exam.name,
        nameNe: exam.nameNe,
        tagline: exam.tagline,
        description: exam.description,
        isActive: true,
        sortOrder: examIndex,
        isDemo: true,
      },
      create: {
        slug: exam.slug,
        name: exam.name,
        nameNe: exam.nameNe,
        tagline: exam.tagline,
        description: exam.description,
        isActive: true,
        sortOrder: examIndex,
        isDemo: true,
      },
    });

    const version = await prisma.syllabusVersion.upsert({
      where: { examId_version: { examId: examRow.id, version: exam.version } },
      update: { isActive: true },
      create: { examId: examRow.id, version: exam.version, isActive: true },
    });

    for (const [subjectIndex, subject] of exam.subjects.entries()) {
      const subjectRow = await prisma.subject.upsert({
        where: { syllabusVersionId_slug: { syllabusVersionId: version.id, slug: subject.slug } },
        update: {
          name: subject.name,
          nameNe: subject.nameNe,
          sortOrder: subjectIndex,
          isActive: true,
        },
        create: {
          syllabusVersionId: version.id,
          slug: subject.slug,
          name: subject.name,
          nameNe: subject.nameNe,
          sortOrder: subjectIndex,
          isActive: true,
        },
      });

      for (const [sectionIndex, section] of subject.sections.entries()) {
        const sectionRow = await prisma.syllabusSection.upsert({
          where: { subjectId_slug: { subjectId: subjectRow.id, slug: section.slug } },
          update: {
            name: section.name,
            nameNe: section.nameNe,
            sortOrder: sectionIndex,
            isActive: true,
          },
          create: {
            subjectId: subjectRow.id,
            slug: section.slug,
            name: section.name,
            nameNe: section.nameNe,
            sortOrder: sectionIndex,
            isActive: true,
          },
        });

        for (const [topicIndex, topic] of section.topics.entries()) {
          await prisma.topic.upsert({
            where: { sectionId_slug: { sectionId: sectionRow.id, slug: topic.slug } },
            update: {
              name: topic.name,
              nameNe: topic.nameNe,
              sortOrder: topicIndex,
              isActive: true,
            },
            create: {
              sectionId: sectionRow.id,
              slug: topic.slug,
              name: topic.name,
              nameNe: topic.nameNe,
              sortOrder: topicIndex,
              isActive: true,
            },
          });
        }
      }
    }
  }
}

async function seedUsers() {
  const demoUsers = [
    { email: "learner@prashnex.dev", name: "Sita Sharma", role: "LEARNER" as const },
    { email: "contributor@prashnex.dev", name: "Ramesh Karki", role: "CONTRIBUTOR" as const },
    { email: "reviewer@prashnex.dev", name: "Anita Gurung", role: "REVIEWER" as const },
    { email: "admin@prashnex.dev", name: "Prakash Adhikari", role: "ADMIN" as const },
    { email: "super@prashnex.dev", name: "Super Admin", role: "SUPER_ADMIN" as const },
  ];

  for (const demo of demoUsers) {
    const user = await prisma.user.upsert({
      where: { emailNormalized: demo.email },
      update: { emailVerified: true, status: "ACTIVE" },
      create: {
        email: demo.email,
        emailNormalized: demo.email,
        emailVerified: true,
        status: "ACTIVE",
      },
    });

    await prisma.identityProviderAccount.upsert({
      where: {
        provider_providerAccountId: { provider: "GOOGLE", providerAccountId: demo.email },
      },
      update: {},
      create: {
        userId: user.id,
        provider: "GOOGLE",
        providerAccountId: demo.email,
        providerEmail: demo.email,
      },
    });

    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { displayName: demo.name },
      create: {
        userId: user.id,
        displayName: demo.name,
        onboardingCompletedAt: demo.role === "LEARNER" ? null : new Date(),
      },
    });

    await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        locale: "en",
        theme: "SYSTEM",
        analyticsConsent: false,
        weeklyGoalMinutes: 300,
      },
    });

    const role = await prisma.role.findUnique({ where: { name: demo.role } });
    if (role) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      });
    }
  }

  const learner = await prisma.user.findUnique({
    where: { emailNormalized: "learner@prashnex.dev" },
  });
  const loksewa = await prisma.exam.findUnique({ where: { slug: "loksewa" } });
  if (learner && loksewa) {
    await prisma.userExam.upsert({
      where: { userId_examId: { userId: learner.id, examId: loksewa.id } },
      update: { isPrimary: true },
      create: { userId: learner.id, examId: loksewa.id, isPrimary: true },
    });
  }
}

async function seedQuestions() {
  const contributor = await prisma.user.findUnique({
    where: { emailNormalized: "contributor@prashnex.dev" },
  });
  if (!contributor) throw new Error("contributor seed user missing");

  for (const demo of QUESTIONS) {
    const [examSlug, topicSlug] = demo.topicKey.split(":");
    const topic = await prisma.topic.findFirst({
      where: {
        slug: topicSlug,
        section: { subject: { syllabusVersion: { exam: { slug: examSlug } } } },
      },
    });
    if (!topic) throw new Error(`topic not found for ${demo.topicKey}`);

    let sourceId: string | undefined;
    if (demo.source) {
      const existing = await prisma.questionSource.findFirst({
        where: { title: demo.source.title },
      });
      const source =
        existing ??
        (await prisma.questionSource.create({
          data: {
            title: demo.source.title,
            url: demo.source.url,
            publisher: demo.source.publisher,
            year: demo.source.year,
          },
        }));
      sourceId = source.id;
    }

    const question = await prisma.question.upsert({
      where: { publicId: demo.publicId },
      update: {
        topicId: topic.id,
        authorId: contributor.id,
        status: "PUBLISHED",
        kind: demo.kind ?? "MCQ",
        prepSeconds: demo.prepSeconds ?? null,
        responseSeconds: demo.responseSeconds ?? null,
        wordLimit: demo.wordLimit ?? null,
        difficulty: demo.difficulty,
        stem: demo.stem,
        explanation: demo.explanation,
        estimatedSeconds: demo.estimatedSeconds ?? 60,
        copyrightStatus: "ORIGINAL",
        sourceId,
        isDemo: true,
        publishedAt: new Date(),
        deletedAt: null,
      },
      create: {
        publicId: demo.publicId,
        topicId: topic.id,
        authorId: contributor.id,
        status: "PUBLISHED",
        kind: demo.kind ?? "MCQ",
        prepSeconds: demo.prepSeconds ?? null,
        responseSeconds: demo.responseSeconds ?? null,
        wordLimit: demo.wordLimit ?? null,
        difficulty: demo.difficulty,
        stem: demo.stem,
        explanation: demo.explanation,
        estimatedSeconds: demo.estimatedSeconds ?? 60,
        copyrightStatus: "ORIGINAL",
        sourceId,
        isDemo: true,
        publishedAt: new Date(),
      },
    });

    await prisma.questionOption.deleteMany({ where: { questionId: question.id } });
    if (demo.options?.length) {
      await prisma.questionOption.createMany({
        data: demo.options.map((text, index) => ({
          questionId: question.id,
          text,
          isCorrect: index === demo.correctIndex,
          sortOrder: index,
        })),
      });
    }
    const correct =
      demo.options?.length && demo.correctIndex !== undefined
        ? await prisma.questionOption.findFirst({
            where: { questionId: question.id, isCorrect: true },
          })
        : null;
    await prisma.question.update({
      where: { id: question.id },
      data: { correctOptionId: correct?.id ?? null },
    });

    await prisma.questionTranslation.deleteMany({ where: { questionId: question.id } });
    if (demo.translation) {
      await prisma.questionTranslation.create({
        data: { questionId: question.id, ...demo.translation },
      });
    }

    for (const tagName of demo.tags ?? []) {
      const tag = await prisma.tag.upsert({
        where: { slug: tagName },
        update: {},
        create: { slug: tagName, name: tagName },
      });
      await prisma.questionTag.upsert({
        where: { questionId_tagId: { questionId: question.id, tagId: tag.id } },
        update: {},
        create: { questionId: question.id, tagId: tag.id },
      });
    }

    await prisma.questionVersion.upsert({
      where: { questionId_version: { questionId: question.id, version: 1 } },
      update: {},
      create: {
        questionId: question.id,
        version: 1,
        createdById: contributor.id,
        snapshot: {
          stem: demo.stem,
          explanation: demo.explanation,
          options: demo.options,
          correctIndex: demo.correctIndex,
        },
      },
    });
  }
}

async function seedTemplates() {
  for (const template of TEMPLATES) {
    const exam = await prisma.exam.findUnique({ where: { slug: template.examSlug } });
    if (!exam) continue;

    const templateRow = await prisma.testTemplate.upsert({
      where: { slug: template.slug },
      update: {
        examId: exam.id,
        name: template.name,
        description: template.description,
        durationMinutes: template.durationMinutes,
        isActive: true,
        isDemo: true,
      },
      create: {
        examId: exam.id,
        slug: template.slug,
        name: template.name,
        description: template.description,
        mode: "MOCK",
        durationMinutes: template.durationMinutes,
        releasePolicy: "AFTER_SUBMIT",
        proctoringSignals: true,
        isActive: true,
        isDemo: true,
      },
    });

    await prisma.testSection.deleteMany({ where: { templateId: templateRow.id } });

    for (const [index, section] of template.sections.entries()) {
      const topicIds: string[] = [];
      for (const key of section.topicKeys) {
        const [examSlug, topicSlug] = key.split(":");
        const topic = await prisma.topic.findFirst({
          where: {
            slug: topicSlug,
            section: { subject: { syllabusVersion: { exam: { slug: examSlug } } } },
          },
        });
        if (topic) topicIds.push(topic.id);
      }
      // Fixed-form sections pin exact questions; resolve their public ids to row ids.
      const questionIds = section.questionPublicIds?.length
        ? (
            await prisma.question.findMany({
              where: { publicId: { in: section.questionPublicIds } },
              select: { id: true },
            })
          ).map((question) => question.id)
        : [];
      if (questionIds.length !== (section.questionPublicIds?.length ?? 0)) {
        throw new Error(
          `${template.slug}: ${section.name} is missing pinned questions (found ${questionIds.length} of ${section.questionPublicIds?.length}).`,
        );
      }

      await prisma.testSection.create({
        data: {
          templateId: templateRow.id,
          name: section.name,
          instructions: section.instructions,
          sortOrder: index,
          questionCount: questionIds.length > 0 ? questionIds.length : section.questionCount,
          marksPerQuestion: section.marksPerQuestion,
          negativeMarksPerWrong: section.negativeMarksPerWrong,
          durationMinutes: section.durationMinutes ?? null,
          topicIds,
          questionIds,
        },
      });
    }

    // Keep the official blueprint (section order, timing, item count and score scale) with the form,
    // so the exam-standard timing and scoring expectations travel with the template.
    const config = {
      negativeMarking: true,
      releasePolicy: "AFTER_SUBMIT",
      blueprint: template.sections.map((section, index) => ({
        order: index + 1,
        name: section.name,
        items: section.questionPublicIds?.length ?? section.questionCount,
        durationMinutes: section.durationMinutes ?? null,
        scoring: section.scoring ?? null,
      })),
    };

    await prisma.testConfiguration.upsert({
      where: { templateId: templateRow.id },
      update: { config },
      create: { templateId: templateRow.id, config },
    });
  }
}

async function seedVocab() {
  const examSlugs = [...new Set(VOCAB.map((entry) => entry.examSlug))];
  const exams = await prisma.exam.findMany({
    where: { slug: { in: examSlugs } },
    select: { id: true, slug: true },
  });
  const bySlug = new Map(exams.map((exam) => [exam.slug, exam]));
  const nextOrder = new Map<string, number>();

  for (const entry of VOCAB) {
    const exam = bySlug.get(entry.examSlug);
    if (!exam) throw new Error(`exam missing for vocabulary: ${entry.examSlug}`);
    const sortOrder = nextOrder.get(entry.examSlug) ?? 0;
    nextOrder.set(entry.examSlug, sortOrder + 1);
    await prisma.vocabEntry.upsert({
      where: { examId_word: { examId: exam.id, word: entry.word } },
      update: {
        partOfSpeech: entry.partOfSpeech,
        definition: entry.definition,
        example: entry.example,
        tip: entry.tip,
        topic: entry.topic,
        sortOrder,
      },
      create: {
        examId: exam.id,
        word: entry.word,
        partOfSpeech: entry.partOfSpeech,
        definition: entry.definition,
        example: entry.example,
        tip: entry.tip,
        topic: entry.topic,
        sortOrder,
      },
    });
  }

  // Decks belong only to the two English admissions exams; drop any older per-exam decks so the
  // catalogue matches the seed instead of keeping stale words from previous releases.
  await prisma.vocabEntry.deleteMany({
    where: { exam: { slug: { notIn: examSlugs } } },
  });
}

async function seedFlagsAndPlans() {
  const flags = [
    {
      key: "daily_challenge",
      description: "Optional daily challenge (off by default)",
      enabled: false,
    },
    {
      key: "ai_explanations",
      description: "AI supplementary explanations (later phase)",
      enabled: false,
    },
    { key: "notification_email", description: "Transactional email notifications", enabled: false },
    {
      key: "mock_integrity_signals",
      description: "Record disclosed integrity signals for mocks",
      enabled: true,
    },
  ];
  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { description: flag.description },
      create: flag,
    });
  }

  await prisma.subscriptionPlan.upsert({
    where: { code: "free" },
    update: {},
    create: {
      code: "free",
      name: "Free (beta)",
      priceNpr: 0,
      interval: "month",
      features: { practice: true, mocks: true },
      isActive: true,
    },
  });
  await prisma.subscriptionPlan.upsert({
    where: { code: "plus" },
    update: {},
    create: {
      code: "plus",
      name: "Plus (planned)",
      priceNpr: 0,
      interval: "month",
      features: { practice: true, mocks: true, advancedAnalytics: true },
      isActive: false,
    },
  });
}

/**
 * The GRE retired the Analyze an Argument task. Content no longer ships it, so hide any rows left over
 * from earlier seeds instead of deleting them (attempt history stays intact).
 */
async function retireGreArgumentTask() {
  const scope = {
    section: { subject: { syllabusVersion: { exam: { slug: "gre" } } } },
  } as const;
  await prisma.topic.updateMany({ where: { slug: "argument-task", ...scope }, data: { isActive: false } });
  await prisma.syllabusSection.updateMany({
    where: { slug: "argument-task", subject: { syllabusVersion: { exam: { slug: "gre" } } } },
    data: { isActive: false },
  });
  await prisma.question.updateMany({
    where: { publicId: { startsWith: "GRE-AWA-ARG" } },
    data: { status: "ARCHIVED" },
  });
}

async function main() {
  await seedRoles();
  await seedCatalog();
  await retireGreArgumentTask();
  await seedUsers();
  await seedQuestions();
  await seedTemplates();
  await seedVocab();
  await seedFlagsAndPlans();

  const counts = {
    exams: await prisma.exam.count(),
    topics: await prisma.topic.count(),
    questions: await prisma.question.count({ where: { status: "PUBLISHED" } }),
    templates: await prisma.testTemplate.count(),
    vocab: await prisma.vocabEntry.count(),
    roles: await prisma.role.count(),
  };
  console.log("Seed complete", counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
