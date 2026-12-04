const { assessmentScheduleJoins, assessmentScheduleColumns } = require("./assessmentSchedule");
const { query } = require("../config");
const { competitionForAssessment } = require("./competitions.service");
const { normalizeQuestionMarks } = require("./quizAttemptMarks");
const { questionCodeFields } = require("./codingQuestionFields");
const { markQuizAnswers, withStaffNotes } = require("./quizMarking.service");
const { rankByGrade } = require("./standings");
const {
  resolveAssessmentSchoolId,
  resolveAssessmentType,
  assertAssessmentManageAccess,
} = require("./assessmentOwnership");
const {
  resolveAssessmentScope,
  requireConfiguredAssessmentScope,
} = require("./assessmentTermScope");

const QUIZ_CATEGORIES = new Set(["quiz", "maths", "science", "stem"]);

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === "object") return item;
        return String(item || "").trim();
      })
      .filter((item) => (typeof item === "object" ? true : Boolean(item)));
  }
  return [];
}

function normalizeBoolean(value) {
  return value === true || value === "true" || value === "yes" || value === 1;
}

function normalizeGrade(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function gradeNumber(value) {
  const match = String(value || "").match(/\d+/);
  return match ? Number(match[0]) : null;
}

function gradeAllowed(eligibleGrades, learnerGrade) {
  const grades = normalizeList(eligibleGrades);
  if (grades.length === 0) return true;
  const learnerText = normalizeGrade(learnerGrade);
  const learnerNumber = gradeNumber(learnerGrade);
  return grades.some((grade) => {
    if (normalizeGrade(grade) === learnerText) return true;
    const currentNumber = gradeNumber(grade);
    return (
      currentNumber !== null &&
      learnerNumber !== null &&
      currentNumber === learnerNumber
    );
  });
}

function normalizeCategory(value) {
  const category = String(value || "quiz").toLowerCase();
  return QUIZ_CATEGORIES.has(category) ? category : "quiz";
}

function dateBoundary(value, endOfDay = false) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate(),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0,
    );
  }
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0,
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function computeAvailability(test, now = new Date()) {
  if (!normalizeBoolean(test.is_published)) {
    return { effective_is_published: false, effective_is_open: false };
  }
  if (test.quiz_type !== "weekly") {
    return { effective_is_published: true, effective_is_open: true };
  }
  const weekStart = dateBoundary(test.week_start_date);
  const termEnd = dateBoundary(test.term_end_date, true);
  if (!weekStart || !termEnd) {
    return { effective_is_published: true, effective_is_open: false };
  }
  return {
    effective_is_published: true,
    effective_is_open:
      normalizeBoolean(test.is_open) && now >= weekStart && now <= termEnd,
  };
}

function validateQuestionAllocation(data = {}) {
  const totalPoints = Number(data.total_points ?? 0);
  const allocated = (data.questions || []).reduce((sum, question) => {
    const points = Number(question.points ?? 1);
    if (!Number.isFinite(points) || points < 0) {
      throw new Error("Each quiz question must have valid non-negative marks.");
    }
    return sum + points;
  }, 0);
  if (!Number.isFinite(totalPoints) || totalPoints < 0) {
    throw new Error("Quiz total marks must be a valid non-negative number.");
  }
  if (allocated > totalPoints) {
    throw new Error(
      `Question marks total ${allocated}, which exceeds the quiz total of ${totalPoints}.`,
    );
  }
}

async function getLearnerForUser(userId) {
  const result = await query(
    `SELECT id, school_id, grade, stream, full_name
     FROM learners
     WHERE user_id = $1::integer
       AND is_active = true
     LIMIT 1`,
    [userId],
  );
  return result.rows[0] || null;
}

