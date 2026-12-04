// Positions in a competition or a quiz: learners are ranked against others in
// the same grade, by score, and recomputed every time they are read, so a
// learner's place moves as others submit. Equal scores share a place and the
// next place is skipped (1, 1, 3). A learner without a score has no place.
const { query } = require("../config");

// "Grade 6", "grade6" and "6" are the same grade.
function gradeKey(grade) {
  const text = String(grade ?? "").trim();
  const digits = text.replace(/[^0-9]/g, "");
  return digits || text.toLowerCase();
}

function hasScore(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

// rows: [{ learner_id, grade, score }]. Returns Map learner_id -> { position, participants }.
function rankByGrade(rows = []) {
  const groups = new Map();
  rows
    .filter((row) => hasScore(row.score))
    .forEach((row) => {
      const key = gradeKey(row.grade);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    });
  const places = new Map();
  groups.forEach((group) => {
    group.sort((a, b) => Number(b.score) - Number(a.score));
    group.forEach((row, index) => {
      const position =
        index > 0 && Number(row.score) === Number(group[index - 1].score)
          ? places.get(String(group[index - 1].learner_id)).position
          : index + 1;
      places.set(String(row.learner_id), { position, participants: group.length });
    });
  });
  return places;
}

// Every learner's place in a competition stage, across all schools.
async function competitionPositions(competitionId, stage = "final") {
  const result = await query(
    `SELECT cr.learner_id, COALESCE(cr.learner_grade, l.grade) AS grade, cr.total_score AS score
     FROM competition_results cr
     JOIN learners l ON l.id = cr.learner_id
     WHERE cr.competition_id = $1::integer
       AND cr.result_stage = $2::varchar`,
    [competitionId, stage],
  );
  return rankByGrade(result.rows);
}

module.exports = { competitionPositions, gradeKey, rankByGrade };
