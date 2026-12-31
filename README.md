# PrepStudio

A local-first study companion for math and academic competitions. Everything runs in the browser with no accounts, no tracking, and no remote API calls. External links only open when you click them.

The first built-in exam pack is **AMC 8 2027**, and the architecture is pack-agnostic so new exams (such as MATHCOUNTS, AMC 10, or science competitions) can be added cleanly.

## Features

- **Adaptive Daily Plan:** Max 3 tasks per day, Standard (30-45 min) or Focused Sprint (15-20 min) mode, built-in rest days, missed days never stack up, and a light final 48-hour review.
- **Exam Cockpit & Timer:** Wall-clock timer (`40 min` full mocks or shorter sprints), two-pass flagging (`F`), guess marker (`G`), keyboard shortcuts (`A-E`, `F`, `G`, arrow keys, `Space`), and automatic Formula Card lock during strict timed mocks.
- **Post-Exam Grading:** Direct link to official AoPS answer keys and solutions, paste-to-grade support, and a quick mistake logger.
- **Level-Up Vault:** Missed and guessed problems return after 3 days, then 4 days later. Solve a problem twice without hints to mark it Conquered. Trick notes stay hidden until you click to show them.
- **Weak-Spot Focus Guides:** Groups misses by domain and root cause, pointing to matching Alcumus topics or short accuracy/speed drills.
- **Progress & Parent View:** Weekly rhythm (`5 of 7` days), real milestones, and a read-only Parent View with two factual conversation starters.
- **Local JSON Backup:** Export and import `schemaVersion: 1` backup files to save progress or move between a tablet and a laptop.

## Scripts

```bash
npm run dev       # Start local dev server
npm run typecheck # Run TypeScript strict check
npm run test      # Run Vitest in watch mode
npm run test:run  # Run Vitest once
npm run build     # Typecheck and build production bundle into dist/
```

*(On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`.)*

## Adding a Future Exam Pack

Domain rules and UI logic do not hardcode AMC 8 strings. To add another exam pack:

1. Create a new folder under `src/packs/<pack-id>/` exporting an `IExamPack` implementation (domains, focus guides, formula card, schedule, and resource link builder).
2. Register it with one line in `src/app/container.ts`:
   ```ts
   packRegistry.register(yourNewPack);
   ```

## Deploying with GitHub Pages

This repo includes `.github/workflows/deploy.yml`, which runs tests, builds `dist/` with relative paths (`base: './'`), and publishes to GitHub Pages when pushed to `main`.

In your GitHub repo settings: **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