async function listTests(user, filters = {}) {
  const values = [];
  let where = "WHERE 1=1";

  const period = await resolveAssessmentScope(user, filters);
  if (!period) return [];
  values.push(period.term, period.academicYear);
  where += " AND qt.term = $1 AND qt.academic_year = $2";

  if (filters.quiz_type) {
    values.push(filters.quiz_type);
    where += ` AND qt.quiz_type = $${values.length}`;
  }
  if (filters.week_number) {
    values.push(Number(filters.week_number));
    where += ` AND qt.week_number = $${values.length}`;
  }
  if (filters.competition_id) {
    values.push(Number(filters.competition_id));
    where += ` AND qt.competition_id = $${values.length}`;
  }
  if (filters.id) {
    values.push(Number(filters.id));
    where += ` AND qt.id = $${values.length}`;
  }

  let learner = null;
  if (user.role === "learner") {
    learner = await getLearnerForUser(user.userId);
    if (!learner) return [];
    values.push(learner.school_id);
    where += ` AND (qt.school_id IS NULL OR qt.school_id = $${values.length})`;
  } else if (user.role === "school_admin" || user.role === "teacher") {
    values.push(user.schoolId);
    where += ` AND (qt.school_id IS NULL OR qt.school_id = $${values.length})`;
  }

  const result = await query(
    `SELECT qt.*,
            ${assessmentScheduleColumns},
            (SELECT COUNT(*) FROM quiz_test_questions detail WHERE detail.quiz_test_id = qt.id) AS question_count
     FROM quiz_tests qt
     ${assessmentScheduleJoins("qt")}
     ${where}
     ORDER BY qt.academic_year DESC NULLS LAST, qt.week_number DESC NULLS LAST, qt.created_at DESC`,
    values,
  );

  let rows = result.rows.map((row) => ({
    ...row,
    ...computeAvailability(row),
  }));
  if (user.role === "learner") {
    rows = rows.filter(
      (row) =>
        row.effective_is_published &&
        row.effective_is_open &&
        gradeAllowed(row.eligible_grades, learner?.grade),
    );
  }
  return rows;
}

const AI_MARKABLE_TYPES = new Set(["short_answer", "coding"]);

// What a question keeps in its details column: its code (a coding question's
// starter code and tests, or code shown with any other question) and whether
// eduClub AI may mark it. A question with none of these keeps nothing.
function storedDetails(question = {}) {
  const details = {};
  if (question.ai_marking === true && AI_MARKABLE_TYPES.has(question.question_type)) {
    details.ai_marking = true;
  }
  // test_inputs and auto_marked come from the tests each time it is read.
  const { test_inputs: _inputs, auto_marked: _auto, ...code } = questionCodeFields(question, true);
  return { ...details, ...code };
}

// A stored question as the rest of the app sees it, with its details spread
// out. Without the answer, a learner gets the code and test inputs but never
// the expected outputs.
function withQuestionDetails(row, includeAnswer) {
  const { details, ...question } = row;
  const stored = details && typeof details === "object" && !Array.isArray(details) ? details : {};
  if (stored.ai_marking === true) question.ai_marking = true;
  Object.assign(
    question,
    questionCodeFields({ ...stored, question_type: question.question_type }, includeAnswer),
  );
  return question;
}

function questionValues(question, position) {
  return [
    position,
    question.question_type || "single_choice",
    question.prompt || "",
    question.image_url || "",
    JSON.stringify(normalizeList(question.options)),
    JSON.stringify(question.correct_answer ?? ""),
    Number(question.points ?? 1),
    JSON.stringify(storedDetails(question)),
  ];
}

