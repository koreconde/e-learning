export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type TestedSkill = "Grammar" | "Vocabulary" | "Reading" | "Listening";

export interface ServerChoiceQ {
  id: number;
  level: CEFRLevel;
  skill: TestedSkill;
  type: "multiple-choice" | "listening";
  prompt: string;
  options: string[];
  correct: number;
}

export interface ServerFillBlankQ {
  id: number;
  level: CEFRLevel;
  skill: TestedSkill;
  type: "fill-blank";
  prompt: string;
  accepted: string[];
}

export type ServerQuestion = ServerChoiceQ | ServerFillBlankQ;

const mc = (id: number, level: CEFRLevel, skill: TestedSkill, prompt: string, options: string[], correct: number): ServerChoiceQ => ({
  id, level, skill, type: "multiple-choice", prompt, options, correct,
});
const ls = (id: number, level: CEFRLevel, prompt: string, options: string[], correct: number): ServerChoiceQ => ({
  id, level, skill: "Listening", type: "listening", prompt, options, correct,
});
const fb = (id: number, level: CEFRLevel, skill: TestedSkill, prompt: string, accepted: string[]): ServerFillBlankQ => ({
  id, level, skill, type: "fill-blank", prompt, accepted,
});

export const SERVER_ADAPTIVE_BANK: ServerQuestion[] = [
  mc(1, "A1", "Grammar", "Hello, ______ name is Marco.", ["I", "my", "me", "mine"], 1),
  fb(2, "A1", "Vocabulary", "The opposite of 'hot' is ___.", ["cold"]),
  ls(3, "A1", "Where is the speaker from?", ["Paris", "London", "New York", "Dublin"], 1),
  mc(5, "A2", "Grammar", "Yesterday I ______ to the cinema with my friends.", ["go", "goed", "went", "gone"], 2),
  fb(7, "A2", "Vocabulary", "A place where you buy medicine is called a ___.", ["pharmacy", "chemist", "drugstore"]),
  ls(8, "A2", "At what time does the train leave?", ["7:15", "7:30", "7:45", "8:00"], 1),
  mc(9, "B1", "Grammar", "If it ______ tomorrow, we'll cancel the picnic.", ["rain", "rains", "will rain", "rained"], 1),
  fb(10, "B1", "Grammar", "I've lived in Milan ___ 2015.", ["since"]),
  ls(14, "B2", "What happened to the company's profits?", ["They increased", "They stayed the same", "They decreased", "They doubled"], 2),
  fb(15, "B2", "Vocabulary", "In business, 'to break ___' means to cover costs without profit or loss.", ["even"]),
  mc(17, "C1", "Grammar", "______ had he finished the presentation than the client called with new requirements.", ["No sooner", "Hardly", "Barely", "Scarcely"], 0),
  ls(19, "C1", "What does the passage suggest about the merger decision?", ["It was unanimously supported", "It was made despite some opposition", "It was postponed indefinitely", "It was rejected by the CEO"], 1),
  mc(101, "A1", "Grammar", "There ___ two chairs in the kitchen.", ["is", "are", "am", "be"], 1),
  mc(102, "A1", "Grammar", "Does Anna work here? Yes, she ___.", ["do", "is", "does", "has"], 2),
  mc(103, "A1", "Vocabulary", "I am thirsty. I would like some ___.", ["water", "bread", "sleep", "shoes"], 0),
  mc(104, "A1", "Vocabulary", "My sister is my parents’ ___.", ["son", "husband", "father", "daughter"], 3),
  mc(105, "A1", "Reading", "“The café opens at 8 a.m. It closes at 4 p.m. on Mondays.” When can you visit on Monday?", ["At 6 p.m.", "At 7 a.m.", "At 10 a.m.", "At 5 p.m."], 2),
  mc(106, "A1", "Reading", "“Hi Leo, please bring your blue notebook tomorrow. You don’t need your dictionary. — Amy” What should Leo bring?", ["A dictionary", "A blue notebook", "A laptop", "A new pen"], 1),
  ls(107, "A1", "When does the speaker finish work?", ["At nine", "At twelve", "At five", "At six"], 2),
  ls(108, "A1", "Which day does Ben suggest?", ["Monday", "Tuesday", "Friday", "Wednesday"], 3),
  mc(201, "A2", "Grammar", "You ___ park here. The sign says “No parking”.", ["mustn’t", "don’t have to", "could", "should"], 0),
  mc(202, "A2", "Grammar", "This bag is ___ than that one.", ["heavy", "heaviest", "heavier", "more heavy"], 2),
  mc(203, "A2", "Vocabulary", "I kept the ___ so I could return the jacket to the shop.", ["menu", "receipt", "timetable", "passport"], 1),
  mc(204, "A2", "Vocabulary", "The bus was full, so we had to ___ for the next one.", ["spend", "miss", "lose", "wait"], 3),
  mc(205, "A2", "Reading", "“Swimming lessons are cancelled this Saturday. Your payment will be used for next week’s lesson.” What happens to the payment?", ["It pays for the next lesson", "It is lost", "It must be paid again", "It is returned immediately"], 0),
  mc(206, "A2", "Reading", "“I usually cycle to work, but it was raining this morning, so I took the bus.” How did the writer travel today?", ["By bicycle", "On foot", "By bus", "By car"], 2),
  ls(207, "A2", "What must a student show to pay £8?", ["A bus ticket", "A student card", "A bank card", "A museum map"], 1),
  ls(208, "A2", "What needs to change?", ["The restaurant", "The day", "The time", "The number of people"], 3),
  mc(301, "B1", "Grammar", "I ___ dinner when the phone rang.", ["cook", "have cooked", "was cooking", "am cooking"], 2),
  mc(302, "B1", "Grammar", "If I had more free time, I ___ a new language.", ["will learn", "would learn", "learn", "learned"], 1),
  mc(303, "B1", "Vocabulary", "The match was ___ because of heavy snow and will take place next week.", ["postponed", "repaired", "reserved", "replaced"], 0),
  mc(304, "B1", "Vocabulary", "Please ___ the form and send it back by Friday.", ["put off", "look after", "give up", "fill in"], 3),
  mc(305, "B1", "Reading", "“The new library has fewer printed books, but offers longer opening hours and free access to online journals. Some readers miss the old collection, while others welcome the changes.” What is the main point?", ["Everyone dislikes the library", "The library no longer has books", "The changes have both advantages and drawbacks", "Online journals require a fee"], 2),
  mc(306, "B1", "Reading", "“Nina wanted to save money by repairing her bike herself. After watching a video, she realised she needed special tools that cost more than a repair at the local shop.” Why might Nina choose the shop?", ["The video was unavailable", "Buying the tools would be more expensive", "The shop sells videos", "Her bike cannot be repaired"], 1),
  ls(307, "B1", "When does the speaker still drive?", ["For client visits outside the city", "Every morning", "Whenever trains are crowded", "Only at weekends"], 0),
  ls(308, "B1", "What improvement does the speaker suggest?", ["More lectures", "A shorter course", "Fewer exercises", "More practical work"], 3),
  mc(401, "B2", "Grammar", "I wish I ___ the offer before the deadline yesterday.", ["accept", "would accept", "had accepted", "have accepted"], 2),
  mc(402, "B2", "Grammar", "The report ___ by Friday, according to the project plan.", ["must complete", "must be completed", "must have completing", "must be completing"], 1),
  mc(403, "B2", "Vocabulary", "The two departments need to ___ a compromise before the project can continue.", ["reach", "arrive", "do", "take"], 0),
  mc(404, "B2", "Vocabulary", "The evidence is ___: it does not allow us to reach a definite conclusion.", ["inevitable", "irrelevant", "irreplaceable", "inconclusive"], 3),
  mc(405, "B2", "Reading", "“The council’s cycling scheme has reduced car journeys in the centre. However, residents in outer districts say the scheme benefits those who already had good transport links. Expanding it might address this concern, but would require substantial funding.” What is the concern?", ["Cycling has increased traffic", "Benefits are not evenly distributed", "Nobody uses the scheme", "The scheme has already expanded too far"], 1),
  mc(406, "B2", "Reading", "“A four-day working week can improve morale, but compressing the same workload into fewer days may undermine that benefit. A successful trial therefore requires employers to rethink workloads, not merely timetables.” What does the writer recommend?", ["Keeping workloads unchanged", "Extending working hours", "Redesigning the amount of work as well as schedules", "Ending every trial"], 2),
  ls(407, "B2", "Why is the speaker unlikely to return?", ["The location was inconvenient", "The staff were rude", "The conference was cancelled", "The noise did not match the price paid"], 3),
  ls(408, "B2", "What determines whether the June launch happens?", ["The outcome of testing", "The number of advertisements", "A new sales team", "A price reduction"], 0),
  mc(501, "C1", "Grammar", "Had the warning been taken seriously, the disruption ___ avoided.", ["will have been", "would have been", "would be", "had been"], 1),
  mc(502, "C1", "Grammar", "The proposal is unlikely to succeed, ___ attractive it may appear at first.", ["although", "despite", "however", "whereas"], 2),
  mc(503, "C1", "Vocabulary", "The committee gave its ___ approval: the plan can proceed only if the safety concerns are resolved.", ["unconditional", "retrospective", "unanimous", "conditional"], 3),
  mc(504, "C1", "Vocabulary", "Her comments were intended to ___ the criticism, not to deny that mistakes had been made.", ["temper", "entail", "constitute", "preclude"], 0),
  mc(505, "C1", "Reading", "“Supporters cite rising participation as proof that the policy works. Yet participation alone tells us little about who benefits or whether gains persist. This does not invalidate the policy; it weakens the certainty with which its success is proclaimed.” What is the writer’s position?", ["The policy has definitely failed", "Participation figures should be ignored", "Claims of success exceed the evidence available", "The benefits are proven to be permanent"], 2),
  mc(506, "C1", "Reading", "“Automating routine decisions is often presented as a way of removing human bias. But the choice of what to measure, and whose past decisions to treat as a model, remains human. The apparent neutrality of the output can make those choices harder to question.” What is implied?", ["Automation removes every value judgement", "Bias can persist while becoming less visible", "Past decisions are always reliable", "Routine decisions cannot be automated"], 1),
  ls(507, "C1", "What reservation does the speaker express?", ["Faster processing may come at the expense of careful judgement", "The reform has made processing slower", "Every case now receives too much attention", "Speed cannot be measured"], 0),
  ls(508, "C1", "Why should the findings be interpreted cautiously?", ["The programme has no volunteers", "The results were not recorded", "The sample was too geographically diverse", "The participants may not represent the wider population"], 3),
];

