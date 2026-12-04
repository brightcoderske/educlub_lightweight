/**
=========================================================
* eduClub LMS - Dashboard Routes
=========================================================

* Copyright 2024 eduClub
*/

import { lazy } from "react";

// Route modules are loaded on demand so each role downloads only the screens it opens.
const SystemAdminDashboard = lazy(() => import("layouts/system-admin"));
const SystemAdminSchools = lazy(() => import("layouts/system-admin/schools"));
const SystemAdminLearners = lazy(() => import("layouts/system-admin/learners"));
const SystemAdminSchoolAdmins = lazy(() => import("layouts/system-admin/school-admins"));
const SystemAdminCourses = lazy(() => import("layouts/system-admin/courses"));
const CourseBuilder = lazy(() => import("layouts/course-builder"));
const CourseReviews = lazy(() => import("layouts/course-reviews"));
const SystemAdminAcademic = lazy(() => import("layouts/system-admin/academic"));
const SystemAdminCompetitions = lazy(() => import("layouts/system-admin/competitions"));
const SystemAdminReports = lazy(() => import("layouts/system-admin/reports"));
const SystemAdminCertificates = lazy(() => import("layouts/system-admin/certificates"));
const SystemAdminAiSettings = lazy(() => import("layouts/system-admin/ai-settings"));
const SchoolAdminDashboard = lazy(() => import("layouts/school-admin"));
const SchoolAdminLearners = lazy(() => import("layouts/school-admin/learners"));
const SchoolAdminAllocations = lazy(() => import("layouts/school-admin/allocations"));
const SchoolAdminCertificates = lazy(() => import("layouts/school-admin/certificates"));
const SchoolSettings = lazy(() => import("layouts/school-admin/settings"));
const SchoolAdminCompetitions = lazy(() => import("layouts/school-admin/competitions"));
const SchoolAdminProgress = lazy(() => import("layouts/school-admin/progress"));
const TypingTutorReport = lazy(() => import("layouts/school-admin/typing-tutor"));
const LearnerDashboard = lazy(() => import("layouts/learner"));
const LearnerCertificates = lazy(() => import("layouts/learner/certificates"));
const LearnerCompetitions = lazy(() => import("layouts/learner/competitions"));
const MyTypingTutor = lazy(() => import("layouts/learner/typing-tutor"));
const CourseOverview = lazy(() => import("layouts/learner/course-overview"));
const ModuleLearn = lazy(() => import("layouts/learner/module-learn"));
const LearnerProgress = lazy(() => import("layouts/learner/progress"));
const LearnerProfile = lazy(() => import("layouts/learner/profile"));
const WeeklyLearning = lazy(() => import("layouts/weekly-learning"));
const QuizPerformance = lazy(() => import("layouts/quiz-performance"));
const CompetitionDetail = lazy(() => import("layouts/competition-detail"));
const SignIn = lazy(() => import("layouts/authentication/sign-in"));
const ResetPassword = lazy(() => import("layouts/authentication/reset-password"));
const ForgotPassword = lazy(() => import("layouts/authentication/forgot-password"));
const SetPassword = lazy(() => import("layouts/authentication/set-password"));
const PrivacyConsent = lazy(() => import("layouts/authentication/privacy-consent"));
const RegistrationLanding = lazy(() => import("layouts/landing"));
const PublicSite = lazy(() => import("layouts/public-site"));
const PublicNotFound = lazy(() =>
  import("layouts/public-site").then((module) => ({ default: module.PublicNotFound }))
);
import { PUBLIC_ALIASES, PUBLIC_PAGE_PATHS } from "layouts/public-site/publicPages";
const Reports = lazy(() => import("layouts/school-admin/reports"));
const Leaderboard = lazy(() => import("layouts/school-admin/leaderboard"));
const Courses = lazy(() => import("layouts/school-admin/courses"));
const TeacherDashboard = lazy(() => import("layouts/teacher"));
const Teachers = lazy(() => import("layouts/school-admin/teachers"));

// @mui icons
import Icon from "@mui/material/Icon";

