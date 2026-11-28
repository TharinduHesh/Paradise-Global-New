# Website testing

Use Node.js 22.12 or newer. Playwright uses OpenSSL to generate a one-day localhost certificate so browsers can enforce the actual secure-cookie policy. OpenSSL is included with Git for Windows and the GitHub Actions Ubuntu runner. Set `PGL_TEST_OPENSSL` if the executable is installed in a custom location. On Windows, use `npm.cmd` and `npx.cmd` if PowerShell blocks the npm scripts.

1. Run `npm ci`.
2. Run `npx playwright install chromium firefox webkit`. On Linux CI, add `--with-deps`.
3. Run `npm run test:release` for the release checks. The command runs TypeScript, lint, Vitest, the production build, Playwright and Lighthouse CI.

To run smaller checks, use `npm run test:unit`, `npm run test:integration`, or build first and run `npm run test:e2e`. To open the Playwright HTML report, run `npx playwright show-report test-artifacts/playwright`. Vitest writes a standalone HTML report under `test-artifacts/vitest`. Lighthouse writes HTML and JSON per page under `test-artifacts/lighthouse`. Playwright saves screenshots, video and traces for failures under `test-artifacts/browser`.

## What the test environment uses

Browser tests compile the real Pages Functions and run them against a fresh, in-memory Cloudflare D1 database. The server listens on loopback only, applies the checked-in migrations and creates synthetic staff accounts. It intercepts all worker outbound requests and supplies synthetic Turnstile and Resend responses. Tests use a fake mailbox and block browser requests to other origins. Production bindings, environment files, credentials, and customer data are unnecessary. The test server and fake mailbox are part of the test suite and must stay out of the deployment artifact.

Vitest uses native SQLite for the handler integration tests. Browser tests provide a second check against local D1. The browser moderation test extracts the fragment from the generated email and opens it on the local test server. This verifies the token and confirmation flow while avoiding a request to the production link.

Lighthouse runs against the local production build. It may fetch public images and fonts from the site's normal asset providers. It uses three lab runs per page by default. To shorten a local sampling run, set `PGL_LIGHTHOUSE_RUNS=1`. A 90 score is a target, and warnings for the target remain visible in the report. Core Web Vitals from real users require field measurements. Total Blocking Time is a lab proxy for responsiveness.

## Staging load and passive security checks

For local validation, run `npm run build` and then `node tests/pages-server.mjs` in one terminal. In a second terminal, set `TEST_ORIGIN` to `http://localhost:43173`. For remote staging, set both `TEST_ORIGIN` and `APPROVED_STAGING_ORIGIN` to the same approved HTTPS staging origin with a hostname beginning with `staging`, `qa`, or `preview`. Confirm the test database and external bindings are isolated before using remote staging.

- Run `k6 run --summary-export test-artifacts/k6.json tests/staging/read-only-load.js` after creating `test-artifacts`. The workload runs four virtual users for twenty seconds, only sends GET requests, and disables redirects.
- Run `node tests/staging/capture-passive-traffic.mjs` to record public GET responses. From the repository root, run ZAP with `-cmd -autorun zap-passive.yaml` using the Automation Framework, Import/Export, Passive Scanner and Report Generation add-ons. The plan imports recorded responses without sending requests. Find the report under `test-artifacts/zap`.
- Use public synthetic content in any staging HAR. Keep the HAR and reports private if they contain customer data or internal URLs.

## Before deployment

The GitHub Actions **Website quality gate** runs on pull requests and pushes to `master`. Require that check on the GitHub branch connected to Cloudflare Pages and prevent direct pushes so failures can stop a merge before Pages builds it. Verify the production branch in Cloudflare before enabling protection. The workflow definition does not change GitHub repository rules or Cloudflare dashboard settings. Run the staging checks when a release changes request handling, authentication, moderation, or database queries.

Documentation [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/) · [Playwright reports](https://playwright.dev/docs/test-reporters) · [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md) · [ZAP offline HAR import](https://www.zaproxy.org/docs/desktop/addons/import-export/automation/) · [k6 options](https://grafana.com/docs/k6/latest/using-k6/k6-options/reference/)

## Before-and-after visual checks

Build the approved baseline in a separate working copy and put that build in `.test-build/phase2/baseline-dist`. Use the same machine, Playwright Chromium build and browser settings for both captures. In PowerShell, run the baseline capture from the Phase 2 branch:

```powershell
$env:PGL_TEST_ASSETS_DIR = '.test-build/phase2/baseline-dist'
$env:PGL_VISUAL_RECORD = '1'
npm.cmd run test:visual -- --update-snapshots
```

Clear the two temporary settings, build the candidate, and compare it with the saved baseline:

```powershell
Remove-Item Env:PGL_TEST_ASSETS_DIR,Env:PGL_VISUAL_RECORD
npm.cmd run build
npm.cmd run test:visual
```

The visual suite captures full pages at 1440, 820, and 390 CSS pixels. It captures English public and staff views, plus selected Hebrew views. It replays the same previously captured public fonts and images for both builds. The Admin dashboard's synthetic activity log is kept empty so sign-in timestamps and parallel fixture activity do not affect the comparison. Inspect flagged differences and captured images under `test-artifacts/phase2/visual`. The visual test does not update baselines unless the explicit recording command is used.

## Protecting the deployment branch

1. In Cloudflare Pages, verify the project and its configured production branch under the build settings. Match that branch to the GitHub repository and workflow.
2. In GitHub repository settings, create or update a branch ruleset targeting that branch. Require pull requests and require **Website quality gate** to pass before merging. Restrict bypass access to authorized release maintainers.
3. Verify GitHub reports the check on a test pull request and rejects an unauthorized direct push before relying on it for release protection.

The workflow gates lint at zero warnings and fails on critical Axe violations. Lighthouse reports the performance, accessibility and SEO target warnings. Review open findings and the staging checklist before a release. GitHub Actions and the Pages project must be checked by their authorized administrators.
