import { useState } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import Checkbox from "@mui/material/Checkbox";
import Icon from "@mui/material/Icon";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDInput from "components/MDInput";
import PasswordField from "components/PasswordField";
import MDButton from "components/MDButton";
import { useAuth } from "context/AuthContext";
import { useAppPalette } from "lib/appTheme";
import {
  ACCENT_GRADIENT,
  AuthBackdrop,
  BrandMark,
  QuietLink,
  SubjectTiles,
} from "layouts/authentication/components/AuthPage";

const SPARKLES = [
  { top: "9%", right: "12%", size: "2rem", opacity: 0.9 },
  { top: "30%", right: "5%", size: "1.1rem", opacity: 0.6 },
  { top: "44%", right: "9%", size: "1.4rem", opacity: 0.7 },
];

/** The welcome panel: a full column on wide screens, a short band on a phone. */
function WelcomePanel({ compact }) {
  return (
    <MDBox
      position="relative"
      overflow="hidden"
      color="white"
      px={compact ? 2.5 : 5}
      py={compact ? 2.5 : 5}
      sx={{
        background: ACCENT_GRADIENT,
        borderRadius: compact ? "22px" : "32px",
        boxShadow: "0 24px 48px rgba(91, 58, 214, 0.28)",
        minHeight: compact ? "auto" : 560,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: compact ? 2 : 4,
      }}
    >
      {!compact &&
        SPARKLES.map(({ size, opacity, ...place }) => (
          <Icon
            key={`${size}-${opacity}`}
            aria-hidden
            sx={{
              position: "absolute",
              ...place,
              fontSize: `${size} !important`,
              color: "#ffe28a",
              opacity,
            }}
          >
            auto_awesome
          </Icon>
        ))}
      <BrandMark size={compact ? 40 : 56} color="#ffffff" />
      <MDBox>
        <MDTypography
          component="p"
          fontWeight="bold"
          textTransform="uppercase"
          sx={{
            color: "#ffe28a",
            letterSpacing: "0.12em",
            fontSize: compact ? "0.66rem" : "0.78rem",
            mb: 1,
          }}
        >
          Learn · Build · Play · Create
        </MDTypography>
        <MDTypography
          component="h1"
          fontWeight="bold"
          sx={{
            color: "#ffffff",
            fontSize: compact ? "1.45rem" : "2.6rem",
            lineHeight: 1.15,
            mb: compact ? 0.5 : 1.5,
          }}
        >
          Ready for today&apos;s adventure?
        </MDTypography>
        <MDTypography
          component="p"
          sx={{
            color: "rgba(255, 255, 255, 0.86)",
            fontSize: compact ? "0.85rem" : "1.05rem",
            lineHeight: 1.6,
            maxWidth: 420,
          }}
        >
          Sign in to keep learning coding, robotics, AI and game design with your class.
        </MDTypography>
      </MDBox>
      <SubjectTiles compact={compact} />
    </MDBox>
  );
}

