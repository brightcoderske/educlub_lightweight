const test = require("node:test");
const assert = require("node:assert/strict");
const {
  aiMarkingItem,
  applyAiMarks,
  readMarkingReply,
} = require("../src/services/aiQuizMarking.service");

const shortQuestion = {
  id: "q1",
  question_type: "short_answer",
  prompt: "What does a loop do?",
  correct_answer: ["repeats code"],
  points: 2,
  ai_marking: true,
};

test("AI is asked only for questions the author switched it on for", () => {
  const { ai_marking: _off, ...plain } = shortQuestion;
  assert.equal(aiMarkingItem(plain, "it does things again", { correct: false }), null);
  assert.equal(aiMarkingItem(shortQuestion, "repeats code", { correct: true }), null);
  assert.equal(aiMarkingItem(shortQuestion, "   ", { correct: false }), null);
  assert.equal(aiMarkingItem({ ...shortQuestion, question_type: "multiple_choice" }, "A", {}), null);

  const item = aiMarkingItem(shortQuestion, "it does things again", { correct: false });
  assert.equal(item.id, "q1");
  assert.equal(item.learner_answer, "it does things again");
  assert.deepEqual(item.suggested_answer, ["repeats code"]);
  assert.equal(item.max_points, 2);
});

test("written code goes to AI only without tests and only when changed", () => {
  const write = {
    id: "q2",
    question_type: "coding",
    code: "# start\n",
    points: 3,
    ai_marking: true,
  };
  assert.equal(aiMarkingItem(write, { code: "# start\n" }, { needs_review: true }), null);
  assert.equal(aiMarkingItem(write, { code: "print(1)" }, {}).learner_code, "print(1)");
  const tested = { ...write, expected_output: "1" };
  assert.equal(aiMarkingItem(tested, { code: "print(2)" }, { correct: false }), null);
});

test("AI marks can raise a mark but never lower it, and failures wait for the teacher", () => {
  const items = [
    { id: "a", max_points: 2 },
    { id: "b", max_points: 4 },
    { id: "c", max_points: 1 },
  ];
  const marks = {
    a: { correct: false, points: 0 },
    b: { correct: false, points: 2, tests_passed: 1 },
    c: { correct: null, points: 0, needs_review: true },
  };
  applyAiMarks(marks, items, { a: { points: 2, feedback: "Well done." }, b: { points: 1, feedback: "" } });
  assert.deepEqual(marks.a, {
    correct: true,
    points: 2,
    marked_by: "ai",
    ai_feedback: "Well done.",
  });
  assert.equal(marks.b.points, 2);
  assert.deepEqual(marks.c, { correct: null, points: 0, needs_review: true });

  const failed = { a: { correct: false, points: 0 } };
  applyAiMarks(failed, [items[0]], null);
  assert.deepEqual(failed.a, { correct: null, points: 0, needs_review: true });
});

test("the AI reply is read strictly", () => {
  const items = [
    { id: "q1", max_points: 3 },
    { id: "q2", max_points: 2 },
    { id: "q3", max_points: 2 },
  ];
  const reply = JSON.stringify({
    results: [
      { id: "q1", points: 7, feedback: "x".repeat(500) },
      { id: "q2", points: "nope" },
      { id: "q3", points: -1 },
      { id: "other", points: 1 },
    ],
  });
  const marks = readMarkingReply(`\`\`\`json\n${reply}\n\`\`\``, items);
  assert.deepEqual(Object.keys(marks), ["q1", "q3"]);
  assert.equal(marks.q1.points, 3);
  assert.equal(marks.q3.points, 0);
  assert.equal(marks.q1.feedback.length, 300);
  assert.throws(() => readMarkingReply("not json", items));
});

test("AI can award part of a question's marks for a real but thin attempt", () => {
  const marks = { q: { correct: false, points: 0 } };
  applyAiMarks(marks, [{ id: "q", max_points: 5 }], { q: { points: 3, feedback: "Good start." } });
  assert.equal(marks.q.points, 3);
  assert.equal(marks.q.correct, false);
  assert.equal(marks.q.marked_by, "ai");
  assert.equal(marks.q.needs_review, undefined);
});
