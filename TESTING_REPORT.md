# Paradise Global Leisures production-readiness audit

28 November 2026 · Isolated local verification

## Phase 2 release assessment

**NOT READY.** The approved palette leaves confirmed normal-text contrast failures. The release also needs an authorized Cloudflare staging run and verification of the mandatory deployment check. This audit concerns the local branch `phase-2/production-readiness` based on the verified Phase 1 commit `50ad982`.

### What changed

- **Performance.** Split secondary public pages by route and begin loading the destination during the existing exit transition. Coalesce the two simultaneous public settings requests while preserving the existing no-store behavior. Add connection hints for the existing font providers and preload the existing homepage and destination images at high priority. Serve Vite's fingerprinted assets with an immutable browser-cache policy. Existing artwork files, fonts, animations, layout, and content order are preserved. The bundled stylesheet still carries shared page rules. Further CSS deletion requires evidence that it leaves all routes and interactive states intact.
- **Accessibility.** The existing mobile menu and enquiry dialog receive focus on open, contain keyboard navigation, close on Escape where the existing action allows closing, and restore focus to the opener. Existing labels and gallery controls were exercised. Axe includes WCAG 2.2 AA rules. Serious contrast findings remain visible in the reports. The site owner declined foreground color changes. Physical devices and assistive technology were outside the local verification environment.
- **Security.** Limit inline CSS to a hash of the existing startup style. Keep the existing Google Fonts integration and Turnstile origins. Mark staff sign-in and review moderation HTML as no-store and remove referrer information on those paths. Use own-property checks and reject reserved paths when applying catalogue text overrides. Existing authentication, cookie attributes, role boundaries, session expiry, CSRF protections and approval flow remain under regression coverage.
- **Remaining CSP exposure.** Approved CMS image fields still accept arbitrary HTTPS image origins. Narrowing that policy requires an inventory and validation of the domains staff use in the active catalogue. An experimental direct link to Google's stylesheet surfaced an additional ZAP SRI warning and was removed. The final passive report covers the restored font-loading method.
- **Cloudflare and deployment.** The local Pages runner used a fresh in-memory D1 database, synthetic users, and mocked Turnstile and Resend. An approved remote staging URL and test mailbox are still needed to verify actual bindings, email delivery, Turnstile, edge headers and read-only load. The local Git branch is separate from `master`. The Cloudflare production branch and GitHub ruleset still need verification through authorized account access.
- **CI and artifacts.** GitHub Actions runs TypeScript, Oxlint, Vitest, build, Playwright with Axe, and Lighthouse. It now fails on lint warnings. Critical Axe violations remain gated. The 90-point Lighthouse target stays visible as a warning because performance changes that would alter the approved appearance require approval. The standard build outputs static application assets under `dist/`. Test servers, fixture accounts, fake mailboxes, HARs and private test artifacts remain outside that deployment directory. See the [deployment protection steps](tests/README.md#protecting-the-deployment-branch).

### Local verification evidence

The mobile Lighthouse comparison uses the same 13 routes, browser settings, localhost topology and three cold visits per route for each build. The figures are per-metric medians from lab data. Field INP and production latency remain unmeasured. The existing intro and entrance animation durations were kept. Lab scores can still vary with browser load and third-party response timing.

The visual audit uses the same Chromium build, replayed public fonts and images, and corresponding full-page screenshots at 1440, 820 and 390 CSS pixels. It includes English and selected Hebrew RTL views. The release workflows also exercise animations with reduced-motion disabled, which checks behavior outside the settled visual snapshots.

### Phase 2 reports

- [Before Lighthouse samples](test-artifacts/phase2/lighthouse-before/manifest.json)
- [After Lighthouse samples](test-artifacts/phase2/lighthouse-after/manifest.json)
- [Before screenshots](test-artifacts/phase2/visual/before/)
- [After screenshots](test-artifacts/phase2/visual/after/)
- [Playwright visual comparison](test-artifacts/phase2/visual/report/index.html)
- [Playwright release checks](test-artifacts/phase2/release/playwright/index.html)
- [Vitest release checks](test-artifacts/phase2/release/vitest/index.html)
- [Final passive ZAP report](test-artifacts/phase2/zap/passive.html)
- [Local k6 results](test-artifacts/phase2/k6.json)

## Phase 1 verification record

### Release assessment

The test environment used compiled Cloudflare Pages Functions, an in-memory D1 database created from checked-in migrations, and synthetic accounts and submissions. Resend and Turnstile were mocked. Browser tests blocked other origins. Lighthouse could fetch the site's existing public images and fonts. All load requests went to loopback, and ZAP analyzed saved traffic without replaying requests. No production customer data, production reviews, email delivery, or deployment was involved.

## Automated test results

**208 tests executed. 208 passed, 0 failed, 0 skipped.** These counts are from the final Vitest and full Playwright runs. Lighthouse visits and k6 requests are reported separately.

- **Vitest**. 38 passed, 0 failed, 0 skipped. Two React Testing Library component tests and 36 integration tests ran against synthetic data and isolated databases.
- **Playwright**. 170 passed, 0 failed, 0 skipped. Desktop Chromium, Firefox and WebKit each ran 45 checks. Mobile Chromium emulation ran 35. The count includes 18 Axe scans.
- **TypeScript and production build**. Passed. The release build emitted the existing large JavaScript chunk warning. Wrangler also compiled Pages Functions for the browser and Lighthouse runs.
- **Lint**. Passed with zero errors and 13 existing warnings.
- **Review lifecycle**. Submission, server validation, Pending state, mocked Resend notification, scanner-safe preview, explicit approval, public and staff visibility, unpublishing, rejection, token expiry and reuse, and privacy all have automated coverage. Live email delivery and provider behavior remain for remote staging.

## Confirmed issues fixed

- **High · Property enquiries.** The detail-page form prevented its default action without making a request. It now submits through the existing contact API and Turnstile flow, identifies the property in the saved message, and shows a localized success or error. Phone and WhatsApp links use the business settings.
- **High · Fresh database.** Migration 0004 expected a pre-existing enquiry table. The new migration creates that table for a clean install and preserves an existing table and its rows.
- **High · SQLite portability.** Staff session and admin write queries treated the clock argument as a double-quoted identifier. The SQL now uses string literals and passes in SQLite with strict quoting and in the local Cloudflare runtime.
- **Medium · Duplicate writes.** Concurrent requests could both pass the earlier duplicate lookup. Contacts and reviews now check and insert in a single statement while keeping the existing duplicate windows. The review test also verifies that only one notification is queued.
- **Medium · Accessibility and SEO.** Contact and property filter labels now identify their controls. Gallery thumbnail buttons have accessible names and selected states in English and Hebrew. Several pages had blank titles because React received multiple title children. The affected pages now render a single title string.
- **Low · Property filters.** Changing only the price cap now shows the clear button. Buy, rent, and beachfront buttons expose their selected states to assistive technology.
- **High · Page weight.** The existing homepage and destination images are served as WebP at their original dimensions. Staff and legal route code is split from the main bundle. The homepage image fell from 2,500 kB to 243 kB, the destination image from 2,302 kB to 244 kB, and the initial minified JavaScript from 867 kB to 772 kB. The largest JavaScript chunk still exceeds Vite's 500 kB warning threshold.

## Security evidence and remaining risks

- **Medium · Broad image Content Security Policy.** The passive scan flagged `img-src https:` on five pages. The site supports staff-configured image URLs. Inventory the domains in use before narrowing the directive.
- **Medium · Inline styles allowed by Content Security Policy.** The passive scan flagged `style-src 'unsafe-inline'` on five pages. Motion and page image styling use inline styles. Test a narrower policy in report-only mode before enforcing it.
- **Medium · Staff email approval links are bearer credentials.** Customers without a valid token cannot moderate. Anyone who obtains an unexpired, unused link can confirm its permitted action. Automated GET and preview requests do not publish a review. Require staff sign-in for confirmation if the business needs protection against forwarded links.
- **Medium · Public form abuse and notification reliability.** Sign-in lockouts, duplicate suppression, honeypots and mocked Turnstile checks were tested. Distinct valid review submissions are intentionally unlimited. Confirm production Cloudflare rules and Resend delivery limits, and verify how staff recover when background notification delivery fails. Confirm that the production binding uses the intended manager mailbox.
- **Low · ZAP informational output.** ZAP reported timestamp-like values, a suspicious-comment signature in public traffic, and a modern-application signature. These are passive indicators. The scanner reported no high-risk alerts in the recorded sample.
- **Dependency audit.** The npm registry reported zero known vulnerabilities for the production dependency graph. The report covers the lockfile and registry advisories at audit time.
- **Validation coverage.** Local tests cover an encrypted sign-in challenge and replay rejection, staff role checks, CSRF, cross-origin and content-type rejection, login throttling, session expiry and logout, parameter-bound writes, sanitized review text, and public review data filtering. Findings are based on the source, local tests, and passive records.

## API performance, caching, and D1

- **Controlled local load.** Four k6 virtual users sent 380 read-only requests in about 21 seconds. All returned HTTP 200. The API latency at the 95th percentile was 28.4 ms and overall request latency at the 95th percentile was 31.8 ms. The database had synthetic seed data. Cloudflare edge latency and production concurrency are unmeasured.
- **Medium · Review query scaling.** Local query plans use the status index for pagination and rating summaries, and still use temporary structures for sorting and grouping. The review duplicate lookup uses the email/time index. Contact deduplication uses the time index and filters by email and message. Use realistic staging data and D1 rows-read metrics before adding indexes. Consider an indexed publication order and a precomputed rating summary if measurements justify them. [Cloudflare D1 metrics](https://developers.cloudflare.com/d1/observability/metrics-analytics/)
- **Medium · Caching.** API middleware sends `Cache-Control: no-store` for public and protected responses. Public reads repeat the D1 queries, and the page middleware checks site settings on HTML requests. Review the cost on staging before deciding which public endpoints can use short cache lifetimes with invalidation when content or reviews change. Verify actual edge cache headers on staging.
- **Core Web Vitals.** Lighthouse provides lab LCP and CLS and measures Total Blocking Time as a responsiveness proxy. Field LCP, CLS, INP and Cloudflare edge metrics remain unmeasured.

## Lighthouse and accessibility

Lighthouse CI completed 13 mobile lab visits before the changes and the same 13 afterward. One sample per page was collected in each run. The performance target was 90. Final performance scores ranged from 38 to 54, accessibility from 94 to 96, and SEO from 91 to 100. Individual scores can vary with browser, machine and network load.

- **Home** (/) 44 to 40 performance, 94 accessibility, 91 SEO, 11.49 s LCP, 0.016 CLS, 629 ms TBT.
- **About** (/about) 49 to 48 performance, 94 accessibility, 100 SEO, 9.41 s LCP, 0.009 CLS, 404 ms TBT.
- **Services** (/services) 37 to 44 performance, 94 accessibility, 91 SEO, 15.46 s LCP, 0.009 CLS, 525 ms TBT.
- **Service detail** (/services/plan-approvals) 39 to 51 performance, 94 accessibility, 100 SEO, 11.60 s LCP, 0.035 CLS, 343 ms TBT.
- **Property list** (/properties) 47 to 52 performance, 94 accessibility, 100 SEO, 12.39 s LCP, 0.010 CLS, 300 ms TBT.
- **Property detail** (/properties/luxury-beachfront-villa-unawatuna) 42 to 51 performance, 96 accessibility, 100 SEO, 10.67 s LCP, 0.010 CLS, 324 ms TBT.
- **Destinations** (/destinations) 39 to 54 performance, 94 accessibility, 100 SEO, 10.68 s LCP, 0.027 CLS, 193 ms TBT.
- **Projects** (/projects) 50 to 53 performance, 94 accessibility, 100 SEO, 15.35 s LCP, 0.011 CLS, 203 ms TBT.
- **Reviews** (/reviews) 46 to 45 performance, 96 accessibility, 100 SEO, 14.51 s LCP, 0.010 CLS, 529 ms TBT.
- **Contact** (/contact) 42 to 38 performance, 96 accessibility, 100 SEO, 14.29 s LCP, 0.010 CLS, 877 ms TBT.
- **Privacy policy** (/privacy-policy) 46 to 39 performance, 96 accessibility, 100 SEO, 11.41 s LCP, 0.010 CLS, 833 ms TBT.
- **Terms of service** (/terms-of-service) 39 to 44 performance, 96 accessibility, 100 SEO, 11.50 s LCP, 0.010 CLS, 564 ms TBT.
- **Staff sign-in** (/admin/login) 52 to 53 performance, 95 accessibility, 100 SEO, 12.34 s LCP, 0.125 CLS, 145 ms TBT.

- **High | Slow above-the-fold rendering.** Every final LCP exceeded 2.5 seconds. The homepage result moved from 12.52 s to 11.49 s while its overall performance score moved from 44 to 40. The destination image change coincided with 23.50 s to 10.68 s LCP. Profile the first-visit preloader, entrance timing, remaining JavaScript and remote assets in a quiet staging run. Pay particular attention to Contact, Services and Projects.
- **Medium | Remaining layout shift.** Staff sign-in reached 0.125 CLS against the 0.1 target. It was the only page in the final Lighthouse sample above 0.1. Reserve space for late-loading content and retest with the staging Turnstile widget.
- **Medium | Remaining SEO advice.** The Home and Services pages still received a generic link-text warning. Give those links names that identify their destinations. The earlier blank-title finding cleared on the audited pages after the title fix.
- **High | Text contrast.** All 18 Axe runs across six pages and three desktop engines reported serious color-contrast violations. For example, white text on the gold button measured 2.28:1 against 4.5:1 for ordinary text. The existing colors were retained. Agree on accessible foreground and background combinations within the palette before changing the design. The automated accessibility gate blocks critical violations. Serious contrast findings appear in the attachments.
- **Responsive checks.** Public pages and navigation were exercised on three desktop engines and a Pixel 7 profile. Property controls were checked at 320, 768 and 1024 CSS pixels in Hebrew. The checks found no page-wide horizontal overflow in those scenarios. The tests also checked language switching and persistence after reload.

## Reports

- [Vitest HTML report](test-artifacts/vitest/index.html)
- [Playwright release HTML report](test-artifacts/release/playwright/index.html)
- [Review lifecycle rerun HTML report](test-artifacts/lifecycle-verified/playwright/index.html) and [earlier Playwright diagnostics with screenshots, video and traces](test-artifacts/verified/playwright/index.html)
- Lighthouse per-page HTML and JSON indexed by the [baseline manifest](test-artifacts/lighthouse/manifest.json) and [follow-up manifest](test-artifacts/lighthouse-final/manifest.json)
- [ZAP passive HTML report](test-artifacts/zap/passive.html)
- [k6 summary](test-artifacts/k6.json), [D1 query plans](test-artifacts/d1-query-plans.txt), and [npm production dependency audit](test-artifacts/npm-production-audit.json)

## Deployment and remaining coverage

- The new GitHub Actions job runs checks on pull requests and pushes to the repository's observed `master` branch. The production Pages branch and GitHub protection settings still need verification. Require **Website quality gate** before merging and block direct pushes to the branch that triggers Pages production builds. [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
- Remote staging was not provided during the audit. Verify real Turnstile and Resend delivery using a test mailbox and separate D1 database before production. Validate third-party media, real-user Web Vitals, production-scale D1 and edge caching there. The moderation flow was tested with an isolated URL carrying the original token fragment. Email templates currently build links using the production hostname.
- Both dashboards retrieve the same review state when refreshed. Instant cross-tab updates were outside the current workflow. Native mobile devices, assistive technology, and professional Hebrew copy review were not exercised.
- An unknown path renders the 404 page in the SPA while the server responds with HTTP 200. Return true 404 statuses on unmatched routes if search indexing requires it. Check runtime catalogue and service slugs before altering the server router.

## Files changed

- **CI and setup** · `.github/workflows/website-checks.yml`, `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `playwright.config.ts`, `vitest.config.ts`, `tsconfig.tests.json`, `lighthouserc.cjs`, `zap-passive.yaml`.
- **Test code and guide** · `tests/README.md`, `tests/reviews.test.ts`, `tests/pages-server.mjs`, `tests/e2e/accessibility.spec.ts`, `tests/e2e/public.spec.ts`, `tests/e2e/workflows.spec.ts`, `tests/fixtures/browser.ts`, `tests/fixtures/database.ts`, `tests/integration/api.test.ts`, `tests/integration/maintenance.test.ts`, `tests/unit/review-form.test.tsx`, `tests/staging/capture-passive-traffic.mjs`, `tests/staging/read-only-load.js`.
- **Cloudflare Functions and schema** · `functions/_lib/admin.ts`, `functions/api/admin/[[path]].ts`, `functions/api/contact.ts`, `functions/api/reviews.ts`, `migrations/0000_contact_enquiries.sql`.
- **Site** · `src/App.tsx`, `src/assets/home-hero.webp`, `src/assets/destinations-coast.webp`, `src/components/home/Hero.tsx`, `src/components/properties/PropertyEnquiryForm.tsx`, `src/components/properties/PropertyFilters.tsx`, `src/i18n/en.ts`, `src/i18n/he.ts`, `src/pages/About.tsx`, `src/pages/Contact.tsx`, `src/pages/Destinations.tsx`, `src/pages/Properties.tsx`, `src/pages/PropertyDetails.tsx`, `src/pages/ServiceDetail.tsx`, `src/pages/Services.tsx`.
- **Audit** · `TESTING_REPORT.md`. Raw HTML, JSON, screenshot, video, trace and HAR artifacts are in the ignored `test-artifacts/` directory.

See the [testing guide](tests/README.md) to reproduce the checks.
