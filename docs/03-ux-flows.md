# Prashnex — UX Sitemap, Flows and Component Inventory

Version 1.0 · Last updated: 2026-11-13

## 1. Experience principles

1. **Calm focus.** One primary action per screen. Test surfaces remove chrome.
2. **Honest signals.** No fake urgency, no inflated readiness, no guilt-based streaks.
3. **Fast on a weak network.** Skeleton first, optimistic answers, offline tolerance, small payloads.
4. **Bilingual by construction.** Language switcher in header and onboarding; content fallback is
   labelled ("Available in English").
5. **Accessible defaults.** Keyboard-first runner, visible focus, 4.5:1 contrast, reduced motion.
6. **Mobile-first, thumb-reachable.** Primary actions in the lower third on phones; bottom nav.

## 2. Sitemap

```
Public (en|ne)
├── /                        Landing
├── /exams                   Exam catalog
│   └── /exams/[examSlug]    Exam overview (syllabus, structure, practice CTA)
│       └── /exams/[examSlug]/[topicSlug]  Public topic page (SEO)
├── /features
├── /pricing                 Placeholder, honest "free during beta"
├── /about
├── /contact                 Support form
├── /help                    Help center / FAQ (+ search)
├── /legal/terms
├── /legal/privacy
└── /legal/cookies           Consent preferences

Auth
├── /sign-in                 Continue with Google; return URL preserved
├── /onboarding              5 steps, skippable, resumable
└── /auth/error              Calm recovery with retry

Learner (signed in)
├── /dashboard
│   ├── Continue / recommended next action
│   ├── Streak + weekly goal
│   ├── Readiness summary + weak/strong topics
│   └── Recent attempts, saved questions
├── /practice
│   ├── /practice/new        Mode picker
│   ├── /practice/quick
│   ├── /practice/custom
│   └── /practice/mistakes
├── /tests
│   ├── /tests/[templateSlug]  Pre-test instructions + integrity disclosure
│   └── /tests/attempt/[id]    Runner
│       └── /tests/attempt/[id]/result
│           └── /review/[attemptId]
├── /progress                Trends, mastery, readiness methodology
├── /saved                   Bookmarks and personal notes
├── /vocab                   Vocabulary flashcards per exam
└── /settings
    ├── profile, language, theme, motion
    ├── study goals, target exam date
    ├── sessions (list/revoke)
    └── privacy & data (export/delete, consent)

Admin (separate origin)
├── /login
├── /overview
├── /questions               List/filter; /questions/new; /questions/[id]
├── /questions/import
├── /reviews                 Queue; /reviews/[id]
├── /reports                 Learner issue reports
├── /exams                   Taxonomy management
├── /users                   Masked search, roles
├── /flags
├── /audit
└── /ops                     Health, queues
```

## 3. Key flows

### 3.1 First visit → first practice (activation path)

```mermaid
flowchart TD
  A[Landing: value + exam chips] --> B{Choose exam}
  B --> C[Exam overview: syllabus + sample]
  C --> D[Start free practice]
  D --> E[Google sign-in]
  E --> F[Onboarding step 1: name + language]
  F --> G[Step 2: exams]
  G --> H[Step 3: target date + confidence]
  H --> I[Step 4: weekly goal]
  I --> J[Step 5: diagnostic invite]
  J -->|Accept| K[Diagnostic 15 questions]
  J -->|Skip| L[Dashboard with recommended 10-question set]
  K --> M[Result + first mastery estimate]
  L --> N[Topic practice]
  M --> N
  N --> O[Per-question feedback + explanation]
  O --> P[Session summary + next step]
```

Rules: onboarding never blocks on optional data; return URL survives auth; sign-in wall appears only
when the learner starts practice, not on browsing.

### 3.2 Timed mock test

```mermaid
flowchart TD
  S[Template page] --> I[Instructions: sections, duration, negative marking, integrity disclosure]
  I -->|Start| A[Attempt created server-side; expiresAt fixed]
  A --> Q[Runner: question + palette + timer]
  Q -->|Select| Save[Local save immediately → debounced server PUT]
  Q -->|Mark for review| Save
  Q -->|Navigate| Q
  Save -. network loss .-> Q2[Offline banner; queue writes]
  Q2 -->|Reconnect| Sync[Flush queue; reconcile revision]
  Sync --> Q
  Q -->|Submit| C[Confirm summary: answered/unanswered/marked]
  C -->|Confirm| R[Server scores; result page]
  Q -->|Timer hits 0| Auto[Auto-submit server-authoritative]
  Auto --> R
  R --> Rev[Review answers + explanations per release policy]
  Rev --> Plan[Recommended next practice]
```

Edge cases: refresh restores from server + local draft; duplicate submits are idempotent; a submit
after deadline uses server records (with 30 s grace for in-flight requests); closing the tab shows a
beforeunload warning only when answers are unsaved.

### 3.3 Content lifecycle

```mermaid
flowchart LR
  D[Draft by contributor] -->|Submit| IR[In review]
  IR -->|Approve| AP[Approved]
  IR -->|Request revision| D
  IR -->|Reject| D
  AP -->|Publish| P[Published]
  P -->|Unpublish| AP
  P -->|Deprecate| DEP[Deprecated]
  DEP -->|Archive| AR[Archived]
  P -->|Learner report| RP[Report triage]
  RP -->|Revise| D
  RP -->|Retire| DEP
```

