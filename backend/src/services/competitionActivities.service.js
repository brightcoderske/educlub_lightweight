// Everything set up inside one competition, for its page: its quizzes and
// typing tests in every term, with how many learners have taken each. School
// staff see their school's learners only, and only competitions open to them.
const { query } = require("../config");
const { isSchoolStaff, positiveId } = require("./assessmentOwnership");

function notFound() {
  const error = new Error("Competition not found.");
  error.status = 404;
  return error;
}

async function listCompetitionActivities(user = {}, competitionId) {
  const id = positiveId(competitionId);
  const staff = isSchoolStaff(user);
  if (user.role !== "system_admin" && !staff) {
    const error = new Error("You cannot manage competitions.");
    error.status = 403;
    throw error;
  }
  const schoolId = staff ? positiveId(user.schoolId) : null;
  if (!id || (staff && !schoolId)) throw notFound();

  const competition = (
    await query("SELECT id, school_id FROM competitions WHERE id = $1", [id])
  ).rows[0];
  const owner = positiveId(competition?.school_id);
  if (!competition || (staff && owner !== null && owner !== schoolId)) throw notFound();

  // $2 is the school for staff: their school's activities and learners only.
  const values = staff ? [id, schoolId] : [id];
  const ownActivities = (alias) =>
    staff ? `AND (${alias}.school_id IS NULL OR ${alias}.school_id = $2)` : "";
  const ownLearners = staff ? "AND l.school_id = $2" : "";

  const [quizzes, typing] = await Promise.all([
    query(
      `SELECT qt.id, qt.name, qt.description, qt.quiz_category, qt.term, qt.academic_year,
              qt.is_published, qt.duration_seconds, qt.max_attempts, qt.total_points,
              qt.pass_score, qt.school_id, qt.created_at,
              (SELECT COUNT(*) FROM quiz_test_questions q WHERE q.quiz_test_id = qt.id) AS question_count,
              (SELECT COUNT(*) FROM quiz_test_attempts a JOIN learners l ON l.id = a.learner_id
               WHERE a.quiz_test_id = qt.id ${ownLearners}) AS attempt_count,
              (SELECT COUNT(DISTINCT a.learner_id) FROM quiz_test_attempts a JOIN learners l ON l.id = a.learner_id
               WHERE a.quiz_test_id = qt.id ${ownLearners}) AS learner_count
       FROM quiz_tests qt
       WHERE qt.competition_id = $1 ${ownActivities("qt")}
       ORDER BY qt.created_at, qt.id`,
      values
    ),
    query(
      `SELECT tt.id, tt.name, tt.description, tt.term, tt.academic_year, tt.is_published,
              tt.duration_seconds, tt.max_attempts, tt.school_id, tt.created_at,
              (SELECT COUNT(*) FROM typing_lessons tl WHERE tl.typing_test_id = tt.id) AS lesson_count,
              (SELECT COUNT(*) FROM typing_attempts a JOIN learners l ON l.id = a.learner_id
               WHERE a.typing_test_id = tt.id ${ownLearners}) AS attempt_count,
              (SELECT COUNT(DISTINCT a.learner_id) FROM typing_attempts a JOIN learners l ON l.id = a.learner_id
               WHERE a.typing_test_id = tt.id ${ownLearners}) AS learner_count
       FROM typing_tests tt
       WHERE tt.competition_id = $1 ${ownActivities("tt")}
       ORDER BY tt.created_at, tt.id`,
      values
    ),
  ]);
  const counted = (row) => ({
    ...row,
    attempt_count: Number(row.attempt_count || 0),
    learner_count: Number(row.learner_count || 0),
  });
  return {
    quizzes: quizzes.rows.map((row) => ({ ...counted(row), question_count: Number(row.question_count || 0) })),
    typing_tests: typing.rows.map((row) => ({ ...counted(row), lesson_count: Number(row.lesson_count || 0) })),
  };
}

module.exports = { listCompetitionActivities };