// Editing a quiz edits its questions where they are: a question that is
// already in this quiz keeps its id, so learners' earlier answers and marks,
// which are kept by question id, still belong to it. Only questions the author
// added are inserted and only those removed are deleted.
async function saveQuestions(testId, questions = []) {
  const existing = await query(
    "SELECT id FROM quiz_test_questions WHERE quiz_test_id = $1::integer",
    [testId],
  );
  const existingIds = new Set(existing.rows.map((row) => String(row.id)));
  const keptIds = new Set(
    questions.map((question) => String(question.id ?? "")).filter((id) => existingIds.has(id)),
  );
  for (const id of existingIds) {
    if (!keptIds.has(id)) {
      // eslint-disable-next-line no-await-in-loop -- a handful of questions
      await query("DELETE FROM quiz_test_questions WHERE id = $1::integer", [Number(id)]);
    }
  }
  // Positions are unique within a quiz, so kept questions step out of the way
  // before they take their new places.
  if (keptIds.size) {
    await query(
      "UPDATE quiz_test_questions SET position = -id WHERE quiz_test_id = $1::integer",
      [testId],
    );
  }
  for (const [index, question] of questions.entries()) {
    const position = Number(question.position || index + 1);
    const values = questionValues(question, position);
    if (keptIds.has(String(question.id ?? ""))) {
      // eslint-disable-next-line no-await-in-loop -- questions keep their order
      await query(
        `UPDATE quiz_test_questions
         SET position = $2::integer, question_type = $3::varchar, prompt = $4::text,
             image_url = $5::text, options = $6::jsonb, correct_answer = $7::jsonb,
             points = $8::numeric, details = $9::jsonb, updated_at = NOW()
         WHERE id = $1::integer`,
        [Number(question.id), ...values],
      );
    } else {
      // eslint-disable-next-line no-await-in-loop -- questions keep their order
      await query(
        `INSERT INTO quiz_test_questions (
           quiz_test_id, position, question_type, prompt, image_url, options, correct_answer, points,
           details
         )
         VALUES (
           $1::integer, $2::integer, $3::varchar, $4::text, $5::text,
           $6::jsonb, $7::jsonb, $8::numeric, $9::jsonb
         )`,
        [testId, ...values],
      );
    }
  }
}

// The caller's own role decides what comes back. This used to look the quiz up
// as a system administrator for every non-learner, which handed a school admin
// any other school's quiz - answer key included - from /tests/:id.
async function getTest(testId, user, filters = {}) {
  const tests = await listTests(user, { ...filters, id: testId });
  const base = tests.find((test) => Number(test.id) === Number(testId));
  if (!base) return null;

  const questions = await query(
    `SELECT *
     FROM quiz_test_questions
     WHERE quiz_test_id = $1::integer
     ORDER BY position`,
    [testId],
  );
  const includeAnswers = user.role !== "learner";
  return {
    ...base,
    ...computeAvailability(base),
    questions: questions.rows.map((question) => ({
      ...withQuestionDetails(question, includeAnswers),
      options: Array.isArray(question.options) ? question.options : [],
      correct_answer: includeAnswers ? question.correct_answer : undefined,
      points: Number(question.points || 0),
    })),
  };
}

async function getTestRow(testId) {
  const result = await query(
    "SELECT * FROM quiz_tests WHERE id = $1::integer",
    [testId],
  );
  return result.rows[0] || null;
}

async function createTest(user, data) {
  validateQuestionAllocation(data);
  const period = await requireConfiguredAssessmentScope(data);
  const quizType = resolveAssessmentType(
    user,
    data.quiz_type,
    await competitionForAssessment(data.quiz_type, data.competition_id),
  );
  const schoolId = resolveAssessmentSchoolId(user);
  const result = await query(
    `INSERT INTO quiz_tests (
       name, description, term, academic_year, week_number, quiz_type, competition_id,
       school_id, quiz_category, eligible_grades, eligible_streams, pass_score,
       max_attempts, duration_seconds, total_points, is_published, is_open, created_by_user_id
     )
     VALUES (
       $1::varchar, $2::text, NULLIF($3::text, ''), NULLIF($4::text, '')::integer,
       NULLIF($5::text, '')::integer, $6::varchar, NULLIF($7::text, '')::integer,
       NULLIF($8::text, '')::integer, $9::varchar, $10::jsonb, $11::jsonb,
       $12::numeric, $13::integer, $14::integer, $15::numeric, $16::boolean, $17::boolean,
       NULLIF($18::text, '')::integer
     )
     RETURNING *`,
    [
      data.name,
      data.description || "",
      period.term,
      period.academicYear,
      data.week_number || "",
      quizType,
      quizType === "competition" ? data.competition_id || "" : "",
      schoolId === null ? "" : String(schoolId),
      normalizeCategory(data.quiz_category),
      JSON.stringify(normalizeList(data.eligible_grades)),
      JSON.stringify(normalizeList(data.eligible_streams)),
      Number(data.pass_score || 50),
      Number(data.max_attempts || 1),
      Number(data.duration_seconds || 600),
      Number(data.total_points ?? 0),
      Boolean(data.is_published),
      Boolean(data.is_open),
      user.userId ? String(user.userId) : "",
    ],
  );
  await saveQuestions(result.rows[0].id, data.questions || []);
  return getTest(result.rows[0].id, user, {
    term: period.term,
    academic_year: period.academicYear,
  });
}

