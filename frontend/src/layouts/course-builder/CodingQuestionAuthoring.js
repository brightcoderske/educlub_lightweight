import { Suspense, lazy } from "react";
import PropTypes from "prop-types";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";
import MDTypography from "components/MDTypography";

const CodeEditor = lazy(() => import("components/CodeEditor"));

const MONOSPACE = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" };

/** What a question becomes when the author picks "Coding question". */
export function codingQuestionDefaults() {
  return {
    code: "",
    code_language: "python",
    options: [],
    correct_answer: "",
    expected_output: "",
    test_cases: [],
    ai_marking: true,
  };
}

/**
 * The code fields a saved question keeps: a coding question's starter code and
 * tests, or the code shown with any other question. A question without code
 * gets none, so it saves exactly as before.
 */
export function questionCodeForm(question = {}) {
  if (question.question_type === "coding") {
    return {
      code: question.code || "",
      code_language: "python",
      expected_output: question.expected_output || "",
      test_cases: Array.isArray(question.test_cases) ? question.test_cases : [],
    };
  }
  if (!String(question.code || "").trim()) return {};
  return {
    code: question.code,
    code_language: question.code_language === "html" ? "html" : "python",
  };
}

const editorFallback = (
  <MDTypography variant="caption" color="text" display="block" my={1}>
    Loading the code editor…
  </MDTypography>
);

/**
 * "eduClub AI marks typed answers", for short answers and coding questions:
 * on for new ones, so typed answers are marked without the teacher.
 */
export function AiMarkingToggle({ checked, onChange }) {
  return (
    <FormControlLabel
      control={
        <Checkbox checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} />
      }
      label={
        <MDTypography variant="caption" color="text">
          eduClub AI marks typed answers against your suggested answer and awards up to this
          question&apos;s full marks, so you need not review them (it can only add marks; you can still
          change them)
        </MDTypography>
      }
    />
  );
}

AiMarkingToggle.propTypes = {
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

AiMarkingToggle.defaultProps = { checked: false };

/**
 * Code shown with a question of any other type, for "what does this code do?"
 * questions answered by choosing, typing, matching or ordering. Learners see
 * it highlighted and cannot copy it.
 */
export function CodeSnippetField({ question, onChange }) {
  const shown = typeof question.code === "string";
  return (
    <MDBox display="flex" flexDirection="column" gap={1}>
      <FormControlLabel
        control={
          <Checkbox
            checked={shown}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? { code: "", code_language: "python" }
                  : { code: undefined, code_language: undefined }
              )
            }
          />
        }
        label={
          <MDTypography variant="caption" color="text">
            Show code with this question (learners can read it but not copy it)
          </MDTypography>
        }
      />
      {shown && (
        <>
          <MDInput
            select
            label="Code language"
            value={question.code_language === "html" ? "html" : "python"}
            onChange={(event) => onChange({ code_language: event.target.value })}
            SelectProps={{ native: true }}
            sx={{ maxWidth: 220 }}
          >
            <option value="python">Python</option>
            <option value="html">HTML</option>
          </MDInput>
          <Suspense fallback={editorFallback}>
            <CodeEditor
              label="Code the learner reads"
              language={question.code_language === "html" ? "html" : "python"}
              rows={6}
              value={question.code}
              onChange={(code) => onChange({ code })}
            />
          </Suspense>
        </>
      )}
    </MDBox>
  );
}

CodeSnippetField.propTypes = {
  question: PropTypes.shape({ code: PropTypes.string, code_language: PropTypes.string }).isRequired,
  onChange: PropTypes.func.isRequired,
};

/**
 * A coding question in the builder: the learner writes a Python program, which
 * is marked by what it prints for each test, or by the teacher (or eduClub AI)
 * when there are no tests.
 */
