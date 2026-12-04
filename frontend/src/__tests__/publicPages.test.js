import {
  PUBLIC_ALIASES,
  PUBLIC_NAV,
  PUBLIC_PAGES,
  PUBLIC_PAGE_PATHS,
  SITE_CONTACT,
} from "../layouts/public-site/publicPages";
import { buildStructuredData, getSeoData } from "../layouts/public-site/usePublicSeo";
import { readFileSync } from "fs";
import { resolve } from "path";
const { buildSnapshotHtml, buildSitemap } = require("../../scripts/generate-public-seo");

const requiredPaths = [
  "/",
  "/courses",
  "/courses/scratch-coding",
  "/courses/python-programming",
  "/courses/web-development",
  "/courses/mobile-app-development",
  "/courses/data-analysis",
  "/courses/artificial-intelligence",
  "/courses/prompt-engineering",
  "/courses/digital-literacy",
  "/courses/learning-to-learn",
  "/typing",
  "/quizzes",
  "/competitions",
  "/holiday-bootcamps",
  "/for-schools",
  "/about",
  "/contact",
  "/privacy",
  "/user-agreement",
];

test("public catalogue provides substantial unique pages for every search path", () => {
  expect(PUBLIC_PAGE_PATHS).toEqual(expect.arrayContaining(requiredPaths));
  expect(new Set(PUBLIC_PAGE_PATHS).size).toBe(PUBLIC_PAGE_PATHS.length);

  const titles = PUBLIC_PAGE_PATHS.map((path) => PUBLIC_PAGES[path].title);
  const descriptions = PUBLIC_PAGE_PATHS.map((path) => PUBLIC_PAGES[path].description);
  expect(new Set(titles).size).toBe(titles.length);
  expect(new Set(descriptions).size).toBe(descriptions.length);

  PUBLIC_PAGE_PATHS.forEach((path) => {
    const page = PUBLIC_PAGES[path];
    expect(page.h1.length).toBeGreaterThan(20);
    expect(page.description.length).toBeGreaterThan(90);
    expect(page.intro.length).toBeGreaterThan(100);
    // The home page's body content lives in HomeSections.js rather than in this
    // data, so it is checked separately below. Every other indexed page must
    // still carry at least two written sections or it is a thin page.
    if (path !== "/") {
      expect(page.sections.length).toBeGreaterThanOrEqual(2);
    }
    expect(page.primaryCta.label).toBeTruthy();
    expect(page.primaryCta.path).toMatch(/^(\/|mailto:|https:\/\/)/);
    expect(page.keywords.length).toBeGreaterThanOrEqual(4);
  });
});

test("learner access and Kenyan contact details are canonical", () => {
  expect(SITE_CONTACT.email).toBe("support@educlub.co.ke");
  expect(SITE_CONTACT.phoneHref).toBe("tel:+254740073575");
  expect(SITE_CONTACT.whatsappHref).toBe("https://wa.me/254740073575");
  expect(PUBLIC_ALIASES["/authentication/sign-in"]).toBe("/login");
  expect(PUBLIC_PAGES["/"].primaryCta.path).toBe("/courses");
  expect(PUBLIC_PAGES["/"].secondaryCta.path).toBe("/register");
});

test("future skills pages target distinct learner needs", () => {
  const combinedKeywords = requiredPaths
    .flatMap((path) => PUBLIC_PAGES[path].keywords)
    .join(" ")
    .toLowerCase();

  [
    "scratch",
    "python",
    "web development",
    "mobile app",
    "data analysis",
    "artificial intelligence",
    "prompt engineering",
    "digital literacy",
    "learning to learn",
    "holiday coding bootcamp",
    "lms for schools",
  ].forEach((phrase) => expect(combinedKeywords).toContain(phrase));
});

test("Kenya search phrases appear on the homepage and relevant indexed pages", () => {
  const phrases = [
    "coding classes for kids kenya",
    "typing practice for students kenya",
    "stem courses for children kenya",
    "scratch programming for kids kenya",
    "computer club activities kenya",
    "digital skills for students kenya",
  ];
  const homepageKeywords = PUBLIC_PAGES["/"].keywords.map((keyword) => keyword.toLowerCase());

  phrases.forEach((phrase) => expect(homepageKeywords).toContain(phrase));
  expect(PUBLIC_PAGES["/courses"].keywords.map((keyword) => keyword.toLowerCase())).toEqual(
    expect.arrayContaining([
      "coding classes for kids kenya",
      "stem courses for children kenya",
      "digital skills for students kenya",
    ])
  );
  expect(
    PUBLIC_PAGES["/courses/scratch-coding"].keywords.map((keyword) => keyword.toLowerCase())
  ).toContain("scratch programming for kids kenya");
  expect(PUBLIC_PAGES["/typing"].keywords.map((keyword) => keyword.toLowerCase())).toContain(
    "typing practice for students kenya"
  );
  expect(PUBLIC_PAGES["/for-schools"].keywords.map((keyword) => keyword.toLowerCase())).toContain(
    "computer club activities kenya"
  );
});

