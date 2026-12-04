import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Grid from "@mui/material/Grid";
import Checkbox from "@mui/material/Checkbox";
import Icon from "@mui/material/Icon";
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";
import PasswordField from "components/PasswordField";
import { apiClient } from "lib/api";
import { PublicFooter, PublicHeader } from "layouts/public-site";
import {
  BRAND,
  FormCard,
  FormHeading,
  PhotoPanel,
  PRIMARY_BUTTON_SX,
  QuietLink,
  SECONDARY_BUTTON_SX,
  fieldIcon,
} from "components/Brand";
import { passwordIssues, registrationIssues, stepIssues } from "./registrationValidation";

// The social card is a public URL, so it has to be a file in public/ rather
// than a hashed bundle asset.
const SOCIAL_IMAGE = "/hero-learners-1200.webp";

const initialForm = {
  registration_type: "school",
  first_name: "",
  second_name: "",
  third_name: "",
  grade: "",
  school_id: "",
  term_id: "",
  email: "",
  parent_full_name: "",
  parent_phone: "",
  parent_email: "",
  password: "",
  confirm_password: "",
  parent_consent: false,
  consent_competition_updates: true,
  consent_open_course_updates: true,
};

const grades = Array.from({ length: 12 }, (_, index) => String(index + 1));

const STEPS = ["Learner details", "Parent / guardian", "Password & consent"];

const FEATURES = [
  { icon: "rocket_launch", label: "Build digital skills" },
  { icon: "emoji_events", label: "Join coding clubs" },
  { icon: "lightbulb", label: "Explore new ideas" },
];

function updateStructuredData(origin) {
  const id = "educlub-structured-data";
  document.getElementById(id)?.remove();

  const script = document.createElement("script");
  script.id = id;
  script.type = "application/ld+json";
  script.text = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "eduClub LMS",
    url: `${origin}/`,
    logo: `${origin}/educlub-logo.png`,
    description:
      "eduClub LMS provides online learning, digital literacy courses, learner dashboards and national monthly competitions for kids.",
    educationalCredentialAwarded:
      "Digital literacy course completion and competition participation",
    knowsAbout: [
      "Digital literacy for children",
      "Online learning for kids",
      "Typing competitions",
      "Maths competitions",
      "Science competitions",
      "STEM competitions",
      "Learning management systems",
    ],
  });
  document.head.appendChild(script);
}

function upsertMeta(selector, attributes) {
  let element = document.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
}

// Mirrors the photo panel's srcset so the browser preloads the rendition it
// will paint, rather than a second copy at another width.
function upsertPreloadImage(wide, small) {
  const id = "educlub-hero-preload";
  document.getElementById(id)?.remove();

  const link = document.createElement("link");
  link.id = id;
  link.rel = "preload";
  link.as = "image";
  link.type = "image/webp";
  link.href = small;
  link.setAttribute("imagesrcset", `${small} 800w, ${wide} 1200w`);
  link.setAttribute("imagesizes", "(min-width: 900px) 700px, 100vw");
  link.setAttribute("fetchpriority", "high");
  document.head.appendChild(link);
}

