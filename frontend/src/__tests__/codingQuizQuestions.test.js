import { act } from "react-dom/test-utils";
import { EditorView } from "@codemirror/view";

import CodeEditor from "components/CodeEditor";
import CodeSnippet from "components/CodeSnippet";
import { blockedPasteProps, countPasteSignal } from "lib/noPaste";
import CodingQuestion from "layouts/learner/module-learn/CodingQuestion";
import { answersWithCodeRuns } from "layouts/learner/module-learn/codingAnswers";
import { questionCodeForm } from "layouts/course-builder/CodingQuestionAuthoring";
import { renderInApp } from "../testRender";

// jsdom does not lay text out; CodeMirror measures it after drawing.
beforeAll(() => {
  const empty = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] });
  Range.prototype.getClientRects = Range.prototype.getClientRects || empty;
  Range.prototype.getBoundingClientRect =
    Range.prototype.getBoundingClientRect || (() => ({ top: 0, left: 0, right: 0, bottom: 0 }));
});

function pasteEvent(type = "paste") {
  return new Event(type, { bubbles: true, cancelable: true });
}

async function waitFor(check) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const found = check();
    if (found) return found;
    // eslint-disable-next-line no-await-in-loop
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
  }
  throw new Error("Timed out waiting for the page");
}

test("paste and drop are refused quietly and counted", () => {
  const report = jest.fn();
  const props = blockedPasteProps(report);
  const paste = { preventDefault: jest.fn() };
  props.onPaste(paste);
  props.onDrop({ preventDefault: jest.fn() });
  props.onBeforeInput({ preventDefault: jest.fn(), nativeEvent: { inputType: "insertFromPaste" } });
  const typing = { preventDefault: jest.fn(), nativeEvent: { inputType: "insertText" } };
  props.onBeforeInput(typing);

  expect(paste.preventDefault).toHaveBeenCalled();
  expect(typing.preventDefault).not.toHaveBeenCalled();
  expect(report).toHaveBeenCalledTimes(3);
  expect(report).toHaveBeenCalledWith("blocked_pastes");
  expect(countPasteSignal(countPasteSignal({}, "q1", "blocked_pastes"), "q1", "blocked_pastes")).toEqual(
    { q1: { blocked_pastes: 2 } }
  );
});

test("the answer editor refuses pasted and dropped code but keeps typing", async () => {
  const report = jest.fn();
  const changes = [];
  const { container, unmount } = await renderInApp(
    <CodeEditor value="x = 1" onChange={(code) => changes.push(code)} blockPaste onPasteSignal={report} />
  );
  const content = container.querySelector(".cm-content");
  const view = EditorView.findFromDOM(content);

  const paste = pasteEvent();
  content.dispatchEvent(paste);
  const drop = pasteEvent("drop");
  content.dispatchEvent(drop);
  expect(paste.defaultPrevented).toBe(true);
  expect(drop.defaultPrevented).toBe(true);

  // A paste that reaches the editor some other way is dropped from the change.
  act(() => {
    view.dispatch({ changes: { from: 5, insert: "\nprint('pasted')" }, userEvent: "input.paste" });
  });
  expect(view.state.doc.toString()).toBe("x = 1");

  act(() => view.dispatch({ changes: { from: 5, insert: "2" }, userEvent: "input.type" }));
  expect(view.state.doc.toString()).toBe("x = 12");
  act(() => {
    view.dispatch({ changes: { from: 6, insert: "\n# a long line arriving at once" }, userEvent: "input.type" });
  });
  expect(report.mock.calls.map(([kind]) => kind)).toEqual([
    "blocked_pastes",
    "blocked_pastes",
    "large_inserts",
  ]);
  expect(changes[0]).toBe("x = 12");
  await unmount();
});

test("an ordinary editor still takes pasted text", async () => {
  const { container, unmount } = await renderInApp(<CodeEditor value="" onChange={() => {}} />);
  const content = container.querySelector(".cm-content");
  const view = EditorView.findFromDOM(content);
  act(() => view.dispatch({ changes: { from: 0, insert: "print(1)" }, userEvent: "input.paste" }));
  expect(view.state.doc.toString()).toBe("print(1)");
  await unmount();
});

