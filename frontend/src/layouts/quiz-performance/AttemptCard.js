import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import Chip from "@mui/material/Chip";
import Collapse from "@mui/material/Collapse";
import Icon from "@mui/material/Icon";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";
import MDTypography from "components/MDTypography";
import { AnswerSignals, CodingAnswerReview } from "layouts/course-builder/CodingQuestionAuthoring";
import { formatReviewAnswer } from "layouts/weekly-learning/weeklyLearningUtils";

function savedMarks(attempt, questions) {
  return Object.fromEntries(
    questions.map((question) => [
      question.id,
      Number(
        attempt.feedback?.[question.id]?.points ??
          attempt.feedback?.[String(question.id)]?.points ??
          0
      ),
    ])
  );
}

function markStatus(points, maxPoints) {
  if (points >= maxPoints && maxPoints > 0)
    return { label: "Right", color: "success", tint: "#ecfdf5" };
  if (points > 0) return { label: "Partly right", color: "warning", tint: "#fff7ed" };
  return { label: "Wrong", color: "error", tint: "#fef2f2" };
}

function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  const minutes = Math.floor(value / 60);
  return minutes ? `${minutes} min ${value % 60}s` : `${value}s`;
}

/**
 * One attempt of one learner: its score and when it was made, and, opened,
 * every question with the learner's answer and a mark the teacher can change.
 * Every attempt is kept; the best one is the learner's recorded score.
 */
function AttemptCard({ attempt, questions, counts, passScore, palette, defaultOpen, onSave }) {
  const [open, setOpen] = useState(defaultOpen);
  const [marks, setMarks] = useState(() => savedMarks(attempt, questions));
  const [saving, setSaving] = useState(false);

  useEffect(() => setMarks(savedMarks(attempt, questions)), [attempt, questions]);

  const total = questions.reduce((sum, question) => sum + Number(marks[question.id] || 0), 0);
  const maxTotal = Number(attempt.total_points || 0);
  const percent = maxTotal ? Math.round((total / maxTotal) * 100) : 0;
  const changed = questions.some(
    (question) => Number(marks[question.id] || 0) !== savedMarks(attempt, questions)[question.id]
  );

  const save = async () => {
    setSaving(true);
    try {
      await onSave(attempt, marks);
    } finally {
      setSaving(false);
    }
  };

  return (
    <MDBox
      sx={{
        border: `1px solid ${counts ? palette.accent : palette.border}`,
        borderRadius: "14px",
        bgcolor: palette.surface,
        overflow: "hidden",
      }}
    >
      <MDBox
        component="button"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        px={2}
        py={1.5}
        sx={{
          width: "100%",
          border: 0,
          cursor: "pointer",
          textAlign: "left",
          bgcolor: counts ? palette.accentSoft : palette.surface,
          color: palette.text,
          font: "inherit",
        }}
      >
        <MDBox display="flex" alignItems="center" gap={1.25} flexWrap="wrap">
          <MDTypography variant="button" fontWeight="bold" sx={{ color: palette.text }}>
            Attempt {attempt.attempt_number}
          </MDTypography>
          {counts && <Chip size="small" color="primary" label="Counts: best attempt" />}
          <MDTypography variant="caption" sx={{ color: palette.textMuted }}>
            {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : ""}
            {formatDuration(attempt.duration_seconds)
              ? ` · ${formatDuration(attempt.duration_seconds)}`
              : ""}
          </MDTypography>
        </MDBox>
        <MDBox display="flex" alignItems="center" gap={1}>
          <Chip
            size="small"
            color={percent >= Number(passScore || 0) ? "success" : "warning"}
            label={`${Number(attempt.score || 0)}% · ${Number(
              attempt.earned_points || 0
            )}/${maxTotal}`}
          />
          <Icon sx={{ color: palette.textMuted }}>{open ? "expand_less" : "expand_more"}</Icon>
        </MDBox>
      </MDBox>
      <Collapse in={open} unmountOnExit>
        <MDBox p={2} display="flex" flexDirection="column" gap={1.25}>
          {questions.map((question, index) => {
            const maxPoints = Number(question.points || 0);
            const points = Number(marks[question.id] || 0);
            const status = markStatus(points, maxPoints);
            const answer = attempt.answers?.[question.id] ?? attempt.answers?.[String(question.id)];
            const feedback =
              attempt.feedback?.[question.id] ?? attempt.feedback?.[String(question.id)];
            return (
              <MDBox
                key={question.id}
                p={1.5}
                sx={{
                  borderRadius: "10px",
                  bgcolor: status.tint,
                  border: "1px solid rgba(0,0,0,0.06)",
                }}
              >
                <MDTypography variant="caption" fontWeight="bold" display="block" color="dark">
                  {index + 1}. {question.prompt}
                </MDTypography>
                {question.question_type === "coding" ? (
                  <CodingAnswerReview answer={answer} feedback={feedback} />
                ) : (
                  <>
                    <MDTypography variant="caption" display="block" color="text">
                      Answer: {formatReviewAnswer(answer)}
                    </MDTypography>
                    <MDTypography variant="caption" display="block" color="text">
                      Accepted: {formatReviewAnswer(question.correct_answer)}
                    </MDTypography>
                    <AnswerSignals feedback={feedback} />
                  </>
                )}
                <MDBox display="flex" alignItems="center" gap={1} mt={1}>
                  <MDInput
                    type="number"
                    size="small"
                    label={`Mark / ${maxPoints}`}
                    value={marks[question.id] ?? 0}
                    inputProps={{ min: 0, max: maxPoints, step: "any" }}
                    onFocus={(event) => event.target.select()}
                    onChange={(event) =>
                      setMarks((current) => ({ ...current, [question.id]: event.target.value }))
                    }
                    sx={{ width: 120, bgcolor: "#ffffff", borderRadius: "8px" }}
                  />
                  <Chip size="small" color={status.color} label={status.label} />
                </MDBox>
              </MDBox>
            );
          })}
          <MDBox
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            gap={1}
            flexWrap="wrap"
          >
            <MDTypography variant="button" sx={{ color: palette.text }}>
              Reviewed total: {total} / {maxTotal} ({percent}%)
            </MDTypography>
            <MDButton
              variant="gradient"
              color="info"
              size="small"
              disabled={!changed || saving}
              onClick={save}
            >
              {saving ? "Saving…" : "Save marks"}
            </MDButton>
          </MDBox>
        </MDBox>
      </Collapse>
    </MDBox>
  );
}

AttemptCard.propTypes = {
  attempt: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    attempt_number: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    submitted_at: PropTypes.string,
    duration_seconds: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    score: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    earned_points: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    total_points: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    answers: PropTypes.object,
    feedback: PropTypes.object,
  }).isRequired,
  questions: PropTypes.arrayOf(PropTypes.object).isRequired,
  counts: PropTypes.bool.isRequired,
  passScore: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  palette: PropTypes.object.isRequired,
  defaultOpen: PropTypes.bool,
  onSave: PropTypes.func.isRequired,
};

AttemptCard.defaultProps = { passScore: 0, defaultOpen: false };

export default AttemptCard;
