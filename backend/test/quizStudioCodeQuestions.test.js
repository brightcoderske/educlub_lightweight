const test = require("node:test");
const assert = require("node:assert/strict");

const {
  storedDetails,
  withQuestionDetails,
} = require("../src/services/quizTests.service");

const codingQuestion = {
  question_type: "coding",
  prompt: "Ask for a name and greet it",
  code: "# start\n",
  test_cases: [{ input: "Ann", expected_output: "Name? Ann\nHello Ann" }],
  ai_marking: true,
  test_inputs: [["forged"]],
  auto_marked: false,
};

test("Quiz Studio questions without code or AI marking store no details", () => {
  for (const question_type of ["single_choice", "multiple_choice", "true_false", "short_answer"]) {
    assert.deepEqual(storedDetails({ question_type, prompt: "Q" }), {});
  }
  // AI marking is only for typed answers.
  assert.deepEqual(storedDetails({ question_type: "single_choice", ai_marking: true }), {});
});

test("any Quiz Studio question can carry code; a coding question keeps its tests", () => {
  assert.deepEqual(
    storedDetails({ question_type: "single_choice", code: "print(2 * 3)" }),
    { code: "print(2 * 3)", code_language: "python" },
  );
  const stored = storedDetails(codingQuestion);
  assert.equal(stored.ai_marking, true);
  assert.equal(stored.test_cases.length, 1);
  assert.equal("test_inputs" in stored, false);
  assert.equal("auto_marked" in stored, false);
});

test("learners get a coding question's inputs but never its expected output", () => {
  const row = {
    id: 7,
    question_type: "coding",
    prompt: "Greet",
    options: [],
    correct_answer: "print('model')",
    details: storedDetails(codingQuestion),
  };
  const learner = withQuestionDetails(row, false);
  assert.equal("details" in learner, false);
  assert.deepEqual(learner.test_inputs, [["Ann"]]);
  assert.equal(learner.auto_marked, true);
  assert.doesNotMatch(JSON.stringify(learner), /Hello Ann/);

  const staff = withQuestionDetails(row, true);
  assert.equal(staff.test_cases[0].expected_output, "Name? Ann\nHello Ann");
});

test("an existing question row reads exactly as before", () => {
  const row = { id: 1, question_type: "single_choice", prompt: "Q", options: ["A"], details: {} };
  assert.deepEqual(withQuestionDetails(row, false), {
    id: 1,
    question_type: "single_choice",
    prompt: "Q",
    options: ["A"],
  });
  const { details: _unused, ...withoutColumn } = row;
  assert.deepEqual(withQuestionDetails(withoutColumn, false), withoutColumn);
});
