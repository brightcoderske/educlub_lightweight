import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import Checkbox from "@mui/material/Checkbox";
import Icon from "@mui/material/Icon";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import apiClient from "lib/api";
import { useAuth } from "context/AuthContext";
import { useAppPalette } from "lib/appTheme";
import {
  ACCENT_GRADIENT,
  AuthBackdrop,
  BrandMark,
} from "layouts/authentication/components/AuthPage";

/** One part of the agreement: a titled card holding a list or paragraphs. */
function AgreementSection({ icon, tint, title, children }) {
  const palette = useAppPalette();

  return (
    <MDBox
      component="section"
      p={{ xs: 2.25, md: 3 }}
      sx={{
        backgroundColor: palette.surfaceMuted,
        border: `1px solid ${palette.borderSoft}`,
        borderRadius: "20px",
      }}
    >
      <MDBox display="flex" alignItems="center" gap={1.25} mb={1.75}>
        <MDBox
          display="flex"
          alignItems="center"
          justifyContent="center"
          borderRadius="md"
          sx={{ width: 38, height: 38, backgroundColor: tint, color: "#1e1748", flexShrink: 0 }}
        >
          <Icon>{icon}</Icon>
        </MDBox>
        <MDTypography
          component="h2"
          fontWeight="bold"
          sx={{ color: palette.text, fontSize: "1.1rem" }}
        >
          {title}
        </MDTypography>
      </MDBox>
      {children}
    </MDBox>
  );
}

AgreementSection.propTypes = {
  icon: PropTypes.string.isRequired,
  tint: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
};

