/**
 * Where a quiz's performance page is for this user, with the quiz (and its
 * term, so a past term's quiz opens in its own term) and optionally a learner.
 */
export function quizPerformancePath(user, test, extra = {}) {
  const base =
    user?.role === "system_admin"
      ? "/system-admin/quiz-performance"
      : "/school-admin/quiz-performance";
  const params = new URLSearchParams();
  if (test?.id) params.set("test", test.id);
  if (test?.term && test?.academic_year) {
    params.set("term", test.term);
    params.set("academic_year", test.academic_year);
  }
  Object.entries(extra).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  });
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** Opens a quiz's performance page in a new tab, where it has the whole window. */
export function openQuizPerformance(user, test, extra) {
  window.open(quizPerformancePath(user, test, extra), "_blank", "noopener");
}
