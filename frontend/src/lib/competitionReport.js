// Competition results for staff. The system administrator's report covers every
// school; a school admin's or teacher's only their own school's learners (the
// server scopes it by the signed-in account, never by anything sent here).
export function competitionReportEndpoint(role, filters = {}) {
  const params = new URLSearchParams();
  params.set("status", filters.status || "available");
  params.set("sort", filters.sort || "desc");
  params.set("stage", filters.stage || "final");
  const search = String(filters.search || "").trim();
  if (search) params.set("search", search);
  if (filters.competitionId) params.set("competition_id", filters.competitionId);
  if (filters.grade) params.set("grade", filters.grade);
  if (filters.type) params.set("type", filters.type);
  const base = role === "system_admin" ? "/competitions/report" : "/competitions/school/report";
  return `${base}?${params.toString()}`;
}

// The staff Leaderboard tab, opened on one competition's rankings when given one.
export function competitionLeaderboardPath(role, competitionId) {
  const base = role === "system_admin" ? "/system-admin/leaderboard" : "/school-admin/leaderboard";
  return competitionId ? `${base}?competition=${encodeURIComponent(competitionId)}` : base;
}

function gradeNumber(grade) {
  const digits = String(grade || "").replace(/[^0-9]/g, "");
  return digits ? Number(digits) : Number.MAX_SAFE_INTEGER;
}

// Learners with a score, grade by grade, best first. A position is within the
// learner's grade, as the report ranks it; enrolled learners with no score yet
// have no place on a leaderboard.
export function competitionRankings(rows = []) {
  return rows
    .filter((row) => row.total_score !== null && row.total_score !== undefined)
    .sort(
      (a, b) =>
        gradeNumber(a.grade) - gradeNumber(b.grade) ||
        Number(a.rank || 0) - Number(b.rank || 0) ||
        String(a.learner_name || "").localeCompare(String(b.learner_name || ""))
    );
}
