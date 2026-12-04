// The fields a "coding" quiz question carries beyond the usual ones. Marking is
// in quizAnswerPolicy.js; this is only what is stored, shown and passed on.
const { codingTests, testInputs } = require("./quizAnswerPolicy");

const CODE_LANGUAGES = new Set(["python", "html"]);

// A coding question's own fields. Learners get the inputs each test types at
// input(), so their browser can run their program with them, but never the
// expected output.
function normalizeCodingFields(question = {}, includeAnswer = false) {
  const write = question.coding_mode === "write";
  const fields = {
    coding_mode: write ? "write" : "read",
    answer_format: write
      ? ""
      : ["short", "output"].includes(question.answer_format)
      ? question.answer_format
      : "choice",
    code: String(question.code || ""),
    code_language:
      !write && CODE_LANGUAGES.has(question.code_language)
        ? question.code_language
        : "python",
  };
  if (write) {
    const tests = codingTests(question);
    fields.test_inputs = tests.map((test) => testInputs(test.input));
    fields.auto_marked = tests.length > 0;
  }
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

module.exports = { normalizeCodingFields, pasteSignal };
