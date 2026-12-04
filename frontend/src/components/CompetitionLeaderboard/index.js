import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import MDBox from "components/MDBox";
import MDInput from "components/MDInput";
import MDTypography from "components/MDTypography";
import { useAuth } from "context/AuthContext";
import { apiClient } from "lib/api";
import { competitionRankings, competitionReportEndpoint } from "lib/competitionReport";

const todayValue = new Date().toISOString().slice(0, 10);

// The competition to open on: the one the link named, else the latest that has
// started (the list comes newest first), else the first listed.
function initialCompetitionId(competitions, requested) {
  if (requested && competitions.some((item) => String(item.id) === String(requested))) {
    return String(requested);
  }
  const started = competitions.find((item) => String(item.start_date || "") <= todayValue);
  return String((started || competitions[0])?.id || "");
}

function typingResult(row) {
  if (!row.typing_wpm) return "";
  return `${row.typing_wpm} WPM${row.typing_accuracy ? ` / ${row.typing_accuracy}%` : ""}`;
}

// Rankings for one competition, for signed-in staff only: the server limits a
// school admin or teacher to their own school's learners, and shows the system
// administrator every school's.
function CompetitionLeaderboard() {
  const { user } = useAuth();
  const role = user?.role;
  const location = useLocation();
  const requested = new URLSearchParams(location.search).get("competition");
  const cardRef = useRef(null);
  const [competitions, setCompetitions] = useState([]);
  const [competitionId, setCompetitionId] = useState("");
  const [stage, setStage] = useState("final");
  const [grade, setGrade] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const showSchool = role === "system_admin";

  useEffect(() => {
    apiClient
      .get("/competitions")
      .then((list) => {
        const items = Array.isArray(list) ? list : [];
        setCompetitions(items);
        setCompetitionId(initialCompetitionId(items, requested));
      })
      .catch((err) => setError(err.message || "Failed to load competitions"));
  }, []);

  useEffect(() => {
    if (requested && cardRef.current?.scrollIntoView) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [requested]);

  useEffect(() => {
    if (!competitionId) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError("");
    apiClient
      .get(competitionReportEndpoint(role, { competitionId, stage, status: "all" }))
      .then((data) => {
        setRows(Array.isArray(data) ? data : []);
        setShowAll(false);
      })
      .catch((err) => setError(err.message || "Failed to load competition rankings"))
      .finally(() => setLoading(false));
  }, [competitionId, stage, role]);

  const ranked = useMemo(() => competitionRankings(rows), [rows]);
  const grades = useMemo(
    () => [...new Set(ranked.map((row) => row.grade).filter(Boolean))],
    [ranked]
  );
  const shown = grade ? ranked.filter((row) => row.grade === grade) : ranked;
  const visible = showAll ? shown : shown.slice(0, 10);
  const selected = competitions.find((item) => String(item.id) === competitionId);

  return (
    <Card ref={cardRef} id="competition-rankings">
      <MDBox p={2}>
        <MDTypography variant="button" fontWeight="medium" display="block" mb={1}>
          Competition Rankings
        </MDTypography>
        <MDTypography variant="caption" color="text" display="block" mb={2}>
          {showSchool
            ? "Learners from every school, ranked within their grade."
            : "Your school's learners, ranked within their grade."}
        </MDTypography>

        <Grid container spacing={2} mb={2}>
          <Grid item xs={12} md={6}>
            <MDInput
              label="Competition"
              fullWidth
              select
              value={competitionId}
              onChange={(event) => {
                setCompetitionId(event.target.value);
                setGrade("");
              }}
              SelectProps={{ native: true }}
            >
              {competitions.length === 0 && <option value="">No competitions yet</option>}
              {competitions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </MDInput>
          </Grid>
          <Grid item xs={12} md={3}>
            <MDInput
              label="Grade"
              fullWidth
              select
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              SelectProps={{ native: true }}
            >
              <option value="">All grades</option>
              {grades.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </MDInput>
          </Grid>
          <Grid item xs={12} md={3}>
            <MDInput
              label="Stage"
              fullWidth
              select
              value={stage}
              onChange={(event) => setStage(event.target.value)}
              SelectProps={{ native: true }}
            >
              <option value="final">Final</option>
              <option value="practice">Practice</option>
            </MDInput>
          </Grid>
        </Grid>

        {error && (
          <MDTypography variant="caption" color="error" display="block" mb={2}>
            {error}
          </MDTypography>
        )}

        {loading ? (
          <MDTypography variant="body2">Loading...</MDTypography>
        ) : shown.length === 0 ? (
          <MDTypography variant="body2">
            {selected ? `No scores yet for ${selected.name}.` : "Choose a competition."}
          </MDTypography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ display: "table-header-group" }}>
                <TableRow>
                  <TableCell>Position</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Grade</TableCell>
                  <TableCell>Stream</TableCell>
                  {showSchool && <TableCell>School</TableCell>}
                  <TableCell>Score</TableCell>
                  <TableCell>Quiz</TableCell>
                  <TableCell>Typing</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <MDTypography variant="body2" fontWeight="bold">
                        #{row.rank}
                        {row.participant_count ? ` of ${row.participant_count}` : ""}
                      </MDTypography>
                    </TableCell>
                    <TableCell>{row.learner_name}</TableCell>
                    <TableCell>{row.grade || "-"}</TableCell>
                    <TableCell>{row.stream || "N/A"}</TableCell>
                    {showSchool && <TableCell>{row.school_name || "-"}</TableCell>}
                    <TableCell>
                      <MDTypography variant="body2" fontWeight="bold" color="info">
                        {row.total_score}
                      </MDTypography>
                    </TableCell>
                    <TableCell>{row.quiz_score ?? "-"}</TableCell>
                    <TableCell>{typingResult(row) || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {!loading && shown.length > 10 && (
          <MDBox mt={2} textAlign="right">
            <MDTypography
              variant="button"
              color="info"
              onClick={() => setShowAll((current) => !current)}
              sx={{ cursor: "pointer" }}
            >
              {showAll ? "Show Top 10" : "See More"}
            </MDTypography>
          </MDBox>
        )}
      </MDBox>
    </Card>
  );
}

export default CompetitionLeaderboard;
