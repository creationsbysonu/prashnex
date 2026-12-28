import type { StudyGuide } from "./types";

export const TOEFL_GUIDES: Record<string, StudyGuide> = {
  "listen-and-repeat": {
    summary:
      "In Listen and Repeat, you hear a sentence and repeat it exactly into the microphone. The task checks both listening accuracy and clear pronunciation.",
    keyPoints: [
      "Listen for meaning first, so you can reconstruct the sentence even if one word is unclear.",
      "Keep the same word order and grammar as the original sentence; do not paraphrase or add extra words.",
      "Stress content words such as nouns, verbs and numbers, and keep a natural rhythm.",
      "Pay attention to intonation: questions rise at the end, while statements usually fall.",
      "If you miss a word, repeat the sentence smoothly from the start instead of pausing in the middle.",
      "Practise with short audio and record yourself to compare your version with the original.",
    ],
    tip: "Focus on clear, steady speech rather than speed; one smooth sentence scores better than a rushed one.",
  },
  "complete-the-words": {
    summary:
      "Complete the Words shows a short passage with letters missing from some words. You fill each gap so the passage reads correctly in meaning, grammar and spelling.",
    keyPoints: [
      "Read the whole sentence and the one before it before you fill a gap.",
      "Use context to predict the word, then check that the letters already shown match your word.",
      "Check the part of speech: a gap after an article needs a noun, and a gap before a noun may need an adjective.",
      "Look at tense and number clues such as was, were, has or -ing endings.",
      "Keep the spelling correct; a word that fits the meaning but is misspelled loses credit.",
      "If a gap is hard, finish the easier gaps first and return to it.",
    ],
    tip: "Say the completed sentence in your head to check that it sounds natural and has correct grammar.",
  },
  "choose-a-response": {
    summary:
      "In Choose a Response, you hear a short question or request and pick the best reply. The task tests everyday listening and understanding of social language.",
    keyPoints: [
      "Identify the type of utterance: question, request, offer, apology or invitation.",
      "Listen for key words such as when, where, how much, can you or would you like.",
      "Predict the kind of answer needed: information, agreement, refusal or an alternative.",
      "Watch for indirect replies such as 'I wish I could, but…' which usually mean no.",
      "Eliminate choices that answer a different question or repeat a word from the prompt without fitting the meaning.",
      "Learn common conversational phrases for accepting, declining, apologising and making suggestions.",
    ],
    tip: "Decide what the speaker wants before you look at the choices, then pick the reply that fits the situation.",
  },
  "build-a-sentence": {
    summary:
      "Build a Sentence questions test grammar and sentence structure. You choose or arrange words to form a correct sentence in formal written English.",
    keyPoints: [
      "Every sentence needs a subject and a verb, and they must agree in number.",
      "With 'neither of', 'either of', 'each' and 'everyone', use a singular verb in formal writing.",
      "Use 'who' for people, 'which' for things and 'that' for defining clauses.",
      "Keep verb tenses consistent unless the meaning clearly needs a change.",
      "Place modifiers next to the word they describe to avoid confusing sentences.",
      "Check parallel structure in lists: run, jumping and swim should be corrected to run, jump and swim.",
      "Read the completed sentence once to check word order and meaning.",
    ],
    tip: "Find the subject and main verb first; many wrong choices break subject–verb agreement or leave the sentence without a verb.",
  },
  "write-an-email": {
    summary:
      "Write an Email asks you to write a short message of about 120 words for a real situation, such as applying for an internship or asking a question. It checks purpose, tone, organisation and grammar.",
    keyPoints: [
      "Start with a clear opening that states why you are writing.",
      "Use a greeting and closing that fit the reader: formal for a company, friendly for a classmate.",
      "Give specific details from the prompt and answer every part of the task.",
      "Support claims with evidence or examples instead of adjectives such as 'hard-working'.",
      "End with a clear request or next step and your name.",
      "Leave one to two minutes to check spelling, punctuation and verb forms.",
    ],
    tip: "Plan four parts before writing: greeting, purpose, details and closing request.",
  },
  "listen-to-a-conversation": {
    summary:
      "Conversation Comprehension asks you to listen to a short dialogue and understand the speakers' roles, topic, details and what one speaker will do next.",
    keyPoints: [
      "Identify who is speaking and their relationship, such as student and advisor or customer and clerk.",
      "Note the main problem or goal in the first few turns.",
      "Listen for action words that tell you what one speaker asks the other to do.",
      "Note numbers, times, places and names only when they are connected to the question.",
      "Pay attention to tone: a polite suggestion can still be a request.",
      "For inference questions, choose the answer that follows from what was said, not from outside knowledge.",
    ],
    tip: "Take short notes with symbols for each speaker, then read the question before choosing the answer.",
  },
  "take-an-interview": {
    summary:
      "Take an Interview asks you to answer spoken questions about your own experience, opinions or plans. You have about 45 seconds per answer and no preparation time.",
    keyPoints: [
      "Start with a direct answer to the question in the first sentence.",
      "Add one clear reason and one specific example or detail.",
      "Use a simple structure: what, why and a result or lesson.",
      "Keep speaking steadily; short pauses are fine, but avoid long silence.",
      "Use past tense for experiences and present or future forms for plans.",
      "If you do not understand a question, answer the part you understood and connect it to the topic.",
      "End with a short closing sentence that finishes your idea.",
    ],
    tip: "Practise 45-second answers to common questions and record yourself to check fluency and time.",
  },
  "read-in-daily-life": {
    summary:
      "Read in Daily Life gives short practical texts such as messages, notices, schedules and advertisements. You answer questions about purpose, details and what the reader should do.",
    keyPoints: [
      "Read the question first, then scan the text for names, times, prices and actions.",
      "Identify the type of text and its purpose: invite, remind, warn, request or advertise.",
      "For message questions, note who asks whom to do what.",
      "For inference questions, the answer must be supported by details in the text.",
      "Watch for negative words such as 'not available' or 'closed' that change the meaning.",
      "Do not choose an answer only because it repeats a word from the text; check the meaning.",
    ],
    tip: "Underline key details in the text as you read, then match each answer choice to a specific line.",
  },
  "academic-passage": {
    summary:
      "Academic Passage Comprehension uses longer study texts from subjects such as science, history and social science. It asks about main ideas, details, inferences, vocabulary and how the passage is organised.",
    keyPoints: [
      "Skim the first sentence of each paragraph to build a mental map of the passage.",
      "Find the main idea of the whole passage, not just one paragraph.",
      "For detail questions, locate the paragraph and compare the exact meaning of each option.",
      "For inference questions, make one small step from the text and reject choices that add new claims.",
      "Vocabulary questions ask about the word as it is used in the passage.",
      "In organisation questions, look for cause–effect, comparison, example and problem–solution patterns.",
      "Eliminate answers that are too broad, too narrow or unsupported by the passage.",
    ],
    tip: "Answer questions by returning to the passage for evidence, and leave the hardest question for the end.",
  },
  "write-for-an-academic-discussion": {
    summary:
      "Write for an Academic Discussion asks you to post an opinion of about 150 words in an online class discussion. You should respond to a classmate's view as well as state your own.",
    keyPoints: [
      "State your opinion clearly in the first two sentences.",
      "Mention at least one other student's view and explain whether you agree or disagree.",
      "Give one or two specific reasons or examples to support your position.",
      "Use two or three short paragraphs so the post is easy to read.",
      "Keep a formal but friendly tone suitable for a class forum.",
      "Use linking words such as 'while', 'however' and 'for example' to connect ideas.",
      "Check verb tense and subject–verb agreement in the last minute.",
    ],
    tip: "Plan three quick points before you type: your view, your response to a classmate and your example.",
  },
  "listen-to-an-announcement": {
    summary:
      "Announcement Comprehension uses short public messages such as transport changes, campus notices and event information. You listen for the main message and the details people need to act on.",
    keyPoints: [
      "Identify what the announcement is about in the first sentence.",
      "Note changes, times, places and instructions: what is closed, when it reopens and what people should do.",
      "Listen for signal words such as 'however', 'instead', 'until' and 'please note'.",
      "Separate the main instruction from extra reasons such as repairs or weather.",
      "Numbers and times are often tested; write them down in shorthand.",
      "For questions about what will happen next, look for future-tense verbs.",
    ],
    tip: "Write only keywords, and check that your answer matches who the message is for and what they are told to do.",
  },
  "listen-to-an-academic-talk": {
    summary:
      "Academic Talk Comprehension uses a short lecture on a school subject. It asks about the main idea, details, sequence, cause and effect, and the meaning of academic words.",
    keyPoints: [
      "Listen for the topic sentence at the start and the summary at the end.",
      "Use signpost words such as 'first', 'another cause', 'as a result' and 'in contrast' to follow the structure.",
      "Take notes in a T-chart or outline with short phrases, not full sentences.",
      "For sequence questions, note the order of steps or events in the talk.",
      "For vocabulary questions, use the example or definition the speaker gives right after the word.",
      "Do not add outside science facts; choose the answer that matches the talk.",
    ],
    tip: "Write down one main idea per paragraph of the talk and review it before you answer the questions.",
  },
};
