import { Suspense, lazy } from "react";
import PropTypes from "prop-types";

import MDTypography from "components/MDTypography";

const CodeEditor = lazy(() => import("components/CodeEditor"));

function snippetRows(code) {
  return Math.min(14, Math.max(3, String(code || "").split("\n").length));
}

/**
 * Code shown with a quiz question ("what does this code do?"): highlighted,
 * read only, and not copyable, so it has to be read rather than run elsewhere.
 */
function CodeSnippet({ code, language, label }) {
  return (
    <Suspense
      fallback={
        <MDTypography variant="caption" color="text" display="block" my={1}>
          Loading the code…
        </MDTypography>
      }
    >
      <CodeEditor
        label={label}
        language={language === "html" ? "html" : "python"}
        rows={snippetRows(code)}
        value={code}
        readOnly
        blockCopy
      />
    </Suspense>
  );
}

CodeSnippet.propTypes = {
  code: PropTypes.string.isRequired,
  language: PropTypes.string,
  label: PropTypes.string,
};

CodeSnippet.defaultProps = {
  language: "python",
  label: "Code",
};

export default CodeSnippet;
