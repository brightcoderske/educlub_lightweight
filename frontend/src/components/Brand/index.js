import PropTypes from "prop-types";
import Icon from "@mui/material/Icon";
import InputAdornment from "@mui/material/InputAdornment";
import { Link as RouterLink } from "react-router-dom";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import PageLayout from "examples/LayoutContainers/PageLayout";
import eduClubLogo from "assets/images/brand/educlub-logo.png";
import { useAppPalette } from "lib/appTheme";

/**
 * The look the public site, sign-in, register and first-login agreement pages share: navy and
 * royal blue taken from the logo, amber for the words that should shine, and the
 * learners photograph the public site already serves from public/.
 */
export const BRAND = {
  navy: "#0b1f6b",
  blue: "#1d4ed8",
  amber: "#fbbf24",
  muted: "#5b6488",
};

export const ACCENT_GRADIENT = `linear-gradient(120deg, ${BRAND.navy} 0%, ${BRAND.blue} 100%)`;

/** The filled call-to-action on these pages (log in, verify, continue, accept). */
export const PRIMARY_BUTTON_SX = {
  background: `linear-gradient(90deg, ${BRAND.blue} 0%, #1e3fae 100%) !important`,
  color: "#ffffff !important",
  borderRadius: "12px",
  textTransform: "none",
  fontSize: "1rem",
  fontWeight: 700,
  py: 1.4,
  boxShadow: "0 10px 22px rgba(29, 78, 216, 0.28)",
  "&:hover": { boxShadow: "0 12px 26px rgba(29, 78, 216, 0.4)" },
  "&.Mui-disabled": { opacity: 0.55 },
};

/** The outlined partner of the primary button (register, back, sign out). */
export const SECONDARY_BUTTON_SX = {
  color: `${BRAND.navy} !important`,
  border: `1.5px solid ${BRAND.navy} !important`,
  borderRadius: "12px",
  textTransform: "none",
  fontSize: "0.95rem",
  fontWeight: 700,
  py: 1.2,
  "&:hover": { backgroundColor: "rgba(11, 31, 107, 0.06)" },
};

/** The call to action on a navy band: amber, so it is the brightest thing there. */
export const AMBER_BUTTON_SX = {
  ...PRIMARY_BUTTON_SX,
  background: `${BRAND.amber} !important`,
  color: `${BRAND.navy} !important`,
  boxShadow: "0 10px 22px rgba(251, 191, 36, 0.28)",
  "&:hover": { background: "#f59e0b !important" },
};

/** The outlined partner of the amber button on a navy band. */
export const ON_DARK_OUTLINE_SX = {
  ...SECONDARY_BUTTON_SX,
  color: "#ffffff !important",
  border: "1.5px solid rgba(255, 255, 255, 0.85) !important",
  "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.1)" },
};

const LEARNERS_PHOTO = {
  src: "/hero-learners-1200.webp",
  srcSet:
    "/hero-learners-480.webp 480w, /hero-learners-800.webp 800w, /hero-learners-1200.webp 1200w",
};

/** The learners photograph, served at the size the screen needs. */
export function LearnersPhoto({ sx = {} }) {
  return (
    <MDBox
      component="img"
      src={LEARNERS_PHOTO.src}
      srcSet={LEARNERS_PHOTO.srcSet}
      sizes="(min-width: 900px) 700px, 100vw"
      alt="eduClub learners working together at a laptop"
      sx={{ display: "block", objectFit: "contain", ...sx }}
    />
  );
}

LearnersPhoto.propTypes = {
  sx: PropTypes.object,
};

/** The navy wave edged in amber that opens a navy band. */
export function BrandWave() {
  return (
    <MDBox
      component="svg"
      aria-hidden
      viewBox="0 0 1000 120"
      preserveAspectRatio="none"
      display="block"
      width="100%"
      sx={{ height: { xs: 56, md: 96 }, mb: "-1px" }}
    >
      <path d="M0,78 C260,10 620,120 1000,24 L1000,120 L0,120 Z" fill={BRAND.navy} />
      <path d="M0,70 C260,2 620,112 1000,16" fill="none" stroke={BRAND.amber} strokeWidth="9" />
    </MDBox>
  );
}

