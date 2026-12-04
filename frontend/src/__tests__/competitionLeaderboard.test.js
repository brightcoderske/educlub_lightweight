import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import theme from "../assets/theme";
import { MaterialUIControllerProvider } from "../context";
import CompetitionLeaderboard from "../components/CompetitionLeaderboard";
import {
  competitionLeaderboardPath,
  competitionRankings,
  competitionReportEndpoint,
} from "../lib/competitionReport";
import { apiClient } from "../lib/api";

let mockUser = { role: "teacher", schoolId: 7 };
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock("../lib/api", () => ({ apiClient: { get: jest.fn() } }));

const competitions = [
  { id: 3, name: "Future Spelling Bee", start_date: "2999-01-01" },
  { id: 2, name: "Typing Sprint", start_date: "2026-01-10" },
];
const report = [
  {
    id: 1,
    learner_name: "Zawadi",
    grade: "Grade 5",
    rank: 2,
    participant_count: 2,
    total_score: 70,
  },
  {
    id: 2,
    learner_name: "Amani",
    grade: "Grade 5",
    rank: 1,
    participant_count: 2,
    total_score: 91,
  },
  {
    id: 3,
    learner_name: "Baraka",
    grade: "Grade 4",
    rank: 1,
    participant_count: 1,
    total_score: 60,
  },
  { id: 4, learner_name: "Not yet sat", grade: "Grade 4", rank: 2, total_score: null },
];

async function renderAt(url) {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <ThemeProvider theme={theme}>
        <MaterialUIControllerProvider>
          <MemoryRouter initialEntries={[url]}>
            <CompetitionLeaderboard />
          </MemoryRouter>
        </MaterialUIControllerProvider>
      </ThemeProvider>
    )
  );
  await act(async () => {});
  return { container, cleanup: () => act(() => root.unmount()) };
}

beforeEach(() => {
  apiClient.get.mockReset();
  apiClient.get.mockImplementation((url) =>
    Promise.resolve(url === "/competitions" ? competitions : report)
  );
});

test("school staff see their school's rankings for the latest started competition", async () => {
  mockUser = { role: "teacher", schoolId: 7 };
  const { container, cleanup } = await renderAt("/school-admin/leaderboard");
  const reportCall = apiClient.get.mock.calls
    .map(([url]) => url)
    .find((url) => url !== "/competitions");
  expect(reportCall).toMatch(/^\/competitions\/school\/report\?/);
  expect(reportCall).toContain("competition_id=2");
  expect(reportCall).toContain("status=all");

  const rows = [...container.querySelectorAll("tbody tr")].map((row) => row.textContent);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toContain("Baraka");
  expect(rows[1]).toContain("#1 of 2");
  expect(rows[1]).toContain("Amani");
  expect(container.textContent).not.toContain("Not yet sat");
  expect(container.textContent).not.toContain("School");
  cleanup();
});

test("the system administrator opens the linked competition across every school", async () => {
  mockUser = { role: "system_admin" };
  const { container, cleanup } = await renderAt("/system-admin/leaderboard?competition=3");
  const reportCall = apiClient.get.mock.calls
    .map(([url]) => url)
    .find((url) => url !== "/competitions");
  expect(reportCall).toMatch(/^\/competitions\/report\?/);
  expect(reportCall).toContain("competition_id=3");
  expect(container.textContent).toContain("School");
  cleanup();
});

test("competition report and leaderboard links follow the signed-in role", () => {
  expect(competitionReportEndpoint("school_admin", { search: "  amani " })).toBe(
    "/competitions/school/report?status=available&sort=desc&stage=final&search=amani"
  );
  expect(competitionLeaderboardPath("teacher", 4)).toBe("/school-admin/leaderboard?competition=4");
  expect(competitionLeaderboardPath("system_admin", "")).toBe("/system-admin/leaderboard");
  expect(competitionRankings(report).map((row) => row.learner_name)).toEqual([
    "Baraka",
    "Amani",
    "Zawadi",
  ]);
});
