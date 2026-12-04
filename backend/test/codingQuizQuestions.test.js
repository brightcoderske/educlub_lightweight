const test = require("node:test");
const assert = require("node:assert/strict");
const {
  answersMatch,
  markCodingQuestion,
  outputsMatch,
} = require("../src/services/quizAnswerPolicy");
const {
  normalizeCodingFields,
  pasteSignal,
  questionCodeFields,
} = require("../src/services/codingQuestionFields");

test("output answers ignore line endings and trailing spaces, nothing else", () => {
  assert.equal(outputsMatch("0\n1\n2", "0\r\n1  \n2\n\n"), true);
  assert.equal(outputsMatch("Hello Ann", "hello ann"), false);
  assert.equal(outputsMatch("  indented", "indented"), false);
  assert.equal(outputsMatch("", ""), false);
  assert.equal(outputsMatch("   ", "   "), false);
});

test("any question may show code; one without code gets no code fields", () => {
  const snippet = questionCodeFields({
    question_type: "multiple_choice",
    code: "for i in range(3):\n    print(i)",
    code_language: "ruby",
  });
  assert.deepEqual(snippet, { code: "for i in range(3):\n    print(i)", code_language: "python" });
  assert.equal(
    questionCodeFields({ question_type: "short_answer", code: "<p>Hi</p>", code_language: "html" })
      .code_language,
    "html",
  );
  assert.deepEqual(questionCodeFields({ question_type: "multiple_choice", code: "  " }), {});
  assert.deepEqual(questionCodeFields({ question_type: "true_false" }), {});
  // The snippet changes nothing about how the question is marked.
  assert.equal(answersMatch("Prints 0 1 2", "Prints 0 1 2", "multiple_choice"), true);
});

const writeQuestion = {
  question_type: "coding",
  code: "# Write your program here\n",
  points: 3,
  test_cases: [
    { input: "Ann", expected_output: "Name? Ann\nHello Ann" },
    { input: "Bo", expected_output: "Name? Bo\nHello Bo" },
    { input: "Cy", expected_output: "" },
  ],
};
const program = 'name = input("Name? ")\nprint("Hello", name)';

test("'write code' earns marks for each test its output passes", () => {
  const allPass = markCodingQuestion(writeQuestion, {
    code: program,
    runs: [{ stdout: "Name? Ann\nHello Ann\n" }, { stdout: "Name? Bo\nHello Bo\n" }],
  });
  assert.deepEqual(allPass, { correct: true, points: 3, tests_passed: 2, tests_total: 2 });

  const onePass = markCodingQuestion(writeQuestion, {
    code: program,
    runs: [{ stdout: "Name? Ann\nHello Ann" }, { stdout: "Name? Bo\nHi Bo" }],
  });
  assert.deepEqual(onePass, { correct: false, points: 1.5, tests_passed: 1, tests_total: 2 });
});

test("'write code' gives nothing for errors, unanswered input or untouched starter code", () => {
  const runs = [{ stdout: "Name? Ann\nHello Ann" }, { stdout: "Name? Bo\nHello Bo" }];
  const errored = markCodingQuestion(writeQuestion, {
    code: program,
    runs: [{ ...runs[0], error: true }, { ...runs[1], awaiting_input: true }],
  });
  assert.equal(errored.points, 0);
  assert.equal(markCodingQuestion(writeQuestion, { code: writeQuestion.code, runs }).points, 0);
  assert.equal(markCodingQuestion(writeQuestion, { code: "  ", runs }).points, 0);
  assert.equal(markCodingQuestion(writeQuestion, "print('hi')").points, 0);
  assert.equal(markCodingQuestion(writeQuestion, undefined).points, 0);
});

test("one expected output marks a program that reads no input", () => {
  const question = { ...writeQuestion, test_cases: [], expected_output: "3" };
  assert.equal(
    markCodingQuestion(question, { code: "print(1 + 2)", runs: [{ stdout: "3\n" }] }).correct,
    true,
  );
});

test("'write code' with no expected output waits for the teacher", () => {
  const question = { ...writeQuestion, test_cases: [] };
  assert.deepEqual(markCodingQuestion(question, { code: program, runs: [] }), {
    correct: null,
    points: 0,
    needs_review: true,
  });
});

test("learners get the test inputs but never the expected output", () => {
  const learner = normalizeCodingFields(writeQuestion, false);
  assert.deepEqual(learner.test_inputs, [["Ann"], ["Bo"]]);
  assert.equal(learner.auto_marked, true);
  assert.equal(learner.code_language, "python");
  assert.equal("expected_output" in learner, false);
  assert.equal("test_cases" in learner, false);
  assert.doesNotMatch(JSON.stringify(learner), /Hello Ann/);

  const staff = normalizeCodingFields(writeQuestion, true);
  assert.equal(staff.test_cases.length, 3);

  const multiLine = normalizeCodingFields(
    { test_cases: [{ input: "3\r\n4\n", expected_output: "7" }] },
    false,
  );
  assert.deepEqual(multiLine.test_inputs, [["3", "4"]]);
});

test("paste signals are small whole numbers or nothing", () => {
  assert.equal(pasteSignal(undefined), null);
  assert.equal(pasteSignal({ blocked_pastes: 0, large_inserts: "x" }), null);
  assert.deepEqual(pasteSignal({ blocked_pastes: "2.7", large_inserts: 1e9, extra: "<b>" }), {
    blocked_pastes: 2,
    large_inserts: 1000,
  });
});

test("existing question types mark exactly as before", () => {
  assert.equal(answersMatch("A", "A", "multiple_choice"), true);
  assert.equal(answersMatch(["x", "y"], "y", "short_answer"), true);
  assert.equal(answersMatch(true, "True", "true_false"), true);
});
