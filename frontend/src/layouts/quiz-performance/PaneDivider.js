import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

import MDBox from "components/MDBox";

export const LIST_WIDTH = { min: 240, max: 560, default: 340 };
const STORAGE_KEY = "quizPerformance.listWidth";

/** A width kept between the limits, or the default for anything else. */
export function clampListWidth(value) {
  const width = Number(value);
  if (!Number.isFinite(width) || width <= 0) return LIST_WIDTH.default;
  return Math.round(Math.min(LIST_WIDTH.max, Math.max(LIST_WIDTH.min, width)));
}

/** The learner list's width, remembered on this device between visits. */
export function useListWidth() {
  const [width, setWidth] = useState(() => {
    try {
      return clampListWidth(window.localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return LIST_WIDTH.default;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(width));
    } catch (error) {
      // Private browsing: the width just isn't remembered.
    }
  }, [width]);
  const update = useCallback((next) => setWidth(clampListWidth(next)), []);
  return [width, update];
}

/**
 * The handle between the learner list and the learner's attempts: drag it to
 * widen either side, use the arrow keys, or double-click to reset it.
 */
function PaneDivider({ width, onChange, palette }) {
  const drag = useRef(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return undefined;
    const move = (event) => onChange(drag.current.width + event.clientX - drag.current.x);
    const stop = () => setDragging(false);
    const previous = document.body.style.userSelect;
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    return () => {
      document.body.style.userSelect = previous;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
  }, [dragging, onChange]);

  return (
    <MDBox
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the learner list"
      aria-valuemin={LIST_WIDTH.min}
      aria-valuemax={LIST_WIDTH.max}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={(event) => {
        event.preventDefault();
        drag.current = { x: event.clientX, width };
        setDragging(true);
      }}
      onDoubleClick={() => onChange(LIST_WIDTH.default)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") onChange(width - 24);
        if (event.key === "ArrowRight") onChange(width + 24);
      }}
      display={{ xs: "none", md: "flex" }}
      alignItems="center"
      justifyContent="center"
      sx={{
        position: "sticky",
        top: 96,
        alignSelf: "flex-start",
        height: "calc(100vh - 112px)",
        width: 16,
        flex: "0 0 16px",
        cursor: "col-resize",
        touchAction: "none",
        outline: "none",
        "&:hover > span, &:focus-visible > span": { bgcolor: palette.accent, height: 56 },
      }}
    >
      <MDBox
        component="span"
        sx={{
          display: "block",
          width: 4,
          height: dragging ? 56 : 40,
          borderRadius: 4,
          bgcolor: dragging ? palette.accent : palette.border,
          transition: "height 160ms ease, background-color 160ms ease",
        }}
      />
    </MDBox>
  );
}

PaneDivider.propTypes = {
  width: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  palette: PropTypes.objectOf(PropTypes.string).isRequired,
};

export default PaneDivider;