function upsertLink(rel, href) {
  let element = document.querySelector(`link[rel='${rel}']`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function RegistrationLanding() {
  const navigate = useNavigate();
  const [schools, setSchools] = useState([]);
  const [terms, setTerms] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [listsStatus, setListsStatus] = useState("idle");

  useEffect(() => {
    const title = "eduClub LMS | Free Typing Tutor, Digital Skills and Online Learning for Kids";
    const description =
      "eduClub is a safe online learning platform for kids with a free typing tutor, digital literacy courses, learner dashboards, typing practice, quizzes, maths challenges, science and STEM competitions, secure course access and parent consent.";
    const keywords =
      "free typing tutor for kids, typing practice for kids, online typing tutor for schools, touch typing lessons for students, keyboard practice for children, LMS for kids, learn online for kids, digital skills for children, digital literacy courses, monthly competitions, typing competition, maths competition, STEM competition, science competition, online learning platform for schools, learner dashboard, online courses for children";
    const canonicalUrl = `${window.location.origin}/register`;

    document.title = title;
    upsertMeta("meta[name='description']", {
      name: "description",
      content: description,
    });
    upsertMeta("meta[name='keywords']", {
      name: "keywords",
      content: keywords,
    });
    upsertMeta("meta[name='robots']", {
      name: "robots",
      content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    });
    upsertMeta("meta[property='og:title']", {
      property: "og:title",
      content: title,
    });
    upsertMeta("meta[property='og:description']", {
      property: "og:description",
      content: description,
    });
    upsertMeta("meta[property='og:type']", {
      property: "og:type",
      content: "website",
    });
    upsertMeta("meta[property='og:url']", {
      property: "og:url",
      content: canonicalUrl,
    });
    upsertMeta("meta[property='og:image']", {
      property: "og:image",
      content: `${window.location.origin}${SOCIAL_IMAGE}`,
    });
    upsertMeta("meta[property='og:image:width']", {
      property: "og:image:width",
      content: "1200",
    });
    upsertMeta("meta[property='og:image:height']", {
      property: "og:image:height",
      content: "963",
    });
    upsertMeta("meta[property='og:image:alt']", {
      property: "og:image:alt",
      content: "Kenyan school children celebrating at a laptop during an eduClub lesson",
    });
    upsertMeta("meta[property='og:site_name']", {
      property: "og:site_name",
      content: "eduClub",
    });
    upsertMeta("meta[property='og:locale']", {
      property: "og:locale",
      content: "en_KE",
    });
    // A wide card, now that the image is a photograph rather than a logo.
    upsertMeta("meta[name='twitter:card']", {
      name: "twitter:card",
      content: "summary_large_image",
    });
    upsertMeta("meta[name='twitter:title']", {
      name: "twitter:title",
      content: title,
    });
    upsertMeta("meta[name='twitter:description']", {
      name: "twitter:description",
      content: description,
    });
    upsertMeta("meta[name='twitter:image']", {
      name: "twitter:image",
      content: `${window.location.origin}${SOCIAL_IMAGE}`,
    });
    upsertMeta("meta[name='twitter:image:alt']", {
      name: "twitter:image:alt",
      content: "Kenyan school children celebrating at a laptop during an eduClub lesson",
    });
    // The learners photograph is the largest contentful paint, so its fetch
    // starts during head parsing.
    upsertPreloadImage("/hero-learners-1200.webp", "/hero-learners-800.webp");
    upsertLink("canonical", canonicalUrl);
    updateStructuredData(window.location.origin);
  }, []);

  // A failed load says so: empty dropdowns used to read "No schools currently
  // accepting self-registration", which is untrue when the request simply did
  // not get through.
  const loadRegistrationLists = async () => {
    setListsStatus("loading");
    try {
      const [schoolRows, termRows] = await Promise.all([
        apiClient.get("/public/schools"),
        apiClient.get("/public/terms"),
      ]);
      const loadedTerms = Array.isArray(termRows) ? termRows : [];
      setSchools(Array.isArray(schoolRows) ? schoolRows : []);
      setTerms(loadedTerms);
      const defaultTerm =
        loadedTerms.find((term) => term.is_current) ||
        loadedTerms.find((term) => term.is_active) ||
        loadedTerms[0];
      if (defaultTerm) {
        setForm((current) => ({
          ...current,
          term_id: current.term_id || String(defaultTerm.id),
        }));
      }
      setListsStatus("ready");
    } catch {
      setListsStatus("failed");
    }
  };

  useEffect(() => {
    loadRegistrationLists();
  }, []);

  const listPlaceholder = (items, what, choose, none) => {
    if (listsStatus === "loading" || listsStatus === "idle") return `Loading ${what}…`;
    if (listsStatus === "failed") return `Could not load ${what}`;
    return items.length ? choose : none;
  };

  const issues = useMemo(() => passwordIssues(form.password), [form.password]);
  const missingRequirements = useMemo(() => registrationIssues(form), [form]);
  const stillNeeded = useMemo(() => stepIssues(form, step), [form, step]);
  const canSubmit = missingRequirements.length === 0;
  const lastStep = step === STEPS.length - 1;

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const setRegistrationType = (value) => {
    setForm((current) => ({
      ...current,
      registration_type: value,
      school_id: value === "independent" ? "independent" : "",
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!lastStep) {
      if (stillNeeded.length === 0) setStep(step + 1);
      return;
    }

    if (!canSubmit) {
      setError(`Complete before registering: ${missingRequirements.join("; ")}.`);
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post("/public/register/learner", form);
      setMessage("Welcome to eduClub. Registration complete. Redirecting to login...");
      setForm(initialForm);
      setStep(0);
      setTimeout(() => navigate("/authentication/sign-in"), 1200);
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectField = (props, children) => (
    <MDInput
      select
      fullWidth
      SelectProps={{ native: true }}
      InputLabelProps={{ shrink: true }}
      {...props}
    >
      {children}
    </MDInput>
  );

  const learnerStep = (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={4}>
        <MDInput
          label="First name *"
          fullWidth
          value={form.first_name}
          onChange={(e) => setField("first_name", e.target.value)}
        />
      </Grid>
      <Grid item xs={12} sm={4}>
        <MDInput
          label="Second name *"
          fullWidth
          value={form.second_name}
          onChange={(e) => setField("second_name", e.target.value)}
        />
      </Grid>
      <Grid item xs={12} sm={4}>
        <MDInput
          label="Third name"
          fullWidth
          value={form.third_name}
          onChange={(e) => setField("third_name", e.target.value)}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        {selectField(
          {
            label: "Grade *",
            value: form.grade,
            onChange: (e) => setField("grade", e.target.value),
          },
          <>
            <option value="">Choose grade</option>
            {grades.map((grade) => (
              <option key={grade} value={grade}>
                Grade {grade}
              </option>
            ))}
          </>
        )}
      </Grid>
      <Grid item xs={12} sm={6}>
        {selectField(
          {
            label: "Registration type *",
            value: form.registration_type,
            onChange: (e) => setRegistrationType(e.target.value),
          },
          <>
            <option value="school">Join through my school</option>
            <option value="independent">Independent learner</option>
          </>
        )}
      </Grid>
      <Grid item xs={12} sm={6}>
        {form.registration_type === "independent" ? (
          <MDBox p={1.6} borderRadius="md" sx={{ bgcolor: "#eef4ff", height: "100%" }}>
            <MDTypography variant="caption" fontWeight="bold" sx={{ color: BRAND.blue }}>
              eduClub Independent Learners
            </MDTypography>
            <MDTypography variant="caption" color="text" display="block">
              Preview published courses, then pay to continue with tutor guidance.
            </MDTypography>
          </MDBox>
        ) : (
          selectField(
            {
              label: "School *",
              value: form.school_id,
              onChange: (e) => setField("school_id", e.target.value),
            },
            <>
              <option value="">
                {listPlaceholder(
                  schools,
                  "schools",
                  "Choose school",
                  "No schools currently accepting self-registration"
                )}
              </option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </>
          )
        )}
      </Grid>
      <Grid item xs={12} sm={6}>
        {selectField(
          {
            label: "Academic term *",
            value: form.term_id,
            onChange: (e) => setField("term_id", e.target.value),
          },
          <>
            <option value="">
              {listPlaceholder(terms, "terms", "Choose term", "No academic terms available")}
            </option>
            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.term_label || `${term.academic_year} - ${term.name}`}
                {term.is_current ? " (Current)" : term.is_active ? " (Active)" : ""}
              </option>
            ))}
          </>
        )}
      </Grid>
      <Grid item xs={12}>
        <MDInput
          type="email"
          label="Learner email *"
          fullWidth
          value={form.email}
          onChange={(e) => setField("email", e.target.value)}
          InputProps={{ startAdornment: fieldIcon("mail") }}
        />
      </Grid>
      {listsStatus === "failed" && (
        <Grid item xs={12}>
          <MDBox display="flex" alignItems="center" gap={1} flexWrap="wrap" role="alert">
            <MDTypography variant="caption" color="error">
              The school and term lists could not load. Check your internet connection.
            </MDTypography>
            <MDButton size="small" variant="outlined" color="info" onClick={loadRegistrationLists}>
              Try again
            </MDButton>
          </MDBox>
        </Grid>
      )}
      {listsStatus === "ready" && schools.length === 0 && (
        <Grid item xs={12}>
          <MDTypography variant="caption" color="text" display="block">
            Ask your school administrator to enable learner self-registration for your school.
          </MDTypography>
        </Grid>
      )}
    </Grid>
  );

  const parentStep = (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <MDInput
          label="Parent full name *"
          fullWidth
          value={form.parent_full_name}
          onChange={(e) => setField("parent_full_name", e.target.value)}
          InputProps={{ startAdornment: fieldIcon("person") }}
        />
      </Grid>
      <Grid item xs={12}>
        <MDInput
          label="Parent phone *"
          fullWidth
          value={form.parent_phone}
          onChange={(e) => setField("parent_phone", e.target.value)}
          InputProps={{ startAdornment: fieldIcon("call") }}
        />
      </Grid>
      <Grid item xs={12}>
        <MDInput
          type="email"
          label="Parent email"
          fullWidth
          value={form.parent_email}
          onChange={(e) => setField("parent_email", e.target.value)}
          InputProps={{ startAdornment: fieldIcon("mail") }}
        />
      </Grid>
    </Grid>
  );

  const consentStep = (
    <>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <PasswordField
            label="Password *"
            fullWidth
            value={form.password}
            onChange={(e) => setField("password", e.target.value)}
            startAdornment={fieldIcon("lock")}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <PasswordField
            label="Confirm password *"
            fullWidth
            value={form.confirm_password}
            onChange={(e) => setField("confirm_password", e.target.value)}
            startAdornment={fieldIcon("lock")}
          />
        </Grid>
      </Grid>
      <MDTypography
        variant="caption"
        color={issues.length ? "error" : "success"}
        display="block"
        mt={1}
      >
        {issues.length
          ? `Password needs: ${issues.join(", ")}.`
          : "Password meets the security policy."}
      </MDTypography>

      <MDBox
        display="flex"
        alignItems="center"
        gap={1.5}
        mt={2.5}
        px={2}
        py={1.5}
        borderRadius="lg"
        sx={{ backgroundColor: "#eaf1ff", color: BRAND.navy }}
      >
        <Icon sx={{ color: BRAND.blue }}>info</Icon>
        <MDTypography variant="button" sx={{ color: BRAND.navy }}>
          A parent or guardian must review and approve this learner account.
        </MDTypography>
      </MDBox>

      <MDBox mt={1.5}>
        <MDBox display="flex" alignItems="flex-start">
          <Checkbox
            checked={form.parent_consent}
            onChange={(e) => setField("parent_consent", e.target.checked)}
          />
          <MDTypography variant="caption" color="text" mt={1}>
            I am the parent or guardian and consent to eduClub collecting and using the learner,
            school, account, security, course access, competition, open course, and progress details
            needed to provide the platform.
          </MDTypography>
        </MDBox>
        <MDBox display="flex" alignItems="center">
          <Checkbox
            checked={form.consent_competition_updates}
            onChange={(e) => setField("consent_competition_updates", e.target.checked)}
          />
          <MDTypography variant="caption" color="text">
            Send updates about upcoming competitions.
          </MDTypography>
        </MDBox>
        <MDBox display="flex" alignItems="center">
          <Checkbox
            checked={form.consent_open_course_updates}
            onChange={(e) => setField("consent_open_course_updates", e.target.checked)}
          />
          <MDTypography variant="caption" color="text">
            Send updates about open courses and learning opportunities.
          </MDTypography>
        </MDBox>
      </MDBox>
    </>
  );

  const stepper = (
    <MDBox component="ol" display="flex" m={0} p={0} mb={3} sx={{ listStyle: "none" }}>
      {STEPS.map((label, index) => {
        const reached = index <= step;
        return (
          <MDBox
            component="li"
            key={label}
            aria-current={index === step ? "step" : undefined}
            flex={1}
            display="flex"
            flexDirection="column"
            alignItems="center"
            position="relative"
            textAlign="center"
          >
            {index > 0 && (
              <MDBox
                aria-hidden
                position="absolute"
                top={18}
                right="calc(50% + 24px)"
                left="calc(-50% + 24px)"
                height={3}
                borderRadius="lg"
                sx={{ backgroundColor: reached ? BRAND.blue : "#d9deeb" }}
              />
            )}
            <MDBox
              display="flex"
              alignItems="center"
              justifyContent="center"
              borderRadius="50%"
              sx={{
                width: 38,
                height: 38,
                fontWeight: 700,
                color: reached ? "#ffffff" : BRAND.muted,
                backgroundColor: reached ? BRAND.blue : "#e6eaf4",
              }}
            >
              {index < step ? <Icon fontSize="small">check</Icon> : index + 1}
            </MDBox>
            <MDTypography
              component="span"
              variant="caption"
              mt={0.75}
              sx={{
                color: index === step ? BRAND.navy : BRAND.muted,
                fontWeight: index === step ? 700 : 500,
              }}
            >
              {label}
            </MDTypography>
          </MDBox>
        );
      })}
    </MDBox>
  );

  return (
    <MDBox
      minHeight="100vh"
      sx={{ background: "linear-gradient(180deg, #f5f8ff 0%, #eaf0fc 100%)" }}
    >
      <PublicHeader />
      <MDBox
        component="main"
        width="100%"
        maxWidth="1280px"
        mx="auto"
        px={{ xs: 1.5, sm: 3 }}
        py={{ xs: 2, md: 5 }}
        display="grid"
        gridTemplateColumns={{ xs: "1fr", md: "1.15fr minmax(420px, 1fr)" }}
        alignItems="center"
        gap={{ xs: 2, md: 0 }}
      >
        <PhotoPanel
          title="Create your"
          highlight="learner account"
          subtitle="Start learning, creating and exploring new skills."
          features={FEATURES}
          showBrand={false}
        />
        <MDBox position="relative" zIndex={4} ml={{ md: -7 }}>
          <FormCard>
            {stepper}
            <FormHeading
              title="Register a learner"
              subtitle="Fill in the details below to create a learner account."
            />
            {error && (
              <MDTypography variant="caption" color="error" display="block" mb={1.5} role="alert">
                {error}
              </MDTypography>
            )}
            {message && (
              <MDTypography variant="caption" color="success" display="block" mb={1.5}>
                {message}
              </MDTypography>
            )}
            <MDBox component="form" noValidate onSubmit={submit}>
              {step === 0 && learnerStep}
              {step === 1 && parentStep}
              {lastStep && consentStep}

              {!lastStep && stillNeeded.length > 0 && (
                <MDTypography variant="caption" display="block" mt={2} sx={{ color: BRAND.muted }}>
                  Still needed: {stillNeeded.join(", ")}.
                </MDTypography>
              )}
              {lastStep && !canSubmit && (
                <MDTypography variant="caption" color="error" display="block" mt={1}>
                  Complete before registering: {missingRequirements.join("; ")}.
                </MDTypography>
              )}

              <MDBox display="flex" gap={1.5} mt={3}>
                {step > 0 && (
                  <MDButton
                    variant="outlined"
                    onClick={() => setStep(step - 1)}
                    sx={{ ...SECONDARY_BUTTON_SX, px: 3 }}
                  >
                    Back
                  </MDButton>
                )}
                <MDButton
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={lastStep ? submitting || !canSubmit : stillNeeded.length > 0}
                  sx={PRIMARY_BUTTON_SX}
                >
                  {lastStep ? (
                    <>
                      <Icon sx={{ mr: 1 }}>how_to_reg</Icon>
                      {submitting ? "Registering..." : "Register learner"}
                    </>
                  ) : (
                    <>
                      Continue
                      <Icon sx={{ ml: 1 }}>arrow_forward</Icon>
                    </>
                  )}
                </MDButton>
              </MDBox>
            </MDBox>
            <MDTypography
              component="p"
              variant="button"
              textAlign="center"
              mt={3}
              sx={{ color: BRAND.muted, fontWeight: 400 }}
            >
              Already have an account? <QuietLink to="/authentication/sign-in">Sign in</QuietLink>
            </MDTypography>
          </FormCard>
        </MDBox>
      </MDBox>
      <PublicFooter />
    </MDBox>
  );
}

export default RegistrationLanding;
