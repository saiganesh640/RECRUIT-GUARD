# RecruitGuard

RecruitGuard is a dataset-based fraud classification project with an Angular frontend, FastAPI application backend, FastAPI ML service, and PostgreSQL database.

## Project layout

- `frontend/`: Angular 17 application.
- `backend/`: Authentication, PostgreSQL persistence, protected analysis routes, and history API.
- `backend_ml/`: Existing datasets, trained model artifacts, reports, and training notebook.
- `database/schema.sql`: PostgreSQL schema.
- `.env.example`: Environment variable names only. Copy it to `.env` locally and fill in your own values.

## Important ML notes

The included model artifacts are the previously trained artifacts from the supplied archive. The EMSCAD notebook originally trained the model from `title`, `company_profile`, `description`, `requirements`, and `benefits`. The job form now exposes all original EMSCAD feature columns, but the included legacy model does not learn every structured feature until the revised training notebook is run.

The notebook has been updated to use all valid unique rows from the email dataset instead of the previous 30,000-row cap. This requires more RAM and may take a long time on an 8 GB computer. Do not interpret the saved old metrics as results from a new full-dataset training run. Run the notebook and inspect the newly generated reports before using new metrics.

The EMSCAD target `fraudulent` is the label and must never be used as a model input. `job_id` is an identifier, not a predictive feature. The other dataset fields are candidate features. Email labels `0`, `1`, and `2`, and BSIS labels, are preserved without assigning meanings unless confirmed by the source dataset documentation.

The current ML API retains compatibility with the supplied trained artifacts. After retraining the EMSCAD model with a revised all-feature pipeline, update the ML API's feature transformation to match that saved pipeline before deployment. Never use a different preprocessing method at inference time.

## Setup

### 1. PostgreSQL

Create a database named `recruitguard` in PostgreSQL, then run:

```sql
\i database/schema.sql
```

The backend can also create its ORM tables on startup.

### 2. Environment

Copy `.env.example` to `.env` in the project root. Set a strong `JWT_SECRET` and your PostgreSQL connection string. Never commit `.env`.

### 3. Install Python dependencies

Application API:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

ML API:

```bash
cd ..\backend_ml\backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 4. Start the ML API

From `backend_ml`:

```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

### 5. Start the application API

From the project root, with the environment configured:

```bash
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 6. Start Angular

Open another terminal:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200`.

## GitHub

The project excludes `.env`, dependencies, caches, and local database files. The large email CSV is excluded from Git because it exceeds GitHub's normal 100 MB file limit. Keep it in local storage or use Git LFS / an external dataset host if you need reproducible dataset downloads. The trained `.pkl` model files are included in the ZIP; check their sizes before pushing.

```bash
git init
git add .
git status
git commit -m "Initial RecruitGuard project"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Review `git status` before committing to ensure `.env` and private data are not staged.

## Security notes

- Passwords are stored as bcrypt hashes, not plaintext.
- API routes for analysis and history require a bearer token.
- Logout clears the client token. For production, add refresh-token rotation or server-side token revocation.
- Set a strong secret and configure HTTPS before deployment.
- Never commit real user records or production database backups.