async function updateTest(user, testId, data) {
  const existing = await getTestRow(testId);
  if (!existing) return null;
  assertAssessmentManageAccess(user, existing, "quiz");

  validateQuestionAllocation(data);
  const period = await requireConfiguredAssessmentScope(data);
  const quizType = resolveAssessmentType(
    user,
    data.quiz_type,
    await competitionForAssessment(data.quiz_type, data.competition_id),
  );
  const schoolId = resolveAssessmentSchoolId(user);
  const result = await query(
    `UPDATE quiz_tests
     SET name = $1::varchar,
         description = $2::text,
         term = NULLIF($3::text, ''),
         academic_year = NULLIF($4::text, '')::integer,
         week_number = NULLIF($5::text, '')::integer,
         quiz_type = $6::varchar,
         competition_id = NULLIF($7::text, '')::integer,
         school_id = NULLIF($8::text, '')::integer,
         quiz_category = $9::varchar,
         eligible_grades = $10::jsonb,
         eligible_streams = $11::jsonb,
         pass_score = $12::numeric,
         max_attempts = $13::integer,
         duration_seconds = $14::integer,
         total_points = $15::numeric,
         is_published = $16::boolean,
         is_open = $17::boolean,
         updated_at = NOW()
     WHERE id = $18::integer
     RETURNING *`,
    [
      data.name,
      data.description || "",
      period.term,
      period.academicYear,
      data.week_number || "",
      quizType,
      quizType === "competition" ? data.competition_id || "" : "",
      schoolId === null ? "" : String(schoolId),
      normalizeCategory(data.quiz_category),
      JSON.stringify(normalizeList(data.eligible_grades)),
      JSON.stringify(normalizeList(data.eligible_streams)),
      Number(data.pass_score || 50),
      Number(data.max_attempts || 1),
      Number(data.duration_seconds || 600),
      Number(data.total_points ?? 0),
      Boolean(data.is_published),
      Boolean(data.is_open),
      testId,
    ],
  );
  if (!result.rows[0]) return null;
  await saveQuestions(testId, data.questions || []);
  return getTest(testId, user, {
    term: period.term,
    academic_year: period.academicYear,
  });
}

async function duplicateTest(user, testId) {
  const existing = await getTestRow(testId);
  if (!existing) return null;
  assertAssessmentManageAccess(user, existing, "quiz");

  const source = await getTest(testId, user, {
    term: existing.term,
    academic_year: existing.academic_year,
  });
  if (!source) return null;
  return createTest(user, {
    ...source,
    name: `${source.name} Copy`,
    is_published: false,
    is_open: false,
    questions: source.questions,
  });
}

async function deleteTest(user, testId) {
  const existing = await getTestRow(testId);
  if (!existing) return null;
  assertAssessmentManageAccess(user, existing, "quiz");

  const result = await query(
    "DELETE FROM quiz_tests WHERE id = $1::integer RETURNING *",
    [testId],
  );
  return result.rows[0] || null;
}