test("public navigation keeps learner login and registration immediately available", () => {
  expect(PUBLIC_NAV.utility).toEqual([
    { label: "Log In", path: "/login" },
    { label: "Register", path: "/register" },
  ]);
  const navPaths = PUBLIC_NAV.primary.flatMap((item) =>
    item.children ? item.children.map((child) => child.path) : [item.path]
  );
  expect(navPaths).toEqual(
    expect.arrayContaining(["/courses", "/typing", "/competitions", "/for-schools"])
  );
  // Every menu entry is a real public page, so no link in the header can 404.
  navPaths.forEach((path) => expect(PUBLIC_PAGES[path]).toBeDefined());
});

test("SEO data uses production canonicals and page-specific educational schema", () => {
  const seo = getSeoData("/courses/python-programming");
  expect(seo.canonical).toBe("https://www.educlub.co.ke/courses/python-programming");
  expect(seo.title).toContain("Python");
  expect(seo.robots).toContain("index");

  const schemas = buildStructuredData("/courses/python-programming");
  expect(schemas.map((item) => item["@type"])).toEqual(
    expect.arrayContaining(["EducationalOrganization", "WebSite", "Course"])
  );
  expect(JSON.stringify(schemas)).toContain("support@educlub.co.ke");
  expect(JSON.stringify(schemas)).toContain("/educlub-logo.png");
  expect(JSON.stringify(schemas)).not.toContain("/apple-icon.png");
});

test("the home page carries its body content in HomeSections", () => {
  const source = readFileSync(resolve(__dirname, "../layouts/public-site/HomeSections.js"), "utf8");

  // The equivalent of the ">= 2 sections" rule the data-driven pages obey: the
  // home page must keep real, crawlable copy, not just a hero and a photograph.
  for (const heading of [
    "What will you become?",
    "One platform. Many ways to grow.",
    "Explore eduClub",
    "Turn your computer lab into a",
    "Every child can create with technology.",
  ]) {
    expect(source).toContain(heading);
  }

  // Each discovery band has to keep its full set of entries.
  expect(source.match(/"\/courses"|"\/typing"|"\/quizzes"/g).length).toBeGreaterThanOrEqual(6);
  expect(source).toContain("Fast Typist");
  expect(source).toContain("Holiday Bootcamps");
});

test("public pages size brand images and use accessible muted text", () => {
  const source = readFileSync(resolve(__dirname, "../layouts/public-site/index.js"), "utf8");
  // The logo must not shift the header as it loads: the site uses the shared
  // wordmark at a set size, and the wordmark holds its image in a disc with a
  // fixed width and height (a smaller fixed size on a phone).
  const brand = readFileSync(resolve(__dirname, "../components/Brand/index.js"), "utf8");
  expect(source).toMatch(/<BrandWordmark size=\{\d+\}/);
  expect(brand).toMatch(/width: at\(1\),\s*height: at\(1\),/);
  expect(brand).toContain('component="span"');
  expect(source).toContain("#455a64");
});

test("routes expose public content, login, registration and a real not-found page", () => {
  const routesSource = readFileSync(resolve(__dirname, "../routes.js"), "utf8");
  const appSource = readFileSync(resolve(__dirname, "../App.js"), "utf8");
  expect(routesSource).toContain('route: "/login"');
  expect(routesSource).toContain('route: "/register"');
  expect(routesSource).toContain("PUBLIC_PAGE_PATHS.map");
  expect(routesSource).toContain('route: "*"');
  expect(appSource).not.toContain('<Navigate to="/" />');
  expect(appSource).toContain('route.route !== "*"');
  expect(appSource).toContain('"noindex, nofollow"');
});

test("the register page is the learner registration form itself, under the site header", () => {
  const landingSource = readFileSync(resolve(__dirname, "../layouts/landing/index.js"), "utf8");
  expect(landingSource).toContain("<PublicHeader />");
  expect(landingSource).not.toContain("<Dialog");
  expect(landingSource).toContain("InputLabelProps={{ shrink: true }}");
});

test("SEO generator creates hidden crawlable snapshots and a production sitemap", () => {
  const page = PUBLIC_PAGES["/courses/python-programming"];
  const html = buildSnapshotHtml(
    '<html><head><title>Old</title></head><body><div id="app"></div></body></html>',
    "/courses/python-programming",
    page
  );
  expect(html).toContain(page.title);
  expect(html).toContain(page.h1);
  expect(html).toContain("data-seo-snapshot");
  expect(html).toContain('style="visibility:hidden"');
  expect(html).toContain("educlub-first-paint");
  expect(html).toContain(
    'rel="canonical" href="https://www.educlub.co.ke/courses/python-programming"'
  );
  expect(html).not.toContain(">Old</title>");

  const sitemap = buildSitemap(PUBLIC_PAGE_PATHS);
  expect(sitemap).toContain("<loc>https://www.educlub.co.ke/courses/python-programming</loc>");
  expect(sitemap).not.toContain("your-frontend-domain.com");
  expect(sitemap).not.toContain("/authentication/");
});

test("React boot clears hidden SEO snapshots before rendering", () => {
  const source = readFileSync(resolve(__dirname, "../index.js"), "utf8");
  expect(source).toContain("container.dataset.seoSnapshot");
  expect(source).toContain('container.innerHTML = ""');
  expect(source).toContain('container.style.visibility = ""');
});
