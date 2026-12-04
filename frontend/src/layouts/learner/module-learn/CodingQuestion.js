import { Suspense, lazy, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import Chip from "@mui/material/Chip";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";
import { newPythonSession, runPythonInBrowser } from "lib/pythonRunnerClient";
import { ProgramOutput, PythonPictures } from "./PythonConsole";
import { writtenCode } from "./codingAnswers";

const CodeEditor = lazy(() => import("components/CodeEditor"));

// How the learner's code will be marked, said before they start.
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
 * A coding question: the learner types a Python program into the editor
 * (starting from the author's starter code) and can run it with the Python
 * runner. The editor takes no pasted or dropped text.
 */
function CodingQuestion({ question, answer, feedback, onAnswerChange, onPasteSignal }) {
  const program = useQuestionProgram();
  const report = (kind) => onPasteSignal(question.id, kind);
  const code = writtenCode(question, answer);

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
        label="Write the code"
      />
      <Suspense fallback={editorFallback}>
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
      </Suspense>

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
    code: PropTypes.string,
    auto_marked: PropTypes.bool,
    ai_marking: PropTypes.bool,
  }).isRequired,
  answer: PropTypes.shape({ code: PropTypes.string }),
  feedback: PropTypes.object,
  onAnswerChange: PropTypes.func.isRequired,
  onPasteSignal: PropTypes.func.isRequired,
};

CodingQuestion.defaultProps = {
  answer: undefined,
  feedback: null,
};

export default CodingQuestion;
