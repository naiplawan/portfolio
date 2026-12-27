# Rachaphol Plookaom — Portfolio

Personal portfolio of a frontend developer in Bangkok, built with Next.js 16, React 19, TypeScript, Tailwind CSS 3.4 and Three.js.

Live: https://rachaphol.vercel.app

[![CI/CD](https://github.com/naiplawan/portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/naiplawan/portfolio/actions/workflows/ci.yml)

![Portfolio home page in light mode, with the interactive miniature 3D lab](docs/home.png)

## Features

- **English and Thai** — English keeps the original URLs. Every public portfolio page has a Thai route under `/th` with its own metadata, language tag and alternate links.
- **Interactive 3D lab** — drag to orbit, select the DNA or terminal, or tap the scientist to wave. The enlarged view keeps the same camera position and adds rotation buttons. Arrow keys rotate, Home restores the selected view, and Escape closes the dialog.
- **Selected work** — a short introduction leads into real screenshots, switchable crops and a zoomable image viewer. Four case studies cover the problem, the author's contribution and the outcome.
- **Interactive example** — try the six-month café simulator at `/projects/perd-wai#playground`. Its simplified model uses fictional inputs. The results table is also readable without JavaScript.
- **Engineering journal** — search by topic, category and tag in [English](https://rachaphol.vercel.app/journal) or [Thai](https://rachaphol.vercel.app/th/journal). Each article has a short answer, a reading guide, optional code or demos and related posts. Both editions have an RSS feed.
- **[Journal Studio](https://rachaphol.vercel.app/studio)** — write both translations, preview changes, validate links and metadata, back up drafts and submit a GitHub pull request. [คู่มือจัดการบล็อกภาษาไทย](docs/journal-studio.md)
- **Project archive** — public GitHub repositories refresh hourly. Local corrections, Thai descriptions and a labeled fallback keep the archive useful when GitHub is unavailable.
- **Contact** — send via EmailJS when configured. Otherwise, use the email link or copy the address. Booking and project links prefill the subject.
- **Accessibility and motion** — keyboard navigation, an interactive pixel guide, light and dark themes, reduced motion and a native mobile menu before hydration.
- **Discovery** — structured data, a bilingual sitemap, `llms.txt`, a web manifest and a generated Open Graph image.

## Getting started

```bash
git clone https://github.com/naiplawan/portfolio.git
cd portfolio
pnpm install --frozen-lockfile
cp .env.example .env.local   # then fill in values
pnpm dev                     # http://localhost:3000
```

Use Node.js 24 and pnpm 10.29.2. The default build works without credentials. Preview [English](http://localhost:3000/) or [ไทย](http://localhost:3000/th) locally.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Canonical site URL used in metadata and structured data |
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` | Enable EmailJS delivery by supplying all three values |
| `GITHUB_USERNAME`, `NEXT_PUBLIC_GITHUB_USERNAME` | Optional account override, in that order. The default is the GitHub profile in Site & contact. |
| `GITHUB_TOKEN` | Optional server-side token for GitHub API requests |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional Google Analytics ID |
| `GOOGLE_VERIFICATION_CODE`, `BING_VERIFICATION_CODE` | Optional public HTML verification values for Search Console and Bing Webmaster Tools |
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` | [Production editor](#editing-content). Missing credentials disable both the admin and the API with HTTP 404. |
| `NEXT_PUBLIC_KEYSTATIC_STORAGE` | Set to `github` to use the GitHub-mode admin under `pnpm dev` |

In the [EmailJS template](https://www.emailjs.com/docs/user-guide/dynamic-variables-templates/), use `{{senderName}}`, `{{senderEmail}}` and `{{message}}` with double braces. Set Reply-To to `{{senderEmail}}`. The client passes plain text and keeps a local counter for successful sends. Configure delivery limits at the provider.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm lint` | ESLint |
| `pnpm exec tsc --noEmit` | Type check |
| `pnpm test` / `pnpm test:run` | Vitest (watch / single run) |
| `pnpm test:coverage` | Run Vitest with V8 coverage across the app, components and libraries |
| `pnpm lab:posters` | Render the light and dark fallback images and the local Open Graph illustration with Chromium |
| `pnpm test:browser` | Check a local production build in headless Chromium |
| `pnpm test:production` | Run the read-only release checks on the public site |
| `pnpm audit` / `pnpm audit --prod` | Check the lockfile against the package registry |

Install the browser once with `pnpm exec playwright install --only-shell chromium`. Run `pnpm build` before `pnpm test:browser`. The suite starts its own local server on port 3310 and blocks external browser requests. It visits every published page, including the case studies and journal in both languages. Run other browser engines separately after installing them.

```bash
pnpm exec playwright install firefox webkit
pnpm exec playwright test --browser=firefox
pnpm exec playwright test --browser=webkit
```

## Editing the lab

The studio is built from geometry in `components/lab`. Edit the model in `bench.ts`, `scientist.ts` or `computer.ts` and the camera presets in `shots.ts`. After visual changes, run `pnpm lab:posters` with the Chromium installation above. Keep the generated WebPs in `public/assets/lab/` and the share illustration at `app/opengraph-image/lab.png` together with the source changes. Regular production builds use those files directly.

The home page starts with a transparent still. When the lab is in view and WebGL 2 is available it imports Three.js. Data Saver users choose when to load the model. With JavaScript but no WebGL the same controls select three prerendered angles. Reduced motion keeps manual controls available and disables automatic movement. Rendering stops while the viewer is offscreen or the tab is hidden.

## Project structure

```
app/
  (en)/ th/              English and Thai routes, layouts and error pages
  _views/                Shared page components and document shell
  api/github/projects/   Public GitHub projects API
  opengraph-image/       Generated social preview at /opengraph-image
  globals.css home.css   Theme tokens, shared controls and home layout
components/
  sections/              Home page and journal sections
  portfolio/             Navigation, footer and timeline
  projects/              Preview dialog, archive rows and café simulator
  lab/                   Miniature models, camera, viewer and stage controls
  motion/ pixel/         Scroll guide, pixel sprites and motion helpers
  journal/ studio/       Public reading experience and private drafting tools
  ui/ seo/ analytics/ layout/ accessibility/
content/                 Validated page settings, shared profile and timeline
  th/                    Thai page settings and GitHub descriptions
  projects/ journal/     One bilingual JSON file per public slug
keystatic.config.ts      Content editor schema
lib/
  content/               Validated loaders and Zod schemas
  journal/ studio/       Article model, RSS, draft storage and local GitHub connector
  data/                  Adapters for project and timeline content
  i18n.ts seo.ts         Localized paths, language switching and metadata
  cafe-model.ts          Monthly balances, sales scenarios and break-even volume
  github-api.ts          GitHub client
  utils/                 GitHub sync, rate limiter, class merging
scripts/render-lab.ts    Reproducible fallback and social renderings
e2e/                     Production navigation, 3D, accessibility and JavaScript-off tests
audit-screenshots/       Reference images from the earlier design
```

## Design system

Colors are HSL tokens in `app/globals.css` (`:root` and `.dark`) and are exposed to Tailwind through `tailwind.config.js`. Pages are built from a shared `SectionHeading` and ruled lists instead of cards. See [`CLAUDE.md`](CLAUDE.md) for the full conventions.

Each project in `content/projects/<slug>.json` gets a detail page. Enable **Include a detailed case study** and **Feature on home page** to include it in selected work. Screenshots live in `public/assets/projects/<slug>/`. If a screenshot changes, check the dimensions, alternative text and crop positions in `components/projects/ProjectPreview.tsx`.

The simulator on the home page follows the featured Perd Wai entry. Its full case study has the same controls. Change the defaults and assumptions together in `lib/cafe-model.ts` and verify the unit and browser tests.

## Editing content

### Blog and Journal Studio

Start with [the Thai editorial guide](docs/journal-studio.md). The public [Studio](https://rachaphol.vercel.app/studio) stores drafts in this browser and provides a GitHub web handoff. Back up drafts as JSON before switching devices or clearing storage. The hosted Studio has no repository write endpoint enabled.

For direct pull requests, sign in with GitHub CLI (`gh auth status`) and run `pnpm studio` from this checkout. Use [127.0.0.1:3377/studio](http://127.0.0.1:3377/studio). **ดึงจาก GitHub** reads current articles, including archived posts, from `main`. The local connector checks for a stale original and creates a branch containing one validated file. It never changes files in the working tree. Keep this server private and stop it with Ctrl+C after editing.

Each file in `content/journal/` contains both translations. The public list, article pages, images, RSS, sitemap and `llms.txt` use only entries with `status: "published"`. Archived articles remain in the public Git history. The displayed publication date does not schedule a release. The newest featured entry leads the list, with the slug breaking date ties.

The canonical lists remain `/journal` and `/th/journal`. The short links `/blog`, `/th/blog`, `/rss.xml` and `/th/rss.xml` redirect to the corresponding lists or feeds. Vercel Web Analytics runs only on the production deployment. Configure the optional GA4 ID for article completion, copy, example and contact events. The Studio runs outside the analytics layout.

### Keystatic

Text, links, SEO metadata, projects and screenshots are edited in [Keystatic](https://keystatic.com) at `/keystatic`. Content is stored as JSON in `content/` and validated at build time, so a bad edit fails CI instead of reaching the site.

- **Locally:** `pnpm dev`, open http://localhost:3000/keystatic, save, then commit the changed files in `content/` (and `public/assets/projects/`).
- **In production:** sign in with GitHub at `/keystatic`. Create a branch from the branch picker (named `content/…`), save your edits there, then open the pull request Keystatic links to. CI runs, Vercel builds a preview, and merging publishes the change.

- Under **ภาษาไทย**, edit translated page copy and GitHub descriptions. Project, timeline and journal translations live alongside the English fields. Untranslated new repositories keep their original description.
- In either language, use `/projects/<slug>` for a full case study and `/#project-<slug>` for a featured home entry. The renderer adds the language prefix. The shorter `#project-<slug>` works on the home page.
- For journal entries, supply both a measurement and its context or leave both empty. The home page links the latest three measured entries to their methods. Record test conditions and dates before updating a result.
- Use `{{email}}` in FAQ answers to insert the address from Site & contact. Career and education details in `llms.txt` come from the timeline. Refresh the local preview after a save.

The navigation labels, form labels, section headings, 404 text and résumé PDF are maintained in the repository.

### One-time Keystatic production setup

1. Run `NEXT_PUBLIC_KEYSTATIC_STORAGE=github pnpm dev`, open http://127.0.0.1:3000/keystatic and follow **Create GitHub App**. Keystatic creates the app on your account and writes its credentials to `.env` (do not commit it).
2. Install the app on the `naiplawan/portfolio` repository only.
3. In the GitHub App settings, add the production callback URL `https://<your-domain>/api/keystatic/github/oauth/callback` next to the local one.
4. Copy `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` and `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` from `.env` into the Vercel project's environment variables (Production, and Preview if you want to edit on previews), then redeploy.
5. Protect `main` (require a pull request and the `Verify` check) so content changes always go through review and CI.

## CI/CD

[GitHub Actions](.github/workflows/ci.yml) tests each pull request to `main`. [Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github) builds previews on branch pushes and publishes the production branch. This integration is the only deployer. GitHub Actions uses the built-in read-only token and requires no Vercel token.

| Event | What happens |
| --- | --- |
| Pull request | The required **Verify** job runs lint, TypeScript, unit tests with coverage, a Next.js build and Chromium tests against the merge result. For branches in this repository it also checks that Vercel successfully deployed the exact PR head to Preview. Protected previews can keep Vercel login enabled. Forks run the local checks without a preview requirement. |
| Merge to `main` | Vercel starts publishing the merge commit. Actions reruns **Verify**, then **Check production** matches the Vercel deployment to that commit and checks the public domain. |
| Manual run on `main` | [Run workflow](https://github.com/naiplawan/portfolio/actions/workflows/ci.yml) repeats both checks without publishing another build. |

Keep the pull request requirement and **Verify** on `main`. In the Vercel project, keep `main` as the production branch, Git deployment status events enabled and [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables) exposed to builds. The build writes `VERCEL_GIT_COMMIT_SHA` into the public `X-Portfolio-Revision` response header. If the production domain changes, update `NEXT_PUBLIC_APP_URL` and [the smoke test URL](playwright.production.config.ts) together.

The live checks use read-only requests. They verify the deployed revision on both home pages, exercise the 3D lab, compare the sitemap with the content files, open each listed page and check the social card and fallback images. To check a specific release locally, run `EXPECTED_REVISION=$(git rev-parse origin/main) pnpm test:production` with an up-to-date `origin/main`.

### If a check fails

- Open the failed job. Actions retains coverage reports and failed browser screenshots and traces for seven days. Open a downloaded trace with `pnpm exec playwright show-trace path/to/trace.zip`.
- On a deployment timeout, compare the commit and environment in Vercel with the job log. On a revision mismatch, check the live domain with `curl -sSI https://rachaphol.vercel.app/th`. Re-run the failed job after the correct version is live.
- **Check production** runs after publication. If a release breaks the site, restore the previous working production deployment in Vercel and revert or fix the change through a new pull request.

## Author

**Rachaphol Plookaom** — [GitHub](https://github.com/naiplawan) · [LinkedIn](https://www.linkedin.com/in/rachaphol-plookaom)
