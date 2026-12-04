import PropTypes from "prop-types";
import Icon from "@mui/material/Icon";
import { Link as RouterLink } from "react-router-dom";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import PageLayout from "examples/LayoutContainers/PageLayout";
import eduClubLogo from "assets/images/brand/educlub-logo.png";
import { useAppPalette } from "lib/appTheme";

/**
 * The bright, playful ground the sign-in and agreement pages share: the app's
 * page colour with soft coloured shapes drifting behind the content. The shapes
 * are decoration only, so they are hidden from screen readers and never catch
 * clicks.
 */
const SHAPES = [
  { size: 320, top: "-90px", left: "-110px", color: "#c9b6ff" },
  { size: 220, bottom: "-70px", right: "8%", color: "#ffd59e" },
  { size: 160, top: "18%", right: "-60px", color: "#a9dcff" },
  { size: 90, bottom: "16%", left: "6%", color: "#b8f0d2" },
];

export function AuthBackdrop({ children }) {
  const palette = useAppPalette();

  return (
    <PageLayout>
      <MDBox
        position="relative"
        width="100%"
        minHeight="100vh"
        sx={{ backgroundColor: palette.page, color: palette.text, overflow: "clip" }}
      >
        {SHAPES.map(({ size, color, ...place }) => (
          <MDBox
            key={`${size}-${color}`}
            aria-hidden
            position="absolute"
            borderRadius="50%"
            sx={{
              ...place,
              width: size,
              height: size,
              backgroundColor: color,
              opacity: palette.dark ? 0.12 : 0.45,
              filter: "blur(2px)",
              pointerEvents: "none",
            }}
          />
        ))}
        <MDBox position="relative" zIndex={1} minHeight="100vh" display="flex">
          {children}
        </MDBox>
      </MDBox>
    </PageLayout>
  );
}

AuthBackdrop.propTypes = {
  children: PropTypes.node.isRequired,
};

/** The eduClub logo in a white disc, with the name beside it. */
export function BrandMark({ size = 48, color }) {
  return (
    <MDBox display="flex" alignItems="center" gap={1.25}>
      <MDBox
        component="img"
        src={eduClubLogo}
        alt="eduClub"
        width={size}
        height={size}
        p={0.6}
        borderRadius="50%"
        sx={{ backgroundColor: "#ffffff", boxShadow: "0 6px 16px rgba(30, 23, 72, 0.18)" }}
      />
      <MDTypography
        component="span"
        fontWeight="bold"
        sx={{ color, fontSize: size * 0.45, letterSpacing: "-0.01em" }}
      >
        eduClub
      </MDTypography>
    </MDBox>
  );
}

BrandMark.propTypes = {
  size: PropTypes.number,
  color: PropTypes.string.isRequired,
};

/** A quiet in-app link (Privacy, User agreement, ...) in the page's muted colour. */
export function QuietLink({ to, children }) {
  const palette = useAppPalette();

  return (
    <MDTypography
      component={RouterLink}
      to={to}
      variant="caption"
      fontWeight="medium"
      sx={{
        color: palette.textMuted,
        textDecoration: "underline",
        textUnderlineOffset: "3px",
        "&:hover": { color: palette.accentText },
      }}
    >
      {children}
    </MDTypography>
  );
}

QuietLink.propTypes = {
  to: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
};

/** The accent gradient every primary action on these pages uses. */
export const ACCENT_GRADIENT = "linear-gradient(120deg, #7b4dff 0%, #5b3ad6 55%, #3d7bff 100%)";

export const SUBJECTS = [
  { icon: "code", label: "Coding", tint: "#ffd166" },
  { icon: "smart_toy", label: "Robotics", tint: "#7ce0b8" },
  { icon: "psychology", label: "AI", tint: "#ff9fb2" },
  { icon: "sports_esports", label: "Games", tint: "#8fd3ff" },
];

/** The four subject tiles: coloured icon discs on translucent white. */
export function SubjectTiles({ compact = false }) {
  return (
    <MDBox
      display="grid"
      gridTemplateColumns={compact ? "repeat(4, 1fr)" : "repeat(2, 1fr)"}
      gap={compact ? 1 : 1.5}
    >
      {SUBJECTS.map(({ icon, label, tint }) => (
        <MDBox
          key={label}
          display="flex"
          flexDirection={compact ? "column" : "row"}
          alignItems="center"
          gap={compact ? 0.5 : 1.25}
          p={compact ? 1 : 1.5}
          borderRadius="lg"
          sx={{
            backgroundColor: "rgba(255, 255, 255, 0.14)",
            border: "1px solid rgba(255, 255, 255, 0.22)",
            backdropFilter: "blur(4px)",
          }}
        >
          <MDBox
            display="flex"
            alignItems="center"
            justifyContent="center"
            borderRadius="md"
            sx={{
              width: compact ? 32 : 40,
              height: compact ? 32 : 40,
              backgroundColor: tint,
              color: "#1e1748",
              flexShrink: 0,
            }}
          >
            <Icon sx={{ fontSize: compact ? "1.1rem !important" : "1.4rem !important" }}>
              {icon}
            </Icon>
          </MDBox>
          <MDTypography
            component="span"
            fontWeight="bold"
            sx={{ color: "#ffffff", fontSize: compact ? "0.72rem" : "0.95rem" }}
          >
            {label}
          </MDTypography>
        </MDBox>
      ))}
    </MDBox>
  );
}

SubjectTiles.propTypes = {
  compact: PropTypes.bool,
};