const BANK_BY_ID = new Map<number, ServerQuestion>(SERVER_ADAPTIVE_BANK.map((q) => [q.id, q]));
const LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export interface SubmittedAnswer {
  id: number;
  answer: number | string | null;
}

export interface GradedError {
  questionNumber: number;
  level: CEFRLevel;
  skill: TestedSkill;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
}

export interface GradedResult {
  level: CEFRLevel;
  score: number;
  total: number;
  errors: GradedError[];
}

function isServerAnswerCorrect(q: ServerQuestion, answer: number | string | null): boolean {
  if (answer === null || answer === undefined) return false;
  if (q.type !== "fill-blank") {
    return typeof answer === "number" && Number.isInteger(answer) && answer === q.correct;
  }
  if (typeof answer !== "string") return false;
  const normalized = answer.trim().toLowerCase().replace(/[.,!?;:]/g, "");
  return q.accepted.some((a: string) => a.toLowerCase() === normalized);
}

/**
 * Computes CEFR level, score, total, and safe server-derived error records
 * strictly from the canonical question bank (never trusting caller-supplied prose).
 */
export function gradeSubmittedAnswers(submitted: SubmittedAnswer[]): GradedResult {
  const seen = new Set<number>();
  const graded: { q: ServerQuestion; correct: boolean; answer: number | string | null }[] = [];

  for (const item of submitted) {
    if (seen.has(item.id)) continue;
    const q = BANK_BY_ID.get(item.id);
    if (!q) continue;
    seen.add(item.id);
    graded.push({ q, correct: isServerAnswerCorrect(q, item.answer), answer: item.answer });
  }

  const grid = Array.from({ length: 61 }, (_, i) => -1 + i / 10);
  const logWeights = grid.map((theta) => {
    let log = -0.5 * ((theta - 1.5) / 1.5) ** 2;
    for (const { q, correct } of graded) {
      const guess = q.type === "multiple-choice" || q.type === "listening" ? 1 / q.options.length : 0;
      const probability = guess + (1 - guess) / (1 + Math.exp(-1.7 * (theta - LEVELS.indexOf(q.level))));
      log += Math.log(correct ? probability : 1 - probability);
    }
    return log;
  });
  const peak = Math.max(...logWeights);
  const weights = logWeights.map((l) => Math.exp(l - peak));
  const sum = weights.reduce((a, b) => a + b, 0);
  const mean = grid.reduce((a, theta, i) => a + theta * weights[i], 0) / sum;
  const index = Math.max(0, Math.min(4, Math.round(mean)));
  const highest = Math.max(0, ...graded.filter((g) => g.correct).map((g) => LEVELS.indexOf(g.q.level)));
  const level = LEVELS[Math.min(index, highest)];

  const errors: GradedError[] = [];
  graded.forEach(({ q, correct, answer }, idx) => {
    if (correct) return;
    let userAnswer = "(nessuna risposta)";
    if (q.type === "multiple-choice" || q.type === "listening") {
      if (typeof answer === "number" && Number.isInteger(answer) && answer >= 0 && answer < q.options.length) {
        userAnswer = q.options[answer];
      }
    } else if (typeof answer === "string" && answer.trim().length > 0) {
      // Never echo arbitrary free-text input into outbound emails.
      userAnswer = "(risposta non corretta)";
    }
    const correctAnswer = q.type === "fill-blank" ? q.accepted[0] : (q.options[q.correct] ?? "");
    errors.push({
      questionNumber: idx + 1,
      level: q.level,
      skill: q.skill,
      prompt: q.prompt,
      userAnswer,
      correctAnswer,
    });
  });

  return {
    level,
    score: graded.filter((g) => g.correct).length,
    total: graded.length,
    errors,
  };
}

/** Extracts a safe, letters-only first name for outbound emails so attacker prose cannot be injected. */
export function sanitizeEmailFirstName(rawName: unknown): string {
  if (typeof rawName !== "string") return "";
  const first = rawName.trim().split(/\s+/)[0] ?? "";
  const cleaned = first.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'-]/g, "").slice(0, 30);
  return cleaned;
}