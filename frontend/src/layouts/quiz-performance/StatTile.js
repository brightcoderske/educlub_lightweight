import PropTypes from "prop-types";
import Icon from "@mui/material/Icon";

import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";

/** A number with its icon and label, in the app's theme colours. */
function StatTile({ icon, label, value, palette }) {
  return (
    <MDBox
      display="flex"
      alignItems="center"
      gap={1.5}
      p={2}
      sx={{ bgcolor: palette.surface, border: `1px solid ${palette.border}`, borderRadius: "14px" }}
    >
      <MDBox
        display="flex"
        alignItems="center"
        justifyContent="center"
        sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: palette.accentSoft }}
      >
        <Icon sx={{ color: palette.accent }}>{icon}</Icon>
      </MDBox>
      <MDBox>
        <MDTypography variant="h5" fontWeight="bold" sx={{ color: palette.text, lineHeight: 1.1 }}>
          {value}
        </MDTypography>
        <MDTypography variant="caption" sx={{ color: palette.textMuted }}>
          {label}
        </MDTypography>
      </MDBox>
    </MDBox>
  );
}

StatTile.propTypes = {
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  palette: PropTypes.objectOf(PropTypes.string).isRequired,
};

export default StatTile;
