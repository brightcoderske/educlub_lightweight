import fs from "fs";
import path from "path";

const readSource = (relativePath) =>
  fs.readFileSync(path.join(__dirname, "..", relativePath), "utf8");

test("registration explains every missing requirement and supports password visibility", () => {
  const source = readSource("layouts/landing/index.js");

  expect(source).toContain("registrationIssues");
  expect(source).toContain("PasswordField");
  expect(source).toContain("Complete before registering:");
});

test("each register step lists only what that step still needs", () => {
  const { stepIssues } = require("layouts/landing/registrationValidation");
  const form = { registration_type: "school", parent_consent: false };

  expect(stepIssues(form, 0)).toEqual(
    expect.arrayContaining(["learner first name", "grade", "learner email", "school"])
  );
  expect(stepIssues(form, 0)).not.toContain("password");
  expect(stepIssues(form, 1)).toEqual(["parent or guardian name", "parent or guardian phone"]);
  expect(stepIssues(form, 2)).toEqual(
    expect.arrayContaining(["password", "parent or guardian consent"])
  );
  expect(stepIssues({ ...form, registration_type: "independent", school_id: "independent" }, 0))
    .not.toContain("school");
});

test("staff course preview stays in client-side navigation", () => {
  const builder = readSource("layouts/course-builder/index.js");
  const courses = readSource("layouts/school-admin/courses/index.js");

  expect(builder).not.toContain("window.open(");
  expect(courses).toContain("Preview as Learner");
  expect(courses).toContain("/preview");
});

test("quiz performance page supports learner search and editable marks", () => {
  const page = readSource("layouts/quiz-performance/index.js");
  const attemptCard = readSource("layouts/quiz-performance/AttemptCard.js");

  expect(page).toContain("Search learners");
  expect(page).toContain("question_marks");
  expect(page).toContain("/marks");
  expect(attemptCard).toContain("Partly right");
  expect(attemptCard).toContain("event.target.select()");
});

test("learner rich content activates interactive blocks and expandable images", () => {
  const learner = readSource("layouts/learner/module-learn/index.js");

  expect(learner).toContain("[data-interactive-toggle]");
  expect(learner).toContain("[data-interactive-answer]");
  expect(learner).toContain('target.tagName === "IMG"');
  expect(learner).toContain("setPreviewImage");
});