async function submitAttempt(user, testId, data = {}) {
  const learner = await getLearnerForUser(user.userId);
  if (!learner) throw new Error("Learner profile not found.");
  const test = await getTest(testId, user);
  if (!test) throw new Error("Quiz is not available.");

  const attemptCount = await query(
    `SELECT COUNT(*)::integer AS count
     FROM quiz_test_attempts
     WHERE quiz_test_id = $1::integer
       AND learner_id = $2::integer`,
    [testId, learner.id],
  );
  const nextAttempt = Number(attemptCount.rows[0]?.count || 0) + 1;
  if (nextAttempt > Number(test.max_attempts || 1)) {
    throw new Error("Maximum quiz attempts reached.");
  }

  const fullQuestions = await query(
    `SELECT *
     FROM quiz_test_questions
     WHERE quiz_test_id = $1::integer
     ORDER BY position`,
    [testId],
  );
  const answers = data.answers || {};
  const questions = fullQuestions.rows.map((question) => withQuestionDetails(question, true));
  const total = questions.reduce((sum, question) => sum + Number(question.points || 0), 0);
  const { marks, staffNotes, needsReview, earned } = await markQuizAnswers(
    questions,
    answers,
    data.paste_signals,
    { user },
  );
  const feedback = {};
  questions.forEach((question) => {
    feedback[question.id] = {
      ...marks[question.id],
      max_points: Number(question.points || 0),
    };
  });
  const score = total ? Math.round((earned / total) * 100) : 0;

  const attempt = await query(
    `INSERT INTO quiz_test_attempts (
       quiz_test_id, learner_id, attempt_number, answers, score,
       earned_points, total_points, feedback, duration_seconds
     )
     VALUES (
       $1::integer, $2::integer, $3::integer, $4::jsonb, $5::numeric,
       $6::numeric, $7::numeric, $8::jsonb, NULLIF($9::text, '')::integer
     )
     RETURNING *`,
    [
      testId,
      learner.id,
      nextAttempt,
      JSON.stringify(answers),
      score,
      earned,
      total,
      JSON.stringify(withStaffNotes(feedback, staffNotes)),
      data.duration_seconds || "",
    ],
  );

  if (
    test.quiz_type === "weekly" &&
    test.term &&
    test.academic_year &&
    test.week_number
  ) {
    const weeklyMark = await query(
      `INSERT INTO weekly_marks (learner_id, week_number, term, academic_year, quiz_score)
       VALUES ($1::integer, $2::integer, $3::varchar, $4::integer, $5::integer)
       ON CONFLICT (learner_id, week_number, term, academic_year)
       DO UPDATE SET quiz_score = GREATEST(COALESCE(weekly_marks.quiz_score, 0), EXCLUDED.quiz_score),
                     updated_at = NOW()
       RETURNING *`,
      [learner.id, test.week_number, test.term, test.academic_year, score],
    );
    attempt.rows[0].weekly_mark = weeklyMark.rows[0] || null;
  }

  if (test.quiz_type === "competition" && test.competition_id) {
    await syncCompetitionQuizResult(test, learner.id, learner.grade);
  }

  return {
    attempt: attempt.rows[0],
    score,
    earned_points: earned,
    total_points: total,
    feedback,
    needs_review: needsReview,
  };
}