WelcomePanel.propTypes = {
  compact: PropTypes.bool.isRequired,
};

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [tempToken, setTempToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);

  const { login, verify2FA } = useAuth();
  const navigate = useNavigate();
  const palette = useAppPalette();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await login(email, password);

      if (result.mfaRequired) {
        setMfaRequired(true);
        setTempToken(result.tempToken);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    if (mfaCode.length !== 6) return;
    setLoading(true);
    setError("");

    try {
      await verify2FA(tempToken, mfaCode, rememberDevice);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const primaryButtonSx = {
    background: `${ACCENT_GRADIENT} !important`,
    color: "#ffffff !important",
    borderRadius: "14px",
    fontSize: "1rem",
    textTransform: "none",
    py: 1.5,
    boxShadow: "0 10px 22px rgba(91, 58, 214, 0.32)",
    "&:hover": { boxShadow: "0 12px 26px rgba(91, 58, 214, 0.42)" },
    "&.Mui-disabled": { opacity: 0.6 },
  };

  const linkButtonSx = {
    color: palette.accentText,
    cursor: "pointer",
    background: "none",
    border: 0,
    p: 0,
    fontFamily: "inherit",
    fontSize: "0.875rem",
    fontWeight: 600,
    "&:hover": { textDecoration: "underline" },
  };

  const errorNotice = error && (
    <MDBox
      role="alert"
      display="flex"
      alignItems="flex-start"
      gap={1}
      mb={2}
      px={1.5}
      py={1.25}
      borderRadius="md"
      sx={{ backgroundColor: palette.dark ? "#3a1f2b" : "#fff1f2", color: "#d1344b" }}
    >
      <Icon fontSize="small" sx={{ mt: "1px" }}>
        error_outline
      </Icon>
      <MDTypography component="span" variant="button" sx={{ color: "inherit" }}>
        {error}
      </MDTypography>
    </MDBox>
  );

  const signInForm = (
    <MDBox component="form" noValidate onSubmit={handleLogin}>
      <MDTypography
        component="h2"
        fontWeight="bold"
        sx={{ color: palette.text, fontSize: { xs: "1.6rem", md: "1.9rem" }, mb: 0.5 }}
      >
        Welcome back!
      </MDTypography>
      <MDTypography component="p" variant="button" sx={{ color: palette.textMuted, mb: 3 }}>
        Use the email address or username your school gave you.
      </MDTypography>
      <MDBox mb={2}>
        <MDInput
          type="text"
          label="Email or username"
          autoComplete="username"
          fullWidth
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </MDBox>
      <MDBox mb={1}>
        <PasswordField
          label="Password"
          autoComplete="current-password"
          fullWidth
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </MDBox>
      <MDBox display="flex" justifyContent="flex-end" mb={3}>
        <MDTypography
          component="button"
          type="button"
          variant="button"
          sx={linkButtonSx}
          onClick={() => navigate("/authentication/forgot-password")}
        >
          Forgot password?
        </MDTypography>
      </MDBox>
      {errorNotice}
      <MDButton type="submit" variant="contained" fullWidth disabled={loading} sx={primaryButtonSx}>
        {loading ? "Signing in..." : "Sign in"}
        {!loading && <Icon sx={{ ml: 1 }}>arrow_forward</Icon>}
      </MDButton>
    </MDBox>
  );

  const mfaForm = (
    <MDBox component="form" noValidate onSubmit={handle2FA}>
      <MDBox
        display="flex"
        alignItems="center"
        justifyContent="center"
        mb={2}
        borderRadius="lg"
        sx={{ width: 56, height: 56, backgroundColor: palette.accentSoft, color: palette.accent }}
      >
        <Icon fontSize="large">mark_email_read</Icon>
      </MDBox>
      <MDTypography
        component="h2"
        fontWeight="bold"
        sx={{ color: palette.text, fontSize: { xs: "1.5rem", md: "1.75rem" }, mb: 0.5 }}
      >
        Check your email
      </MDTypography>
      <MDTypography component="p" variant="button" sx={{ color: palette.textMuted, mb: 3 }}>
        Enter the 6-digit code we sent to your email address.
      </MDTypography>
      <MDBox mb={1.5}>
        <MDInput
          type="text"
          label="6-digit code"
          autoComplete="one-time-code"
          inputProps={{ inputMode: "numeric", maxLength: 6 }}
          fullWidth
          value={mfaCode}
          onChange={(e) => setMfaCode(e.target.value)}
          error={!!error}
        />
      </MDBox>
      <MDBox display="flex" alignItems="center" mb={2} ml={-1}>
        <Checkbox
          id="remember-device"
          checked={rememberDevice}
          onChange={(e) => setRememberDevice(e.target.checked)}
        />
        <MDTypography
          component="label"
          htmlFor="remember-device"
          variant="button"
          sx={{ color: palette.textMuted, cursor: "pointer" }}
        >
          Remember this device for 12 hours
        </MDTypography>
      </MDBox>
      {errorNotice}
      <MDButton
        type="submit"
        variant="contained"
        fullWidth
        disabled={loading || mfaCode.length !== 6}
        sx={primaryButtonSx}
      >
        {loading ? "Verifying..." : "Verify"}
      </MDButton>
      <MDBox mt={2.5} textAlign="center">
        <MDTypography
          component="button"
          type="button"
          variant="button"
          sx={linkButtonSx}
          onClick={() => setMfaRequired(false)}
        >
          Back to sign in
        </MDTypography>
      </MDBox>
    </MDBox>
  );

  return (
    <AuthBackdrop>
      <MDBox
        width="100%"
        maxWidth="1120px"
        mx="auto"
        px={{ xs: 2, sm: 3 }}
        py={{ xs: 2, md: 5 }}
        display="grid"
        gridTemplateColumns={{ xs: "1fr", md: "1.1fr 1fr" }}
        alignContent="center"
        alignItems="center"
        gap={{ xs: 2.5, md: 6 }}
      >
        <MDBox display={{ xs: "none", md: "block" }}>
          <WelcomePanel compact={false} />
        </MDBox>
        <MDBox display={{ xs: "block", md: "none" }}>
          <WelcomePanel compact />
        </MDBox>
        <MDBox width="100%" maxWidth="440px" mx="auto">
          <MDBox
            px={{ xs: 3, sm: 4.5 }}
            py={{ xs: 3.5, sm: 5 }}
            sx={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: "28px",
              boxShadow: "0 18px 50px rgba(30, 23, 72, 0.10)",
            }}
          >
            {mfaRequired ? mfaForm : signInForm}
          </MDBox>
          <MDBox
            component="nav"
            aria-label="Legal"
            display="flex"
            justifyContent="center"
            gap={2}
            mt={2.5}
          >
            <QuietLink to="/privacy">Privacy</QuietLink>
            <QuietLink to="/user-agreement">User agreement</QuietLink>
          </MDBox>
        </MDBox>
      </MDBox>
    </AuthBackdrop>
  );
}

export default SignIn;
