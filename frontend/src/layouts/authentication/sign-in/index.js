import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Checkbox from "@mui/material/Checkbox";
import Icon from "@mui/material/Icon";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDInput from "components/MDInput";
import PasswordField from "components/PasswordField";
import MDButton from "components/MDButton";
import { useAuth } from "context/AuthContext";
import { PublicHeader } from "layouts/public-site";
import {
  AuthBackdrop,
  BRAND,
  FormCard,
  FormHeading,
  PhotoPanel,
  PRIMARY_BUTTON_SX,
  QuietLink,
  SECONDARY_BUTTON_SX,
  fieldIcon,
} from "components/Brand";

const FEATURES = [
  { icon: "laptop_chromebook", label: "Build digital skills" },
  { icon: "emoji_events", label: "Join coding clubs" },
  { icon: "star", label: "Prepare for the future" },
];

const linkButtonSx = {
  color: BRAND.blue,
  cursor: "pointer",
  background: "none",
  border: 0,
  p: 0,
  fontFamily: "inherit",
  fontSize: "0.9rem",
  fontWeight: 600,
  "&:hover": { textDecoration: "underline" },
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
      sx={{ backgroundColor: "#fff1f2", color: "#c8243d" }}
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
      <FormHeading title="Hello, champion!" subtitle="Log in to continue your learning" />
      <MDBox mb={2.5}>
        <MDInput
          type="text"
          label="Username or email"
          autoComplete="username"
          fullWidth
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          InputProps={{ startAdornment: fieldIcon("person") }}
        />
      </MDBox>
      <MDBox mb={1.25}>
        <PasswordField
          label="Password"
          autoComplete="current-password"
          fullWidth
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          startAdornment={fieldIcon("lock")}
        />
      </MDBox>
      <MDBox display="flex" justifyContent="flex-end" mb={3}>
        <MDTypography
          component="button"
          type="button"
          sx={linkButtonSx}
          onClick={() => navigate("/authentication/forgot-password")}
        >
          Forgot password?
        </MDTypography>
      </MDBox>
      {errorNotice}
      <MDButton
        type="submit"
        variant="contained"
        fullWidth
        disabled={loading}
        sx={PRIMARY_BUTTON_SX}
      >
        {loading ? "Logging in..." : "Log in"}
        {!loading && <Icon sx={{ ml: 1 }}>arrow_forward</Icon>}
      </MDButton>
      <MDBox display="flex" alignItems="center" gap={2} my={2.5} aria-hidden>
        <MDBox flex={1} height="1px" sx={{ backgroundColor: "#dfe4f2" }} />
        <MDTypography component="span" variant="button" sx={{ color: BRAND.muted }}>
          or
        </MDTypography>
        <MDBox flex={1} height="1px" sx={{ backgroundColor: "#dfe4f2" }} />
      </MDBox>
      <MDButton
        variant="outlined"
        fullWidth
        onClick={() => navigate("/register")}
        sx={SECONDARY_BUTTON_SX}
      >
        <Icon sx={{ mr: 1 }}>person_add</Icon>
        Register a learner
      </MDButton>
      <MDTypography
        component="p"
        variant="button"
        textAlign="center"
        sx={{ color: BRAND.muted, fontWeight: 400, mt: 2.5 }}
      >
        Teachers and staff get their account from their school admin.
      </MDTypography>
    </MDBox>
  );

  const mfaForm = (
    <MDBox component="form" noValidate onSubmit={handle2FA}>
      <MDBox display="flex" justifyContent="center" mb={2}>
        <MDBox
          display="flex"
          alignItems="center"
          justifyContent="center"
          borderRadius="lg"
          sx={{ width: 60, height: 60, backgroundColor: "#e8efff", color: BRAND.blue }}
        >
          <Icon fontSize="large">mark_email_read</Icon>
        </MDBox>
      </MDBox>
      <FormHeading
        title="Check your email"
        subtitle="Enter the 6-digit code we sent to your email address."
      />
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
          InputProps={{ startAdornment: fieldIcon("pin") }}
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
          sx={{ color: BRAND.muted, cursor: "pointer" }}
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
        sx={PRIMARY_BUTTON_SX}
      >
        {loading ? "Verifying..." : "Verify"}
      </MDButton>
      <MDBox mt={2.5} textAlign="center">
        <MDTypography
          component="button"
          type="button"
          sx={linkButtonSx}
          onClick={() => setMfaRequired(false)}
        >
          Back to log in
        </MDTypography>
      </MDBox>
    </MDBox>
  );

  return (
    <AuthBackdrop>
      <MDBox width="100%" display="flex" flexDirection="column">
      <PublicHeader />
      <MDBox
        width="100%"
        maxWidth="1280px"
        m="auto"
        px={{ xs: 1.5, sm: 3 }}
        py={{ xs: 1.5, md: 4 }}
      >
        <MDBox
          display="grid"
          gridTemplateColumns={{ xs: "1fr", md: "1.3fr minmax(380px, 1fr)" }}
          alignItems="center"
          gap={{ xs: 2, md: 0 }}
        >
          <PhotoPanel
            title="Welcome back to your"
            highlight="learning journey"
            subtitle="Build your tech skills with coding, robotics, AI and more."
            features={FEATURES}
            showBrand={false}
          />
          {/* On a phone the form comes first, so nobody scrolls to log in. */}
          <MDBox position="relative" zIndex={4} ml={{ md: -7 }} order={{ xs: -1, md: 0 }}>
            <FormCard>{mfaRequired ? mfaForm : signInForm}</FormCard>
          </MDBox>
        </MDBox>
        <MDBox
          component="footer"
          display="flex"
          flexDirection={{ xs: "column", sm: "row" }}
          alignItems="center"
          justifyContent="center"
          gap={{ xs: 1, sm: 3 }}
          mt={3}
          textAlign="center"
        >
          <MDTypography component="p" variant="button" sx={{ color: BRAND.navy }}>
            <strong>eduClub</strong> — a smarter way to run your school&apos;s computer club.
          </MDTypography>
          <MDBox component="nav" aria-label="Legal" display="flex" gap={2}>
            <QuietLink to="/privacy">Privacy</QuietLink>
            <QuietLink to="/user-agreement">User agreement</QuietLink>
          </MDBox>
        </MDBox>
      </MDBox>
      </MDBox>
    </AuthBackdrop>
  );
}

export default SignIn;
