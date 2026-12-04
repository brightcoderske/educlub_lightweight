import { Suspense, lazy, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import Chip from "@mui/material/Chip";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";
import MDTypography from "components/MDTypography";
import { blockedPasteProps, isLargeInsert } from "lib/noPaste";
import { newPythonSession, runPythonInBrowser } from "lib/pythonRunnerClient";
import { ProgramOutput, PythonPictures } from "./PythonConsole";
import { writtenCode } from "./codingAnswers";

const CodeEditor = lazy(() => import("components/CodeEditor"));

const MONOSPACE = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function snippetRows(code) {
  return Math.min(14, Math.max(3, String(code || "").split("\n").length));
}

// How the learner's answer to "write code" will be marked, said before they start.
function markingNote(question) {
  if (question.auto_marked) {
    return "When you submit, your program is run with test answers and what it prints is checked.";
  }
  if (question.ai_marking) return "When you submit, eduClub AI marks your code.";
  return "Your teacher will mark this one.";
}

function resultNote(feedback = {}) {
  if (feedback.needs_review) return "Your teacher will mark this answer.";
  const parts = [];
  if (Number.isFinite(feedback.tests_total)) {
    parts.push(`Passed ${feedback.tests_passed} of ${feedback.tests_total} checks.`);
  }
  if (feedback.marked_by === "ai") {
    parts.push(`Marked by eduClub AI. ${feedback.ai_feedback || ""}`.trim());
  }
  return parts.join(" ");
}

/** Runs a question's program in the learner's browser, with input() answered live. */
function useQuestionProgram() {
  const sessionRef = useRef(newPythonSession());
  const sequenceRef = useRef(0);
  const [output, setOutput] = useState("");
  const [images, setImages] = useState([]);
  const [running, setRunning] = useState(false);
  const [awaitingInput, setAwaitingInput] = useState(false);

  // A run that finishes after the learner has left the question is ignored.
  useEffect(() => () => (sequenceRef.current += 1), []);

  const runOnce = async (code, showStatus) => {
    const sequence = ++sequenceRef.current;
    const { answers, seed } = sessionRef.current;
    setRunning(true);
    setAwaitingInput(false);
    try {
      const result = await runPythonInBrowser(code, {
        inputs: answers,
        seed,
        onStatus: (status) => {
          if (showStatus && sequenceRef.current === sequence) setOutput(status);
        },
      });
      if (sequenceRef.current !== sequence) return;
      setOutput(result.output);
      setImages(result.images || []);
      setAwaitingInput(Boolean(result.awaitingInput));
    } catch (runError) {
      if (sequenceRef.current === sequence) {
        setOutput(runError?.message || "Python could not run this program.");
      }
    } finally {
      if (sequenceRef.current === sequence) setRunning(false);
    }
  };

  return {
    output,
    images,
    running,
    awaitingInput,
    start(code) {
      sessionRef.current = newPythonSession();
      setImages([]);
      return runOnce(code, true);
    },
    answer(code, text) {
      sessionRef.current.answers.push(text);
      setOutput((current) => `${current}${text}\n`);
      return runOnce(code, false);
    },
  };
}

/**
 * A quiz question about code. "What does this code do?" shows the code, read
 * only and highlighted, and is answered by choosing (the quiz's usual option
 * list), a short answer, or the output. "Write code that does this" gives the
 * learner an editor and the Python runner. Neither answer box takes pasted or
 * dropped text.
 */
function CodingQuestion({ question, answer, feedback, onAnswerChange, onPasteSignal }) {
  const program = useQuestionProgram();
  const write = question.coding_mode === "write";
  const report = (kind) => onPasteSignal(question.id, kind);
  const code = writtenCode(question, answer);

  const typedAnswer = (event) => {
    const next = event.target.value;
    if (isLargeInsert(answer, next)) report("large_inserts");
    onAnswerChange(question.id, next);
  };

  const editorFallback = (
    <MDTypography variant="caption" color="text" display="block" my={1}>
      Loading the code editor…
    </MDTypography>
  );
  const note = feedback ? resultNote(feedback) : "";

  return (
    <MDBox mt={1} display="flex" flexDirection="column" gap={1}>
      <Chip
        size="small"
        color="info"
        variant="outlined"
        sx={{ alignSelf: "flex-start" }}
        label={write ? "Write code that does this" : "What does this code do?"}
      />
      <Suspense fallback={editorFallback}>
        {write ? (
          <CodeEditor
            label="Your Python code"
            language="python"
            rows={10}
            placeholder="Type your Python program here…"
            value={code}
            onChange={(next) => onAnswerChange(question.id, { code: next })}
            blockPaste
            onPasteSignal={report}
          />
        ) : (
          <CodeEditor
            label="Code"
            language={question.code_language === "html" ? "html" : "python"}
            rows={snippetRows(question.code)}
            value={question.code || ""}
            readOnly
          />
        )}
      </Suspense>

      {!write && question.answer_format === "short" && (
        <MDInput
          label="Your answer"
          fullWidth
          value={typeof answer === "string" ? answer : ""}
          onChange={typedAnswer}
          inputProps={blockedPasteProps(report)}
        />
      )}
      {!write && question.answer_format === "output" && (
        <MDInput
          label="What will it print?"
          fullWidth
          multiline
          minRows={3}
          value={typeof answer === "string" ? answer : ""}
          onChange={typedAnswer}
          inputProps={{ ...blockedPasteProps(report), style: { fontFamily: MONOSPACE } }}
        />
      )}

      {write && (
        <>
          <MDBox display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <MDButton
              variant="gradient"
              color="info"
              size="small"
              disabled={program.running}
              onClick={() => program.start(code)}
            >
              {program.running ? "Running Python…" : "Run Python"}
            </MDButton>
            <MDTypography variant="caption" color="text">
              {markingNote(question)}
            </MDTypography>
          </MDBox>
          {(program.output || program.running) && (
            <ProgramOutput
              text={program.output}
              awaitingInput={program.awaitingInput}
              running={program.running}
              onAnswer={(text) => program.answer(code, text)}
            />
          )}
          {program.images.length > 0 && <PythonPictures images={program.images} />}
        </>
      )}

      {note && (
        <MDTypography variant="body2" color="text">
          {note}
        </MDTypography>
      )}
    </MDBox>
  );
}

CodingQuestion.propTypes = {
  question: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    coding_mode: PropTypes.string,
    answer_format: PropTypes.string,
    code: PropTypes.string,
    code_language: PropTypes.string,
    auto_marked: PropTypes.bool,
    ai_marking: PropTypes.bool,
  }).isRequired,
  answer: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  feedback: PropTypes.object,
  onAnswerChange: PropTypes.func.isRequired,
  onPasteSignal: PropTypes.func.isRequired,
};

CodingQuestion.defaultProps = {
  answer: undefined,
  feedback: null,
};

export default CodingQuestion;
