import { useNavigate } from "react-router-dom";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";
import {
  ACCENT_GRADIENT,
  AMBER_BUTTON_SX,
  BRAND,
  BrandWave,
  ON_DARK_OUTLINE_SX,
  PRIMARY_BUTTON_SX,
} from "components/Brand";

/**
 * The visual bands on the home page, between the hero and the written sections.
 *
 * These sit above the existing `page.sections` copy rather than replacing it:
 * that copy carries the page's search value, so it stays exactly where it was.
 * Every card here links to a real public route.
 */

const PERSONAS = [
  ["Coder", "Build games and apps", "code", "#1d4ed8", "#e8efff", "/courses"],
  ["AI Explorer", "Discover smart technology", "smart_toy", "#b45309", "#fff4d6", "/courses"],
  ["Web Creator", "Bring ideas online", "web", "#1d4ed8", "#e8efff", "/courses"],
  ["Digital Designer", "Create bold visuals", "brush", "#b45309", "#fff4d6", "/courses"],
  ["Data Thinker", "Find stories in numbers", "insights", "#1d4ed8", "#e8efff", "/quizzes"],
  ["Fast Typist", "Type with speed and accuracy", "keyboard", "#b45309", "#fff4d6", "/typing"],
];

const STEPS = [
  ["Learn", "Structured courses in Scratch, Python, web and more.", "menu_book", "#1d4ed8", "#e8efff"],
  ["Practise", "Improve with typing lessons, quizzes and challenges.", "keyboard", "#b45309", "#fff4d6"],
  ["Build", "Create real projects and bring your ideas to life.", "construction", "#1d4ed8", "#e8efff"],
  ["Compete", "Join competitions and represent your school.", "emoji_events", "#b45309", "#fff4d6"],
  ["Grow", "Earn badges and achievements as you learn.", "trending_up", "#1d4ed8", "#e8efff"],
];

const NAVY_CARD = ACCENT_GRADIENT;
const BLUE_CARD = `linear-gradient(140deg, ${BRAND.blue} 0%, #2b5ee8 100%)`;

const EXPLORE = [
  [
    "My Typing Tutor",
    "Build speed. Improve accuracy. Beat your personal best.",
    "Start Typing",
    "/typing",
    NAVY_CARD,
    "keyboard",
  ],
  [
    "Courses",
    "Step-by-step courses for beginners to advanced learners.",
    "Explore Courses",
    "/courses",
    NAVY_CARD,
    "school",
  ],
  [
    "Challenges & Quizzes",
    "Test what you know with daily quizzes and challenges.",
    "Try a Quiz",
    "/quizzes",
    BLUE_CARD,
    "quiz",
  ],
  [
    "Competitions",
    "Represent your school. Compete. Win. Make your name.",
    "View Competitions",
    "/competitions",
    BLUE_CARD,
    "emoji_events",
  ],
  [
    "Holiday Bootcamps",
    "Build something amazing during the holidays.",
    "See Bootcamps",
    "/holiday-bootcamps",
    BLUE_CARD,
    "rocket_launch",
  ],
];

function SectionHeading({ title, subtitle }) {
  return (
    <MDBox textAlign="center" mb={3}>
      <MDTypography component="h2" variant="h3" fontWeight="bold" sx={{ color: BRAND.navy }}>
        {title}
      </MDTypography>
      {subtitle && (
        <MDTypography variant="body2" mt={0.75} sx={{ color: BRAND.muted }}>
          {subtitle}
        </MDTypography>
      )}
    </MDBox>
  );
}

const LAB_POINTS = [
  "Ready-made courses",
  "Learner progress tracking",
  "Competitions and challenges",
  "Projects and assessments",
];

