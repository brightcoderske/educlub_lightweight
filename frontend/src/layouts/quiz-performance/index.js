import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";

import MDBox from "components/MDBox";
import MDInput from "components/MDInput";
import MDTypography from "components/MDTypography";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import { apiClient } from "lib/api";
import { useAppPalette } from "lib/appTheme";
import AttemptCard from "./AttemptCard";
import StatTile from "./StatTile";
import PaneDivider, { useListWidth } from "./PaneDivider";

const EMPTY_REVIEW = { test: null, attempts: [], standings: [] };

function ordinalPlace(position, participants) {
  if (!position) return "No place yet";
  return `#${position}${participants ? ` of ${participants}` : ""}`;
}

function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

/** Learners who took the quiz, each with their attempts, best score and place. */
export function learnersFrom(review) {
  const standings = new Map(
    (review.standings || []).map((standing) => [String(standing.learner_id), standing])
  );
  const byLearner = new Map();
  (review.attempts || []).forEach((attempt) => {
    const key = String(attempt.learner_id ?? attempt.full_name);
    if (!byLearner.has(key)) {
      byLearner.set(key, {
        key,
        learner_id: attempt.learner_id,
        full_name: attempt.full_name,
        grade: attempt.grade,
        stream: attempt.stream,
        attempts: [],
      });
    }
    byLearner.get(key).attempts.push(attempt);
  });
  return [...byLearner.values()]
    .map((learner) => {
      const attempts = [...learner.attempts].sort(
        (a, b) => Number(b.attempt_number) - Number(a.attempt_number)
      );
      const best = attempts.reduce(
        (top, attempt) => (!top || Number(attempt.score) > Number(top.score) ? attempt : top),
        null
      );
      const standing = standings.get(String(learner.learner_id));
      return {
        ...learner,
        attempts,
        bestAttemptId: best?.id,
        bestScore: Number(standing?.best_score ?? best?.score ?? 0),
        position: standing?.position ?? null,
        participants: standing?.participants ?? null,
      };
    })
    .sort(
      (a, b) =>
        (a.position ?? Infinity) - (b.position ?? Infinity) ||
        String(a.full_name).localeCompare(String(b.full_name))
    );
}

/**
 * A quiz's results on a page of their own: pick a competition and one of its
 * quizzes (or a weekly quiz), see every learner with their best score and
 * place, and open a learner to see and re-mark each of their attempts.
 */