Constraints: reviewer ≠ author; every transition writes `AuditLog` + `QuestionReview`; published
drift creates a new `QuestionVersion` and returns to review.

### 3.4 Reviewer queue

Sort by age/SLA, filter by exam/topic/report count, side-by-side stem/options/explanation/reference,
instant duplicate hints, keyboard shortcuts (A approve, R request revision, J/K next/prev), bulk
actions limited to same exam and confirmed twice.

## 4. Screen-level UX requirements

### Landing

Hero: "Practice. Perform. Progress." Supporting line: exam names, trust markers (reviewed content,
source references), one primary CTA "Start practising free". Below: how it works (3 steps), exam
cards, a scroll-drawn four-step journey ("Crack the exam, step by step"), results preview,
mobile-first proof points, FAQ.
Nepal-aware but restrained: Devanagari-safe typography, a warm paper palette of forest and clay,
frosted glass study surfaces, editorial serif display headings, no flags or mountains as decoration.

### Onboarding

Progress indicator "Step 1 of 5"; one question group per screen; Skip link; language toggle at top;
Nepali input fonts; target date uses native date input with timezone note; confidence is a 5-point
labelled scale (not a slider only); completion screen sets expectations and offers diagnostic.

### Dashboard

Top: greeting + exam countdown; primary card: "Continue" or recommended action with reason. Second
row: streak (with compassionate empty state), weekly goal ring, readiness estimate with "how we
calculate" link. Then weakest topics with "Practice this" buttons, recent attempts, saved questions.
Skeletons for all cards; no layout shift.

### Runner

Header: test name, timer (aria-live polite, not per-second announcements), submit. Main: question
number, stem (rich content), options as large radio targets with letter badges. Footer: Previous,
Mark for review, Next; palette drawer on mobile, sidebar on desktop. States: answered (solid),
unanswered (outline), marked (amber dot), current (focus ring), visited-unanswered (dashed). Offline
banner persists until sync. Confirm dialog shows counts and warns about unanswered.

### Results

Score card with percentage and counts; time spent; band interpretation with caution copy; topic
breakdown bars with text equivalents; question review list with filters (all/incorrect/skipped/
marked); each item shows correct vs. selected, explanation, reference, topic, difficulty, actions.
"Next 3 steps" plan derived from recommendations.

## 5. Component inventory

| Category | Components |
|---|---|
| Foundations | Color tokens (light/dark), typography scale, spacing, radii, elevation, focus ring, motion tokens, breakpoints (360/640/768/1024/1280/1536) |
| Primitives | Button (5 variants × 3 sizes), IconButton, Link, Badge, Tag, Divider, Skeleton, Spinner, Tooltip, VisuallyHidden |
| Forms | Input, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, DatePicker, Slider, FieldError, FormSection, LanguagePicker |
| Layout | AppShell, PublicHeader, LearnerNav (bottom on mobile), SideNav, Container, Stack, Grid, PageHeader, Footer |
| Feedback | Alert, Toast, Modal/Dialog, ConfirmDialog, EmptyState, ErrorState, OfflineBanner, ProgressBar, ProgressRing, Meter |
| Data | DataTable (sortable, accessible), Pagination, FilterBar, StatCard, TrendChart (with table fallback), TopicBar, Heatmap |
| Learning | ExamCard, SyllabusTree, QuestionCard, OptionList, ExplanationPanel, ReferenceList, QuestionPalette, Timer, TestHeader, ResultSummary, ReviewItem, RecommendationCard, StreakCard, GoalRing, BookmarkButton, ReportDialog, NoteEditor |
| Admin | ReviewQueueRow, QuestionEditor, TranslationTabs, ImportWizard, DuplicatePanel, AuditTable, RoleBadge, FlagToggle, UserSearch, MaskedIdentity |

Design system implementation lives in `packages/ui` (tokens + primitives) and is documented with
usage examples and accessibility notes. Figma-ready: each component spec lists anatomy, states,
sizes, spacing, tokens, keyboard behavior, and ARIA roles.

## 6. Accessibility acceptance per flow

- All interactive elements reachable by keyboard in logical order; visible focus ≥ 3:1.
- Runner: options are a `radiogroup` with arrow-key selection; palette buttons announce state via
  `aria-label`; timer has `role="timer"` and no per-second live region.
- Charts have adjacent data tables or textual summaries; color is never the only signal.
- Nepali pages set `lang="ne"` on content; mixed-language strings marked with inline `lang`.
- Form errors are linked via `aria-describedby`, summarized on submit, and not color-only.
- `prefers-reduced-motion` disables transitions; no autoplay.
- Touch targets ≥ 44×44 CSS px; text resizes to 200% without loss of function.

## 7. Copy and tone

- Encouraging but factual: "You're 12 questions from this week's goal." Not "Don't lose your streak!"
- Readiness: "Estimated preparation level: 62%. Based on 214 questions across 9 topics. This is a
  study estimate, not a prediction of your result."
- Errors: what happened, what to do, whether data is safe. Always reassure answer preservation.
- Nepali copy is written by native speakers, not machine-translated at publish time.
