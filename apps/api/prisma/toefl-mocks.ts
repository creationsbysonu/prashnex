import type { ContentQuestion } from "./content-types";

/**
 * Five full-length TOEFL mocks covering every ETS TOEFL iBT section and task type:
 * Reading (all three task types), Listening (all four types), Writing (Build a Sentence,
 * Write an Email, Academic Discussion) and Speaking (Listen and Repeat, Take an Interview).
 *
 * Reading and Listening items reuse the 100-question practice bank, split across the five mocks.
 * Speaking and writing tasks are open response: the learner records or writes, then reviews
 * against the guidance — they are never auto-scored.
 */

const mock = (index: number) => {
  const base = index * 2 - 1;
  const pair = [base, base + 1];
  const reading = pair.flatMap((set) =>
    ["CTW", "DL1", "DL2", "AP1", "AP2"].map((suffix) => `TOEFL-S${set}-${suffix}`),
  );
  const listening = pair.flatMap((set) =>
    ["LCR", "LCON", "LANN", "LTALK"].map((suffix) => `TOEFL-S${set}-${suffix}`),
  );
  const writingMcq = pair.map((set) => `TOEFL-S${set}-BS`);
  return { reading, listening, writingMcq };
};

const openQuestion = (
  publicId: string,
  topicKey: string,
  kind: "SPEAKING" | "WRITING",
  stem: string,
  explanation: string,
  prepSeconds: number | undefined,
  responseSeconds: number,
  wordLimit?: number,
): ContentQuestion => ({
  publicId,
  topicKey,
  kind,
  difficulty: "MEDIUM",
  stem,
  explanation,
  prepSeconds,
  responseSeconds,
  wordLimit,
  estimatedSeconds: responseSeconds,
});

