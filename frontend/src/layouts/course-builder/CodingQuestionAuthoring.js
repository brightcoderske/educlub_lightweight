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
    coding_mode: "read",
    answer_format: "choice",
    code_language: "python",
    code: "",
    options: ["Option 1", "Option 2"],
    correct_answer: "",
    ai_marking: true,
  };
}

/** The coding fields a saved question keeps; other question types get none. */
export function codingQuestionForm(question = {}) {
  if (question.question_type !== "coding") return {};
  const write = question.coding_mode === "write";
  return {
    coding_mode: write ? "write" : "read",
    answer_format: write ? "" : question.answer_format || "choice",
    code_language: write ? "python" : question.code_language || "python",
    code: question.code || "",
    ...(write
      ? {
          expected_output: question.expected_output || "",
          test_cases: Array.isArray(question.test_cases) ? question.test_cases : [],
        }
      : {}),
  };
}

const editorFallback = (
  <MDTypography variant="caption" color="text" display="block" my={1}>
    Loading the code editor…
  </MDTypography>
);

/** "Let eduClub AI mark typed answers", for short answers and coding questions. */
export function AiMarkingToggle({ checked, onChange }) {
  return (
    <FormControlLabel
      control={<Checkbox checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} />}
      label={
        <MDTypography variant="caption" color="text">
          Let eduClub AI mark typed answers the exact check does not accept (it can only add
          marks; you can change them when reviewing)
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
 * The coding part of a quiz question in the builder. Choice answers use the
 * builder's usual option list below this; everything else is set here.
 */
export function CodingQuestionFields({ question, onChange }) {
  const write = question.coding_mode === "write";
  const tests = Array.isArray(question.test_cases) ? question.test_cases : [];
  const setTest = (index, patch) =>
    onChange({ test_cases: tests.map((test, at) => (at === index ? { ...test, ...patch } : test)) });

  return (
    <Grid container spacing={1.5}>
      <Grid item xs={12} md={4}>
        <MDInput
          select
          label="Coding question"
          fullWidth
          value={write ? "write" : "read"}
          onChange={(event) =>
            onChange(
              event.target.value === "write"
                ? { coding_mode: "write", answer_format: "", options: [], correct_answer: "" }
                : { coding_mode: "read", ...codingQuestionDefaults(), ai_marking: question.ai_marking }
            )
          }
          SelectProps={{ native: true }}
        >
          <option value="read">What does this code do?</option>
          <option value="write">Write code that does this</option>
        </MDInput>
      </Grid>
      {!write && (
        <>
          <Grid item xs={6} md={4}>
            <MDInput
              select
              label="Learner answers by"
              fullWidth
              value={question.answer_format || "choice"}
              onChange={(event) => {
                const format = event.target.value;
                onChange({
                  answer_format: format,
                  options: format === "choice" ? ["Option 1", "Option 2"] : [],
                  correct_answer: "",
                });
              }}
              SelectProps={{ native: true }}
            >
              <option value="choice">Choosing an option</option>
              <option value="short">A short typed answer</option>
              <option value="output">Typing what it prints</option>
            </MDInput>
          </Grid>
          <Grid item xs={6} md={4}>
            <MDInput
              select
              label="Code language"
              fullWidth
              value={question.code_language || "python"}
              onChange={(event) => onChange({ code_language: event.target.value })}
              SelectProps={{ native: true }}
            >
              <option value="python">Python</option>
              <option value="html">HTML</option>
            </MDInput>
          </Grid>
        </>
      )}
      <Grid item xs={12}>
        <Suspense fallback={editorFallback}>
          <CodeEditor
            label={write ? "Starter code (optional)" : "Code the learner reads"}
            language={!write && question.code_language === "html" ? "html" : "python"}
            rows={8}
            value={question.code || ""}
            onChange={(code) => onChange({ code })}
          />
        </Suspense>
      </Grid>
      {!write && question.answer_format === "short" && (
        <Grid item xs={12}>
          <MDInput
            label="Correct answer"
            fullWidth
            value={typeof question.correct_answer === "string" ? question.correct_answer : ""}
            onChange={(event) => onChange({ correct_answer: event.target.value })}
          />
        </Grid>
      )}
      {!write && question.answer_format === "output" && (
        <Grid item xs={12}>
          <MDInput
            label="What the code prints (marked exactly; spaces at line ends are ignored)"
            fullWidth
            multiline
            minRows={3}
            value={typeof question.correct_answer === "string" ? question.correct_answer : ""}
            onChange={(event) => onChange({ correct_answer: event.target.value })}
            inputProps={{ style: MONOSPACE }}
          />
        </Grid>
      )}
      {write && (
        <>
          <Grid item xs={12}>
            <MDTypography variant="caption" color="text" display="block">
              Marked automatically by what the learner&apos;s program prints. Write each expected
              output as the console shows it, with each input() question followed by the typed
              answer. Leave both empty to mark it yourself (or with eduClub AI).
            </MDTypography>
          </Grid>
          <Grid item xs={12}>
            <MDInput
              label="Expected output, for a program that asks for no input"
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
                    label={`Test ${index + 1}: answers typed at input(), one per line`}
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
                    label={`Test ${index + 1}: expected output`}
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
        </>
      )}
    </Grid>
  );
}

CodingQuestionFields.propTypes = {
  question: PropTypes.shape({
    coding_mode: PropTypes.string,
    answer_format: PropTypes.string,
    code_language: PropTypes.string,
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

/** A learner's answer to a coding question on the review page. */
export function CodingAnswerReview({ question, answer, feedback }) {
  const write = question.coding_mode === "write";
  const code = typeof answer?.code === "string" ? answer.code : "";
  const signals = feedback?.paste_signals;
  return (
    <MDBox mt={0.5} display="flex" flexDirection="column" gap={0.5}>
      {write ? (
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
      ) : (
        <MDTypography variant="caption" display="block" color="text">
          Learner: {typeof answer === "string" && answer ? answer : "-"}
        </MDTypography>
      )}
      <MDBox display="flex" gap={0.5} flexWrap="wrap">
        {Number.isFinite(feedback?.tests_total) && (
          <Chip size="small" label={`Tests passed ${feedback.tests_passed}/${feedback.tests_total}`} />
        )}
        {feedback?.needs_review && <Chip size="small" color="warning" label="Needs your mark" />}
        {feedback?.marked_by === "ai" && <Chip size="small" color="info" label="Marked by AI" />}
        {signals?.blocked_pastes > 0 && (
          <Chip size="small" variant="outlined" label={`Paste tried ×${signals.blocked_pastes}`} />
        )}
        {signals?.large_inserts > 0 && (
          <Chip size="small" variant="outlined" label={`Large insert ×${signals.large_inserts}`} />
        )}
      </MDBox>
      {feedback?.ai_feedback && (
        <MDTypography variant="caption" display="block" color="text">
          AI note: {feedback.ai_feedback}
        </MDTypography>
      )}
      {!write && question.correct_answer && (
        <MDTypography variant="caption" display="block" color="success">
          Correct: {String(question.correct_answer)}
        </MDTypography>
      )}
    </MDBox>
  );
}

CodingAnswerReview.propTypes = {
  question: PropTypes.shape({
    coding_mode: PropTypes.string,
    correct_answer: PropTypes.any,
  }).isRequired,
  answer: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  feedback: PropTypes.object,
};

CodingAnswerReview.defaultProps = { answer: undefined, feedback: null };
