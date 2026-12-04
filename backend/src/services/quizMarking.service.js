// Marks one quiz submission, for course quizzes and Quiz Studio quizzes alike.
// The rules for each answer are in quizAnswerPolicy.js; this adds the coding
// questions' paste signals and the optional eduClub AI pass.
const { answersMatch, markCodingQuestion } = require("./quizAnswerPolicy");
const { pasteSignal } = require("./codingQuestionFields");
const { aiMarkingItem, applyAiMarks, markWithAi } = require("./aiQuizMarking.service");

// `questions` carry their answers (correct_answer, and for coding questions
// their tests). Returns each question's mark, the paste signals for the
// teacher, and whether any question waits for the teacher.
async function markQuizAnswers(questions, answers = {}, pasteSignals = {}, aiContext = {}) {
  const marks = {};
  const staffNotes = {};
  const aiItems = [];

  questions.forEach((question) => {
    const answer = answers[question.id] ?? answers[question.position];
    // Coding answers, and answers about code shown with a question, refuse paste.
    const signal = pasteSignal(pasteSignals?.[question.id]);
    if (signal) staffNotes[question.id] = signal;
    let mark;
    if (question.question_type === "coding") {
      mark = markCodingQuestion(question, answer);
    } else {
      const correct = answersMatch(question.correct_answer, answer, question.question_type);
      mark = { correct, points: correct ? Number(question.points || 0) : 0 };
    }
    marks[question.id] = mark;
    const aiItem = aiMarkingItem(question, answer, mark);
    if (aiItem) aiItems.push(aiItem);
  });

  if (aiItems.length) {
    let aiMarks = null;
    try {
      aiMarks = await markWithAi(aiItems, aiContext);
    } catch (error) {
      console.error("AI quiz marking error:", error.message);
    }
    applyAiMarks(marks, aiItems, aiMarks);
  }

  let earned = 0;
  let needsReview = false;
  questions.forEach((question) => {
    const mark = marks[question.id];
    if (mark.needs_review) needsReview = true;
    earned += mark.points;
  });
  return {
    marks,
    staffNotes,
    needsReview,
    earned: Math.round(earned * 100) / 100,
  };
}

// Stored with the attempt for the review page; the learner's reply leaves it out.
function withStaffNotes(feedback, staffNotes) {
  const stored = { ...feedback };
  Object.entries(staffNotes).forEach(([questionId, pasteSignals]) => {
    stored[questionId] = { ...stored[questionId], paste_signals: pasteSignals };
  });
  return stored;
}

module.exports = { markQuizAnswers, withStaffNotes };