export function CodingQuestionFields({ question, onChange }) {
  const tests = Array.isArray(question.test_cases) ? question.test_cases : [];
  const setTest = (index, patch) =>
    onChange({
      test_cases: tests.map((test, at) => (at === index ? { ...test, ...patch } : test)),
    });

  return (
    <Grid container spacing={1.5}>
      <Grid item xs={12}>
        <Suspense fallback={editorFallback}>
          <CodeEditor
            label="Starter code the learner begins with (optional)"
            language="python"
            rows={6}
            value={question.code || ""}
            onChange={(code) => onChange({ code })}
          />
        </Suspense>
      </Grid>
      <Grid item xs={12}>
        <MDTypography variant="caption" color="text" display="block">
          Marked automatically by what the learner&apos;s program prints. Write each expected output
          as the console shows it, with each input() question followed by the typed answer. Leave
          both empty to mark it yourself (or with eduClub AI).
        </MDTypography>
      </Grid>
      <Grid item xs={12}>
        <MDInput
          label="Expected output (no input)"
          fullWidth
          multiline
          minRows={2}
          value={question.expected_output || ""}
          onChange={(event) => onChange({ expected_output: event.target.value })}
          inputProps={{ style: MONOSPACE }}
        />
      </Grid>
      {tests.map((test, index) => (
        // Test cases have no id of their own; their place in the list is it.
        // eslint-disable-next-line react/no-array-index-key
        <Grid item xs={12} key={index}>
          <Grid container spacing={1} alignItems="flex-start">
            <Grid item xs={12} md={5}>
              <MDInput
                label={`Test ${index + 1} input`}
                placeholder="Answers typed at input(), one per line"
                fullWidth
                multiline
                minRows={2}
                value={test.input || ""}
                onChange={(event) => setTest(index, { input: event.target.value })}
                inputProps={{ style: MONOSPACE }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <MDInput
                label={`Test ${index + 1} output`}
                fullWidth
                multiline
                minRows={2}
                value={test.expected_output || ""}
                onChange={(event) => setTest(index, { expected_output: event.target.value })}
                inputProps={{ style: MONOSPACE }}
              />
            </Grid>
            <Grid item xs={12} md={1}>
              <MDButton
                variant="text"
                color="error"
                size="small"
                aria-label={`Remove test ${index + 1}`}
                onClick={() => onChange({ test_cases: tests.filter((_, at) => at !== index) })}
              >
                <Icon>delete</Icon>
              </MDButton>
            </Grid>
          </Grid>
        </Grid>
      ))}
      <Grid item xs={12}>
        <MDButton
          variant="outlined"
          color="info"
          size="small"
          onClick={() => onChange({ test_cases: [...tests, { input: "", expected_output: "" }] })}
        >
          Add Test
        </MDButton>
      </Grid>
      <Grid item xs={12}>
        <Suspense fallback={editorFallback}>
          <CodeEditor
            label="Model answer (optional; helps eduClub AI mark code that has no tests)"
            language="python"
            rows={6}
            value={typeof question.correct_answer === "string" ? question.correct_answer : ""}
            onChange={(code) => onChange({ correct_answer: code })}
          />
        </Suspense>
      </Grid>
    </Grid>
  );
}

CodingQuestionFields.propTypes = {
  question: PropTypes.shape({
    code: PropTypes.string,
    correct_answer: PropTypes.any,
    expected_output: PropTypes.string,
    ai_marking: PropTypes.bool,
    test_cases: PropTypes.arrayOf(
      PropTypes.shape({ input: PropTypes.string, expected_output: PropTypes.string })
    ),
  }).isRequired,
  onChange: PropTypes.func.isRequired,
};

/**
 * What the marking noted about one answer, on the review page: tests passed,
 * eduClub AI's mark, whether it waits for the teacher, and refused pastes.
 * Nothing for an answer marked the usual way.
 */
export function AnswerSignals({ feedback }) {
  const signals = feedback?.paste_signals;
  const chips = [
    Number.isFinite(feedback?.tests_total) && (
      <Chip
        key="tests"
        size="small"
        label={`Tests passed ${feedback.tests_passed}/${feedback.tests_total}`}
      />
    ),
    feedback?.needs_review && (
      <Chip key="review" size="small" color="warning" label="Needs your mark" />
    ),
    feedback?.marked_by === "ai" && (
      <Chip key="ai" size="small" color="info" label="Marked by AI" />
    ),
    signals?.blocked_pastes > 0 && (
      <Chip
        key="paste"
        size="small"
        variant="outlined"
        label={`Paste tried ×${signals.blocked_pastes}`}
      />
    ),
    signals?.large_inserts > 0 && (
      <Chip
        key="insert"
        size="small"
        variant="outlined"
        label={`Large insert ×${signals.large_inserts}`}
      />
    ),
  ].filter(Boolean);
  if (!chips.length && !feedback?.ai_feedback) return null;
  return (
    <MDBox mt={0.5} display="flex" flexDirection="column" gap={0.5}>
      {chips.length > 0 && (
        <MDBox display="flex" gap={0.5} flexWrap="wrap">
          {chips}
        </MDBox>
      )}
      {feedback?.ai_feedback && (
        <MDTypography variant="caption" display="block" color="text">
          AI note: {feedback.ai_feedback}
        </MDTypography>
      )}
    </MDBox>
  );
}

AnswerSignals.propTypes = { feedback: PropTypes.object };
AnswerSignals.defaultProps = { feedback: null };

/** A learner's answer to a coding question on the review page. */
export function CodingAnswerReview({ answer, feedback }) {
  const code = typeof answer?.code === "string" ? answer.code : "";
  return (
    <MDBox mt={0.5}>
      <MDBox
        component="pre"
        p={1}
        borderRadius="md"
        sx={{
          ...MONOSPACE,
          m: 0,
          fontSize: 12,
          bgcolor: "#ffffff",
          border: "1px solid #d8dee9",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          maxHeight: 240,
          overflow: "auto",
        }}
      >
        {code || "No code submitted."}
      </MDBox>
      <AnswerSignals feedback={feedback} />
    </MDBox>
  );
}

CodingAnswerReview.propTypes = {
  answer: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  feedback: PropTypes.object,
};

CodingAnswerReview.defaultProps = { answer: undefined, feedback: null };