function PrivacyConsent() {
  const [policy, setPolicy] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { markConsentAccepted, logout } = useAuth();
  const palette = useAppPalette();

  const loadPolicy = () => {
    let mounted = true;

    setLoading(true);
    setError("");
    apiClient
      .get("/privacy/consent")
      .then((data) => {
        if (!mounted) return;
        if (!data?.policy) {
          throw new Error("Privacy agreement is not configured.");
        }
        setPolicy(data.policy);
        if (!data.required) {
          markConsentAccepted();
        }
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  };

  useEffect(() => {
    const cleanup = loadPolicy();
    return cleanup;
  }, []);

  const handleAccept = async () => {
    setSaving(true);
    setError("");

    try {
      await apiClient.post("/privacy/consent", {});
      markConsentAccepted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const bodyText = { color: palette.text, fontSize: "0.95rem", lineHeight: 1.7 };

  const renderList = (items) => {
    const safeItems = Array.isArray(items) ? items : [];

    if (safeItems.length === 0) {
      return (
        <MDTypography component="p" sx={bodyText}>
          Details are currently unavailable. Please contact the system administrator.
        </MDTypography>
      );
    }

    return (
      <MDBox component="ul" m={0} p={0} sx={{ listStyle: "none" }}>
        {safeItems.map((item) => (
          <MDBox component="li" key={item} display="flex" gap={1.25} mb={1.25}>
            <Icon sx={{ color: palette.accent, mt: "3px", fontSize: "1.1rem !important" }}>
              check_circle
            </Icon>
            <MDTypography component="span" sx={bodyText}>
              {item}
            </MDTypography>
          </MDBox>
        ))}
      </MDBox>
    );
  };

  const primaryButtonSx = {
    background: `${ACCENT_GRADIENT} !important`,
    color: "#ffffff !important",
    borderRadius: "14px",
    textTransform: "none",
    fontSize: "0.95rem",
    px: 3,
    py: 1.25,
    boxShadow: "0 10px 22px rgba(91, 58, 214, 0.3)",
    "&.Mui-disabled": { opacity: 0.55 },
  };

  const secondaryButtonSx = {
    borderRadius: "14px",
    textTransform: "none",
    fontSize: "0.95rem",
    px: 3,
    py: 1.25,
    color: `${palette.textMuted} !important`,
    borderColor: `${palette.border} !important`,
  };

  const errorText = error && (
    <MDTypography component="p" role="alert" variant="button" sx={{ color: "#d1344b", mt: 1.5 }}>
      {error}
    </MDTypography>
  );

  let content;
  if (loading) {
    content = (
      <MDBox p={{ xs: 3, md: 5 }}>
        <MDTypography component="p" sx={bodyText}>
          Loading the agreement...
        </MDTypography>
      </MDBox>
    );
  } else if (error && !policy) {
    content = (
      <MDBox p={{ xs: 3, md: 5 }}>
        {errorText}
        <MDTypography component="p" sx={{ ...bodyText, mt: 1 }}>
          Please try again. If it keeps happening, contact the system administrator so the privacy
          agreement can be checked.
        </MDTypography>
        <MDBox display="flex" flexWrap="wrap" gap={1.5} mt={3}>
          <MDButton variant="contained" onClick={loadPolicy} sx={primaryButtonSx}>
            Retry
          </MDButton>
          <MDButton variant="outlined" onClick={logout} sx={secondaryButtonSx}>
            Sign out
          </MDButton>
        </MDBox>
      </MDBox>
    );
  } else {
    content = (
      <>
        <MDBox
          tabIndex={0}
          aria-label="Privacy notice and user agreement"
          px={{ xs: 2, md: 4 }}
          pt={{ xs: 2, md: 3 }}
          pb={{ xs: "170px", md: 3 }}
          sx={{
            maxHeight: { xs: "none", md: "calc(100vh - 380px)" },
            minHeight: { md: 320 },
            overflowY: { xs: "visible", md: "auto" },
            "&:focus-visible": { outline: `2px solid ${palette.focusRing}`, outlineOffset: -2 },
          }}
        >
          {policy && (
            <MDBox display="grid" gridTemplateColumns={{ xs: "1fr", lg: "1fr 1fr" }} gap={2}>
              <AgreementSection icon="inventory_2" tint="#ffd166" title="What we collect">
                {renderList(policy.dataCollected)}
              </AgreementSection>
              <AgreementSection icon="lightbulb" tint="#8fd3ff" title="How we use it">
                {renderList(policy.uses)}
              </AgreementSection>
              <MDBox gridColumn={{ lg: "1 / -1" }}>
                <AgreementSection icon="handshake" tint="#7ce0b8" title="User agreement">
                  {renderList(policy.agreement)}
                </AgreementSection>
              </MDBox>
              <MDBox gridColumn={{ lg: "1 / -1" }}>
                <AgreementSection icon="support_agent" tint="#ff9fb2" title="Keeping and asking">
                  <MDTypography component="p" sx={{ ...bodyText, mb: 1.25 }}>
                    {policy.retention}
                  </MDTypography>
                  <MDTypography component="p" sx={bodyText}>
                    {policy.contact}
                  </MDTypography>
                </AgreementSection>
              </MDBox>
            </MDBox>
          )}
        </MDBox>

        <MDBox
          px={{ xs: 2, md: 4 }}
          py={{ xs: 2, md: 2.5 }}
          display="flex"
          flexDirection={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="space-between"
          gap={2}
          sx={{
            borderTop: `1px solid ${palette.border}`,
            backgroundColor: palette.surface,
            // On a phone the agreement flows with the page, so the accept bar is
            // pinned to the bottom of the screen where a thumb can reach it.
            position: { xs: "fixed", md: "static" },
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 2,
            borderRadius: { xs: "20px 20px 0 0", md: "0 0 28px 28px" },
            boxShadow: { xs: "0 -10px 30px rgba(30, 23, 72, 0.12)", md: "none" },
          }}
        >
          <MDBox>
            <MDBox display="flex" alignItems="flex-start" ml={-1}>
              <Checkbox
                id="accept-agreement"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
              />
              <MDTypography
                component="label"
                htmlFor="accept-agreement"
                sx={{ ...bodyText, fontWeight: 600, mt: 1, cursor: "pointer" }}
              >
                I have read and agree to this privacy notice and user agreement.
              </MDTypography>
            </MDBox>
            {errorText}
          </MDBox>
          <MDBox
            display="flex"
            gap={1.5}
            flexShrink={0}
            sx={{ "& > :last-child": { flexGrow: { xs: 1, md: 0 } } }}
          >
            <MDButton
              variant="outlined"
              onClick={logout}
              disabled={saving}
              sx={secondaryButtonSx}
            >
              Sign out
            </MDButton>
            <MDButton
              variant="contained"
              onClick={handleAccept}
              disabled={!accepted || saving || !policy}
              sx={primaryButtonSx}
            >
              {saving ? "Saving..." : "Accept and continue"}
              {!saving && <Icon sx={{ ml: 1 }}>arrow_forward</Icon>}
            </MDButton>
          </MDBox>
        </MDBox>
      </>
    );
  }

  return (
    <AuthBackdrop>
      <MDBox
        width="100%"
        maxWidth="1100px"
        mx="auto"
        px={{ xs: 1.5, sm: 3 }}
        py={{ xs: 2, md: 3 }}
        display="flex"
        flexDirection="column"
        gap={2}
      >
        <BrandMark size={44} color={palette.text} />
        <MDBox
          sx={{
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
            borderRadius: "28px",
            boxShadow: "0 18px 50px rgba(30, 23, 72, 0.10)",
          }}
        >
          <MDBox
            px={{ xs: 2.5, md: 4 }}
            py={{ xs: 2.5, md: 3 }}
            color="white"
            sx={{ background: ACCENT_GRADIENT, borderRadius: "28px 28px 0 0" }}
          >
            <MDBox display="flex" alignItems="center" gap={1} flexWrap="wrap" mb={1}>
              <MDTypography
                component="span"
                fontWeight="bold"
                textTransform="uppercase"
                sx={{ color: "#ffe28a", letterSpacing: "0.12em", fontSize: "0.72rem" }}
              >
                One quick step before you start
              </MDTypography>
              {policy && (
                <MDTypography
                  component="span"
                  fontWeight="medium"
                  sx={{
                    color: "#ffffff",
                    fontSize: "0.72rem",
                    px: 1,
                    py: 0.25,
                    borderRadius: "999px",
                    backgroundColor: "rgba(255, 255, 255, 0.18)",
                  }}
                >
                  Version {policy.version}
                </MDTypography>
              )}
            </MDBox>
            <MDTypography
              component="h1"
              fontWeight="bold"
              sx={{ color: "#ffffff", fontSize: { xs: "1.35rem", md: "1.75rem" }, lineHeight: 1.25 }}
            >
              {policy?.title || "Privacy notice and user agreement"}
            </MDTypography>
            {policy?.summary && (
              <MDTypography
                component="p"
                sx={{
                  color: "rgba(255, 255, 255, 0.88)",
                  fontSize: "0.95rem",
                  lineHeight: 1.6,
                  mt: 1,
                  maxWidth: 820,
                }}
              >
                {policy.summary}
              </MDTypography>
            )}
          </MDBox>
          {content}
        </MDBox>
      </MDBox>
    </AuthBackdrop>
  );
}

export default PrivacyConsent;
