const test = require("node:test");
const assert = require("node:assert/strict");

const { rankByGrade, gradeKey } = require("../src/services/standings");

// The quiz service with every query recorded; `answer` decides each reply.
function quizServiceWith(answer) {
  const calls = [];
  const configPath = require.resolve("../src/config");
  const original = require.cache[configPath];
  require.cache[configPath] = {
    id: configPath,
    filename: configPath,
    loaded: true,
    exports: {
      query: async (sql, params) => {
        calls.push({ sql: sql.replace(/\s+/g, " ").trim(), params });
        return answer(sql, params) || { rows: [] };
      },
    },
  };
  for (const name of ["quizTests.service", "standings", "quizMarking.service", "aiQuizMarking.service", "aiProvider"]) {
    delete require.cache[require.resolve(`../src/services/${name}`)];
  }
  const service = require("../src/services/quizTests.service");
  require.cache[configPath] = original;
  return { service, calls };
}

test("places are per grade, equal scores share a place, no score means no place", () => {
  const places = rankByGrade([
    { learner_id: 1, grade: "Grade 6", score: 80 },
    { learner_id: 2, grade: "6", score: 95 },
    { learner_id: 3, grade: "grade6", score: 80 },
    { learner_id: 4, grade: "Grade 6", score: 60 },
    { learner_id: 5, grade: "Grade 7", score: 10 },
    { learner_id: 6, grade: "Grade 6", score: null },
  ]);
  assert.deepEqual(places.get("2"), { position: 1, participants: 4 });
  assert.deepEqual(places.get("1"), { position: 2, participants: 4 });
  assert.deepEqual(places.get("3"), { position: 2, participants: 4 });
  assert.deepEqual(places.get("4"), { position: 4, participants: 4 });
  assert.deepEqual(places.get("5"), { position: 1, participants: 1 });
  assert.equal(places.has("6"), false);
  assert.equal(gradeKey("Grade 10"), "10");
});

test("a learner's place moves as others submit", () => {
  const alone = rankByGrade([{ learner_id: 1, grade: "6", score: 70 }]);
  assert.deepEqual(alone.get("1"), { position: 1, participants: 1 });
  const later = rankByGrade([
    { learner_id: 1, grade: "6", score: 70 },
    { learner_id: 2, grade: "6", score: 90 },
  ]);
  assert.deepEqual(later.get("1"), { position: 2, participants: 2 });
});

test("editing a quiz updates its questions in place and keeps their ids", async () => {
  const { service, calls } = quizServiceWith((sql) =>
    /SELECT id FROM quiz_test_questions/.test(sql) ? { rows: [{ id: 11 }, { id: 12 }, { id: 13 }] } : null,
  );
  await service.saveQuestions(5, [
    { id: 12, question_type: "single_choice", prompt: "Edited", options: ["a"], correct_answer: "a", points: 2 },
    { id: 11, question_type: "true_false", prompt: "Same", options: ["True", "False"], correct_answer: "True" },
    { question_type: "short_answer", prompt: "New", correct_answer: ["x"] },
  ]);
  const writes = calls.map((call) => call.sql.split(" ").slice(0, 3).join(" "));
  assert.deepEqual(writes, [
    "SELECT id FROM",
    "DELETE FROM quiz_test_questions",
    "UPDATE quiz_test_questions SET",
    "UPDATE quiz_test_questions SET",
    "UPDATE quiz_test_questions SET",
    "INSERT INTO quiz_test_questions",
  ]);
  assert.deepEqual(calls[1].params, [13], "only the removed question is deleted");
  assert.deepEqual(calls[3].params.slice(0, 4), [12, 1, "single_choice", "Edited"]);
  assert.deepEqual(calls[4].params.slice(0, 2), [11, 2]);
  assert.deepEqual(calls[5].params.slice(0, 4), [5, 3, "short_answer", "New"]);
  assert.equal(calls.some((call) => /DELETE FROM quiz_test_questions WHERE quiz_test_id/.test(call.sql)), false);
});

test("attempts made before questions got new ids are matched back in order", () => {
  const { service } = quizServiceWith(() => null);
  const questions = [
    { id: 22, position: 2 },
    { id: 21, position: 1 },
  ];
  const old = {
    answers: { 7: "A", 8: "True" },
    feedback: { 7: { points: 1, correct: true }, 8: { points: 2, correct: true } },
  };
  const aligned = service.alignAttemptToQuestions(old, questions);
  assert.deepEqual(aligned.feedback, { 21: old.feedback[7], 22: old.feedback[8] });
  assert.deepEqual(aligned.answers, { 21: "A", 22: "True" });

  const current = { answers: { 21: "A" }, feedback: { 21: { points: 1 } } };
  assert.equal(service.alignAttemptToQuestions(current, questions), current);
  const different = { answers: {}, feedback: { 7: { points: 1 } } };
  assert.equal(service.alignAttemptToQuestions(different, questions), different);
});
