import { learnersFrom } from "layouts/quiz-performance";
import { quizPerformancePath } from "layouts/quiz-performance/paths";

test("each learner keeps every attempt, and the best one counts", () => {
  const learners = learnersFrom({
    attempts: [
      { id: 1, learner_id: 7, full_name: "Ann", attempt_number: 1, score: 90 },
      { id: 2, learner_id: 7, full_name: "Ann", attempt_number: 2, score: 40 },
      { id: 3, learner_id: 7, full_name: "Ann", attempt_number: 3, score: 0 },
      { id: 4, learner_id: 8, full_name: "Bo", attempt_number: 1, score: 95 },
    ],
    standings: [
      { learner_id: 7, best_score: 90, position: 2, participants: 3 },
      { learner_id: 8, best_score: 95, position: 1, participants: 3 },
    ],
  });
  expect(learners.map((learner) => learner.full_name)).toEqual(["Bo", "Ann"]);
  const ann = learners[1];
  expect(ann.attempts.map((attempt) => attempt.id)).toEqual([3, 2, 1]);
  expect(ann.bestAttemptId).toBe(1);
  expect(ann.bestScore).toBe(90);
  expect(ann.position).toBe(2);
});

test("the results page link carries the quiz, its term and the learner", () => {
  const test = { id: 5, term: "Term 3", academic_year: 2026 };
  expect(quizPerformancePath({ role: "teacher" }, test, { learner_name: "Ann" })).toBe(
    "/school-admin/quiz-performance?test=5&term=Term+3&academic_year=2026&learner_name=Ann"
  );
  expect(quizPerformancePath({ role: "system_admin" }, null, { competition: 4 })).toBe(
    "/system-admin/quiz-performance?competition=4"
  );
});
