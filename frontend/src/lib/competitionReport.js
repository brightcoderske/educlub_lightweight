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

/** Each grade's top `perGrade` results, grades in order, places in order. A
 * learner with no score yet has no place. */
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
