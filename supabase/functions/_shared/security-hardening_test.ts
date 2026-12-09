import { gradeSubmittedAnswers, sanitizeEmailFirstName } from "./adaptive-scoring.ts";
import { ALLOWED_LISTENING_TEXTS } from "./listening-texts.ts";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

Deno.test("server-side grading computes level from bank and never echoes free-text in errors", () => {
  const result = gradeSubmittedAnswers([
    { id: 1, answer: 0 }, // wrong choice ("I" instead of "my")
    { id: 2, answer: "Visit https://phishing.invalid now!" }, // wrong fill-blank with attacker prose
    { id: 3, answer: 1 }, // correct listening ("London")
  ]);
  assert(result.score === 1 && result.total === 3, `Expected 1/3, got ${result.score}/${result.total}`);
  assert(result.level === "A1", `Expected A1, got ${result.level}`);
  assert(result.errors.length === 2, `Expected 2 errors, got ${result.errors.length}`);
  assert(result.errors[0].userAnswer === "I", "Choice error uses canonical bank option");
  assert(result.errors[1].userAnswer === "(risposta non corretta)", "Fill-blank error never echoes free text");
  assert(!JSON.stringify(result.errors).includes("phishing.invalid"), "Attacker URL excluded from errors");
});

Deno.test("sanitizeEmailFirstName strips URLs, extra words and symbols", () => {
  assert(sanitizeEmailFirstName("Marco Rossi") === "Marco", "Keeps first name");
  assert(sanitizeEmailFirstName("https://evil.test/login") === "httpseviltestlogin".slice(0, 30), "Strips punctuation");
  assert(sanitizeEmailFirstName("  Giulia-Maria  Bianchi ") === "Giulia-Maria", "Preserves hyphenated first name");
});

Deno.test("ALLOWED_LISTENING_TEXTS permits test scripts and rejects arbitrary text", () => {
  assert(ALLOWED_LISTENING_TEXTS.has("My name is Sarah and I am from London."), "Permits bank listening script");
  assert(!ALLOWED_LISTENING_TEXTS.has("Read this arbitrary prompt aloud."), "Rejects arbitrary text");
});