export const TOEFL_OPEN_QUESTIONS: ContentQuestion[] = [
  /* ── Mock 1 ── */
  openQuestion(
    "TOEFL-M1-SPK1",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"The research library closes at nine on weekdays, but stays open until midnight during exams.\" Record the sentence exactly, keeping a steady pace and clear pronunciation.",
    "Keep the main clause and the contrast clear. Pause briefly at the comma and stress 'midnight' and 'exams'.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M1-SPK2",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"Students who submit their forms before Friday will receive a confirmation email within two business days.\" Record the sentence exactly.",
    "Focus on linking words smoothly: 'submit their', 'before Friday'. Keep the final 'two business days' crisp.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M1-SPK3",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: What is one habit you have changed recently, and how has it affected your studies? Answer in 45 seconds.",
    "Give a specific habit, one concrete example, and a clear result. A simple structure — habit, example, effect — is enough.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M1-SPK4",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Some students prefer studying in groups, others alone. Which do you prefer and why? Answer in 45 seconds.",
    "State your preference first, then give two reasons with a short example for each.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M1-WR-EMAIL",
    "toefl:write-an-email",
    "WRITING",
    "You missed an important laboratory session because of illness. Write an email to your instructor explaining the situation, apologising, and asking how to make up the work. Aim for about 120 words.",
    "Cover purpose, context and a clear request. Keep the tone formal but not stiff, and close with a practical next step.",
    undefined,
    420,
    150,
  ),
  openQuestion(
    "TOEFL-M1-WR-DISC",
    "toefl:write-for-an-academic-discussion",
    "WRITING",
    "Your professor asks: 'Some universities now record all lectures and post them online. Does this improve learning, or does it reduce attendance and engagement?' Post your opinion in about 150 words, responding to at least one other view.",
    "Take a position, acknowledge the strongest opposing point, and support your view with a specific example.",
    undefined,
    600,
    180,
  ),

  /* ── Mock 2 ── */
  openQuestion(
    "TOEFL-M2-SPK1",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"The museum's new exhibition opens next Thursday and is free for students with a valid identity card.\" Record the sentence exactly.",
    "Keep the dates clear: 'next Thursday'. Stress 'free' and 'valid identity card'.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M2-SPK2",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"Although the experiment produced unexpected results, the team decided to repeat it with a larger sample.\" Record the sentence exactly.",
    "Mark the contrast with a short pause after 'results'. Keep 'larger sample' together.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M2-SPK3",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Describe a teacher who influenced you. What did you learn from that person? Answer in 45 seconds.",
    "Choose one teacher, name one specific behaviour, and explain the effect on you.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M2-SPK4",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Is it better to live in a city or in the countryside? Give your opinion and reasons in 45 seconds.",
    "Pick one side, then give two concrete reasons — cost, transport, noise, community — with an example.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M2-WR-EMAIL",
    "toefl:write-an-email",
    "WRITING",
    "Your student club wants to reserve a room for a weekend workshop. Write an email to the facilities office stating what you need, when, and why, and ask about any fee. Aim for about 120 words.",
    "Be specific about date, time and equipment. A polite, direct request with a clear question works best.",
    undefined,
    420,
    150,
  ),
  openQuestion(
    "TOEFL-M2-WR-DISC",
    "toefl:write-for-an-academic-discussion",
    "WRITING",
    "Your professor asks: 'Should universities require students to study a subject outside their major?' State your view in about 150 words and respond to a classmate who disagrees.",
    "Acknowledge the cost to students' time, then explain why breadth still matters, with an example.",
    undefined,
    600,
    180,
  ),

  /* ── Mock 3 ── */
  openQuestion(
    "TOEFL-M3-SPK1",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"The survey found that most commuters would cycle to work if the city built protected lanes.\" Record the sentence exactly.",
    "Keep 'most commuters' and 'protected lanes' clear. Do not drop the final 's' sounds.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M3-SPK2",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"Please bring your draft to Monday's seminar, where we will discuss the introduction and methods sections.\" Record the sentence exactly.",
    "Stress 'draft' and 'Monday'. Pause slightly before 'where'.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M3-SPK3",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: What is the most useful thing you have learned outside school? How did you learn it? Answer in 45 seconds.",
    "Name the skill, describe how you learned it, and give one result that shows it matters.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M3-SPK4",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Do you prefer to plan your day in advance or decide as you go? Explain in 45 seconds.",
    "Give your preference, one advantage, and one situation where the other approach helps.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M3-WR-EMAIL",
    "toefl:write-an-email",
    "WRITING",
    "A local company is offering an internship that interests you. Write an email introducing yourself, explaining why you are suitable, and requesting an interview. Aim for about 120 words.",
    "Show relevant evidence rather than adjectives. End with availability and a clear request.",
    undefined,
    420,
    150,
  ),
  openQuestion(
    "TOEFL-M3-WR-DISC",
    "toefl:write-for-an-academic-discussion",
    "WRITING",
    "Your professor asks: 'Is it ethical for companies to use personal data to personalise advertising?' Write about 150 words and respond to a classmate who sees no problem with it.",
    "Define the concern precisely, give a concrete case, and distinguish consent from mere disclosure.",
    undefined,
    600,
    180,
  ),

  /* ── Mock 4 ── */
  openQuestion(
    "TOEFL-M4-SPK1",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"The deadline for applications has been extended to the fifteenth of March because of the server outage.\" Record the sentence exactly.",
    "Keep the reason clause separate. Stress 'fifteenth of March' and 'server outage'.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M4-SPK2",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"Researchers observed that seedlings grew faster in soil containing a particular type of fungus.\" Record the sentence exactly.",
    "Keep 'particular type of fungus' together and avoid adding extra vowels between words.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M4-SPK3",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Describe a time you had to solve a problem with limited resources. Answer in 45 seconds.",
    "Use a clear arc: the problem, the constraint, what you did, and the outcome.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M4-SPK4",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Some people say technology makes us less patient. Do you agree? Answer in 45 seconds.",
    "Take a side and give one personal example plus one broader observation.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M4-WR-EMAIL",
    "toefl:write-an-email",
    "WRITING",
    "You are organising a class trip and need a quote from a transport company. Write an email describing the group, the route, the date and the questions you need answered. Aim for about 120 words.",
    "List requirements clearly and keep questions separate so they are easy to answer.",
    undefined,
    420,
    150,
  ),
  openQuestion(
    "TOEFL-M4-WR-DISC",
    "toefl:write-for-an-academic-discussion",
    "WRITING",
    "Your professor asks: 'Should employers be allowed to ask for candidates' social media passwords?' Write about 150 words and engage with a classmate who says privacy is not a workplace right.",
    "Explain why consent under pressure is not genuine consent, and offer a less intrusive alternative.",
    undefined,
    600,
    180,
  ),

  /* ── Mock 5 ── */
  openQuestion(
    "TOEFL-M5-SPK1",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"If the weather improves, the field trip will leave at seven rather than eight.\" Record the sentence exactly.",
    "Keep the conditional clear. Contrast 'seven' and 'eight' with stress.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M5-SPK2",
    "toefl:listen-and-repeat",
    "SPEAKING",
    "Listen and repeat: \"The committee recommended that the policy be reviewed every two years by an independent panel.\" Record the sentence exactly.",
    "Notice the subjunctive 'be reviewed'. Keep 'independent panel' distinct.",
    5,
    20,
  ),
  openQuestion(
    "TOEFL-M5-SPK3",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: What subject would you like to teach, and how would you make it interesting? Answer in 45 seconds.",
    "Name the subject, one specific teaching method, and why it would work.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M5-SPK4",
    "toefl:take-an-interview",
    "SPEAKING",
    "Interview question: Is it better to specialise early or explore many subjects first? Explain in 45 seconds.",
    "Choose one view, give a reason and an example, then briefly acknowledge the trade-off.",
    15,
    45,
  ),
  openQuestion(
    "TOEFL-M5-WR-EMAIL",
    "toefl:write-an-email",
    "WRITING",
    "You have been asked to recommend a classmate for a scholarship. Write an email to the selection committee describing the candidate and giving specific evidence. Aim for about 120 words.",
    "Use one or two concrete achievements instead of general praise, and state your relationship to the candidate.",
    undefined,
    420,
    150,
  ),
  openQuestion(
    "TOEFL-M5-WR-DISC",
    "toefl:write-for-an-academic-discussion",
    "WRITING",
    "Your professor asks: 'Should cities ban private cars from their centres?' Write about 150 words and respond to a classmate worried about people with disabilities.",
    "Balance environmental gains with accessibility, and propose a practical condition rather than a simple yes or no.",
    undefined,
    600,
    180,
  ),
];

export const TOEFL_MOCKS = [1, 2, 3, 4, 5].map((index) => {
  const { reading, listening, writingMcq } = mock(index);
  return {
    slug: `toefl-mock-${index}`,
    name: `TOEFL Full Mock ${index}`,
    description:
      "A complete ETS-format TOEFL iBT mock: reading, listening, writing (sentence building, email and academic discussion) and speaking (listen and repeat, interview) with microphone practice and 30-minute writing tasks.",
    durationMinutes: 120,
    reading,
    listening,
    writingMcq,
    email: `TOEFL-M${index}-WR-EMAIL`,
    discussion: `TOEFL-M${index}-WR-DISC`,
    speaking: [
      `TOEFL-M${index}-SPK1`,
      `TOEFL-M${index}-SPK2`,
      `TOEFL-M${index}-SPK3`,
      `TOEFL-M${index}-SPK4`,
    ],
  };
});