/** A calm light ground for the pages; the app's own page colour in the dark theme. */
export function AuthBackdrop({ children }) {
  const palette = useAppPalette();

  return (
    <PageLayout>
      <MDBox
        width="100%"
        minHeight="100vh"
        display="flex"
        sx={{
          background: palette.dark
            ? palette.page
            : "linear-gradient(180deg, #f5f8ff 0%, #eaf0fc 100%)",
          color: palette.text,
        }}
      >
        {children}
      </MDBox>
    </PageLayout>
  );
}

AuthBackdrop.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * The logo in a navy disc with the name and its tagline beside it. The logo's
 * "EDU" lettering is white, so it is never set straight onto a white ground.
 */
export function BrandWordmark({ size = 56, light = false, phoneSize = null }) {
  // With phoneSize the mark is smaller on a phone and drops its tagline there.
  const at = (scale) => (phoneSize ? { xs: phoneSize * scale, sm: size * scale } : size * scale);
  return (
    <MDBox display="flex" alignItems="center" gap={1.25}>
      <MDBox
        display="flex"
        alignItems="center"
        justifyContent="center"
        borderRadius="50%"
        sx={{
          width: at(1),
          height: at(1),
          flexShrink: 0,
          backgroundColor: BRAND.navy,
          border: "2px solid #ffffff",
          boxShadow: "0 6px 16px rgba(11, 31, 107, 0.25)",
        }}
      >
        <MDBox component="img" src={eduClubLogo} alt="" width="90%" height="90%" />
      </MDBox>
      <MDBox lineHeight={1}>
        <MDTypography
          component="span"
          display="block"
          fontWeight="bold"
          sx={{
            color: light ? "#ffffff" : BRAND.navy,
            fontSize: at(0.5),
            letterSpacing: "-0.02em",
            lineHeight: 1.05,
          }}
        >
          edu
          <MDBox component="span" sx={{ color: light ? BRAND.amber : BRAND.blue }}>
            Club
          </MDBox>
        </MDTypography>
        <MDTypography
          component="span"
          display={phoneSize ? { xs: "none", sm: "block" } : "block"}
          fontWeight="medium"
          sx={{
            color: light ? "rgba(255, 255, 255, 0.85)" : BRAND.blue,
            fontStyle: "italic",
            fontSize: Math.max(11, size * 0.21),
            mt: 0.25,
          }}
        >
          Learn · Grow · Succeed
        </MDTypography>
      </MDBox>
    </MDBox>
  );
}

BrandWordmark.propTypes = {
  size: PropTypes.number,
  light: PropTypes.bool,
  phoneSize: PropTypes.number,
};

/** A Material icon placed before an input's text, in the brand navy. */
export function fieldIcon(name) {
  return (
    <InputAdornment position="start">
      <Icon sx={{ color: BRAND.navy, fontSize: "1.3rem !important" }}>{name}</Icon>
    </InputAdornment>
  );
}

/**
 * The photograph side of the sign-in and register pages: learners at a laptop,
 * a navy wave edged in amber across the bottom carrying the headline, and three
 * short promises. On a phone it shrinks to the photo and headline.
 */
