# Changelog

## [Unreleased]

### Added

- Studio now manages bilingual site content, project images, visual effects, scheduled articles, opt-in enquiries and traffic, SEO history and optional Google reports. See [the operator guide](docs/studio-center.md).

- See a search title and description score for each language in Studio, compare drafts with published pages, and check the live HTML and share images for selected URLs.
- Edit bilingual search metadata, social text, image descriptions and OG images in Studio with private drafts, live previews, templates and a reusable upload library.
- Give every public page its own bilingual sharing preview, check Open Graph and X metadata on deployment, and open saved shortcuts in the selected language.
- Connect bilingual service guides, direct answers and project evidence with localized search metadata, structured data and dedicated social images.
- Add site verification, related service links and editorial checks in Journal Studio, IndexNow notifications for public article changes, localized discovery profiles and deployment checks for every sitemap page.
- Launch a searchable bilingual blog with topic filters, interactive examples, highlighted code, article sharing, related posts, RSS feeds and social images.
- Publish articles directly from the Thai Journal Studio with owner sign-in, private synced drafts, bilingual previews, JSON backups, revision history, hiding and trash recovery.
- Check the published feeds and article share images during deployment, exclude archived posts, and enable first-party Vercel analytics on production pages.
- Verify Vercel previews before merging and check the deployed commit, bilingual pages and interactive 3D lab on the public domain after release.
- Publish English and Thai routes for every portfolio page with localized metadata and a language switcher.
- Add four project detail pages, interactive screenshot previews, a six-month Perd Wai example and an Engineering Journal with measured results.
- Add a scroll-aware pixel guide, browser tests for both languages and editable translations in Keystatic.
- Add a Keystatic content admin at `/keystatic`: local files in development, GitHub branches in production once the GitHub App credentials are set (404 until then); hidden from crawlers and the site navigation.
- Make site identity, contact links, SEO titles and descriptions, keywords, skills, manifest text and the FAQ editable in Keystatic, stored as validated JSON in `content/`.
- Make curated projects (case studies, screenshots, order) and GitHub corrections editable in Keystatic; tests check screenshot dimensions and a 600 KB size budget.
- Make the hero, capabilities, about prose, career timeline, services and booking options editable in Keystatic; tests check that case-study and timeline links resolve.
- Document content editing and the one-time Keystatic GitHub App setup; `NEXT_PUBLIC_KEYSTATIC_STORAGE=github` runs the GitHub-mode admin under `pnpm dev`.
- Add GitHub Actions checks for linting, type checking, tests, and production builds on pushes and pull requests.
- Add three selected project case studies with local screenshots, contributions, design decisions, and qualitative outcomes.
- Add a résumé download and regression tests for mobile navigation and homepage rendering without GitHub.

### Changed

- Bring the first project into the initial mobile viewport and move the profile configuration to About.
- Offer direct email with a prefilled subject and a copy button when EmailJS is unavailable.
- Move project screenshots to `/assets/projects/<slug>/image.*` so Keystatic keeps them stable; the old URLs redirect permanently.
- Render homepage projects from a curated selection independently of GitHub availability and repository activity.
- Replace numeric skill ratings with project and career evidence, and focus services on three deliverable-based offers with relevant examples.
- Clarify the homepage introduction and align the project archive, FAQ, and machine-readable site description with the selected work.

### Fixed

- Correct the Turfmapp job title in llms.txt to "Full Stack Software Developer", matching the résumé and career timeline, and test that the two stay in sync.
- Keep mobile navigation controls inside the focus trap and release scroll locks and inert page state when resizing to desktop.
- Run ambient cell animations only at desktop widths where the decoration is visible.
- Correct ByteTrack's frontend-demo description and URL, and prevent unverified repository homepages from overriding curated project links.
