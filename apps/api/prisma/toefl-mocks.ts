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

/* ── Official-form pools ────────────────────────────────────────────────────────────────────────
 * A TOEFL iBT 2026 form carries 12 writing items and 11 speaking items. The pools below supply the
 * Build a Sentence and speaking items so every full mock matches those official counts.
 */
const buildSentence = (
  id: string,
  stem: string,
  explanation: string,
  options: string[],
  correctIndex: number,
): ContentQuestion => ({
  publicId: id,
  topicKey: "toefl:build-a-sentence",
  difficulty: "MEDIUM",
  kind: "MCQ",
  estimatedSeconds: 40,
  stem,
  explanation,
  options,
  correctIndex,
});

export const TOEFL_BUILD_SENTENCE: ContentQuestion[] = [
  buildSentence(
    "TOEFL-W-BS01",
    "Reply to the question “Do you know where the library is?” Put the words in the best order.",
    "A reply needs subject + verb + location first, then the polite offer: “Sure — it is next to the science building, and I can walk you there.”",
    [
      "Sure, it is next to the science building, and I can walk you there.",
      "Sure, next to the science building it is, and walk you there I can.",
      "Sure, and I can walk you there, it is next to the science building.",
      "Sure, next to is it the science building, and I can there walk you.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS02",
    "Reply to the email “Can you send the report by Friday?” Choose the sentence with the words in the best order.",
    "The reply gives the commitment, the condition, then the reason: “I will send it by Friday, though the final two charts may arrive on Monday.”",
    [
      "I will send it by Friday, though the final two charts may arrive on Monday.",
      "By Friday I will it send, though may arrive the final two charts on Monday.",
      "I will send it by Friday, though the final two charts on Monday may arrive.",
      "Though the final two charts may arrive on Monday, by Friday it will send I.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS03",
    "A classmate asks, “Was the lecture useful?” Pick the answer whose words are in the correct order.",
    "The answer states the position, then the evidence, with the comparison kept parallel: “Yes — it explained the method more clearly than the reading did.”",
    [
      "Yes, it explained the method more clearly than the reading did.",
      "Yes, it explained more clearly the method than did the reading.",
      "Yes, more clearly than the reading did it explained the method.",
      "Yes, it the method explained more clearly than the reading did.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS04",
    "Reply to the message “Are you joining the study group tonight?” Choose the best-ordered sentence.",
    "A natural reply puts the answer first, then the reason and the alternative time: “I cannot tonight, but I could join you tomorrow after six.”",
    [
      "I cannot tonight, but I could join you tomorrow after six.",
      "Tonight I cannot, but tomorrow after six join you I could.",
      "I cannot tonight, but join you I could tomorrow after six.",
      "After six tomorrow, but tonight I cannot join you could.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS05",
    "Reply to the professor’s note “Did you finish the lab write-up?” Order the words correctly.",
    "Report status, then what remains: “I finished the results yesterday, and the discussion is almost done.”",
    [
      "I finished the results yesterday, and the discussion is almost done.",
      "Yesterday the results I finished, and almost done is the discussion.",
      "I finished yesterday the results, and the discussion almost is done.",
      "Almost done is the discussion, and the results yesterday finished I.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS06",
    "Reply to “Where should we meet before the exam?” Choose the correctly ordered sentence.",
    "State the place, the time and a hedge in that order: “Let us meet outside the main hall at half past eight, in case the doors open early.”",
    [
      "Let us meet outside the main hall at half past eight, in case the doors open early.",
      "Outside the main hall let us meet, in case early the doors open at half past eight.",
      "Let us meet at half past eight outside the main hall, in case the early doors open.",
      "Early the doors open in case, at half past eight let us outside the main hall meet.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS07",
    "Reply to the email “Why was your assignment late?” Choose the sentence with the words in the right order.",
    "Give the cause, the evidence, then the remedy: “The file was corrupted when my laptop restarted, so I have attached an earlier draft.”",
    [
      "The file was corrupted when my laptop restarted, so I have attached an earlier draft.",
      "When my laptop restarted the file corrupted was, so attached an earlier draft I have.",
      "The file corrupted when my laptop was restarted, so an earlier draft I attached have.",
      "So attached an earlier draft I have, when my laptop restarted the file was corrupted.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS08",
    "A friend asks, “Is the new cafeteria cheaper?” Choose the best-ordered reply.",
    "Answer with the comparison, then the caveat: “It is cheaper for students, although the portions are smaller than before.”",
    [
      "It is cheaper for students, although the portions are smaller than before.",
      "It is cheaper for students, although smaller the portions are than before.",
      "Cheaper for students it is, although the portions than before are smaller.",
      "Although the portions are smaller than before, cheaper for students is it.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS09",
    "Reply to the announcement “Sign up for the writing workshop.” Order the words correctly.",
    "Name the action, the deadline, then the reason: “I signed up this morning because the deadline closes on Friday.”",
    [
      "I signed up this morning because the deadline closes on Friday.",
      "This morning I signed up because on Friday the deadline closes.",
      "Because the deadline on Friday closes, this morning I up signed.",
      "I signed up because this morning the deadline on Friday closes.",
    ],
    0,
  ),
  buildSentence(
    "TOEFL-W-BS10",
    "Reply to the question “How long does the bus take?” Choose the correctly ordered sentence.",
    "Time, route condition, alternative: “About twenty minutes, unless the bridge is busy, in which case allow thirty.”",
    [
      "About twenty minutes, unless the bridge is busy, in which case allow thirty.",
      "About twenty minutes, in which case allow thirty, unless the bridge is busy.",
      "Unless the bridge busy is, about twenty minutes, in which case allow thirty.",
      "Allow thirty in which case, unless busy the bridge is, about twenty minutes.",
    ],
    0,
  ),
];

/** Seven Listen and Repeat sentences, one per official item, graded from a single clause upward. */
export const TOEFL_LISTEN_REPEAT: ContentQuestion[] = [
  "The writing centre is on the second floor of the library.",
  "Please leave your bags at the front desk before you enter the reading room.",
  "The seminar has been moved to Thursday because the lecture hall is being painted.",
  "Students who register before the end of the month receive a discount on the laboratory fee.",
  "Although the first experiment failed, the team repeated it with a larger sample and clearer instructions.",
  "If the committee approves the proposal, the new tutoring programme will begin in the spring semester.",
  "What surprised the researchers was not the speed of the change but how consistently it appeared across every region they studied.",
].map((sentence, index) => ({
  publicId: `TOEFL-W-RPT${index + 1}`,
  topicKey: "toefl:listen-and-repeat",
  difficulty: (index < 2 ? "EASY" : index < 5 ? "MEDIUM" : "HARD") as ContentQuestion["difficulty"],
  kind: "SPEAKING" as const,
  stem: `Listen and repeat: "${sentence}" Record the sentence exactly, then compare your recording with the text.`,
  explanation:
    "Repeat the sentence in one breath where possible. Keep the sentence stress on the content words and do not add or drop articles.",
  responseSeconds: 12,
  estimatedSeconds: 12,
}));

/** Four Take an Interview questions covering experience, preference, opinion and a hypothetical. */
export const TOEFL_INTERVIEW: ContentQuestion[] = [
  {
    publicId: "TOEFL-W-INT1",
    topicKey: "toefl:take-an-interview",
    difficulty: "MEDIUM",
    kind: "SPEAKING",
    stem: "Interview question: Describe a course you found difficult and explain how you approached it. Answer in 45 seconds with no preparation.",
    explanation:
      "Name the course, one specific difficulty, and the method you used. End with the result so the answer has a clear shape.",
    responseSeconds: 45,
    estimatedSeconds: 45,
  },
  {
    publicId: "TOEFL-W-INT2",
    topicKey: "toefl:take-an-interview",
    difficulty: "MEDIUM",
    kind: "SPEAKING",
    stem: "Interview question: Do you prefer to study in the morning or late at night? Explain your preference in 45 seconds.",
    explanation:
      "State the preference first, then give two reasons with a concrete detail such as energy levels, quiet hours or commute.",
    responseSeconds: 45,
    estimatedSeconds: 45,
  },
  {
    publicId: "TOEFL-W-INT3",
    topicKey: "toefl:take-an-interview",
    difficulty: "HARD",
    kind: "SPEAKING",
    stem: "Interview question: Some universities require community service for graduation. Do you agree with this policy? Answer in 45 seconds.",
    explanation:
      "Take a position, give one reason grounded in learning or fairness, and briefly answer the strongest objection.",
    responseSeconds: 45,
    estimatedSeconds: 45,
  },
  {
    publicId: "TOEFL-W-INT4",
    topicKey: "toefl:take-an-interview",
    difficulty: "HARD",
    kind: "SPEAKING",
    stem: "Interview question: If you could change one thing about how your school teaches writing, what would it be and why? Answer in 45 seconds.",
    explanation:
      "Propose one concrete change, explain the problem it solves, and mention what it would cost to implement.",
    responseSeconds: 45,
    estimatedSeconds: 45,
  },
];

/**
 * Seven further listening items, so a full form reaches the official ~47 listening items
 * (four per practice set × ten sets, plus these). Each item also has a pre-generated audio file.
 */
export const TOEFL_LISTENING_EXTRA: ContentQuestion[] = [
  {
    publicId: "TOEFL-LX1",
    topicKey: "toefl:choose-a-response",
    difficulty: "EASY",
    kind: "MCQ",
    estimatedSeconds: 35,
    stem: "Script — the speaker says: “Would you mind closing the window? The draft is distracting.” Choose the most appropriate reply.",
    explanation: "“Would you mind” expects a refusal-shaped yes, so “Not at all” means you will happily close it.",
    options: ["Not at all — I will close it now.", "Yes, I do mind very much.", "I already closed the door.", "The window is on the left."],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX2",
    topicKey: "toefl:listen-to-a-conversation",
    difficulty: "MEDIUM",
    kind: "MCQ",
    estimatedSeconds: 45,
    stem: "Script — Student: “I missed Tuesday's lab because of a dentist appointment.” Advisor: “Bring the form to the office and I'll mark it excused, but you'll still need to complete the practical.” What does the advisor tell the student to do?",
    explanation: "The advisor names two actions: submit the form for an excused absence, then make up the practical work.",
    options: [
      "Submit the form and still complete the practical work.",
      "Repeat the whole course next semester.",
      "Ask the dentist to write to the department.",
      "Attend a different lab session instead.",
    ],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX3",
    topicKey: "toefl:listen-to-an-announcement",
    difficulty: "MEDIUM",
    kind: "MCQ",
    estimatedSeconds: 45,
    stem: "Script — Announcement: “The east entrance will be closed from Monday for repainting. Please use the north entrance, which opens at seven thirty instead of eight.” What change should students expect?",
    explanation: "Two details matter: the east entrance closes, and the north entrance opens thirty minutes earlier than before.",
    options: [
      "The north entrance opens half an hour earlier than usual.",
      "All entrances close for the whole week.",
      "The east entrance opens at seven thirty.",
      "The library will move to the north building.",
    ],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX4",
    topicKey: "toefl:listen-to-an-academic-talk",
    difficulty: "HARD",
    kind: "MCQ",
    estimatedSeconds: 60,
    stem: "Script — Professor: “Most histories of the printing press focus on the technology. I want us to consider the paper supply: without cheap rag paper, movable type would have been an expensive curiosity.” What is the professor's main point?",
    explanation: "The professor reframes the usual technology-first story and argues that cheap paper was the enabling condition.",
    options: [
      "A supporting material shaped how quickly printing spread.",
      "Movable type was never economically viable.",
      "Historians have ignored the printing press entirely.",
      "Paper was more expensive than metal type.",
    ],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX5",
    topicKey: "toefl:listen-to-a-conversation",
    difficulty: "MEDIUM",
    kind: "MCQ",
    estimatedSeconds: 45,
    stem: "Script — Student: “I'd like to switch to the evening section.” Clerk: “That section is full, but there is a waitlist, and two students dropped last week.” What does the clerk imply?",
    explanation: "The clerk offers a waitlist and notes recent drops, implying the student has a reasonable chance of getting in.",
    options: [
      "The student may well get a place if they join the waitlist.",
      "The evening section has been cancelled.",
      "The student must wait until next year.",
      "The daytime section is also full.",
    ],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX6",
    topicKey: "toefl:listen-to-an-academic-talk",
    difficulty: "MEDIUM",
    kind: "MCQ",
    estimatedSeconds: 55,
    stem: "Script — Lecturer: “Corals look like rock, but they are animals that host algae. When water warms, the algae leave, the coral turns white, and the reef stops growing.” What happens first when water warms?",
    explanation: "The sequence is explicit: warming water causes the algae to leave, which leads to bleaching and stalled growth.",
    options: ["The algae leave the coral.", "The reef stops growing.", "The coral turns white.", "The coral becomes rock."],
    correctIndex: 0,
  },
  {
    publicId: "TOEFL-LX7",
    topicKey: "toefl:listen-to-an-announcement",
    difficulty: "EASY",
    kind: "MCQ",
    estimatedSeconds: 40,
    stem: "Script — Announcement: “Because of the forecast, tonight's outdoor film screening moves indoors to the auditorium. Seats are first come, first served.” Why did the screening move?",
    explanation: "The announcement gives the forecast as the cause and moves the event to the auditorium.",
    options: [
      "The weather forecast required an indoor venue.",
      "The auditorium has better equipment.",
      "Too few tickets were sold.",
      "The film was changed at short notice.",
    ],
    correctIndex: 0,
  },
];

const repeatIds = TOEFL_LISTEN_REPEAT.map((question) => question.publicId);
const interviewIds = TOEFL_INTERVIEW.map((question) => question.publicId);
const buildSentenceIds = TOEFL_BUILD_SENTENCE.map((question) => question.publicId);

/**
 * Five TOEFL iBT 2026 forms: Reading and Listening each split into two adaptive modules, Writing at
 * the official 12 items (10 Build a Sentence, one email, one academic discussion) and Speaking at the
 * official 11 items (seven Listen and Repeat, four interview questions). 90 minutes, no break.
 */
const readingPool = Array.from({ length: 10 }, (_, set) => set + 1).flatMap((set) =>
  ["CTW", "DL1", "DL2", "AP1", "AP2"].map((suffix) => `TOEFL-S${set}-${suffix}`),
);
const listeningBank = Array.from({ length: 10 }, (_, set) => set + 1).flatMap((set) =>
  ["LCR", "LCON", "LANN", "LTALK"].map((suffix) => `TOEFL-S${set}-${suffix}`),
);
const listeningPool = [...listeningBank, ...TOEFL_LISTENING_EXTRA.map((question) => question.publicId)];

/** Rotate a pool so each form walks the same bank in a different order. */
const rotated = (pool: string[], offset: number) => [...pool.slice(offset % pool.length), ...pool.slice(0, offset % pool.length)];

/**
 * Five TOEFL iBT 2026 forms on the official blueprint: 50 reading items in two adaptive modules
 * (30 min), 47 listening items in two adaptive modules (29 min), 12 writing items (23 min) and
 * 11 speaking items (8 min) — about 120 items in 90 minutes with no scheduled break.
 */
export const TOEFL_MOCKS = [1, 2, 3, 4, 5].map((index) => {
  const { writingMcq } = mock(index);
  const reading = rotated(readingPool, (index - 1) * 7);
  const listening = rotated(listeningPool, (index - 1) * 5);

  return {
    slug: `toefl-mock-${index}`,
    name: `TOEFL iBT — Full Mock ${index}`,
    description:
      "Official 2026 blueprint: 50 reading items in two adaptive modules (30 min), 47 listening items in two adaptive modules (29 min), 12 writing items (23 min) and 11 speaking items (8 min). About 120 items in 90 minutes, no scheduled break.",
    durationMinutes: 90,
    readingM1: reading.slice(0, 25),
    readingM2: reading.slice(25),
    listeningM1: listening.slice(0, 24),
    listeningM2: listening.slice(24),
    writing: [
      ...buildSentenceIds.slice((index - 1) % buildSentenceIds.length).concat(
        buildSentenceIds.slice(0, (index - 1) % buildSentenceIds.length),
      ),
      `TOEFL-M${index}-WR-EMAIL`,
      `TOEFL-M${index}-WR-DISC`,
    ],
    speaking: [...repeatIds, ...interviewIds],
    writingMcq,
    email: `TOEFL-M${index}-WR-EMAIL`,
    discussion: `TOEFL-M${index}-WR-DISC`,
  };
});
