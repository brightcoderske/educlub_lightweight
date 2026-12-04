import { useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import PropTypes from "prop-types";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";
import CompetitionEditor, {
  CompetitionBanner,
  competitionSetupPath,
} from "components/CompetitionEditor";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import { useAuth } from "context/AuthContext";
import { apiClient } from "lib/api";
import { useAppPalette } from "lib/appTheme";
import { openQuizPerformance } from "layouts/quiz-performance/paths";
import StatTile from "layouts/quiz-performance/StatTile";

const today = () => new Date().toISOString().slice(0, 10);

/** Upcoming, live, ended or switched off, from the competition's dates. */
export function competitionStatus(competition, now = today()) {
  if (competition.is_active === false) return { label: "Inactive", color: "default" };
  const start = String(competition.start_date || "").slice(0, 10);
  const end = String(competition.end_date || "").slice(0, 10);
  if (end && end < now) return { label: "Ended", color: "default" };
  if (start && start > now) return { label: "Upcoming", color: "info" };
  return { label: "Live", color: "success" };
}

/** Each grade's top `perGrade` results, grades in order, places in order. */
export function rankedByGrade(rows, perGrade = 5) {
  const gradeNumber = (grade) => Number(String(grade || "").replace(/\D/g, "")) || 99;
  const shown = new Map();
  return rows
    .filter((row) => row.total_score !== null && row.total_score !== undefined)
    .sort(
      (a, b) => gradeNumber(a.grade) - gradeNumber(b.grade) || (a.rank || 9999) - (b.rank || 9999)
    )
    .filter((row) => {
      const count = shown.get(row.grade) || 0;
      shown.set(row.grade, count + 1);
      return count < perGrade;
    });
}

/** Where a competition's own page is, in the system or the school console. */
export function competitionPagePath(user, competition) {
  const base = user?.role === "system_admin" ? "/system-admin" : "/school-admin";
  return `${base}/competitions/${competition.id}`;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(String(value).slice(0, 10));
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function minutes(seconds) {
  const value = Math.round(Number(seconds || 0) / 60);
  return value ? `${value} min` : "No time limit";
}

/** One quiz or typing test of the competition, with what can be done to it. */
function ActivityRow({
  activity,
  typing,
  canManage,
  palette,
  onResults,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const facts = typing
    ? [`${activity.lesson_count} passage${activity.lesson_count === 1 ? "" : "s"}`]
    : [
        `${activity.question_count} question${activity.question_count === 1 ? "" : "s"}`,
        `${Number(activity.total_points || 0)} marks`,
        `pass ${Number(activity.pass_score || 0)}%`,
      ];
  facts.push(minutes(activity.duration_seconds), `${activity.max_attempts || 1} tries each`);
  return (
    <MDBox
      display="flex"
      flexWrap="wrap"
      alignItems="center"
      gap={2}
      p={2}
      sx={{
        borderBottom: `1px solid ${palette.borderSoft}`,
        "&:last-of-type": { borderBottom: 0 },
      }}
    >
      <MDBox
        display="flex"
        alignItems="center"
        justifyContent="center"
        sx={{
          width: 44,
          height: 44,
          borderRadius: "12px",
          bgcolor: palette.accentSoft,
          flex: "none",
        }}
      >
        <Icon sx={{ color: palette.accent }}>{typing ? "keyboard" : "quiz"}</Icon>
      </MDBox>
      <MDBox flex="1 1 260px" minWidth={0}>
        <MDBox display="flex" alignItems="center" flexWrap="wrap" gap={1}>
          <MDTypography variant="button" fontWeight="bold" sx={{ color: palette.text }}>
            {activity.name}
          </MDTypography>
          <Chip
            size="small"
            label={activity.is_published ? "Published" : "Draft"}
            color={activity.is_published ? "success" : "default"}
          />
          {activity.term && (
            <Chip
              size="small"
              variant="outlined"
              label={`${activity.term} ${activity.academic_year}`}
            />
          )}
        </MDBox>
        <MDTypography variant="caption" display="block" sx={{ color: palette.textMuted }}>
          {facts.join(" · ")}
        </MDTypography>
      </MDBox>
      <MDBox textAlign="right" sx={{ minWidth: 110 }}>
        <MDTypography variant="button" fontWeight="bold" sx={{ color: palette.text }}>
          {activity.learner_count} learner{activity.learner_count === 1 ? "" : "s"}
        </MDTypography>
        <MDTypography variant="caption" display="block" sx={{ color: palette.textMuted }}>
          {activity.attempt_count} attempt{activity.attempt_count === 1 ? "" : "s"}
        </MDTypography>
      </MDBox>
      <MDBox display="flex" flexWrap="wrap" gap={0.5}>
        {!typing && (
          <MDButton size="small" variant="outlined" color="info" onClick={onResults}>
            <Icon sx={{ mr: 0.5 }}>leaderboard</Icon> Results
          </MDButton>
        )}
        {canManage && (
          <>
            <MDButton size="small" variant="text" color="info" onClick={onEdit}>
              Edit
            </MDButton>
            <MDButton size="small" variant="text" color="dark" onClick={onDuplicate}>
              Duplicate
            </MDButton>
            <MDButton size="small" variant="text" color="error" onClick={onDelete}>
              Delete
            </MDButton>
          </>
        )}
      </MDBox>
    </MDBox>
  );
}

ActivityRow.propTypes = {
  activity: PropTypes.shape({
    name: PropTypes.string,
    is_published: PropTypes.oneOfType([PropTypes.bool, PropTypes.number]),
    term: PropTypes.string,
    academic_year: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    question_count: PropTypes.number,
    lesson_count: PropTypes.number,
    total_points: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    pass_score: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    duration_seconds: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    max_attempts: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    learner_count: PropTypes.number,
    attempt_count: PropTypes.number,
  }).isRequired,
  typing: PropTypes.bool.isRequired,
  canManage: PropTypes.bool.isRequired,
  palette: PropTypes.objectOf(PropTypes.string).isRequired,
  onResults: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDuplicate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

/**
 * One competition on a page of its own: its details, every activity in it
 * (quizzes or typing tests, in any term) with results, edit, duplicate and
 * delete, a way to add more, and the current standings.
 */
function CompetitionDetail() {
  const { competitionId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const palette = useAppPalette();
  const systemAdmin = user?.role === "system_admin";
  const consoleBase = systemAdmin ? "/system-admin" : "/school-admin";
  const setupBase = `${consoleBase}/typing-quizzes`;

  const [competition, setCompetition] = useState(null);
  const [activities, setActivities] = useState({ quizzes: [], typing_tests: [] });
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const reportQuery = new URLSearchParams({
        competition_id: competitionId,
        stage: "final",
        status: "all",
        sort: "desc",
      });
      const [list, found, rows] = await Promise.all([
        apiClient.get("/competitions"),
        apiClient.get(`/competitions/${competitionId}/activities`),
        (systemAdmin
          ? apiClient.get(`/competitions/report?${reportQuery}`)
          : apiClient.get(`/competitions/school/report?${reportQuery}`)
        ).catch(() => []),
      ]);
      const current = (Array.isArray(list) ? list : []).find(
        (item) => String(item.id) === String(competitionId)
      );
      if (!current) throw new Error("This competition was not found.");
      setCompetition(current);
      setActivities({
        quizzes: found?.quizzes || [],
        typing_tests: found?.typing_tests || [],
      });
      setStandings(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err.message || "Could not load this competition.");
    } finally {
      setLoading(false);
    }
  }, [competitionId, systemAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const typing = competition?.competition_type === "typing";
  const rows = typing ? activities.typing_tests : activities.quizzes;
  // The system administrator runs every competition; school staff their own school's.
  const canManage = Boolean(
    competition &&
      (systemAdmin ||
        (competition.school_id && Number(competition.school_id) === Number(user?.schoolId)))
  );
  const status = competition ? competitionStatus(competition) : null;
  // Places are within a grade, so the standings show each grade's top five.
  const ranked = useMemo(() => rankedByGrade(standings), [standings]);

  const addActivity = () => navigate(competitionSetupPath(setupBase, competition));
  const editActivity = (activity) => {
    const params = new URLSearchParams({ competition_id: competition.id, edit: activity.id });
    if (!typing) params.set("category", "weekly_quiz");
    if (activity.term && activity.academic_year) {
      params.set("term", activity.term);
      params.set("academic_year", activity.academic_year);
    }
    navigate(`${setupBase}?${params}`);
  };
  const duplicateActivity = async (activity) => {
    setMessage("");
    setError("");
    try {
      const copy = typing
        ? await apiClient.post(`/typing/tests/${activity.id}/duplicate`, {})
        : await apiClient.post(`/quiz-tests/tests/${activity.id}/duplicate`, {});
      setMessage(`Duplicated as "${copy?.name || activity.name}". Review it before publishing.`);
      await load();
    } catch (err) {
      setError(err.message || "Could not duplicate this activity.");
    }
  };
  const deleteActivity = async (activity) => {
    if (
      !window.confirm(
        `Delete "${activity.name}"? Its questions and every learner attempt on it are removed.`
      )
    ) {
      return;
    }
    setMessage("");
    setError("");
    try {
      if (typing) await apiClient.delete(`/typing/tests/${activity.id}`);
      else await apiClient.delete(`/quiz-tests/tests/${activity.id}`);
      setMessage(`Deleted "${activity.name}".`);
      await load();
    } catch (err) {
      setError(err.message || "Could not delete this activity.");
    }
  };

  const cardSx = {
    bgcolor: palette.surface,
    border: `1px solid ${palette.border}`,
    borderRadius: "16px",
    boxShadow: "none",
  };
  const learnersTakingPart = rows.reduce((most, row) => Math.max(most, row.learner_count), 0);
  const attempts = rows.reduce((sum, row) => sum + row.attempt_count, 0);
  const tiles = [
    ["event_note", typing ? "Typing tests" : "Activities", rows.length],
    ["how_to_reg", "Enrolled", Number(competition?.enrolled_count || 0)],
    ["groups", "Learners taking part", learnersTakingPart],
    ["replay", "Attempts", attempts],
  ];

  return (
    <DashboardLayout>
      <DashboardNavbar title={competition?.name || "Competition"} />
      <MDBox py={2} sx={{ color: palette.text }}>
        <MDButton
          component={RouterLink}
          to={`${consoleBase}/competitions`}
          variant="text"
          color="info"
          size="small"
          sx={{ mb: 1 }}
        >
          <Icon sx={{ mr: 0.5 }}>arrow_back</Icon> All competitions
        </MDButton>

        {error && (
          <MDTypography variant="button" color="error" display="block" mb={2}>
            {error}
          </MDTypography>
        )}
        {message && (
          <MDTypography variant="button" color="success" display="block" mb={2}>
            {message}
          </MDTypography>
        )}
        {loading && (
          <MDTypography variant="button" sx={{ color: palette.textMuted }}>
            Loading the competition…
          </MDTypography>
        )}

        {competition && (
          <>
            <Card sx={{ ...cardSx, p: 2.5, mb: 2 }}>
              <Grid container spacing={2.5} alignItems="center">
                <Grid item xs={12} md={3}>
                  <CompetitionBanner
                    imageUrl={competition.image_url}
                    altText={`${competition.name} banner`}
                    height="150px"
                  />
                </Grid>
                <Grid item xs={12} md={9}>
                  <MDBox display="flex" flexWrap="wrap" gap={1} mb={1}>
                    <Chip size="small" label={status.label} color={status.color} />
                    <Chip
                      size="small"
                      variant="outlined"
                      label={String(competition.competition_type || "quiz").toUpperCase()}
                    />
                    <Chip
                      size="small"
                      variant="outlined"
                      label={
                        competition.school_id ? competition.school_name || "School" : "eduClub"
                      }
                    />
                  </MDBox>
                  <MDTypography variant="h4" fontWeight="bold" sx={{ color: palette.text }}>
                    {competition.name}
                  </MDTypography>
                  {competition.description && (
                    <MDTypography variant="body2" sx={{ color: palette.textMuted }} mt={0.5}>
                      {competition.description}
                    </MDTypography>
                  )}
                  <MDBox display="flex" flexWrap="wrap" gap={3} mt={1.5}>
                    {[
                      [
                        "calendar_month",
                        `${formatDate(competition.start_date)} – ${formatDate(
                          competition.end_date
                        )}`,
                      ],
                      [
                        "school",
                        competition.eligible_grades?.length
                          ? competition.eligible_grades.join(", ")
                          : "All grades",
                      ],
                      [
                        "payments",
                        Number(competition.price_amount || 0) > 0
                          ? `${competition.currency} ${competition.price_amount}`
                          : "Free",
                      ],
                    ].map(([icon, text]) => (
                      <MDBox key={icon} display="flex" alignItems="center" gap={0.75}>
                        <Icon fontSize="small" sx={{ color: palette.accent }}>
                          {icon}
                        </Icon>
                        <MDTypography variant="button" sx={{ color: palette.text }}>
                          {text}
                        </MDTypography>
                      </MDBox>
                    ))}
                  </MDBox>
                  <MDBox display="flex" flexWrap="wrap" gap={1} mt={2}>
                    {canManage && (
                      <MDButton variant="gradient" color="info" size="small" onClick={addActivity}>
                        <Icon sx={{ mr: 0.5 }}>add</Icon>{" "}
                        {typing ? "Add typing test" : "Add activity"}
                      </MDButton>
                    )}
                    {!typing && (
                      <MDButton
                        variant="outlined"
                        color="info"
                        size="small"
                        onClick={() =>
                          openQuizPerformance(user, null, {
                            kind: "competition",
                            competition: competition.id,
                          })
                        }
                      >
                        <Icon sx={{ mr: 0.5 }}>leaderboard</Icon> Results
                      </MDButton>
                    )}
                    {canManage && (
                      <MDButton
                        variant="outlined"
                        color="dark"
                        size="small"
                        onClick={() => setEditing(true)}
                      >
                        <Icon sx={{ mr: 0.5 }}>edit</Icon> Edit details
                      </MDButton>
                    )}
                  </MDBox>
                </Grid>
              </Grid>
            </Card>

            <Grid container spacing={2} mb={2}>
              {tiles.map(([icon, label, value]) => (
                <Grid item xs={6} md={3} key={label}>
                  <StatTile icon={icon} label={label} value={value} palette={palette} />
                </Grid>
              ))}
            </Grid>

            <Grid container spacing={2}>
              <Grid item xs={12} lg={8}>
                <Card sx={cardSx}>
                  <MDBox
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    p={2}
                    sx={{ borderBottom: `1px solid ${palette.border}` }}
                  >
                    <MDTypography variant="h6" sx={{ color: palette.text }}>
                      {typing ? "Typing tests" : "Activities"}
                    </MDTypography>
                    {canManage && rows.length > 0 && (
                      <MDButton variant="text" color="info" size="small" onClick={addActivity}>
                        <Icon sx={{ mr: 0.5 }}>add</Icon> Add
                      </MDButton>
                    )}
                  </MDBox>
                  {rows.length ? (
                    rows.map((activity) => (
                      <ActivityRow
                        key={activity.id}
                        activity={activity}
                        typing={typing}
                        canManage={canManage}
                        palette={palette}
                        onResults={() =>
                          openQuizPerformance(user, activity, {
                            kind: "competition",
                            competition: competition.id,
                          })
                        }
                        onEdit={() => editActivity(activity)}
                        onDuplicate={() => duplicateActivity(activity)}
                        onDelete={() => deleteActivity(activity)}
                      />
                    ))
                  ) : (
                    <MDBox p={4} textAlign="center">
                      <Icon sx={{ fontSize: "2.5rem !important", color: palette.accent }}>
                        playlist_add
                      </Icon>
                      <MDTypography variant="h6" sx={{ color: palette.text }}>
                        Nothing set up yet
                      </MDTypography>
                      <MDTypography
                        variant="button"
                        display="block"
                        sx={{ color: palette.textMuted }}
                      >
                        {canManage
                          ? "Add the first activity learners will take in this competition."
                          : "eduClub is still setting up this competition."}
                      </MDTypography>
                      {canManage && (
                        <MDButton
                          variant="gradient"
                          color="info"
                          size="small"
                          sx={{ mt: 2 }}
                          onClick={addActivity}
                        >
                          <Icon sx={{ mr: 0.5 }}>add</Icon>{" "}
                          {typing ? "Add typing test" : "Add activity"}
                        </MDButton>
                      )}
                    </MDBox>
                  )}
                </Card>
              </Grid>

              <Grid item xs={12} lg={4}>
                <Card sx={cardSx}>
                  <MDBox p={2} sx={{ borderBottom: `1px solid ${palette.border}` }}>
                    <MDTypography variant="h6" sx={{ color: palette.text }}>
                      Standings
                    </MDTypography>
                    <MDTypography variant="caption" sx={{ color: palette.textMuted }}>
                      Top five in each grade. Places move as others submit.
                    </MDTypography>
                  </MDBox>
                  {ranked.length ? (
                    <Table size="small">
                      <TableHead sx={{ display: "table-header-group" }}>
                        <TableRow>
                          <TableCell>Place</TableCell>
                          <TableCell>Learner</TableCell>
                          <TableCell align="right">Score</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {ranked.map((row, index) => [
                          index === 0 || ranked[index - 1].grade !== row.grade ? (
                            <TableRow key={`grade-${row.grade}`}>
                              <TableCell
                                colSpan={3}
                                sx={{ bgcolor: palette.surfaceSunken, py: 0.75 }}
                              >
                                <MDTypography
                                  variant="caption"
                                  fontWeight="bold"
                                  sx={{ color: palette.accentText }}
                                >
                                  {row.grade || "No grade"}
                                </MDTypography>
                              </TableCell>
                            </TableRow>
                          ) : null,
                          <TableRow key={`${row.learner_id}-${row.id || ""}`}>
                            <TableCell>
                              <Chip
                                size="small"
                                color={row.rank === 1 ? "warning" : "default"}
                                label={row.rank ? `#${row.rank}` : "-"}
                              />
                            </TableCell>
                            <TableCell>
                              <MDTypography
                                variant="button"
                                display="block"
                                sx={{ color: palette.text }}
                              >
                                {row.learner_name}
                              </MDTypography>
                              <MDTypography variant="caption" sx={{ color: palette.textMuted }}>
                                {row.stream || ""}
                              </MDTypography>
                            </TableCell>
                            <TableCell align="right">
                              <MDTypography
                                variant="button"
                                fontWeight="bold"
                                sx={{ color: palette.text }}
                              >
                                {Number(row.total_score)}
                                {typing ? "" : "%"}
                              </MDTypography>
                            </TableCell>
                          </TableRow>,
                        ])}
                      </TableBody>
                    </Table>
                  ) : (
                    <MDTypography
                      variant="button"
                      display="block"
                      p={2}
                      sx={{ color: palette.textMuted }}
                    >
                      No results yet. They appear here as learners submit.
                    </MDTypography>
                  )}
                </Card>
              </Grid>
            </Grid>

            <Dialog open={editing} onClose={() => setEditing(false)} maxWidth="md" fullWidth>
              <CompetitionEditor
                editing={editing ? competition : null}
                schoolRun={!systemAdmin}
                setupPath={setupBase}
                stayAfterSave
                onSaved={async () => {
                  setEditing(false);
                  setMessage("Competition details saved.");
                  await load();
                }}
                onCancel={() => setEditing(false)}
              />
            </Dialog>
          </>
        )}
      </MDBox>
      <Footer />
    </DashboardLayout>
  );
}

export default CompetitionDetail;
