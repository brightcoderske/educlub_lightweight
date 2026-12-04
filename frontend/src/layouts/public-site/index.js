import { useState } from "react";
import PropTypes from "prop-types";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import Card from "@mui/material/Card";
import Drawer from "@mui/material/Drawer";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import MDBox from "components/MDBox";
import MDButton from "components/MDButton";
import MDTypography from "components/MDTypography";
import HomeSections, { HomeClosing } from "./HomeSections";
import {
  AMBER_BUTTON_SX,
  BRAND,
  BrandWave,
  BrandWordmark,
  LearnersPhoto,
  ON_DARK_OUTLINE_SX,
  PRIMARY_BUTTON_SX,
  SECONDARY_BUTTON_SX,
} from "components/Brand";
import { getPublicPage, PUBLIC_NAV, PUBLIC_PAGES, SITE_CONTACT } from "./publicPages";
import usePublicSeo from "./usePublicSeo";

// The header row's height, so it never jumps as the page loads.
const HEADER_HEIGHT = 72;

// Smaller header buttons on a phone, so the logo, Log in, Register and the menu
// all fit on one row.
const PHONE_BUTTON_SX = {
  minWidth: { xs: 0, sm: 64 },
  px: { xs: 1.25, sm: 2 },
  fontSize: { xs: "0.85rem", sm: "0.95rem" },
};

const ACTION_SX = {
  primary: PRIMARY_BUTTON_SX,
  secondary: SECONDARY_BUTTON_SX,
  amber: AMBER_BUTTON_SX,
  light: ON_DARK_OUTLINE_SX,
};

function ActionButton({ action, kind = "primary" }) {
  const navigate = useNavigate();
  const external = /^(https?:|mailto:|tel:)/.test(action.path);
  const newTab = action.path.startsWith("https://wa.me");
  return (
    <MDButton
      component={external ? "a" : "button"}
      href={external ? action.path : undefined}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      variant={kind === "primary" || kind === "amber" ? "contained" : "outlined"}
      onClick={external ? undefined : () => navigate(action.path)}
      sx={{ ...ACTION_SX[kind], px: 3 }}
    >
      {action.label}
    </MDButton>
  );
}

ActionButton.propTypes = {
  action: PropTypes.shape({
    label: PropTypes.string.isRequired,
    path: PropTypes.string.isRequired,
  }).isRequired,
  kind: PropTypes.oneOf(Object.keys(ACTION_SX)),
};

const navButtonSx = (active) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 0.75,
  border: 0,
  borderRadius: "10px",
  px: 1.25,
  py: 1,
  font: "inherit",
  fontSize: "0.9rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  cursor: "pointer",
  textDecoration: "none",
  color: active ? BRAND.blue : BRAND.navy,
  backgroundColor: active ? "#eaf0ff" : "transparent",
  "&:hover, &:focus-visible": { backgroundColor: "#eef3ff", color: BRAND.blue },
  "& .material-icons-round, & .MuiIcon-root": { fontSize: "1.2rem !important" },
});

// In the phone menu each entry takes its own full-width row.
const drawerItemSx = (active) => ({ ...navButtonSx(active), display: "flex", width: "100%" });

const isActive = (item, pathname) =>
  item.children ? item.children.some((child) => child.path === pathname) : item.path === pathname;