function QuizPerformance() {
  const palette = useAppPalette();
  const [searchParams, setSearchParams] = useSearchParams();
  const [period, setPeriod] = useState(() =>
    searchParams.get("term") && searchParams.get("academic_year")
      ? { term: searchParams.get("term"), academic_year: searchParams.get("academic_year") }
      : null
  );
  const [tests, setTests] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [review, setReview] = useState(EMPTY_REVIEW);
  const [loading, setLoading] = useState(true);
  const [listWidth, setListWidth] = useListWidth();
  // A narrow list keeps only the name, place and best score.
  const compactList = listWidth < 300;
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filters, setFilters] = useState({
    grade: "",
    stream: "",
    search: searchParams.get("learner_name") || "",
  });

  const testId = searchParams.get("test") || "";
  const selectedTest = tests.find((test) => String(test.id) === testId) || review.test;
  const [kind, setKind] = useState(searchParams.get("kind") || "");
  const effectiveKind = kind || (selectedTest?.quiz_type === "weekly" ? "weekly" : "competition");
  const periodQuery = period
    ? new URLSearchParams({ term: period.term, academic_year: period.academic_year }).toString()
    : "";

  const setParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) =>
      value === "" || value === null || value === undefined
        ? next.delete(key)
        : next.set(key, value)
    );
    setSearchParams(next, { replace: true });
  };

  // The term: the one in the link, or the current one.
  useEffect(() => {
    if (period) return;
    apiClient
      .get("/academic/terms/current")
      .then((term) => {
        const year =
          term?.academic_year || (term?.start_date && new Date(term.start_date).getFullYear());
        setPeriod(
          term?.name && year
            ? { term: term.name, academic_year: year }
            : { term: "", academic_year: "" }
        );
      })
      .catch(() => setPeriod({ term: "", academic_year: "" }));
  }, [period]);

  useEffect(() => {
    if (!period) return;
    Promise.all([
      apiClient.get(`/quiz-tests/tests?${periodQuery}`),
      apiClient.get("/competitions").catch(() => []),
    ])
      .then(([testRows, competitionRows]) => {
        setTests(Array.isArray(testRows) ? testRows : []);
        setCompetitions(Array.isArray(competitionRows) ? competitionRows : []);
      })
      .catch((err) => setError(err.message || "Could not load this term's quizzes."));
  }, [period]);

  const loadReview = useCallback(async () => {
    if (!testId) {
      setReview(EMPTY_REVIEW);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = await apiClient.get(`/quiz-tests/tests/${testId}/attempts?${periodQuery}`);
      setReview({ ...EMPTY_REVIEW, ...next });
    } catch (err) {
      setReview(EMPTY_REVIEW);
      setError(err.message || "Could not load this quiz's results.");
    } finally {
      setLoading(false);
    }
  }, [testId, periodQuery]);

  useEffect(() => {
    if (period) loadReview();
  }, [period, loadReview]);

  // Competitions that have quizzes this term, and each one's quizzes.
  const competitionChoices = useMemo(() => {
    const names = new Map(competitions.map((competition) => [String(competition.id), competition]));
    const byCompetition = new Map();
    tests
      .filter((test) => test.quiz_type === "competition" && test.competition_id)
      .forEach((test) => {
        const key = String(test.competition_id);
        if (!byCompetition.has(key)) {
          const competition = names.get(key);
          byCompetition.set(key, {
            id: key,
            name: competition?.name || test.competition_name || `Competition ${key}`,
            active: competition ? competition.is_active !== false : true,
            activities: [],
          });
        }
        byCompetition.get(key).activities.push(test);
      });
    return [...byCompetition.values()].sort(
      (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)
    );
  }, [tests, competitions]);
  const weeklyTests = useMemo(
    () =>
      tests
        .filter((test) => test.quiz_type !== "competition")
        .sort((a, b) => Number(b.week_number || 0) - Number(a.week_number || 0)),
    [tests]
  );
  const competitionId = String(
    selectedTest?.competition_id || searchParams.get("competition") || ""
  );
  const activities =
    competitionChoices.find((choice) => choice.id === competitionId)?.activities || [];

  // Opened from a competition: its first quiz, until another is chosen.
  useEffect(() => {
    if (!testId && competitionId && activities[0]) {
      setParam({ test: activities[0].id });
    }
  }, [testId, competitionId, activities]);

  const learners = useMemo(() => learnersFrom(review), [review]);
  const gradeOptions = [
    ...new Set(learners.map((learner) => learner.grade).filter(Boolean)),
  ].sort();
  const streamOptions = [
    ...new Set(learners.map((learner) => learner.stream).filter(Boolean)),
  ].sort();
  const shown = learners.filter(
    (learner) =>
      (!filters.grade || learner.grade === filters.grade) &&
      (!filters.stream || learner.stream === filters.stream) &&
      (!filters.search ||
        String(learner.full_name || "")
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase()))
  );
  const selectedKey = searchParams.get("learner") || shown[0]?.key || "";
  const selected = learners.find((learner) => learner.key === selectedKey) || shown[0] || null;

  const stats = useMemo(() => {
    const best = shown.map((learner) => learner.bestScore);
    const passScore = Number(review.test?.pass_score || 0);
    return {
      learners: shown.length,
      average: best.length
        ? Math.round(best.reduce((sum, value) => sum + value, 0) / best.length)
        : 0,
      top: best.length ? Math.max(...best) : 0,
      passed: best.filter((value) => value >= passScore).length,
    };
  }, [shown, review.test]);

  const saveMarks = async (attempt, marks) => {
    setError("");
    setMessage("");
    try {
      const updated = await apiClient.put(
        `/quiz-tests/attempts/${attempt.id}/marks?${periodQuery}`,
        { question_marks: marks }
      );
      setMessage(
        `Saved ${attempt.full_name}'s attempt ${attempt.attempt_number}: ${updated.earned_points} / ${updated.total_points}.`
      );
      // Places move when a mark changes, so everyone's are read again.
      await loadReview();
    } catch (err) {
      setError(err.message || "Could not save these marks.");
    }
  };

  const selectSx = { minWidth: 200, flex: "1 1 200px" };
  const listSx = {
    bgcolor: palette.surface,
    border: `1px solid ${palette.border}`,
    borderRadius: "16px",
    boxShadow: "none",
    overflow: "hidden",
  };

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox py={2} sx={{ color: palette.text }}>
        <Card sx={{ ...listSx, mb: 2 }}>
          <MDBox p={{ xs: 2, md: 2.5 }} display="flex" flexDirection="column" gap={2}>
            <MDBox
              display="flex"
              justifyContent="space-between"
              alignItems="flex-start"
              gap={2}
              flexWrap="wrap"
            >
              <MDBox>
                <MDTypography variant="h4" fontWeight="bold" sx={{ color: palette.text }}>
                  {review.test?.name || selectedTest?.name || "Quiz performance"}
                </MDTypography>
                <MDTypography variant="body2" sx={{ color: palette.textMuted }}>
                  {period?.term ? `${period.term} · ${period.academic_year}. ` : ""}
                  Each learner&apos;s best attempt is their score; places are among everyone in
                  their grade who took this quiz, and move as others submit.
                </MDTypography>
              </MDBox>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={effectiveKind}
                onChange={(event, value) => value && setKind(value)}
              >
                <ToggleButton value="competition">Competitions</ToggleButton>
                <ToggleButton value="weekly">Weekly quizzes</ToggleButton>
              </ToggleButtonGroup>
            </MDBox>
            <MDBox display="flex" gap={1.5} flexWrap="wrap">
              {effectiveKind === "competition" ? (
                <>
                  <MDInput
                    select
                    label="Competition"
                    value={competitionId}
                    onChange={(event) => {
                      const choice = competitionChoices.find(
                        (item) => item.id === event.target.value
                      );
                      setParam({
                        competition: event.target.value,
                        test: choice?.activities[0]?.id || "",
                        learner: "",
                      });
                    }}
                    SelectProps={{ native: true }}
                    sx={selectSx}
                  >
                    <option value="">Choose a competition</option>
                    {competitionChoices.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        {choice.name}
                        {choice.active ? "" : " (closed)"}
                      </option>
                    ))}
                  </MDInput>
                  <MDInput
                    select
                    label="Activity"
                    value={activities.some((test) => String(test.id) === testId) ? testId : ""}
                    onChange={(event) => setParam({ test: event.target.value, learner: "" })}
                    SelectProps={{ native: true }}
                    sx={selectSx}
                    disabled={!activities.length}
                  >
                    <option value="">Choose an activity</option>
                    {activities.map((test) => (
                      <option key={test.id} value={test.id}>
                        {test.name}
                      </option>
                    ))}
                  </MDInput>
                </>
              ) : (
                <MDInput
                  select
                  label="Weekly quiz"
                  value={weeklyTests.some((test) => String(test.id) === testId) ? testId : ""}
                  onChange={(event) => setParam({ test: event.target.value, learner: "" })}
                  SelectProps={{ native: true }}
                  sx={selectSx}
                >
                  <option value="">Choose a quiz</option>
                  {weeklyTests.map((test) => (
                    <option key={test.id} value={test.id}>
                      {test.week_number ? `Week ${test.week_number} · ` : ""}
                      {test.name}
                    </option>
                  ))}
                </MDInput>
              )}
              <MDInput
                select
                label="Grade"
                value={filters.grade}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, grade: event.target.value }))
                }
                SelectProps={{ native: true }}
                sx={{ minWidth: 130 }}
              >
                <option value="">All grades</option>
                {gradeOptions.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </MDInput>
              <MDInput
                select
                label="Stream"
                value={filters.stream}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, stream: event.target.value }))
                }
                SelectProps={{ native: true }}
                sx={{ minWidth: 130 }}
              >
                <option value="">All streams</option>
                {streamOptions.map((stream) => (
                  <option key={stream} value={stream}>
                    {stream}
                  </option>
                ))}
              </MDInput>
            </MDBox>
          </MDBox>
        </Card>

        {error && (
          <MDTypography role="alert" variant="body2" color="error" mb={1.5}>
            {error}
          </MDTypography>
        )}
        {message && (
          <MDTypography variant="body2" color="success" mb={1.5}>
            {message}
          </MDTypography>
        )}

        {testId && (
          <Grid container spacing={1.5} mb={2}>
            {[
              ["groups", "Learners who took it", stats.learners],
              ["insights", "Average best score", `${stats.average}%`],
              ["emoji_events", "Top score", `${stats.top}%`],
              ["task_alt", `Passed (${Number(review.test?.pass_score || 0)}%+)`, stats.passed],
            ].map(([icon, label, value]) => (
              <Grid item xs={6} md={3} key={label}>
                <StatTile icon={icon} label={label} value={value} palette={palette} />
              </Grid>
            ))}
          </Grid>
        )}

        {!testId ? (
          <Card sx={listSx}>
            <MDBox p={4} textAlign="center">
              <Icon sx={{ fontSize: "2.5rem !important", color: palette.accent }}>leaderboard</Icon>
              <MDTypography variant="h6" sx={{ color: palette.text }}>
                Choose a competition and activity, or a weekly quiz, to see its results.
              </MDTypography>
            </MDBox>
          </Card>
        ) : (
          <MDBox
            display="flex"
            flexDirection={{ xs: "column", md: "row" }}
            alignItems={{ xs: "stretch", md: "flex-start" }}
            gap={{ xs: 2, md: 0 }}
          >
            {/* The list stays in view while a learner's attempts scroll. */}
            <MDBox
              sx={{
                width: { xs: "100%", md: listWidth },
                flex: { md: "none" },
                position: { md: "sticky" },
                top: { md: 96 },
              }}
            >
              <Card
                sx={{
                  ...listSx,
                  display: "flex",
                  flexDirection: "column",
                  maxHeight: { md: "calc(100vh - 112px)" },
                }}
              >
                <MDBox p={1.5} sx={{ borderBottom: `1px solid ${palette.border}` }}>
                  <MDInput
                    fullWidth
                    size="small"
                    label="Search learners"
                    value={filters.search}
                    onChange={(event) =>
                      setFilters((current) => ({ ...current, search: event.target.value }))
                    }
                  />
                </MDBox>
                <MDBox
                  sx={{
                    flex: 1,
                    minHeight: 0,
                    maxHeight: { xs: "50vh", md: "none" },
                    overflowY: "auto",
                  }}
                >
                  {loading ? (
                    <MDTypography variant="body2" p={2} sx={{ color: palette.textMuted }}>
                      Loading results…
                    </MDTypography>
                  ) : !shown.length ? (
                    <MDTypography variant="body2" p={2} sx={{ color: palette.textMuted }}>
                      {learners.length
                        ? "No learner matches these filters."
                        : "No one has taken this quiz yet."}
                    </MDTypography>
                  ) : (
                    shown.map((learner) => {
                      const active = selected?.key === learner.key;
                      return (
                        <MDBox
                          key={learner.key}
                          component="button"
                          type="button"
                          aria-pressed={active}
                          onClick={() => setParam({ learner: learner.key })}
                          display="flex"
                          alignItems="center"
                          gap={1.25}
                          px={1.5}
                          py={1.25}
                          sx={{
                            width: "100%",
                            border: 0,
                            borderBottom: `1px solid ${palette.borderSoft}`,
                            borderLeft: `3px solid ${active ? palette.accent : "transparent"}`,
                            bgcolor: active ? palette.accentSoft : palette.surface,
                            color: palette.text,
                            cursor: "pointer",
                            textAlign: "left",
                            font: "inherit",
                          }}
                        >
                          <MDBox
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            sx={{
                              width: 36,
                              height: 36,
                              flex: "0 0 36px",
                              borderRadius: "50%",
                              bgcolor: learner.position === 1 ? "#fbbf24" : palette.surfaceSunken,
                              color: learner.position === 1 ? "#1e1748" : palette.accentText,
                              fontWeight: 700,
                              fontSize: 13,
                            }}
                          >
                            {learner.position
                              ? `#${learner.position}`
                              : initials(learner.full_name)}
                          </MDBox>
                          <MDBox flex={1} minWidth={0}>
                            <MDTypography
                              variant="button"
                              fontWeight="bold"
                              display="block"
                              noWrap
                              sx={{ color: palette.text }}
                            >
                              {learner.full_name}
                            </MDTypography>
                            {!compactList && (
                              <MDTypography
                                variant="caption"
                                display="block"
                                noWrap
                                sx={{ color: palette.textMuted }}
                              >
                                {[learner.grade, learner.stream].filter(Boolean).join(" · ")}
                              </MDTypography>
                            )}
                          </MDBox>
                          <MDBox textAlign="right">
                            <MDTypography
                              variant="button"
                              fontWeight="bold"
                              sx={{ color: palette.text }}
                            >
                              {learner.bestScore}%
                            </MDTypography>
                            {!compactList && (
                              <MDTypography
                                variant="caption"
                                display="block"
                                sx={{ color: palette.textMuted }}
                              >
                                {learner.attempts.length}/
                                {review.test?.max_attempts || learner.attempts.length} tries
                              </MDTypography>
                            )}
                          </MDBox>
                        </MDBox>
                      );
                    })
                  )}
                </MDBox>
              </Card>
            </MDBox>
            <PaneDivider width={listWidth} onChange={setListWidth} palette={palette} />
            <MDBox flex={1} minWidth={0}>
              {selected ? (
                <Card sx={listSx}>
                  <MDBox
                    p={2}
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={2}
                    flexWrap="wrap"
                    sx={{ borderBottom: `1px solid ${palette.border}` }}
                  >
                    <MDBox>
                      <MDTypography variant="h5" fontWeight="bold" sx={{ color: palette.text }}>
                        {selected.full_name}
                      </MDTypography>
                      <MDTypography variant="caption" sx={{ color: palette.textMuted }}>
                        {[selected.grade, selected.stream].filter(Boolean).join(" · ")}
                      </MDTypography>
                    </MDBox>
                    <MDBox display="flex" gap={1} flexWrap="wrap">
                      <Chip
                        icon={<Icon>emoji_events</Icon>}
                        color="primary"
                        label={`Place ${ordinalPlace(selected.position, selected.participants)}`}
                      />
                      <Chip color="success" label={`Best ${selected.bestScore}%`} />
                      <Chip
                        variant="outlined"
                        label={`${selected.attempts.length} of ${
                          review.test?.max_attempts || selected.attempts.length
                        } attempts`}
                      />
                    </MDBox>
                  </MDBox>
                  <MDBox p={2} display="flex" flexDirection="column" gap={1.25}>
                    {selected.attempts.map((attempt) => (
                      <AttemptCard
                        key={attempt.id}
                        attempt={attempt}
                        questions={review.test?.questions || []}
                        counts={attempt.id === selected.bestAttemptId}
                        passScore={review.test?.pass_score}
                        palette={palette}
                        defaultOpen={attempt.id === selected.bestAttemptId}
                        onSave={saveMarks}
                      />
                    ))}
                  </MDBox>
                </Card>
              ) : null}
            </MDBox>
          </MDBox>
        )}
      </MDBox>
      <Footer />
    </DashboardLayout>
  );
}

export default QuizPerformance;