// A learner's competition result from their quizzes in it: for each of the
// competition's published quizzes, their best attempt (0 if not taken yet),
// averaged. Written over whatever was there, so a teacher's re-mark, up or
// down, moves their place too. Every attempt stays on record.
async function syncCompetitionQuizResult(test, learnerId, learnerGrade) {
  const best = await query(
    `SELECT qt.id, MAX(qta.score) AS best_score
     FROM quiz_tests qt
     LEFT JOIN quiz_test_attempts qta
       ON qta.quiz_test_id = qt.id AND qta.learner_id = $2::integer
     WHERE qt.competition_id = $1::integer
       AND qt.quiz_type = 'competition'
       AND (qt.is_published = true OR qt.id = $3::integer)
     GROUP BY qt.id`,
    [test.competition_id, learnerId, test.id],
  );
  const scores = best.rows.map((row) => Number(row.best_score || 0));
  const quizScore = scores.length
    ? Math.round((scores.reduce((sum, value) => sum + value, 0) / scores.length) * 100) / 100
    : 0;
  await query(
    `INSERT INTO competition_results (
       competition_id, learner_id, result_stage, learner_grade, competition_type,
       quiz_score, total_score, source, last_synced_at
     )
     VALUES ($1::integer, $2::integer, 'final', $3::varchar, $4::varchar, $5::numeric, $5::numeric, 'educlub_quiz', NOW())
     ON CONFLICT (competition_id, learner_id, result_stage)
     DO UPDATE SET quiz_score = EXCLUDED.quiz_score,
                   total_score = EXCLUDED.total_score,
                   learner_grade = EXCLUDED.learner_grade,
                   source = 'educlub_quiz',
                   last_synced_at = NOW()`,
    [test.competition_id, learnerId, learnerGrade || "", test.quiz_category || "quiz", quizScore],
  );
}

// An attempt made before a quiz was edited the old way (every question
// deleted and added again under a new id) keeps its answers and marks under
// the old ids. When none of its marks match the quiz's questions and there are
// as many as there are questions, they are matched in order.
function alignAttemptToQuestions(attempt, questions) {
  const feedback =
    attempt.feedback && typeof attempt.feedback === "object" ? attempt.feedback : {};
  const ids = [...questions]
    .sort((first, second) => Number(first.position) - Number(second.position))
    .map((question) => String(question.id));
  if (!ids.length || ids.some((id) => id in feedback)) return attempt;
  const oldIds = Object.keys(feedback)
    .filter((key) => /^\d+$/.test(key))
    .sort((first, second) => Number(first) - Number(second));
  if (oldIds.length !== ids.length) return attempt;
  const answers = attempt.answers && typeof attempt.answers === "object" ? attempt.answers : {};
  const alignedFeedback = {};
  const alignedAnswers = {};
  oldIds.forEach((oldId, index) => {
    alignedFeedback[ids[index]] = feedback[oldId];
    if (oldId in answers) alignedAnswers[ids[index]] = answers[oldId];
  });
  return { ...attempt, feedback: alignedFeedback, answers: alignedAnswers };
}

async function getReport(user, filters = {}) {
  const period = await resolveAssessmentScope(user, filters);
  if (!period) return [];
  const values = [period.term, period.academicYear];
  let where = "WHERE qt.quiz_type = 'weekly' AND qt.term = $1 AND qt.academic_year = $2";
  if (filters.week_number) {
    values.push(Number(filters.week_number));
    where += ` AND qt.week_number = $${values.length}`;
  }
  if (user.role === "school_admin" || user.role === "teacher") {
    values.push(user.schoolId);
    where += ` AND l.school_id = $${values.length}`;
  }
  const result = await query(
    `SELECT l.id AS learner_id, l.full_name, l.grade, l.stream, s.name AS school_name,
            qt.id AS test_id, qt.name AS test_name, qt.week_number, qt.pass_score,
            MAX(qta.score) AS final_score,
            MAX(wm.quiz_score) AS cached_quiz_score
     FROM quiz_tests qt
     JOIN learners l ON (qt.school_id IS NULL OR qt.school_id = l.school_id)
     JOIN schools s ON s.id = l.school_id
     LEFT JOIN quiz_test_attempts qta ON qta.quiz_test_id = qt.id AND qta.learner_id = l.id
     LEFT JOIN weekly_marks wm
       ON wm.learner_id = l.id
      AND wm.term = qt.term
      AND wm.academic_year = qt.academic_year
      AND wm.week_number = qt.week_number
     ${where}
     GROUP BY l.id, l.full_name, l.grade, l.stream, s.name, qt.id, qt.name, qt.week_number, qt.pass_score
     ORDER BY qt.week_number, l.grade, l.stream, l.full_name`,
    values,
  );
  return result.rows.map((row) => ({
    ...row,
    final_score:
      row.final_score === null || row.final_score === undefined
        ? row.cached_quiz_score === null || row.cached_quiz_score === undefined
          ? null
          : Number(row.cached_quiz_score)
        : Number(row.final_score),
  }));
}