/** A top-level header entry: a link, or a button that opens its group as a menu. */
function NavEntry({ item, pathname }) {
  const [anchor, setAnchor] = useState(null);
  const active = isActive(item, pathname);

  if (!item.children) {
    return (
      <MDBox
        component={RouterLink}
        to={item.path}
        aria-current={active ? "page" : undefined}
        sx={navButtonSx(active)}
      >
        <Icon>{item.icon}</Icon>
        {item.label}
      </MDBox>
    );
  }

  const menuId = `nav-menu-${item.label.toLowerCase()}`;
  const wide = item.children.length > 6;
  return (
    <>
      <MDBox
        component="button"
        type="button"
        aria-haspopup="true"
        aria-expanded={anchor ? "true" : undefined}
        aria-controls={anchor ? menuId : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={navButtonSx(active || Boolean(anchor))}
      >
        <Icon>{item.icon}</Icon>
        {item.label}
        <Icon sx={{ transition: "transform .2s", transform: anchor ? "rotate(180deg)" : "none" }}>
          expand_more
        </Icon>
      </MDBox>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        PaperProps={{
          sx: {
            mt: 1,
            p: 1,
            borderRadius: "16px",
            borderTop: `3px solid ${BRAND.amber}`,
            boxShadow: "0 18px 40px rgba(11, 31, 107, 0.18)",
          },
        }}
        MenuListProps={{
          sx: wide
            ? { display: "grid", gridTemplateColumns: { sm: "repeat(2, minmax(210px, 1fr))" } }
            : { minWidth: 220 },
        }}
      >
        {item.children.map((child) => (
          <MenuItem
            key={child.path}
            component={RouterLink}
            to={child.path}
            selected={child.path === pathname}
            onClick={() => setAnchor(null)}
            sx={{ borderRadius: "10px", py: 1, gap: 1.25, color: BRAND.navy, fontWeight: 500 }}
          >
            <Icon sx={{ color: BRAND.blue }}>{child.icon}</Icon>
            {child.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

const navItemShape = PropTypes.shape({
  label: PropTypes.string.isRequired,
  icon: PropTypes.string.isRequired,
  path: PropTypes.string,
  children: PropTypes.arrayOf(PropTypes.object),
});

NavEntry.propTypes = {
  item: navItemShape.isRequired,
  pathname: PropTypes.string.isRequired,
};

/** The phone menu: every group listed out in a side panel, with log in and register. */
function NavDrawer({ open, onClose, pathname }) {
  const navigate = useNavigate();
  const go = (path) => {
    onClose();
    navigate(path);
  };
  return (
    <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: 300 } }}>
      <MDBox display="flex" alignItems="center" justifyContent="space-between" p={2}>
        <BrandWordmark size={40} />
        <IconButton aria-label="Close menu" onClick={onClose}>
          <Icon>close</Icon>
        </IconButton>
      </MDBox>
      <MDBox component="nav" aria-label="Public website" px={1} pb={2} flex={1} overflow="auto">
        {PUBLIC_NAV.primary.map((item) => (
          <MDBox key={item.label} mb={0.5}>
            {item.children ? (
              <>
                <MDTypography
                  component="p"
                  variant="caption"
                  fontWeight="bold"
                  textTransform="uppercase"
                  px={1.5}
                  pt={1.5}
                  pb={0.5}
                  sx={{ color: BRAND.muted, letterSpacing: "0.08em" }}
                >
                  {item.label}
                </MDTypography>
                {item.children.map((child) => (
                  <MDBox
                    key={child.path}
                    component="button"
                    type="button"
                    onClick={() => go(child.path)}
                    sx={drawerItemSx(child.path === pathname)}
                  >
                    <Icon sx={{ color: BRAND.blue }}>{child.icon}</Icon>
                    {child.label}
                  </MDBox>
                ))}
              </>
            ) : (
              <MDBox
                component="button"
                type="button"
                onClick={() => go(item.path)}
                sx={drawerItemSx(item.path === pathname)}
              >
                <Icon sx={{ color: BRAND.blue }}>{item.icon}</Icon>
                {item.label}
              </MDBox>
            )}
          </MDBox>
        ))}
      </MDBox>
      <MDBox display="grid" gap={1} p={2} sx={{ borderTop: "1px solid #e6eaf5" }}>
        <MDButton variant="outlined" onClick={() => go("/login")} sx={SECONDARY_BUTTON_SX}>
          Log in
        </MDButton>
        <MDButton variant="contained" onClick={() => go("/register")} sx={PRIMARY_BUTTON_SX}>
          Register a learner
        </MDButton>
      </MDBox>
    </Drawer>
  );
}

NavDrawer.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  pathname: PropTypes.string.isRequired,
};

export function PublicHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <MDBox
      component="header"
      position="sticky"
      top={0}
      zIndex={1100}
      bgColor="white"
      sx={{
        borderBottom: `3px solid ${BRAND.amber}`,
        boxShadow: "0 4px 18px rgba(11, 31, 107, 0.08)",
      }}
    >
      <MDBox
        maxWidth="1440px"
        mx="auto"
        px={{ xs: 1, sm: 1.5, md: 3, lg: 5 }}
        height={HEADER_HEIGHT}
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
      >
        <MDBox
          component={RouterLink}
          to="/"
          aria-label="eduClub home"
          display="flex"
          flexShrink={0}
          sx={{ textDecoration: "none" }}
        >
          <BrandWordmark size={46} phoneSize={36} />
        </MDBox>

        <MDBox
          component="nav"
          aria-label="Public website"
          display={{ xs: "none", lg: "flex" }}
          alignItems="center"
          justifyContent="center"
          gap={0.5}
          flex={1}
        >
          {PUBLIC_NAV.primary.map((item) => (
            <NavEntry key={item.label} item={item} pathname={pathname} />
          ))}
        </MDBox>

        <MDBox display="flex" alignItems="center" gap={{ xs: 0.5, sm: 1 }} flexShrink={0}>
          <MDButton
            variant="outlined"
            size="small"
            onClick={() => navigate("/login")}
            sx={{ ...SECONDARY_BUTTON_SX, ...PHONE_BUTTON_SX }}
          >
            <Icon sx={{ mr: 0.75, display: { xs: "none", sm: "inline-block" } }}>login</Icon>
            Log in
          </MDButton>
          <MDButton
            variant="contained"
            size="small"
            onClick={() => navigate("/register")}
            sx={{ ...PRIMARY_BUTTON_SX, ...PHONE_BUTTON_SX }}
          >
            Register
          </MDButton>
          <IconButton
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { lg: "none" }, color: BRAND.navy, p: { xs: 0.5, sm: 1 } }}
          >
            <Icon sx={{ fontSize: { xs: "1.9rem !important", sm: "2.2rem !important" } }}>menu</Icon>
          </IconButton>
        </MDBox>
      </MDBox>
      <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} pathname={pathname} />
    </MDBox>
  );
}

