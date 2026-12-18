# RecruitGuard Frontend

Angular 17 frontend for the job-posting-only RecruitGuard application.

## Included features
- Login and signup pages.
- Job posting analysis form and analysis history.
- Overall risk assessment with clear labels: High Risk, Medium Risk, Low Risk, and Unable to Determine.
- Risk colors: red for High Risk, orange for Medium Risk, green for Low Risk, and white for Unable to Determine.
- Salary verification details.
- Recruitment-fee signals remain part of the backend assessment, without a separate recruitment-fee result card.
- Required years of experience is recorded as display-only job information.
- Day/night theme toggle on the dashboard. The selected theme is saved and applies across the frontend.
- No dataset names or dataset statistics are displayed in the dashboard or analysis result page.

## Backend connection
The frontend connects to the main RecruitGuard API at:

`http://127.0.0.1:8000/api`

The job analysis request is sent to `POST /api/analyze/job`.
The history page reads from `GET /api/history`. It displays saved job title, result, date, and available submitted details. It also supports the backend's `input_summary` field and refreshes on demand.

For history to contain records, each successful job analysis must be saved by the main backend to the database for the currently signed-in user. The frontend cannot reconstruct older records that were never saved. If the page reports an API error, check that the main backend is running on port 8000, that the user is signed in, and that `GET /api/history` returns a JSON list.

The main API server and its authentication routes must be available on port 8000. The main API is expected to call the ML API on port 8001.

## Experience field behavior
The entered required-experience value is stored in `required_experience` for display only. The request sends `experience_years: 0`, so the formality field does not affect the salary benchmark calculation. It is not concatenated into the five job-text model fields.

## Risk label behavior
The analysis report uses the backend overall status when available and displays a matching risk label. If the backend status is not recognizable, the page displays `Unable to Determine` rather than inventing a risk level. The labels are presentation categories, not calibrated probabilities.

## Install and run (Windows PowerShell)

```powershell
cd C:\Users\saiga\Desktop\RecruitGuard\frontend
npm install
npm start
```

Open the local URL printed by Angular CLI, usually `http://localhost:4200`.

Do not copy `node_modules` from another machine. Run `npm install` on Windows to install the correct platform-specific dependencies.