// A sketch of the school dashboard, drawn rather than screenshotted so it stays
// legible at any width and costs nothing to load. The figures are sample values
// illustrating the product, like any product screenshot on a marketing page.
function DashboardSketch() {
  return (
    <MDBox
      aria-hidden
      sx={{
        borderRadius: "14px",
        border: "1px solid #2c47a8",
        bgcolor: "#132a85",
        overflow: "hidden",
        boxShadow: "0 24px 60px rgba(3,10,40,0.35)",
      }}
    >
      <MDBox
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: "1px solid #2c47a8",
          display: "flex",
          alignItems: "center",
          gap: 0.75,
        }}
      >
        <Icon sx={{ color: BRAND.amber }} fontSize="small">
          dashboard
        </Icon>
        <MDTypography variant="caption" sx={{ color: "#c7d2fe" }}>
          School Dashboard
        </MDTypography>
      </MDBox>

      <MDBox p={2}>
        <Grid container spacing={1.25}>
          {[
            ["320", "Learners"],
            ["12", "Courses"],
            ["8", "Challenges"],
            ["3", "Competitions"],
          ].map(([value, label]) => (
            <Grid item xs={6} sm={3} key={label}>
              <MDBox
                sx={{
                  p: 1.25,
                  borderRadius: "10px",
                  bgcolor: "#1a3596",
                  border: "1px solid #2c47a8",
                }}
              >
                <MDTypography variant="h6" sx={{ color: "#fff", fontWeight: 800, lineHeight: 1.1 }}>
                  {value}
                </MDTypography>
                <MDTypography variant="caption" sx={{ color: "#c7d2fe" }}>
                  {label}
                </MDTypography>
              </MDBox>
            </Grid>
          ))}
        </Grid>

        <MDBox
          sx={{
            mt: 1.5,
            p: 1.5,
            borderRadius: "10px",
            bgcolor: "#1a3596",
            border: "1px solid #2c47a8",
          }}
        >
          <MDTypography variant="caption" sx={{ color: "#c7d2fe", display: "block", mb: 1 }}>
            Learner progress
          </MDTypography>
          {/* A rising trend line, drawn as bars so it needs no chart library. */}
          <MDBox display="flex" alignItems="flex-end" gap={0.75} sx={{ height: 64 }}>
            {[28, 34, 30, 46, 52, 48, 62, 70, 66, 80, 88, 96].map((value, index) => (
              <MDBox
                key={`${value}-${index}`}
                sx={{
                  flex: 1,
                  height: `${value}%`,
                  borderRadius: "3px 3px 1px 1px",
                  background: `linear-gradient(${BRAND.amber}, #f59e0b)`,
                }}
              />
            ))}
          </MDBox>
        </MDBox>
      </MDBox>
    </MDBox>
  );
}

function SchoolLabBand() {
  const navigate = useNavigate();

  return (
    <MDBox sx={{ bgcolor: "#ffffff" }}>
      <MDBox px={{ xs: 2, md: 6, lg: 10 }} py={{ xs: 5, md: 8 }} maxWidth="1440px" mx="auto">
        <Grid container spacing={{ xs: 3, md: 6 }} alignItems="center">
          <Grid item xs={12} md={6}>
            <MDTypography
              component="h2"
              variant="h3"
              fontWeight="bold"
              sx={{ color: BRAND.navy, fontSize: { xs: "1.6rem", md: "2.2rem" }, lineHeight: 1.2 }}
            >
              Turn your computer lab into a{" "}
              <MDBox
                component="span"
                sx={{ color: BRAND.blue }}
              >
                future-skills lab.
              </MDBox>
            </MDTypography>
            <MDTypography variant="body2" mt={1.5} sx={{ color: BRAND.muted, lineHeight: 1.6 }}>
              Everything your school needs to run an exciting coding and digital-skills programme.
            </MDTypography>

            <MDBox mt={2}>
              {LAB_POINTS.map((point) => (
                <MDBox key={point} display="flex" alignItems="center" gap={1} mt={1}>
                  <Icon sx={{ color: BRAND.blue }} fontSize="small">
                    check_circle
                  </Icon>
                  <MDTypography variant="body2" sx={{ color: BRAND.navy }}>
                    {point}
                  </MDTypography>
                </MDBox>
              ))}
            </MDBox>

            <MDButton
              variant="contained"
              sx={{ ...PRIMARY_BUTTON_SX, mt: 3, px: 3 }}
              onClick={() => navigate("/for-schools")}
            >
              Bring eduClub to your school
            </MDButton>
          </Grid>

          <Grid item xs={12} md={6}>
            <DashboardSketch />
          </Grid>
        </Grid>
      </MDBox>
    </MDBox>
  );
}