export function PublicFooter() {
  const navigate = useNavigate();

  // Grouped by what a visitor is trying to do, and every path is a real public
  // route. A column of dead links is worse than a shorter footer.
  const columns = [
    [
      "Learn",
      [
        ["Courses", "/courses"],
        ["My Typing Tutor", "/typing"],
        ["Quizzes", "/quizzes"],
        ["Competitions", "/competitions"],
        ["Holiday Bootcamps", "/holiday-bootcamps"],
      ],
    ],
    [
      "For Schools",
      [
        ["Overview", "/for-schools"],
        ["Register a learner", "/register"],
        ["Log in", "/login"],
      ],
    ],
    [
      "About",
      [
        ["About us", "/about"],
        ["Contact", "/contact"],
        ["Privacy", "/privacy"],
        ["User agreement", "/user-agreement"],
      ],
    ],
  ];

  return (
    <MDBox
      component="footer"
      px={{ xs: 2, md: 6 }}
      py={{ xs: 4, md: 5 }}
      sx={{ backgroundColor: BRAND.navy, borderTop: "1px solid rgba(255, 255, 255, 0.12)" }}
    >
      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid item xs={12} md={4}>
          <MDBox mb={1.5}>
            <BrandWordmark size={44} light />
          </MDBox>
          <MDTypography variant="body2" color="white" lineHeight={1.7} sx={{ opacity: 0.82 }}>
            Practical digital skills, progressive courses and engaging learning tools for children,
            schools and academies in Kenya.
          </MDTypography>

          <MDBox mt={2}>
            <MDTypography variant="button" color="white" fontWeight="bold" display="block">
              Contact
            </MDTypography>
            <MDTypography
              component="a"
              href={SITE_CONTACT.emailHref}
              variant="body2"
              color="white"
              display="block"
              mt={0.5}
              sx={{ opacity: 0.82 }}
            >
              {SITE_CONTACT.email}
            </MDTypography>
            <MDTypography
              component="a"
              href={SITE_CONTACT.phoneHref}
              variant="body2"
              color="white"
              display="block"
              mt={0.25}
              sx={{ opacity: 0.82 }}
            >
              {SITE_CONTACT.phoneInternational}
            </MDTypography>
          </MDBox>
        </Grid>

        {columns.map(([heading, links]) => (
          <Grid item xs={6} md={2.6} key={heading}>
            <MDTypography variant="button" color="white" fontWeight="bold" display="block" mb={1}>
              {heading}
            </MDTypography>
            {links.map(([label, path]) => (
              <MDBox
                key={path}
                component="button"
                type="button"
                onClick={() => navigate(path)}
                sx={{
                  display: "block",
                  border: 0,
                  bgcolor: "transparent",
                  p: 0,
                  mb: 0.85,
                  font: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                  color: "rgba(255,255,255,0.82)",
                  fontSize: "0.82rem",
                  "&:hover": { color: "#fff", textDecoration: "underline" },
                }}
              >
                {label}
              </MDBox>
            ))}
          </Grid>
        ))}
      </Grid>

      <MDBox
        mt={4}
        pt={2}
        sx={{ borderTop: "1px solid rgba(255,255,255,0.14)" }}
        display="flex"
        flexWrap="wrap"
        gap={1}
        justifyContent="space-between"
      >
        <MDTypography variant="caption" color="white" sx={{ opacity: 0.7 }}>
          &copy; {new Date().getFullYear()} eduClub. Empowering learners with digital skills for a
          brighter future.
        </MDTypography>
        <MDTypography variant="caption" color="white" sx={{ opacity: 0.7 }}>
          Nairobi, Kenya
        </MDTypography>
      </MDBox>
    </MDBox>
  );
}