export function PhotoPanel({ title, highlight, subtitle, features, showBrand = true }) {
  return (
    <MDBox
      position="relative"
      overflow="hidden"
      display="flex"
      flexDirection="column"
      sx={{
        borderRadius: { xs: "24px", md: "32px" },
        minHeight: { md: 640 },
        background: "linear-gradient(160deg, #f7f9ff 0%, #e3ecff 55%, #cfdeff 100%)",
        boxShadow: "0 24px 60px rgba(11, 31, 107, 0.16)",
      }}
    >
      {showBrand && (
        <MDBox position="relative" zIndex={3} px={{ xs: 2.5, md: 4 }} pt={{ xs: 2.5, md: 3.5 }}>
          <BrandWordmark size={56} />
        </MDBox>
      )}

      <LearnersPhoto
        sx={{
          position: { xs: "relative", md: "absolute" },
          zIndex: 1,
          // Kept clear of the right edge, which the form card overlaps.
          width: { xs: "100%", md: "90%" },
          right: { md: "9%" },
          top: { md: showBrand ? 96 : 24 },
          mt: { xs: 1, md: 0 },
        }}
      />

      <MDBox
        position={{ xs: "relative", md: "absolute" }}
        zIndex={2}
        left={0}
        right={0}
        bottom={0}
        mt={{ xs: "-56px", md: 0 }}
      >
        <BrandWave />
        {/* The form card overlaps the panel's right edge on a wide screen. */}
        <MDBox
          pl={{ xs: 2.5, md: 4 }}
          pr={{ xs: 2.5, md: 10 }}
          pb={{ xs: 2.5, md: 3.5 }}
          sx={{ backgroundColor: BRAND.navy }}
        >
          <MDTypography
            component="h1"
            fontWeight="bold"
            sx={{
              color: "#ffffff",
              fontSize: { xs: "1.55rem", md: "2.5rem" },
              lineHeight: 1.12,
              letterSpacing: "-0.01em",
            }}
          >
            {title}{" "}
            <MDBox component="span" sx={{ color: BRAND.amber }}>
              {highlight}
            </MDBox>
          </MDTypography>
          <MDTypography
            component="p"
            sx={{
              color: "rgba(255, 255, 255, 0.9)",
              fontStyle: "italic",
              fontSize: { xs: "0.95rem", md: "1.2rem" },
              mt: 1,
            }}
          >
            {subtitle}
          </MDTypography>
          <MDBox
            component="ul"
            display={{ xs: "none", sm: "grid" }}
            gridTemplateColumns="repeat(3, 1fr)"
            m={0}
            mt={{ sm: 2.5, md: 3.5 }}
            p={0}
            sx={{ listStyle: "none" }}
          >
            {features.map(({ icon, label }, index) => (
              <MDBox
                component="li"
                key={label}
                display="flex"
                alignItems="center"
                gap={1.25}
                pr={1.5}
                sx={{
                  borderLeft: index ? "1px solid rgba(255, 255, 255, 0.35)" : "none",
                  pl: index ? 2 : 0,
                }}
              >
                <Icon sx={{ color: BRAND.amber, fontSize: "2rem !important", flexShrink: 0 }}>
                  {icon}
                </Icon>
                <MDTypography
                  component="span"
                  fontWeight="bold"
                  sx={{ color: "#ffffff", fontSize: "0.95rem", lineHeight: 1.25 }}
                >
                  {label}
                </MDTypography>
              </MDBox>
            ))}
          </MDBox>
        </MDBox>
      </MDBox>
    </MDBox>
  );
}

PhotoPanel.propTypes = {
  title: PropTypes.string.isRequired,
  highlight: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
  features: PropTypes.arrayOf(
    PropTypes.shape({ icon: PropTypes.string.isRequired, label: PropTypes.string.isRequired })
  ).isRequired,
  // Off where the page header already shows the logo.
  showBrand: PropTypes.bool,
};

/** The white card a form sits in, beside or below the photo panel. */
export function FormCard({ children }) {
  return (
    <MDBox
      px={{ xs: 2.5, sm: 4.5 }}
      py={{ xs: 3.5, sm: 5 }}
      sx={{
        backgroundColor: "#ffffff",
        borderRadius: "24px",
        border: "1px solid #e3e8f5",
        boxShadow: "0 24px 60px rgba(11, 31, 107, 0.14)",
      }}
    >
      {children}
    </MDBox>
  );
}

FormCard.propTypes = {
  children: PropTypes.node.isRequired,
};

/** A card heading and the line under it, centred, in the brand navy. */
export function FormHeading({ title, subtitle }) {
  return (
    <MDBox textAlign="center" mb={3.5}>
      <MDTypography
        component="h2"
        fontWeight="bold"
        sx={{ color: BRAND.navy, fontSize: { xs: "1.7rem", md: "2.1rem" }, lineHeight: 1.15 }}
      >
        {title}
      </MDTypography>
      <MDTypography component="p" sx={{ color: BRAND.muted, fontSize: "1rem", mt: 0.75 }}>
        {subtitle}
      </MDTypography>
    </MDBox>
  );
}

FormHeading.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string.isRequired,
};

/** A quiet in-app link (Privacy, User agreement, Sign in, ...) in the brand blue. */
export function QuietLink({ to, children }) {
  return (
    <MDTypography
      component={RouterLink}
      to={to}
      variant="button"
      fontWeight="bold"
      sx={{
        color: BRAND.blue,
        textDecoration: "underline",
        textUnderlineOffset: "3px",
        "&:hover": { color: BRAND.navy },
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
