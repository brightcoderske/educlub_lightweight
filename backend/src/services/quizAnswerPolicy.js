// Single grading contract for every quiz surface: module lesson quizzes,
// weekly quizzes and competition quizzes all mark answers through this file.
// Two divergent copies previously disagreed on skipped questions, so keep this
// as the only implementation.

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Tri-state on purpose. Anything that is not recognisably true or false is
// `null` so that a blank answer can never collide with a real boolean.
function normalizeBoolean(value) {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  const text = normalizeText(value);
  if (["true", "yes", "t", "y", "1"].includes(text)) return true;
  if (["false", "no", "f", "n", "0"].includes(text)) return false;
  return null;
}

// A learner who submits nothing must never be marked correct, and a question
// with no configured correct answer must never award marks either.
function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (Array.isArray(value)) {
    return value.every((item) => isBlank(item));
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    return entries.length === 0 || entries.every(([, item]) => isBlank(item));
  }
  return normalizeText(value) === "";
}

function normalizeAnswer(value, preserveOrder = false) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value)
      .map(([key, item]) => [normalizeText(key), normalizeText(item)])
      .sort(([left], [right]) => left.localeCompare(right));
  }
  if (Array.isArray(value)) {
    const normalized = value.map((item) =>
      item && typeof item === "object" ? JSON.stringify(item) : normalizeText(item),
    );
    return preserveOrder ? normalized : [...normalized].sort();
  }
  return [normalizeText(value)].filter(Boolean);
}

function answersMatch(expected, actual, questionType = "") {
  // Order matters: the blank guards run before any comparison so that
  // "no answer given" and "no answer configured" can never match each other.
  if (isBlank(expected) || isBlank(actual)) return false;

  if (questionType === "true_false") {
    const expectedBoolean = normalizeBoolean(expected);
    const actualBoolean = normalizeBoolean(actual);
    if (expectedBoolean === null || actualBoolean === null) return false;
    return expectedBoolean === actualBoolean;
  }

  if (questionType === "short_answer") {
    const accepted = Array.isArray(expected) ? expected : [expected];
    const actualAnswer = normalizeAnswer(actual)[0] || "";
    if (!actualAnswer) return false;
    return accepted.some(
      (answer) => !isBlank(answer) && (normalizeAnswer(answer)[0] || "") === actualAnswer,
    );
  }

  // Matching questions are graded whole: every configured pair must be answered.
  if (questionType === "matching" && expected && typeof expected === "object") {
    const answer = actual && typeof actual === "object" ? actual : {};
    const expectedKeys = Object.keys(expected);
    if (expectedKeys.some((key) => isBlank(answer[key]))) return false;
  }

  const preserveOrder = questionType === "ordering";
  return (
    JSON.stringify(normalizeAnswer(expected, preserveOrder)) ===
    JSON.stringify(normalizeAnswer(actual, preserveOrder))
  );
}

// What a program printed, compared the way a person reads it: Windows and Unix
// line endings are the same, and spaces at the end of a line or blank lines at
// the end of the output are invisible, so they never cost a mark.
function normalizeOutput(value) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n+$/, "");
}

function outputsMatch(expected, actual) {
  const wanted = normalizeOutput(expected);
  if (!wanted.trim()) return false;
  return wanted === normalizeOutput(actual);
}

// The checks a "write code" question is marked by: the author's test cases, or
// one expected output for a program that reads no input. Each input is the
// answers typed at input(), one per line.
function codingTests(question = {}) {
  const cases = Array.isArray(question.test_cases) ? question.test_cases : [];
  const tests = cases
    .filter((test) => test && !isBlank(test.expected_output))
    .map((test) => ({
      input: String(test.input ?? ""),
      expected_output: String(test.expected_output),
    }));
  if (tests.length) return tests;
  return isBlank(question.expected_output)
    ? []
    : [{ input: "", expected_output: String(question.expected_output) }];
}

function testInputs(input) {
  const text = String(input ?? "").replace(/\r\n?/g, "\n").replace(/\n$/, "");
  return text ? text.split("\n") : [];
}

function roundMark(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Marks a coding question. "What does this code do?" is answered by choosing,
 * typing a short answer, or typing the output. "Write code that does this" is
 * marked by what the learner's program printed in their browser for each test,
 * part marks per test passed; with no tests it waits for the teacher
 * (`correct: null`, `needs_review: true`), never a silent zero.
 */
function markCodingQuestion(question = {}, answer) {
  const maxPoints = Number(question.points || 0);
  if (question.coding_mode === "write") {
    const tests = codingTests(question);
    if (!tests.length) return { correct: null, points: 0, needs_review: true };
    const code = typeof answer?.code === "string" ? answer.code : "";
    const starter = String(question.code || "").trim();
    const runs = Array.isArray(answer?.runs) ? answer.runs : [];
    const changed = code.trim() !== "" && code.trim() !== starter;
    const passed = changed
      ? tests.filter((test, index) => {
          const run = runs[index];
          return (
            run && !run.error && !run.awaiting_input && outputsMatch(test.expected_output, run.stdout)
          );
        }).length
      : 0;
    return {
      correct: passed === tests.length,
      points: roundMark((maxPoints * passed) / tests.length),
      tests_passed: passed,
      tests_total: tests.length,
    };
  }

  let correct;
  if (question.answer_format === "output") {
    correct = typeof answer === "string" && outputsMatch(question.correct_answer, answer);
  } else {
    const type = question.answer_format === "short" ? "short_answer" : "multiple_choice";
    correct = answersMatch(question.correct_answer, answer, type);
  }
  return { correct, points: correct ? maxPoints : 0 };
}

module.exports = {
  answersMatch,
  codingTests,
  isBlank,
  markCodingQuestion,
  normalizeBoolean,
  outputsMatch,
  testInputs,
};