async function getAttemptReview(user, testId, filters = {}) {
  const period = await resolveAssessmentScope(user, filters);
  if (!period) return null;
  const values = [Number(testId), period.term, period.academicYear];
  let testScope = "";
  let learnerScope = "";

  if (user.role === "school_admin" || user.role === "teacher") {
    values.push(Number(user.schoolId));
    testScope = ` AND (qt.school_id IS NULL OR qt.school_id = $${values.length}::integer)`;
    learnerScope = ` AND l.school_id = $${values.length}::integer`;
  }

  const testResult = await query(
    `SELECT qt.*
     FROM quiz_tests qt
     WHERE qt.id = $1::integer
       AND qt.term = $2::varchar
       AND qt.academic_year = $3::integer
       ${testScope}
     LIMIT 1`,
    values,
  );
  const test = testResult.rows[0];
  if (!test) return null;

  const questions = await query(
    `SELECT id, position, question_type, prompt, image_url, options, correct_answer, points,
            details
     FROM quiz_test_questions
     WHERE quiz_test_id = $1::integer
     ORDER BY position`,
    [testId],
  );
  const attempts = await query(
    `SELECT qta.id,
            qta.learner_id,
            qta.attempt_number,
            qta.answers,
            qta.score,
            qta.earned_points,
            qta.total_points,
            qta.feedback,
            qta.duration_seconds,
            qta.submitted_at,
            l.full_name,
            l.grade,
            l.stream
     FROM quiz_test_attempts qta
     JOIN learners l ON l.id = qta.learner_id
     WHERE qta.quiz_test_id = $1::integer
       ${learnerScope}
     ORDER BY l.full_name, qta.attempt_number DESC`,
    values,
  );

  // Each learner's best attempt is the one that counts, and their place is
  // among everyone in their grade who took this quiz, in any school.
  const best = await query(
    `SELECT qta.learner_id, l.grade, MAX(qta.score) AS score
     FROM quiz_test_attempts qta
     JOIN learners l ON l.id = qta.learner_id
     WHERE qta.quiz_test_id = $1::integer
     GROUP BY qta.learner_id, l.grade`,
    [testId],
  );
  const places = rankByGrade(best.rows);
  const scopedLearners = new Set(attempts.rows.map((attempt) => String(attempt.learner_id)));
  const standings = best.rows
    .filter((row) => scopedLearners.has(String(row.learner_id)))
    .map((row) => ({
      learner_id: row.learner_id,
      best_score: Number(row.score || 0),
      position: places.get(String(row.learner_id))?.position ?? null,
      participants: places.get(String(row.learner_id))?.participants ?? null,
    }));

  return {
    test: {
      ...test,
      questions: questions.rows.map((question) => ({
        ...withQuestionDetails(question, true),
        points: Number(question.points || 0),
      })),
    },
    attempts: attempts.rows.map((attempt) => ({
      ...alignAttemptToQuestions(attempt, questions.rows),
      score: Number(attempt.score || 0),
      earned_points: Number(attempt.earned_points || 0),
      total_points: Number(attempt.total_points || 0),
    })),
    standings,
  };
}

