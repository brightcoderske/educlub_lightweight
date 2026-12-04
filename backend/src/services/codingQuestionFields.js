// The code a quiz question carries beyond the usual fields. Marking is in
// quizAnswerPolicy.js; this is only what is stored, shown and passed on.
const { codingTests, testInputs } = require("./quizAnswerPolicy");

const SNIPPET_LANGUAGES = new Set(["python", "html"]);

// Code shown with any other question ("what does this code do?"), read only.
// A question without code gets nothing, so it stays as it was.
function codeSnippet(question = {}) {
  const code = String(question.code || "");
  if (!code.trim()) return {};
  return {
    code,
    code_language: SNIPPET_LANGUAGES.has(question.code_language) ? question.code_language : "python",
  };
}

// A coding question: the learner writes Python, starting from `code`. Learners
// get the inputs each test types at input(), so their browser can run their
// program with them, but never the expected output.
function normalizeCodingFields(question = {}, includeAnswer = false) {
  const tests = codingTests(question);
  const fields = {
    code: String(question.code || ""),
    code_language: "python",
    test_inputs: tests.map((test) => testInputs(test.input)),
    auto_marked: tests.length > 0,
  };
  if (includeAnswer) {
    fields.expected_output = String(question.expected_output || "");
    fields.test_cases = Array.isArray(question.test_cases)
      ? question.test_cases.map((test) => ({
          input: String(test?.input ?? ""),
          expected_output: String(test?.expected_output ?? ""),
        }))
      : [];
  }
  return fields;
}

// The code fields of any question: a coding question's, or a snippet.
function questionCodeFields(question = {}, includeAnswer = false) {
  return question.question_type === "coding"
    ? normalizeCodingFields(question, includeAnswer)
    : codeSnippet(question);
}

const MAX_PASTE_SIGNAL = 1000;

// How often the learner tried to paste or drop text into a coding answer, or
// a large piece of text arrived at once. For the teacher only; never marks.
function pasteSignal(value) {
  const count = (field) => {
    const number = Math.floor(Number(value?.[field]));
    return Number.isFinite(number) && number > 0 ? Math.min(number, MAX_PASTE_SIGNAL) : 0;
  };
  const signal = { blocked_pastes: count("blocked_pastes"), large_inserts: count("large_inserts") };
  return signal.blocked_pastes || signal.large_inserts ? signal : null;
}

module.exports = { normalizeCodingFields, pasteSignal, questionCodeFields };