// The white rounded card the public pages set their copy in, as on the register form.
const CARD_SX = {
  height: "100%",
  borderRadius: "20px",
  border: "1px solid #e3e9f7",
  boxShadow: "0 12px 30px rgba(11, 31, 107, 0.07)",
};

const BODY_TEXT = "#455a64";

/** The short line over a page title: blue words over an amber rule. */
function Eyebrow({ children }) {
  return (
    <MDTypography
      component="p"
      fontWeight="bold"
      sx={{
        color: BRAND.blue,
        fontSize: "0.85rem",
        letterSpacing: "0.04em",
        "&::after": {
          content: '""',
          display: "block",
          width: 44,
          height: 4,
          borderRadius: 2,
          mt: 0.75,
          backgroundColor: BRAND.amber,
        },
      }}
    >
      {children}
    </MDTypography>
  );
}

Eyebrow.propTypes = {
  children: PropTypes.node.isRequired,
};

function RelatedPages({ paths }) {
  if (!paths?.length) return null;

  return (
    <Grid container spacing={2}>
      {paths.map((path) => {
        const related = PUBLIC_PAGES[path];
        if (!related) return null;
        return (
          <Grid item xs={12} sm={6} lg={4} key={path}>
            <Card sx={CARD_SX}>
              <MDBox p={2.5}>
                <MDTypography component="h3" variant="h6" fontWeight="bold" sx={{ color: BRAND.navy }}>
                  {related.h1}
                </MDTypography>
                <MDTypography variant="body2" mt={1} lineHeight={1.6} sx={{ color: BODY_TEXT }}>
                  {related.description}
                </MDTypography>
                <MDBox
                  component={RouterLink}
                  to={path}
                  display="inline-flex"
                  alignItems="center"
                  gap={0.5}
                  mt={1.5}
                  sx={{ color: BRAND.blue, fontWeight: 700, fontSize: "0.9rem" }}
                >
                  Learn more <Icon fontSize="small">arrow_forward</Icon>
                </MDBox>
              </MDBox>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}

RelatedPages.propTypes = {
  paths: PropTypes.arrayOf(PropTypes.string),
};

const PAGE_BACKGROUND = "linear-gradient(180deg, #f5f8ff 0%, #eef3fd 100%)";

export function PublicNotFound() {
  usePublicSeo("/not-found");
  return (
    <MDBox minHeight="100vh" sx={{ background: PAGE_BACKGROUND }}>
      <PublicHeader />
      <MDBox px={2} py={10} textAlign="center">
        <MDTypography variant="h1" fontWeight="bold" sx={{ color: BRAND.navy }}>
          Page not found
        </MDTypography>
        <MDTypography variant="body1" mt={2} sx={{ color: BODY_TEXT }}>
          The page may have moved. Explore eduClub courses or return to the homepage.
        </MDTypography>
        <MDBox mt={3}>
          <ActionButton action={{ label: "Return home", path: "/" }} />
        </MDBox>
      </MDBox>
      <PublicFooter />
    </MDBox>
  );
}

// Real figures only: these are the numbers eduClub reports for itself.
const HERO_STATS = [
  ["10,000+", "Learners"],
  ["20+", "Schools"],
  ["10+", "Counties"],
];

/** The home page photograph, closed by the navy wave carrying the real numbers. */
function HomePhoto() {
  return (
    <MDBox
      position="relative"
      overflow="hidden"
      sx={{
        borderRadius: { xs: "24px", md: "32px" },
        background: "linear-gradient(160deg, #f7f9ff 0%, #e3ecff 55%, #cfdeff 100%)",
        boxShadow: "0 24px 60px rgba(11, 31, 107, 0.16)",
      }}
    >
      <LearnersPhoto sx={{ width: "100%", pt: { xs: 2, md: 3 }, px: { xs: 1, md: 2 } }} />
      <MDBox mt={{ xs: "-48px", md: "-80px" }} position="relative">
        <BrandWave />
        <MDBox
          display="grid"
          gridTemplateColumns="repeat(3, 1fr)"
          px={{ xs: 2.5, md: 4 }}
          pb={{ xs: 2.5, md: 3 }}
          sx={{ backgroundColor: BRAND.navy }}
        >
          {HERO_STATS.map(([value, label], index) => (
            <MDBox
              key={label}
              pl={index ? 2 : 0}
              sx={{ borderLeft: index ? "1px solid rgba(255, 255, 255, 0.3)" : "none" }}
            >
              <MDTypography
                component="p"
                fontWeight="bold"
                sx={{ color: BRAND.amber, fontSize: { xs: "1.35rem", md: "1.9rem" }, lineHeight: 1.1 }}
              >
                {value}
              </MDTypography>
              <MDTypography component="p" variant="button" sx={{ color: "#ffffff", fontWeight: 500 }}>
                {label}
              </MDTypography>
            </MDBox>
          ))}
        </MDBox>
      </MDBox>
    </MDBox>
  );
}

export default function PublicSite() {
  const { pathname } = useLocation();
  const { path, page } = getPublicPage(pathname);
  usePublicSeo(pathname);

  if (!page) return <PublicNotFound />;

  const isHome = page.type === "home";

  return (
    <MDBox minHeight="100vh" sx={{ background: PAGE_BACKGROUND }}>
      <PublicHeader />
      <MDBox component="main">
        <MDBox
          px={{ xs: 2, md: 6, lg: 10 }}
          pt={{ xs: 4, md: isHome ? 5 : 8 }}
          pb={{ xs: 5, md: isHome ? 7 : 6 }}
          maxWidth="1440px"
          mx="auto"
        >
          <Grid container spacing={{ xs: 4, md: 5 }} alignItems="center">
            <Grid item xs={12} md={isHome ? 6 : 12}>
              <Eyebrow>{page.eyebrow}</Eyebrow>
              {/* h1, intro and CTAs are unchanged: they carry the page's
                  search value and are set per route in publicPages.js. */}
              <MDTypography
                component="h1"
                fontWeight="bold"
                mt={2}
                sx={{
                  maxWidth: 980,
                  color: BRAND.navy,
                  fontSize: isHome
                    ? { xs: "1.9rem", sm: "2.4rem", md: "3.1rem" }
                    : { xs: "2rem", md: "3.2rem" },
                  lineHeight: 1.12,
                  letterSpacing: "-0.015em",
                }}
              >
                {page.h1}
              </MDTypography>
              <MDTypography
                component="p"
                mt={2}
                sx={{
                  maxWidth: 820,
                  color: BODY_TEXT,
                  fontSize: { xs: "1rem", md: "1.15rem" },
                  lineHeight: 1.65,
                }}
              >
                {page.intro}
              </MDTypography>
              <MDBox display="flex" flexWrap="wrap" alignItems="center" gap={1.5} mt={3.5}>
                <ActionButton action={page.primaryCta} />
                {page.secondaryCta && <ActionButton action={page.secondaryCta} kind="secondary" />}
                {page.tertiaryCta && (
                  <MDBox
                    component={RouterLink}
                    to={page.tertiaryCta.path}
                    display="inline-flex"
                    alignItems="center"
                    gap={0.5}
                    px={1}
                    sx={{ color: BRAND.blue, fontWeight: 700, fontSize: "0.95rem" }}
                  >
                    {page.tertiaryCta.label}
                    <Icon fontSize="small">arrow_forward</Icon>
                  </MDBox>
                )}
              </MDBox>
            </Grid>

            {isHome && (
              <Grid item xs={12} md={6}>
                <HomePhoto />
              </Grid>
            )}
          </Grid>
        </MDBox>

        {isHome && <HomeSections />}

        <MDBox px={{ xs: 2, md: 6, lg: 10 }} pt={0} pb={isHome ? 0 : 8} maxWidth="1440px" mx="auto">
          <Grid container spacing={3}>
            {page.sections.map((item) => (
              <Grid item xs={12} md={6} key={item.title}>
                <Card sx={CARD_SX}>
                  <MDBox p={{ xs: 2.5, md: 3.5 }}>
                    <MDTypography
                      component="h2"
                      variant="h4"
                      fontWeight="bold"
                      sx={{ color: BRAND.navy }}
                    >
                      {item.title}
                    </MDTypography>
                    <MDTypography variant="body1" mt={1.5} lineHeight={1.75} sx={{ color: BODY_TEXT }}>
                      {item.body}
                    </MDTypography>
                    <MDBox mt={2}>
                      {item.points.map((point) => (
                        <MDBox key={point} display="flex" alignItems="flex-start" gap={1} mt={1}>
                          <Icon fontSize="small" sx={{ color: BRAND.blue, mt: "2px" }}>
                            check_circle
                          </Icon>
                          <MDTypography variant="body2" sx={{ color: BODY_TEXT }}>
                            {point}
                          </MDTypography>
                        </MDBox>
                      ))}
                    </MDBox>
                  </MDBox>
                </Card>
              </Grid>
            ))}
          </Grid>

          {page.faqs?.length > 0 && (
            <MDBox mt={6}>
              <MDTypography component="h2" variant="h3" fontWeight="bold" mb={2} sx={{ color: BRAND.navy }}>
                Frequently asked questions
              </MDTypography>
              <Grid container spacing={2}>
                {page.faqs.map((faq) => (
                  <Grid item xs={12} md={6} key={faq.question}>
                    <Card sx={CARD_SX}>
                      <MDBox p={2.5}>
                        <MDTypography component="h3" variant="h6" fontWeight="bold" sx={{ color: BRAND.navy }}>
                          {faq.question}
                        </MDTypography>
                        <MDTypography variant="body2" mt={1} lineHeight={1.7} sx={{ color: BODY_TEXT }}>
                          {faq.answer}
                        </MDTypography>
                      </MDBox>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </MDBox>
          )}

          {!isHome && page.related?.length > 0 && (
            <MDBox mt={6}>
              <MDTypography component="h2" variant="h3" fontWeight="bold" mb={2} sx={{ color: BRAND.navy }}>
                Keep exploring eduClub
              </MDTypography>
              <RelatedPages paths={page.related} />
            </MDBox>
          )}

          {!isHome && (
            <MDBox
              mt={7}
              p={{ xs: 3, md: 5 }}
              borderRadius="xl"
              display="flex"
              flexDirection={{ xs: "column", md: "row" }}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
              gap={2.5}
              sx={{ backgroundColor: BRAND.navy, borderTop: `5px solid ${BRAND.amber}` }}
            >
              <MDBox>
                <MDTypography component="h2" variant="h3" fontWeight="bold" sx={{ color: "#ffffff" }}>
                  Ready to start{" "}
                  <MDBox component="span" sx={{ color: BRAND.amber }}>
                    learning?
                  </MDBox>
                </MDTypography>
                <MDTypography variant="body1" mt={1} sx={{ color: "rgba(255, 255, 255, 0.88)" }}>
                  Register a learner, log in to continue, or talk to us about your school.
                </MDTypography>
              </MDBox>
              <MDBox display="flex" flexWrap="wrap" gap={1.25}>
                <ActionButton action={{ label: "Register a learner", path: "/register" }} kind="amber" />
                <ActionButton action={{ label: "Log in", path: "/login" }} kind="light" />
              </MDBox>
            </MDBox>
          )}

          {path === "/contact" && (
            <MDBox display="flex" flexWrap="wrap" gap={1.5} mt={3}>
              <ActionButton
                action={{ label: `Email ${SITE_CONTACT.email}`, path: SITE_CONTACT.emailHref }}
              />
              <ActionButton
                action={{ label: `Call ${SITE_CONTACT.phoneDisplay}`, path: SITE_CONTACT.phoneHref }}
                kind="secondary"
              />
              <ActionButton
                action={{ label: "WhatsApp", path: SITE_CONTACT.whatsappHref }}
                kind="secondary"
              />
            </MDBox>
          )}
        </MDBox>
      </MDBox>
      {isHome && <HomeClosing />}
      <PublicFooter />
    </MDBox>
  );
}
