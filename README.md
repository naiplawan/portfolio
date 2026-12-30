# Rachaphol Plookaom — Portfolio

[Studio — คู่มือจัดการเว็บไซต์ สถิติ การตั้งเวลา และลูกค้า](docs/studio-center.md)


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
- **[Journal Studio](https://rachaphol.vercel.app/studio)** — manage drafts across devices, preview, publish and restore bilingual articles directly on the site. [คู่มือจัดการบล็อกภาษาไทย](docs/journal-studio.md)
- **Project archive** — public GitHub repositories refresh hourly. Local corrections, Thai descriptions and a labeled fallback keep the archive useful when GitHub is unavailable.
- **Contact** — send via EmailJS when configured. Otherwise, use the email link or copy the address. Booking and project links prefill the subject.
- **Accessibility and motion** — keyboard navigation, an interactive pixel guide, light and dark themes, reduced motion and a native mobile menu before hydration.
- **[Search and discovery](#search-and-discovery)** — bilingual service guides with linked answers, author and project data, localized share images, a sitemap and IndexNow updates.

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
| `BLOB_READ_WRITE_TOKEN` | Server only. Connect a private Vercel Blob store to Production for [Journal Studio](#blog-and-journal-studio). Keep this out of previews, CI and client bundles. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional Google Analytics ID |
| `GOOGLE_VERIFICATION_CODE`, `BING_VERIFICATION_CODE` | Optional host-level HTML verification values. The owner can also add public tags in Studio. |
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
| `pnpm studio` | Initialize and run an isolated file-backed Studio on port 3377 |
| `pnpm test:studio` | Exercise sign-in, publishing, public URLs and recovery on the local build using temporary storage |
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
  opengraph-image/       Localized home and section previews with the 3D lab artwork
  share-card/            Service and project previews with real screenshots
  journal-card/          Live article previews in both languages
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
  projects/ journal/     Bilingual projects and original journal seed files
keystatic.config.ts      Content editor schema
lib/
  content/               Validated loaders and Zod schemas
  journal/ studio/       Article model, RSS, public cache, owner sessions and private storage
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

The owner can [sign in to Studio](https://rachaphol.vercel.app/studio) to write, preview, back up, publish, hide or restore bilingual posts. See the [Thai editorial guide](docs/journal-studio.md). A content edit needs no GitHub account, pull request or deployment. Drafts autosave separately from live articles. Publishing refreshes both language pages, related service guides, the home pages, feeds, sitemap, social images and both search profiles. Dates are display values and do not schedule publication.

In **SEO และภาพแชร์**, select any public page by title, section or URL, then switch between Thai and English. Search titles and descriptions can be overridden independently of the visible heading and body. Open Graph and X follow the search copy by default. Select the default card, customize a template or crop an uploaded image. The preview uses the same renderer as the public route. Save page drafts manually, review both languages and publish together. Article settings autosave with the rest of the article and follow its normal publication and history controls.

The SEO list grades each published title and description in the selected language. Sort by score, filter for suggestions, or open an editor to compare a draft with the published version. The [Studio scoring guide](docs/journal-studio.md#seo-scores) explains the 100-point editorial rubric. It is independent of search rankings and has no effect on publishing. On demand, Studio checks the public HTML and PNG for one page or the current selection. These nine technical checks run in the browser without sending cookies or drafts. Results last for the current visit.

**Provisioning a new production store** requires a private [Vercel Blob](https://vercel.com/docs/vercel-blob/using-blob-sdk) store linked only to Production. Supply its `BLOB_READ_WRITE_TOKEN` to a trusted local process through a protected environment, then run `pnpm exec tsx scripts/setup-studio.ts --production` before deployment. The script creates the catalog from `content/journal/` only when missing and leaves an existing account alone. The initial link is written to `~/Downloads/Journal-Studio-Access/Activate.html`. Keep this private, open it locally, set a password of at least 15 characters and delete the used file. The production origin is `https://rachaphol.vercel.app`. Keep the production origin and canonical site URL in sync if the domain changes.

**Account recovery** is reserved for a trusted owner with the store credential. Use `pnpm exec tsx scripts/setup-studio.ts --production --reset-access` to revoke the current password, pending activation and all sessions. Open the new timestamped activation file in the same directory. This preserves the article catalog. Routine password changes are available inside Studio. Sessions expire after 12 hours.

**Storage and limits.** The production catalog is authoritative across deployments. Owner credentials and sessions live in a separate private blob. Revision checks and conditional writes prevent stale tabs from overwriting changes. The catalog retains three previous editions per article. Export JSON for independent backups. Allow up to 512 KB per JSON request, 3.8 MB for the catalog including drafts, history and trash, and 1.8 MB for the public projection. Monitor [Blob usage](https://vercel.com/docs/vercel-blob/usage-and-pricing) and plan a migration to per-article storage before reaching these limits. A missing production store fails closed.

**Local testing.** Run `pnpm studio`, then open `.studio-local/Activate.html` to set a separate development password for [the sandbox](http://127.0.0.1:3377/studio). Development data stays in the ignored `.studio-local/` directory. Normal builds without production access and Vercel previews read seed articles with the management API disabled. After `pnpm build`, use `pnpm test:studio` to test publishing against a disposable local catalog.

The canonical lists remain `/journal` and `/th/journal`. The short links `/blog`, `/th/blog`, `/rss.xml` and `/th/rss.xml` redirect to the corresponding lists or feeds. Vercel Web Analytics runs only on the production deployment. Configure the optional GA4 ID for article completion, copy, example and contact events. The Studio runs outside the analytics layout.

### Search and discovery

- The existing catalog accepts optional page settings and an image registry. Only published settings are applied to live pages. An upload is cropped in the browser, checked and re-encoded on the server and saved as a separate private PNG. Article backups reference image IDs. Download the corresponding PNGs in Studio for portable backups. Drafts, published pages, archived posts and article history protect their images from deletion.
- Custom images use `/social-image/{locale}/{version}/{target}`. A public request must match the currently selected image of a published page. The filename never includes a storage ID. URL, language alternates, indexing directives and site verification stay under their existing controls. Publishing a page refreshes both localized routes and notifies IndexNow on production.
- Each public page declares its own 1200 × 630 PNG in Open Graph and X metadata. Default main previews take their headings from localized SEO titles or the home headline. Keep the English home image at `/opengraph-image` for existing links. The other main images use `/opengraph-image/{locale}/{section}`. A saved app opens its selected language.
- An article's automatic image URL includes a revision derived from the visible text. Keep the query string when checking a preview. Editing only the body leaves that URL unchanged. The release tests read the original HTML and fetch each advertised image without following redirects.
- The article image function needs the lab illustration and both Noto Sans Thai 700 WOFF subsets at runtime. The fonts in `app/opengraph-image/fonts/` come from `@fontsource/noto-sans-thai@5.3.1` under the included [SIL Open Font License](app/opengraph-image/fonts/OFL.txt). Keep these assets in the Next.js file trace for articles published after deployment.
- Edit service questions, short answers, example projects and default article links in `content/services.json` and `content/th/services.json` or through Keystatic. Keep the same URL slug and example project in both languages. The service page and its structured data use the same copy. In Studio, select **บริการที่เกี่ยวข้อง** to override the defaults for an article in both languages. An empty selection removes its links. Hidden or removed articles drop out automatically. The review step flags repeated titles and descriptions without blocking publication.
- Use [the sitemap](https://rachaphol.vercel.app/sitemap.xml) to find public URLs and their language equivalents. The [English](https://rachaphol.vercel.app/llms.txt) and [Thai](https://rachaphol.vercel.app/th/llms.txt) Markdown profiles link to the same services, articles, project sources and answers. The HTML pages remain the primary source.
- To verify ownership, add the URL prefix `https://rachaphol.vercel.app/` in [Google Search Console](https://search.google.com/search-console) and the site in [Bing Webmaster Tools](https://www.bing.com/webmasters/). Choose HTML tag verification. In [Studio](https://rachaphol.vercel.app/studio) open **ดูสถิติและการค้นหา** → **ตั้งค่าการค้นหาและส่งแผนผังเว็บไซต์**. Paste your own tag or its public `content` value for each service, confirm your Studio password and save. Only public tag values belong in those fields. Studio updates both home pages without a deployment and preserves host-level tags.
- Return to each provider to finish verification, leave the tags in place and submit `https://rachaphol.vercel.app/sitemap.xml` under **Sitemaps**. Compare queries, clicks, referrals and citations in the available reports. A successful submission does not guarantee indexing, rank or citation.
- On production, changes to a public article notify [IndexNow](https://www.indexnow.org/documentation) of both article URLs and the two journal lists after the edit succeeds. Private draft saves do not send updates. The public proof at `/indexnow.txt` only identifies the site for IndexNow. Keep the production origin in `lib/constants.ts` in sync with the canonical domain. Provider outages do not block publishing.

### Keystatic

For the rest of the site, text, links, SEO metadata, projects and screenshots are edited in [Keystatic](https://keystatic.com) at `/keystatic`. Content is stored as JSON in `content/` and validated at build time, so a bad edit fails CI instead of reaching the site.

- **Locally:** `pnpm dev`, open http://localhost:3000/keystatic, save, then commit the changed files in `content/` (and `public/assets/projects/`).
- **In production:** sign in with GitHub at `/keystatic`. Create a branch from the branch picker (named `content/…`), save your edits there, then open the pull request Keystatic links to. CI runs, Vercel builds a preview, and merging publishes the change.

- Under **ภาษาไทย**, edit translated page copy and GitHub descriptions. Project and timeline translations live alongside the English fields. Untranslated new repositories keep their original description.
- In either language, use `/projects/<slug>` for a full case study and `/#project-<slug>` for a featured home entry. The renderer adds the language prefix. The shorter `#project-<slug>` works on the home page.
- The journal collection here is seed data only. Edit live posts in Studio. Supply both a measurement and its context or leave both empty. The home page links the latest three measured entries to their methods. Record test conditions and dates before updating a result.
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

The live checks use read-only requests. They verify the deployed revision on both home pages, exercise the 3D lab, compare the sitemap with the content files, open each listed page and check its title, canonical URL, language alternates, structured data and social images. They also check both discovery profiles, the IndexNow proof, the journal feeds and access restrictions for Studio. To check a specific release locally, run `EXPECTED_REVISION=$(git rev-parse origin/main) pnpm test:production` with an up-to-date `origin/main`.

### If a check fails

- Open the failed job. Actions retains coverage reports and failed browser screenshots and traces for seven days. Open a downloaded trace with `pnpm exec playwright show-trace path/to/trace.zip`.
- On a deployment timeout, compare the commit and environment in Vercel with the job log. On a revision mismatch, check the live domain with `curl -sSI https://rachaphol.vercel.app/th`. Re-run the failed job after the correct version is live.
- **Check production** runs after publication. If a release breaks the site, restore the previous working production deployment in Vercel and revert or fix the change through a new pull request.

## Author

**Rachaphol Plookaom** — [GitHub](https://github.com/naiplawan) · [LinkedIn](https://www.linkedin.com/in/rachaphol-plookaom)
