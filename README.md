# Developer Productivity MVP

A full-stack productivity analytics dashboard for engineering teams, built with Next.js App Router, MongoDB, and Vertex AI (Gemini) generated insights.

This app provides:
- **IC Dashboard** for individual developer delivery/quality metrics and deep diagnostics
- **Manager Summary** table for team-level visibility
- **On-demand AI coaching insights** generated from monthly IC metrics

## Live Demo

- Production URL: [https://productivitymvp.vercel.app](https://productivitymvp.vercel.app)

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS
- **Backend (in-app):** Server Components + Server Actions
- **Database:** MongoDB via Mongoose
- **Data Ingestion:** XLSX seed script (`scripts/seed-db.mjs`)
- **Charts/Visuals:** Recharts, Lucide icons
- **AI Insights:** `@google/genai` via Vertex AI (ADC)

---

## Features

### 1) IC Dashboard (`/`)
- Core DORA-like metrics:
  - Lead Time for Changes
  - Cycle Time
  - PR Throughput
  - Deployment Frequency
  - Bug Rate
- Deep diagnostics:
  - PR size vs review wait
  - Issue type effort split
  - Bug severity and root cause
  - Process friction (review churn, WIP thrashing, last mile)
- AI insights are generated **on demand** with a button to avoid slow first-page loads.

### 2) Manager Summary (`/manager`)
- Team-wide table with monthly metrics by developer.
- Includes advanced columns:
  - Review Churn
  - CI Failure Rate

### 3) AI Insights Workflow
- Client button triggers a Server Action.
- Server Action calls `generateInsights(metrics)` in `metricsService`.
- Gemini returns JSON constrained by schema (`story`, `nextSteps`).
- If AI fails/times out, fallback default insights are shown.

---

## Project Structure

```text
src/
  app/
    page.tsx                 # IC dashboard page
    manager/page.tsx         # Manager summary page
    actions/insights.ts      # Server action wrapper for AI insights
    layout.tsx               # Root layout + nav
  components/
    AiInsightGenerator.tsx   # Client button + loading + AI output
    ExecutiveSummary.tsx     # Core metric cards
    DeepInsights.tsx         # Advanced visual diagnostics
    UserSelector.tsx         # Developer/month selector
    NavBar.tsx
  lib/
    mongodb.ts               # Mongoose connection singleton
    metricsService.ts        # Data fetching + metric calculations + AI generation
  models/
    Developer.ts
    JiraIssue.ts
    PullRequest.ts
    CIDeployment.ts
    BugReport.ts
scripts/
  seed-db.mjs                # XLSX -> MongoDB seed
```

---

## Data Model Overview

Collections used:
- `developers`
- `jira_issues`
- `pull_requests`
- `ci_deployments`
- `bug_reports`

`getICMetrics(developerId, month)` returns:
- Core `ICMetrics`
- `advancedMetrics` object:
  - `prSizeVsReviewTime`
  - `reviewChurnRate`
  - `lastMileRatio`
  - `wipThrashing`
  - `issueTypeBreakdown`
  - `bugRootCause`
  - `bugSeverityIndex`
  - `ciFailureRate`

---

## Prerequisites

- Node.js 18+ (Node 20 recommended)
- npm
- MongoDB instance
- Google Cloud project with Vertex AI enabled
- Service account credentials (or any valid Application Default Credentials flow)

---

## Environment Variables

Create `.env.local` in the project root:

```bash
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
GCP_PROJECT_ID=your-gcp-project-id
GCP_LOCATION=us-central1
```

### Google credentials

This repository currently uses an npm dev script that sets:
- `GOOGLE_APPLICATION_CREDENTIALS="$(pwd)/project-....json"`

That means your service account JSON should exist at that path (or update the `dev` script in `package.json` to match your actual credentials file path).

---

## Installation

```bash
npm install
```

---

## Seed the Database

1. Place the workbook file in project root:
   - `intern_assignment_support_pack_dev_only_v3.xlsx`
2. Run:

```bash
npm run seed
```

This clears and repopulates the five core collections.

---

## Run the App

### Development

```bash
npm run dev
```

Open:
- IC Dashboard: [http://localhost:3000](http://localhost:3000)
- Manager Summary: [http://localhost:3000/manager](http://localhost:3000/manager)

### Production build locally

```bash
npm run build
npm run start
```

---

## AI Insights: How It Works

1. User clicks **Generate AI Manager Insights** on IC dashboard.
2. `AiInsightGenerator` (client component) calls `generateInsightsAction`.
3. Server Action invokes `generateInsights(metrics)`.
4. `generateInsights`:
   - Builds structured prompt with metrics JSON context
   - Calls `gemini-2.5-pro` through Vertex AI using `@google/genai`
   - Enforces JSON schema output (`story`, `nextSteps`)
   - Applies timeout + defensive parsing + fallback response
5. UI renders the story and recommendations after completion.

---

## Scripts

- `npm run dev` - Start Next.js in development mode
- `npm run build` - Create production build
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run seed` - Seed MongoDB from XLSX workbook

---

## Troubleshooting

### 1) AI insights always return fallback
- Verify `GCP_PROJECT_ID` and `GCP_LOCATION`.
- Verify credentials file path in `GOOGLE_APPLICATION_CREDENTIALS`.
- Confirm Vertex AI API is enabled in your GCP project.
- Check server logs for Gemini errors.

### 2) Mongo connection errors
- Verify `MONGODB_URI` in `.env.local`.
- Ensure DB network access/IP allowlist is configured.

### 3) Dev server needs env refresh
After changing `.env.local`, restart dev server:
1. `Ctrl + C`
2. `npm run dev`

### 4) Seeding fails
- Confirm workbook filename/path.
- Ensure required sheets exist:
  - `Dim_Developers`
  - `Fact_Jira_Issues`
  - `Fact_Pull_Requests`
  - `Fact_CI_Deployments`
  - `Fact_Bug_Reports`

---

## Notes for Contributors

- Keep metric calculations in `metricsService.ts` deterministic.
- Prefer server-side computation for shared metrics logic.
- Use null-safe rendering (`N/A`) in UI for incomplete monthly data.
- Avoid blocking initial page render with long AI calls; keep AI on-demand.

---

## License

Internal MVP / proprietary by default (add an explicit license file if needed).
