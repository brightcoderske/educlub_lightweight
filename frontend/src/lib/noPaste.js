/**
 * Answer boxes that must be typed, not pasted: coding questions in quizzes.
 *
 * Pasting and dropping text are refused quietly, with no message, so a learner
 * who tries simply sees nothing happen. Copying out stays allowed. Each refusal,
 * and any large piece of text that still arrives at once (a phone keyboard's
 * clipboard suggestion, say), is reported so the teacher can see it beside the
 * answer. It never changes a mark.
 */

// More characters than anyone types between two keystrokes.
export const LARGE_INSERT_CHARS = 25;

const BLOCKED_INPUT_TYPES = new Set(["insertFromPaste", "insertFromDrop", "insertFromYank"]);

/** Whether `next` is `previous` with a large piece of text added in one go. */
export function isLargeInsert(previous, next) {
  return String(next ?? "").length - String(previous ?? "").length >= LARGE_INSERT_CHARS;
}

/**
 * Props for an <input> or <textarea> (or MUI's inputProps) that refuse paste
 * and drop. `report` is called with "blocked_pastes" for each refusal.
 */
export function blockedPasteProps(report) {
  const refuse = (event) => {
    event.preventDefault();
    report?.("blocked_pastes");
  };
  return {
    onPaste: refuse,
    onDrop: refuse,
    // Some phone keyboards paste without a paste event; this catches those too.
    onBeforeInput: (event) => {
      if (BLOCKED_INPUT_TYPES.has(event.nativeEvent?.inputType)) refuse(event);
    },
  };
}

/** Adds one to `kind` ("blocked_pastes" or "large_inserts") for a question. */
export function countPasteSignal(signals, questionId, kind) {
  const current = signals[questionId] || {};
  return { ...signals, [questionId]: { ...current, [kind]: (current[kind] || 0) + 1 } };
}
