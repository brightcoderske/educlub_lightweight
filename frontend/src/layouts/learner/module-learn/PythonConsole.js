import { useState } from "react";
import PropTypes from "prop-types";

import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";

// The charts (plt.show()) and animations a Python run drew. Each is a PNG or
// GIF data URL checked by sanitizePythonImages, shown as a plain picture.
export function PythonPictures({ images }) {
  return (
    <MDBox mt={1.5} display="flex" flexDirection="column" gap={1.5}>
      {images.map((image, index) => (
        <MDBox key={`${index}-${image.src.length}`}>
          <MDBox
            component="img"
            src={image.src}
            alt={image.kind === "animation" ? `Animation ${index + 1}` : `Chart ${index + 1}`}
            sx={{
              display: "block",
              maxWidth: "100%",
              height: "auto",
              bgcolor: "#ffffff",
              border: "1px solid #d8dee9",
              borderRadius: "8px",
            }}
          />
          {image.note && (
            <MDTypography variant="caption" color="text" display="block" mt={0.5}>
              {image.note}
            </MDTypography>
          )}
        </MDBox>
      ))}
    </MDBox>
  );
}

PythonPictures.propTypes = {
  images: PropTypes.arrayOf(
    PropTypes.shape({ kind: PropTypes.string, src: PropTypes.string, note: PropTypes.string })
  ).isRequired,
};

/** The learner's answer to input(), typed where the program asked for it. */
function ConsoleAnswer({ disabled, onSubmit }) {
  const [value, setValue] = useState("");
  return (
    <input
      // The learner has just been asked a question: put the cursor there.
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      aria-label="Your answer"
      value={value}
      disabled={disabled}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || disabled) return;
        event.preventDefault();
        onSubmit(value);
      }}
      style={{
        font: "inherit",
        color: "inherit",
        background: "#eef6ff",
        border: "none",
        borderBottom: "2px solid #1a73e8",
        outline: "none",
        minWidth: "12ch",
        padding: "0 4px",
      }}
    />
  );
}

ConsoleAnswer.propTypes = {
  disabled: PropTypes.bool.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

/**
 * The output box under a code editor. While a program waits at input(), the
 * learner answers right after the question, as in a terminal.
 */
export function ProgramOutput({ text, awaitingInput, running, onAnswer }) {
  return (
    <>
      <MDBox
        component="pre"
        p={2}
        borderRadius="md"
        sx={{
          bgcolor: "#ffffff",
          color: "#111827",
          border: "1px solid #d8dee9",
          minHeight: 90,
          overflow: "auto",
          fontSize: 13,
          lineHeight: 1.6,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {text}
        {awaitingInput && <ConsoleAnswer disabled={running} onSubmit={onAnswer} />}
      </MDBox>
      {awaitingInput && (
        <MDTypography variant="caption" color="info" display="block" mt={0.5}>
          Your program is waiting for an answer. Type it in the output and press Enter.
        </MDTypography>
      )}
    </>
  );
}

ProgramOutput.propTypes = {
  text: PropTypes.string.isRequired,
  awaitingInput: PropTypes.bool.isRequired,
  running: PropTypes.bool.isRequired,
  onAnswer: PropTypes.func.isRequired,
};
