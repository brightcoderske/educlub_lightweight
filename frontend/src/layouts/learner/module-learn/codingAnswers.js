import { runPythonInBrowser } from "lib/pythonRunnerClient";

// Every test run uses the same seed, so a program that uses `random` prints the
// same each time it is marked.
const TEST_SEED = 0;

/** The code a learner's answer to a "write code" question holds: their own, or the starter. */
export function writtenCode(question, answer) {
  return typeof answer?.code === "string" ? answer.code : String(question.code || "");
}

/**
 * The quiz answers to send, with each "write code" answer run in the learner's
 * browser once per test the author set (its answers typed at input()). The
 * server compares what each run printed with the expected output, which never
 * reaches the browser. Throws if Python cannot run, so the quiz is not sent with
 * answers that would all score nothing.
 */
export async function answersWithCodeRuns(questions = [], answers = {}, run = runPythonInBrowser) {
  const prepared = { ...answers };
  for (const question of questions) {
    if (question.question_type === "coding" && question.coding_mode === "write") {
      const code = writtenCode(question, answers[question.id]);
      const tests = Array.isArray(question.test_inputs) ? question.test_inputs : [];
      const runs = [];
      for (const inputs of tests) {
        if (!code.trim()) {
          runs.push({ stdout: "", error: true, awaiting_input: false });
        } else {
          // eslint-disable-next-line no-await-in-loop -- one Python runner, one program at a time
          const result = await run(code, { inputs, seed: TEST_SEED });
          if (result.cancelled) throw new Error("Checking your code was stopped. Submit again.");
          runs.push({
            stdout: String(result.stdout || ""),
            error: Boolean(result.error) || result.ok === false,
            awaiting_input: Boolean(result.awaitingInput),
          });
        }
      }
      prepared[question.id] = tests.length ? { code, runs } : { code };
    }
  }
  return prepared;
}