function ClosingCta() {
  const navigate = useNavigate();

  return (
    <MDBox>
      <BrandWave />
      <MDBox
        sx={{ backgroundColor: BRAND.navy }}
        px={{ xs: 2, md: 6 }}
        py={{ xs: 5, md: 7 }}
        textAlign="center"
      >
        <MDTypography
          component="h2"
          variant="h3"
          fontWeight="bold"
          sx={{ color: "#fff", fontSize: { xs: "1.6rem", md: "2.3rem" }, lineHeight: 1.2 }}
        >
          Every child can create with technology.
        </MDTypography>
        <MDTypography variant="body2" mt={1.25} sx={{ color: "rgba(255,255,255,.86)" }}>
          Give them somewhere to start.
        </MDTypography>
        <MDBox display="flex" flexWrap="wrap" gap={1.25} justifyContent="center" mt={3}>
          <MDButton
            variant="contained"
            sx={{ ...AMBER_BUTTON_SX, px: 3 }}
            onClick={() => navigate("/register")}
          >
            Start learning free
          </MDButton>
          <MDButton
            variant="outlined"
            sx={{ ...ON_DARK_OUTLINE_SX, px: 3 }}
            onClick={() => navigate("/for-schools")}
          >
            eduClub for schools
          </MDButton>
        </MDBox>
      </MDBox>
    </MDBox>
  );
}