async function updateAttemptMarks(user, attemptId, data = {}, filters = {}) {
  const period = await resolveAssessmentScope(user, filters);
  if (!period) return null;
  const values = [Number(attemptId), period.term, period.academicYear];
  let scope = "";
  if (user.role === "school_admin" || user.role === "teacher") {
    values.push(Number(user.schoolId));
    scope = ` AND l.school_id = $${values.length}::integer
              AND (qt.school_id IS NULL OR qt.school_id = $${values.length}::integer)`;
  }

  const result = await query(
    `SELECT qta.*, l.school_id, l.grade AS learner_grade, qt.quiz_type, qt.term,
            qt.academic_year, qt.week_number, qt.competition_id, qt.quiz_category
     FROM quiz_test_attempts qta
     JOIN learners l ON l.id = qta.learner_id
     JOIN quiz_tests qt ON qt.id = qta.quiz_test_id
     WHERE qta.id = $1::integer
       AND qt.term = $2::varchar
       AND qt.academic_year = $3::integer
       ${scope}
     LIMIT 1`,
    values,
  );
  const existing = result.rows[0];
  if (!existing) return null;

  const questions = await query(
    `SELECT id, position, points
     FROM quiz_test_questions
     WHERE quiz_test_id = $1::integer
     ORDER BY position`,
    [existing.quiz_test_id],
  );
  const marks = normalizeQuestionMarks(questions.rows, data.question_marks || {});
  // The teacher's mark replaces the automatic one; what the learner's code
  // passed and any paste attempts stay on the review page.
  const earlier = alignAttemptToQuestions(existing, questions.rows).feedback || {};
  Object.keys(marks.feedback).forEach((questionId) => {
    const before = earlier[questionId] || {};
    ["tests_passed", "tests_total", "paste_signals"].forEach((key) => {
      if (before[key] !== undefined) marks.feedback[questionId][key] = before[key];
    });
  });
  const updated = await query(
    `UPDATE quiz_test_attempts
     SET earned_points = $2::numeric,
         total_points = $3::numeric,
         score = $4::numeric,
         feedback = $5::jsonb
     WHERE id = $1::integer
     RETURNING *`,
    [
      attemptId,
      marks.earnedPoints,
      marks.totalPoints,
      marks.score,
      JSON.stringify(marks.feedback),
    ],
  );

  if (
    existing.quiz_type === "weekly" &&
    existing.term &&
    existing.academic_year &&
    existing.week_number
  ) {
    const best = await query(
      `SELECT MAX(qta.score)::numeric AS score
       FROM quiz_test_attempts qta
       JOIN quiz_tests qt ON qt.id = qta.quiz_test_id
       WHERE qta.learner_id = $1::integer
         AND qt.quiz_type = 'weekly'
         AND qt.term = $2::varchar
         AND qt.academic_year = $3::integer
         AND qt.week_number = $4::integer`,
      [
        existing.learner_id,
        existing.term,
        existing.academic_year,
        existing.week_number,
      ],
    );
    await query(
      `INSERT INTO weekly_marks (
         learner_id, week_number, term, academic_year, quiz_score
       )
       VALUES ($1::integer, $2::integer, $3::varchar, $4::integer, $5::numeric)
       ON CONFLICT (learner_id, week_number, term, academic_year)
       DO UPDATE SET quiz_score = EXCLUDED.quiz_score, updated_at = NOW()`,
      [
        existing.learner_id,
        existing.week_number,
        existing.term,
        existing.academic_year,
        Number(best.rows[0]?.score || 0),
      ],
    );
  }

  if (existing.quiz_type === "competition" && existing.competition_id) {
    await syncCompetitionQuizResult(
      { id: existing.quiz_test_id, competition_id: existing.competition_id, quiz_category: existing.quiz_category },
      existing.learner_id,
      existing.learner_grade,
    );
  }

  return {
    ...updated.rows[0],
    score: marks.score,
    earned_points: marks.earnedPoints,
    total_points: marks.totalPoints,
    feedback: marks.feedback,
  };
}

module.exports = {
  listTests,
  getTest,
  createTest,
  updateTest,
  duplicateTest,
  deleteTest,
  submitAttempt,
  getReport,
  getAttemptReview,
  updateAttemptMarks,
  alignAttemptToQuestions,
  saveQuestions,
  storedDetails,
  withQuestionDetails,
};