const publicContentRoutes = [
  ...PUBLIC_PAGE_PATHS.map((route) => ({
    type: "collapse",
    name: "eduClub",
    key: `public-${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}`,
    icon: <Icon fontSize="small">public</Icon>,
    route,
    component: <PublicSite />,
    public: true,
    hidden: true,
  })),
  ...Object.keys(PUBLIC_ALIASES)
    .filter((route) => route !== "/authentication/sign-in")
    .map((route) => ({
      type: "collapse",
      name: "eduClub",
      key: `public-alias-${route.slice(1).replaceAll("/", "-")}`,
      icon: <Icon fontSize="small">public</Icon>,
      route,
      component: <PublicSite />,
      public: true,
      hidden: true,
    })),
];

const routes = [
  ...publicContentRoutes,
  {
    type: "collapse",
    name: "Register",
    key: "register",
    icon: <Icon fontSize="small">how_to_reg</Icon>,
    route: "/register",
    component: <RegistrationLanding />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Log In",
    key: "login",
    icon: <Icon fontSize="small">login</Icon>,
    route: "/login",
    component: <SignIn />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Sign In",
    key: "sign-in",
    icon: <Icon fontSize="small">login</Icon>,
    route: "/authentication/sign-in",
    component: <SignIn />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Page Not Found",
    key: "public-not-found",
    icon: <Icon fontSize="small">error_outline</Icon>,
    route: "*",
    component: <PublicNotFound />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "System Admin",
    key: "system-admin",
    icon: <Icon fontSize="small">admin_panel_settings</Icon>,
    route: "/system-admin",
    component: <SystemAdminDashboard />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Typing / Quizzes",
    key: "system-admin-weekly-learning",
    icon: <Icon fontSize="small">keyboard</Icon>,
    route: "/system-admin/typing-quizzes",
    component: <WeeklyLearning />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Quiz Performance",
    key: "system-admin-quiz-performance",
    icon: <Icon fontSize="small">leaderboard</Icon>,
    route: "/system-admin/quiz-performance",
    component: <QuizPerformance />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Schools",
    key: "system-admin-schools",
    icon: <Icon fontSize="small">business</Icon>,
    route: "/system-admin/schools",
    component: <SystemAdminSchools />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Learners",
    key: "system-admin-learners",
    icon: <Icon fontSize="small">groups</Icon>,
    route: "/system-admin/learners",
    component: <SystemAdminLearners />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "School Staff",
    key: "system-admin-school-admins",
    icon: <Icon fontSize="small">manage_accounts</Icon>,
    route: "/system-admin/school-admins",
    component: <SystemAdminSchoolAdmins />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Courses",
    key: "system-admin-courses",
    icon: <Icon fontSize="small">menu_book</Icon>,
    route: "/system-admin/courses",
    component: <SystemAdminCourses />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Course Builder",
    key: "system-admin-course-builder",
    icon: <Icon fontSize="small">construction</Icon>,
    route: "/system-admin/courses/:templateId/builder",
    component: <CourseBuilder />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Template Preview",
    key: "system-admin-course-preview",
    icon: <Icon fontSize="small">visibility</Icon>,
    route: "/system-admin/courses/:templateId/preview",
    component: <CourseOverview />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Template Module Preview",
    key: "system-admin-module-preview",
    icon: <Icon fontSize="small">play_circle</Icon>,
    route: "/system-admin/courses/:templateId/preview/modules/:moduleId/learn",
    component: <ModuleLearn />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Course Preview",
    key: "school-admin-course-preview",
    icon: <Icon fontSize="small">visibility</Icon>,
    route: "/school-admin/courses/:courseId/preview",
    component: <CourseOverview />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Module Preview",
    key: "school-admin-module-preview",
    icon: <Icon fontSize="small">play_circle</Icon>,
    route: "/school-admin/courses/:courseId/preview/modules/:moduleId/learn",
    component: <ModuleLearn />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Course Reviews",
    key: "system-admin-course-reviews",
    icon: <Icon fontSize="small">reviews</Icon>,
    route: "/system-admin/courses/:templateId/reviews",
    component: <CourseReviews />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Academic",
    key: "system-admin-academic",
    icon: <Icon fontSize="small">calendar_month</Icon>,
    route: "/system-admin/academic",
    component: <SystemAdminAcademic />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Competitions",
    key: "system-admin-competitions",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/system-admin/competitions",
    component: <SystemAdminCompetitions />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Competition",
    key: "system-admin-competition-detail",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/system-admin/competitions/:competitionId",
    component: <CompetitionDetail />,
    roles: ["system_admin"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Leaderboard",
    key: "system-admin-leaderboard",
    icon: <Icon fontSize="small">leaderboard</Icon>,
    route: "/system-admin/leaderboard",
    component: <Leaderboard />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Reports",
    key: "system-admin-reports",
    icon: <Icon fontSize="small">assessment</Icon>,
    route: "/system-admin/reports",
    component: <SystemAdminReports />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "Certificates",
    key: "system-admin-certificates",
    icon: <Icon fontSize="small">workspace_premium</Icon>,
    route: "/system-admin/certificates",
    component: <SystemAdminCertificates />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "AI Settings",
    key: "system-admin-ai-settings",
    icon: <Icon fontSize="small">psychology</Icon>,
    route: "/system-admin/ai-settings",
    component: <SystemAdminAiSettings />,
    roles: ["system_admin"],
  },
  {
    type: "collapse",
    name: "School Admin",
    key: "school-admin",
    icon: <Icon fontSize="small">school</Icon>,
    route: "/school-admin",
    component: <SchoolAdminDashboard />,
    roles: ["school_admin"],
  },
  {
    type: "collapse",
    name: "Teacher Dashboard",
    key: "teacher-dashboard",
    icon: <Icon fontSize="small">space_dashboard</Icon>,
    route: "/teacher",
    component: <TeacherDashboard />,
    roles: ["teacher"],
  },
  {
    type: "collapse",
    name: "Teachers",
    key: "school-admin-teachers",
    icon: <Icon fontSize="small">co_present</Icon>,
    route: "/school-admin/teachers",
    component: <Teachers />,
    roles: ["school_admin"],
  },
  {
    type: "collapse",
    name: "Learners",
    key: "school-admin-learners",
    icon: <Icon fontSize="small">groups</Icon>,
    route: "/school-admin/learners",
    component: <SchoolAdminLearners />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Typing Tutor",
    key: "school-admin-typing-tutor",
    icon: <Icon fontSize="small">keyboard_alt</Icon>,
    route: "/school-admin/typing-tutor",
    component: <TypingTutorReport />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Allocations",
    key: "school-admin-allocations",
    icon: <Icon fontSize="small">assignment_ind</Icon>,
    route: "/school-admin/allocations",
    component: <SchoolAdminAllocations />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Learner Progress",
    key: "school-admin-progress",
    icon: <Icon fontSize="small">insights</Icon>,
    route: "/school-admin/progress",
    component: <SchoolAdminProgress />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "My Dashboard",
    key: "learner",
    icon: <Icon fontSize="small">person</Icon>,
    route: "/learner",
    component: <LearnerDashboard />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "Typing / Quizzes",
    key: "learner-weekly-learning",
    icon: <Icon fontSize="small">keyboard</Icon>,
    route: "/learner/typing-quizzes",
    component: <WeeklyLearning />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "My Courses",
    key: "learner-courses",
    icon: <Icon fontSize="small">menu_book</Icon>,
    route: "/learner/courses",
    component: <LearnerDashboard />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "Course Overview",
    key: "learner-course-overview",
    icon: <Icon fontSize="small">menu_book</Icon>,
    route: "/learner/courses/:courseId",
    component: <CourseOverview />,
    roles: ["learner"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Module Learning",
    key: "learner-module-learn",
    icon: <Icon fontSize="small">play_circle</Icon>,
    route: "/learner/courses/:courseId/modules/:moduleId/learn",
    component: <ModuleLearn />,
    roles: ["learner"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "My Progress",
    key: "learner-progress",
    icon: <Icon fontSize="small">trending_up</Icon>,
    route: "/learner/progress",
    component: <LearnerProgress />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "Competitions",
    key: "learner-competitions",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/learner/competitions",
    component: <LearnerCompetitions />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "My Typing Tutor",
    key: "learner-typing-tutor",
    icon: <Icon fontSize="small">keyboard_alt</Icon>,
    route: "/learner/my-typing-tutor",
    component: <MyTypingTutor />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "My Certificates",
    key: "learner-certificates",
    icon: <Icon fontSize="small">workspace_premium</Icon>,
    route: "/learner/certificates",
    component: <LearnerCertificates />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "My Profile",
    key: "learner-profile",
    icon: <Icon fontSize="small">account_circle</Icon>,
    route: "/learner/profile",
    component: <LearnerProfile />,
    roles: ["learner"],
  },
  {
    type: "collapse",
    name: "Reset Password",
    key: "reset-password",
    icon: <Icon fontSize="small">vpn_key</Icon>,
    route: "/authentication/reset-password",
    component: <ResetPassword />,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Forgot Password",
    key: "forgot-password",
    icon: <Icon fontSize="small">lock_reset</Icon>,
    route: "/authentication/forgot-password",
    component: <ForgotPassword />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Set Password",
    key: "set-password",
    icon: <Icon fontSize="small">password</Icon>,
    route: "/authentication/set-password",
    component: <SetPassword />,
    public: true,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Privacy Consent",
    key: "privacy-consent",
    icon: <Icon fontSize="small">privacy_tip</Icon>,
    route: "/privacy-consent",
    component: <PrivacyConsent />,
    hidden: true,
  },
  {
    type: "collapse",
    name: "Reports",
    key: "reports",
    icon: <Icon fontSize="small">assessment</Icon>,
    route: "/school-admin/reports",
    component: <Reports />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Typing / Quizzes",
    key: "school-admin-weekly-learning",
    icon: <Icon fontSize="small">keyboard</Icon>,
    route: "/school-admin/typing-quizzes",
    component: <WeeklyLearning />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Quiz Performance",
    key: "school-admin-quiz-performance",
    icon: <Icon fontSize="small">leaderboard</Icon>,
    route: "/school-admin/quiz-performance",
    component: <QuizPerformance />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Leaderboard",
    key: "leaderboard",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/school-admin/leaderboard",
    component: <Leaderboard />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Competitions",
    key: "school-admin-competitions",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/school-admin/competitions",
    component: <SchoolAdminCompetitions />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Competition",
    key: "school-admin-competition-detail",
    icon: <Icon fontSize="small">emoji_events</Icon>,
    route: "/school-admin/competitions/:competitionId",
    component: <CompetitionDetail />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Courses",
    key: "courses",
    icon: <Icon fontSize="small">school</Icon>,
    route: "/school-admin/courses",
    component: <Courses />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "Course Builder",
    key: "school-admin-course-builder",
    icon: <Icon fontSize="small">construction</Icon>,
    route: "/school-admin/courses/:courseId/builder",
    component: <CourseBuilder />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Course Reviews",
    key: "school-admin-course-reviews",
    icon: <Icon fontSize="small">reviews</Icon>,
    route: "/school-admin/courses/:courseId/reviews",
    component: <CourseReviews />,
    roles: ["school_admin", "teacher"],
    hidden: true,
  },
  {
    type: "collapse",
    name: "Certificates",
    key: "school-admin-certificates",
    icon: <Icon fontSize="small">workspace_premium</Icon>,
    route: "/school-admin/certificates",
    component: <SchoolAdminCertificates />,
    roles: ["school_admin", "teacher"],
  },
  {
    type: "collapse",
    name: "School Settings",
    key: "school-admin-settings",
    icon: <Icon fontSize="small">tune</Icon>,
    route: "/school-admin/settings",
    component: <SchoolSettings />,
    roles: ["school_admin"],
  },
];

export default routes;