function HomeSections() {
  const navigate = useNavigate();

  return (
    <>
      <MDBox px={{ xs: 2, md: 6, lg: 10 }} py={{ xs: 5, md: 8 }} maxWidth="1440px" mx="auto">
        <SectionHeading
          title="What will you become?"
          subtitle="Explore fun paths and discover your passion."
        />
        <Grid container spacing={2}>
          {PERSONAS.map(([label, description, icon, colour, tint, path]) => (
            <Grid item xs={6} sm={4} md={2} key={label}>
              <Card
                component="button"
                type="button"
                sx={{
                  width: "100%",
                  height: "100%",
                  minHeight: { xs: 170, md: 190 },
                  border: "1px solid #e8eaf2",
                  background: `linear-gradient(160deg, #fff 45%, ${tint})`,
                  cursor: "pointer",
                  font: "inherit",
                  transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
                  "&:hover": {
                    transform: "translateY(-5px)",
                    boxShadow: `0 16px 32px ${colour}22`,
                    borderColor: `${colour}55`,
                  },
                  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                }}
                onClick={() => navigate(path)}
              >
                <MDBox p={{ xs: 2, md: 2.25 }} textAlign="left" width="100%">
                  <Icon
                    sx={{
                      color: colour,
                      bgcolor: tint,
                      p: 1.25,
                      width: 52,
                      height: 52,
                      borderRadius: "14px",
                      fontSize: "26px !important",
                    }}
                  >
                    {icon}
                  </Icon>
                  <MDTypography variant="button" fontWeight="bold" display="block" mt={1.75}>
                    {label}
                  </MDTypography>
                  <MDTypography variant="caption" sx={{ color: BRAND.muted, display: "block", mt: 0.5, lineHeight: 1.45 }}>
                    {description}
                  </MDTypography>
                  <MDTypography variant="caption" sx={{ color: colour, display: "block", mt: 1.25, fontWeight: 800 }}>
                    Explore path →
                  </MDTypography>
                </MDBox>
              </Card>
            </Grid>
          ))}
        </Grid>
      </MDBox>

      <MDBox sx={{ bgcolor: "#ffffff" }}>
        <MDBox px={{ xs: 2, md: 6, lg: 10 }} py={{ xs: 5, md: 8 }} maxWidth="1440px" mx="auto">
          <SectionHeading
            title="One platform. Many ways to grow."
            subtitle="A clear journey from first lesson to proud achievement."
          />
          <Grid container spacing={2}>
            {STEPS.map(([title, body, icon, colour, tint], index) => (
              <Grid item xs={12} sm={6} md key={title}>
                <MDBox
                  sx={{
                    height: "100%",
                    minHeight: 180,
                    p: 2.25,
                    borderRadius: "18px",
                    bgcolor: "#fff",
                    border: "1px solid #e7e9f2",
                    boxShadow: "0 10px 28px rgba(16,24,40,.06)",
                  }}
                >
                  <MDBox display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <MDBox
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: "14px",
                        bgcolor: tint,
                        color: colour,
                        display: "grid",
                        placeItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Icon sx={{ color: colour }}>{icon}</Icon>
                    </MDBox>
                    <MDBox
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: "50%",
                        bgcolor: BRAND.navy,
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontSize: "0.85rem",
                        fontWeight: 700,
                      }}
                    >
                      {index + 1}
                    </MDBox>
                  </MDBox>
                  <MDTypography variant="h6" fontWeight="bold" sx={{ color: BRAND.navy }}>
                    {title}
                  </MDTypography>
                  <MDTypography variant="body2" sx={{ color: BRAND.muted, mt: 0.75, lineHeight: 1.55 }}>
                    {body}
                  </MDTypography>
                </MDBox>
              </Grid>
            ))}
          </Grid>
        </MDBox>
      </MDBox>

      <MDBox px={{ xs: 2, md: 6, lg: 10 }} py={{ xs: 5, md: 8 }} maxWidth="1440px" mx="auto">
        <SectionHeading
          title="Explore eduClub"
          subtitle="Choose what you want to learn, practise or achieve today."
        />
        <Grid container spacing={2}>
          {EXPLORE.map(([title, body, cta, path, background, icon], index) => (
            <Grid item xs={12} sm={6} lg={index < 2 ? 6 : 4} key={title}>
              <MDBox
                component="button"
                type="button"
                onClick={() => navigate(path)}
                sx={{
                  width: "100%",
                  height: "100%",
                  minHeight: { xs: 210, md: index < 2 ? 230 : 210 },
                  textAlign: "left",
                  border: 0,
                  cursor: "pointer",
                  font: "inherit",
                  p: { xs: 2.5, md: 3 },
                  borderRadius: "20px",
                  background,
                  color: "#fff",
                  display: "flex",
                  flexDirection: "column",
                  position: "relative",
                  overflow: "hidden",
                  boxShadow: "0 16px 34px rgba(16,24,40,.16)",
                  transition: "transform 160ms ease, box-shadow 160ms ease",
                  borderBottom: `5px solid ${BRAND.amber}`,
                  "&:hover": {
                    transform: "translateY(-5px)",
                    boxShadow: "0 22px 42px rgba(16,24,40,.24)",
                  },
                  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                }}
              >
                <MDBox
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: "14px",
                    bgcolor: "rgba(255,255,255,.16)",
                    display: "grid",
                    placeItems: "center",
                    mb: 2,
                  }}
                >
                  <Icon sx={{ color: "#fff" }}>{icon}</Icon>
                </MDBox>
                <MDTypography variant="h6" sx={{ color: "#fff", fontWeight: 800 }}>
                  {title}
                </MDTypography>
                <MDTypography
                  variant="body2"
                  sx={{ color: "rgba(255,255,255,.88)", display: "block", mt: 0.75, flex: 1, lineHeight: 1.55 }}
                >
                  {body}
                </MDTypography>
                <MDTypography variant="button" sx={{ color: "#fff", fontWeight: 800, mt: 2, position: "relative", zIndex: 1 }}>
                  {cta} →
                </MDTypography>
              </MDBox>
            </Grid>
          ))}
        </Grid>
      </MDBox>
    </>
  );
}

// Rendered after the written sections: the school pitch and the closing call to
// action belong at the end of the page, not between the discovery bands and the
// copy.
export function HomeClosing() {
  return (
    <>
      <SchoolLabBand />
      <ClosingCta />
    </>
  );
}

export default HomeSections;
