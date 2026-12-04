const test = require("node:test");
const assert = require("node:assert/strict");

// The service with every query recorded; `answer` decides each reply.
function serviceWith(answer) {
  const calls = [];
  const configPath = require.resolve("../src/config");
  const original = require.cache[configPath];
  require.cache[configPath] = {
    id: configPath,
    filename: configPath,
    loaded: true,
    exports: {
      query: async (sql, params) => {
        calls.push({ sql: sql.replace(/\s+/g, " ").trim(), params });
        return answer(sql, params) || { rows: [] };
      },
    },
  };
  delete require.cache[require.resolve("../src/services/competitionActivities.service")];
  const service = require("../src/services/competitionActivities.service");
  require.cache[configPath] = original;
  return { service, calls };
}

test("a competition's activities come from every term, with counts", async () => {
  const { service, calls } = serviceWith((sql) => {
    if (sql.includes("FROM competitions")) return { rows: [{ id: 4, school_id: null }] };
    if (sql.includes("FROM quiz_tests")) {
      return { rows: [{ id: 11, name: "Round 1", question_count: "3", attempt_count: "5", learner_count: "2" }] };
    }
    return { rows: [] };
  });
  const result = await service.listCompetitionActivities({ role: "system_admin" }, "4");
  assert.deepEqual(result.quizzes, [
    { id: 11, name: "Round 1", question_count: 3, attempt_count: 5, learner_count: 2 },
  ]);
  assert.deepEqual(result.typing_tests, []);
  const quizSql = calls.find((call) => call.sql.includes("FROM quiz_tests")).sql;
  assert.doesNotMatch(quizSql, /qt\.term =/);
  assert.doesNotMatch(quizSql, /school_id = \$2/);
});

test("school staff see their own learners, and not another school's competition", async () => {
  const { service, calls } = serviceWith((sql) =>
    sql.includes("FROM competitions") ? { rows: [{ id: 4, school_id: 7 }] } : { rows: [] }
  );
  const staff = { role: "teacher", schoolId: 7 };
  await service.listCompetitionActivities(staff, 4);
  const quizCall = calls.find((call) => call.sql.includes("FROM quiz_tests"));
  assert.deepEqual(quizCall.params, [4, 7]);
  assert.match(quizCall.sql, /l\.school_id = \$2/);

  await assert.rejects(
    service.listCompetitionActivities({ role: "school_admin", schoolId: 8 }, 4),
    (error) => error.status === 404
  );
  await assert.rejects(
    service.listCompetitionActivities({ role: "learner" }, 4),
    (error) => error.status === 403
  );
});