test("code shown with a question is read only and cannot be copied", async () => {
  const { container, unmount } = await renderInApp(
    <CodeSnippet code={"for i in range(2):\n    print(i)"} language="python" />
  );
  const code = await waitFor(() => container.querySelector(".cm-content"));
  expect(code.textContent).toContain("print(i)");
  expect(EditorView.findFromDOM(code).state.readOnly).toBe(true);
  for (const type of ["copy", "cut", "dragstart", "contextmenu"]) {
    const event = pasteEvent(type);
    code.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  }
  expect(container.querySelector('[role="alert"], [role="dialog"]')).toBeNull();
  await unmount();
});

test("a coding question gives the learner an editor that refuses paste", async () => {
  const onAnswerChange = jest.fn();
  const onPasteSignal = jest.fn();
  const { container, unmount } = await renderInApp(
    <CodingQuestion
      question={{ id: "q1", question_type: "coding", code: "# start", auto_marked: true }}
      onAnswerChange={onAnswerChange}
      onPasteSignal={onPasteSignal}
    />
  );
  const editor = await waitFor(() => container.querySelector(".cm-content"));
  expect(editor.textContent).toContain("# start");
  expect(EditorView.findFromDOM(editor).state.readOnly).toBe(false);
  expect(container.textContent).toContain("Run Python");
  const paste = pasteEvent();
  editor.dispatchEvent(paste);
  expect(paste.defaultPrevented).toBe(true);
  expect(onPasteSignal).toHaveBeenCalledWith("q1", "blocked_pastes");
  await unmount();
});

test("'write code' answers are run once per test before the quiz is sent", async () => {
  const questions = [
    { id: "a", question_type: "multiple_choice" },
    {
      id: "w",
      question_type: "coding",
      code: "# start",
      test_inputs: [["Ann"], ["Bo"]],
    },
    { id: "r", question_type: "coding", code: "", test_inputs: [] },
  ];
  const run = jest.fn(async (code, { inputs }) =>
    inputs[0] === "Ann"
      ? { ok: true, stdout: "Hello Ann\n" }
      : { ok: false, stdout: "", error: "NameError" }
  );
  const prepared = await answersWithCodeRuns(
    questions,
    { a: "B", w: { code: "print('Hello', input())" }, r: { code: "print(1)" } },
    run
  );

  expect(run).toHaveBeenCalledTimes(2);
  expect(run).toHaveBeenCalledWith("print('Hello', input())", { inputs: ["Ann"], seed: 0 });
  expect(prepared).toEqual({
    a: "B",
    w: {
      code: "print('Hello', input())",
      runs: [
        { stdout: "Hello Ann\n", error: false, awaiting_input: false },
        { stdout: "", error: true, awaiting_input: false },
      ],
    },
    r: { code: "print(1)" },
  });

  const untouched = await answersWithCodeRuns([questions[1]], {}, run);
  expect(untouched.w.code).toBe("# start");

  const stopped = jest.fn(async () => ({ ok: false, cancelled: true }));
  await expect(answersWithCodeRuns([questions[1]], {}, stopped)).rejects.toThrow(/Submit again/);
});

test("the builder keeps code only on questions that have it", () => {
  expect(questionCodeForm({ question_type: "short_answer" })).toEqual({});
  expect(questionCodeForm({ question_type: "multiple_choice", code: "  " })).toEqual({});
  expect(questionCodeForm({ question_type: "multiple_choice", code: "print(1)" })).toEqual({
    code: "print(1)",
    code_language: "python",
  });
  expect(questionCodeForm({ question_type: "true_false", code: "<b>", code_language: "html" })).toEqual(
    { code: "<b>", code_language: "html" }
  );
  expect(questionCodeForm({ question_type: "coding", test_cases: [{ input: "1" }] })).toEqual({
    code: "",
    code_language: "python",
    expected_output: "",
    test_cases: [{ input: "1" }],
  });
});
