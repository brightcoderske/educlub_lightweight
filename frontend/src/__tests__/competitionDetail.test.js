import { competitionPagePath, competitionStatus } from "layouts/competition-detail";
import { rankedByGrade } from "lib/competitionReport";

test("a competition's status comes from its dates", () => {
  const dates = { start_date: "2026-11-01", end_date: "2026-11-30" };
  expect(competitionStatus(dates, "2026-10-31").label).toBe("Upcoming");
  expect(competitionStatus(dates, "2026-11-30").label).toBe("Live");
  expect(competitionStatus(dates, "2026-12-01").label).toBe("Ended");
  expect(competitionStatus({ ...dates, is_active: false }, "2026-11-10").label).toBe("Inactive");
});

test("each console opens a competition on its own page", () => {
  expect(competitionPagePath({ role: "system_admin" }, { id: 4 })).toBe(
    "/system-admin/competitions/4"
  );
  expect(competitionPagePath({ role: "teacher" }, { id: 4 })).toBe("/school-admin/competitions/4");
});

test("standings show each grade's top places, grades in order", () => {
  const rows = [
    { learner_id: 1, grade: "Grade 7", rank: 2, total_score: 40 },
    { learner_id: 2, grade: "Grade 6", rank: 1, total_score: 90 },
    { learner_id: 3, grade: "Grade 7", rank: 1, total_score: 80 },
    { learner_id: 4, grade: "Grade 6", rank: null, total_score: null },
  ];
  expect(rankedByGrade(rows).map((row) => row.learner_id)).toEqual([2, 3, 1]);
  expect(rankedByGrade(rows, 1).map((row) => row.learner_id)).toEqual([2, 3]);
});
