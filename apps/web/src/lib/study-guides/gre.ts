import type { StudyGuide } from "./types";

export const GRE_GUIDES: Record<string, StudyGuide> = {
  arithmetic: {
    summary:
      "GRE arithmetic covers integers, fractions, decimals, percent, ratio, powers and roots. Questions often test properties of numbers instead of long calculation.",
    keyPoints: [
      "An integer is divisible by 3 if its digit sum is divisible by 3, and by 9 if its digit sum is divisible by 9.",
      "Any integer greater than 1 has a unique prime factorization; use it to find GCD and LCM.",
      "Percent change = (new − old) / old × 100; a 20% increase followed by a 20% decrease does not return to the start.",
      "For ratio problems, write a proportion and multiply by the same factor on both sides.",
      "For quantitative comparison, try zero, one, negative numbers, fractions and very large numbers before deciding.",
      "Squares of integers end in 0, 1, 4, 5, 6 or 9; powers of 2 and 5 are common patterns.",
    ],
    tip: "Estimate and eliminate choices before doing exact arithmetic, and check whether an answer must be an integer.",
  },
  "context-clues": {
    summary:
      "Context clues are hints in a sentence that help you guess the meaning of an unknown word. GRE verbal questions often test words in context rather than dictionary definitions alone.",
    keyPoints: [
      "Contrast clues use words such as but, although, however, despite and rather than to show an opposite idea.",
      "Cause and effect clues use because, since, therefore and so to link ideas.",
      "Definition or restatement clues explain a word with a phrase after a comma, dash or colon.",
      "Example clues use such as, for example and including to give specific cases of a broader idea.",
      "Look at the part of speech and tone: a positive blank needs a positive word, and a negative blank needs a negative one.",
      "Replace the blank with your own word before you read the choices.",
    ],
    tip: "Predict a word for the blank from the sentence first, then pick the choice closest to your prediction.",
  },
  "issue-task": {
    summary:
      "The Analyze an Issue task asks you to write an argument on a general statement in 30 minutes. The scorer checks your position, reasoning, examples and control of language.",
    keyPoints: [
      "Read the prompt carefully and state a clear position in your introduction.",
      "Use four to six paragraphs: introduction, two or three body paragraphs and a conclusion.",
      "Support each body paragraph with one clear reason and a specific example from history, science, business or personal life.",
      "Acknowledge the strongest opposing view and explain why your position still holds.",
      "Vague claims such as 'everyone knows' add no value; give concrete details and explain the link to your thesis.",
      "Choose a side only after a two-minute brainstorm; qualified positions such as 'mainly true, but not always' also work.",
    ],
    tip: "Spend two minutes planning and three minutes checking grammar and spelling before the time ends.",
  },
  equations: {
    summary:
      "Algebra questions on the GRE test linear and quadratic equations, inequalities, absolute value, functions and word problems. The aim is to translate words into equations and solve them efficiently.",
    keyPoints: [
      "Linear equation ax + b = c: isolate x by doing the same operation to both sides.",
      "Two equations with two unknowns: use substitution or elimination to remove one variable.",
      "Quadratic equation ax² + bx + c = 0 has roots x = (−b ± √(b² − 4ac)) / 2a; the discriminant b² − 4ac shows the number of real roots.",
      "Factoring shortcuts: (a + b)² = a² + 2ab + b², (a − b)² = a² − 2ab + b², (a + b)(a − b) = a² − b².",
      "An inequality reverses its sign when you multiply or divide by a negative number.",
      "A function f(x) gives one output for each allowed input; composition is f(g(x)).",
      "Check for extraneous solutions when you square both sides of an equation.",
    ],
    tip: "When the algebra looks long, test the answer choices in the original equation, starting with the middle value.",
  },
  "text-completion": {
    summary:
      "Text Completion questions have a short passage with one to three blanks, and you pick one word for each blank. The words must fit both the meaning and the grammar of the sentence.",
    keyPoints: [
      "Read the whole passage before filling any blank; later sentences often explain earlier ones.",
      "Find the clue word or phrase that points to the meaning of the blank, and note whether it shows contrast, support or cause.",
      "Predict a simple word for each blank, then choose the answer closest in meaning.",
      "When there are two or three blanks, all blanks must be correct to get credit; do not choose separately without reading the sentence again.",
      "Check grammar: a noun blank cannot take a verb, and an adjective must fit the noun it describes.",
      "Eliminate pairs of choices that do not fit the tone, such as a positive word in a negative sentence.",
    ],
    tip: "Check every blank in the completed sentence, because a word that seems right alone can break the logic with another blank.",
  },
  geometry: {
    summary:
      "GRE geometry covers lines, angles, triangles, circles, polygons, coordinates and solid figures. Figures are not drawn to scale, so use given facts and rules rather than appearance.",
    keyPoints: [
      "Angles on a straight line add to 180°, and angles around a point add to 360°.",
      "Triangle angles add to 180°; the exterior angle equals the sum of the two opposite interior angles.",
      "Pythagorean theorem: a² + b² = c² for a right triangle; common triples are 3-4-5, 5-12-13 and 8-15-17.",
      "Special right triangles: 45-45-90 has sides x, x, x√2; 30-60-90 has sides x, x√3, 2x.",
      "Circle: circumference = 2πr, area = πr², arc length = (θ/360) × 2πr, sector area = (θ/360) × πr².",
      "Similar triangles have equal angles and proportional sides; area scales with the square of the scale factor.",
      "Volume: box lwh, cylinder πr²h, cone (1/3)πr²h, sphere (4/3)πr³; slope = (y₂ − y₁)/(x₂ − x₁).",
    ],
    tip: "Add lines to a figure to form right triangles, and write formulas before you plug in numbers.",
  },
  "sentence-equivalence": {
    summary:
      "Sentence Equivalence questions give one sentence with one blank and six choices. You pick two choices that complete the sentence and give the same meaning.",
    keyPoints: [
      "You must select exactly two answers; the question is scored correct only when both are right.",
      "First find words in the choices that are synonyms or near-synonyms to form pairs.",
      "Read the sentence carefully to decide whether the blank has a positive, negative or neutral meaning.",
      "Do not pick two words only because they look similar; both must fit the sentence logic.",
      "Look for contrast or support clues such as but, though, because and as a result.",
      "Eliminate pairs whose meaning does not match the tone, even if the two words are synonyms.",
    ],
    tip: "Connect the blank to the logic of the whole sentence, then confirm that both chosen words make the sentence say the same thing.",
  },
  "data-analysis": {
    summary:
      "Data Analysis questions ask you to read tables, graphs and sets of numbers and to work with statistics and probability. Many questions test careful reading rather than hard math.",
    keyPoints: [
      "Mean = sum / count; median is the middle value when data are ordered; mode is the most frequent value.",
      "Range = largest − smallest; standard deviation measures how spread out values are around the mean.",
      "Quartiles divide ordered data into four parts; the interquartile range is Q3 − Q1.",
      "Probability = number of favourable outcomes / total outcomes; independent events: P(A and B) = P(A) × P(B).",
      "Permutations count order (nPr); combinations do not count order (nCr = n! / (r! (n − r)!)).",
      "Percent change = (new − old) / old × 100; read the title, axis labels and units before using any number from a chart.",
      "For normally distributed data, about 68% of values lie within one standard deviation of the mean.",
    ],
    tip: "Read the graph labels and units first, and estimate before you calculate to avoid choosing an answer with the wrong scale.",
  },
  "reading-comprehension": {
    summary:
      "Reading Comprehension passages ask about the main idea, details, inferences, tone, vocabulary and structure. The answer is always supported by the passage, even when the question asks for an inference.",
    keyPoints: [
      "Look for the main idea in the first and last sentences of each paragraph and in the passage as a whole.",
      "For detail questions, locate the exact words or their synonyms in the passage and compare each answer choice.",
      "An inference is a small logical step from stated facts, not a guess beyond the text.",
      "Author's tone is described with words such as critical, neutral, cautious, enthusiastic or skeptical.",
      "Vocabulary in context: use the sentence around the word and the passage's overall meaning, not the most common definition.",
      "In sentence-insertion and structure questions, check how the new sentence connects to the sentence before and after it.",
      "Wrong choices often use true ideas from the passage that do not answer the question, or extreme words such as always and never.",
    ],
    tip: "Read for the structure of the passage, then return to the text for every question and eliminate choices that go beyond it.",
  },
};
