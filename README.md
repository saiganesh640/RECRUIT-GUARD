# RecruitGuard – Fake Job Posting & Recruitment Fraud Detector

RecruitGuard is a machine learning-based web application designed to detect fake job postings, phishing emails, and scam messages. It analyzes textual information using Natural Language Processing (NLP) and trained machine learning models to identify potentially fraudulent content.

## Features

- Fake Job Posting Detection
- Phishing Email Detection
- Scam Message Detection
- Machine Learning-based text classification
- User Registration and Login
- PostgreSQL Database Integration
- Analysis Results and Dashboard
- REST API Integration

## Project Structure

```text
RecruitGuard/
│
├── frontend/          # Angular frontend
├── backend/           # Main application API
├── backend_ml/        # Machine learning backend
├── database/          # PostgreSQL schema and migrations
├── .env.example       # Environment variable template
├── .gitignore
├── README.md
└── start_backend.bat
```

## Machine Learning Backend

The `backend_ml` directory contains the machine learning models, preprocessing logic, datasets, and prediction functionality.

RecruitGuard uses three machine learning components:

### 1. Fake Job Posting Detection (EMSCAD)

- Uses the EMSCAD job posting dataset.
- Analyzes job title, company profile, description, requirements, benefits, and other available information.
- Applies text preprocessing and TF-IDF vectorization.
- Uses a trained classification model to predict whether a job posting is potentially fraudulent or legitimate.

### 2. Phishing Email Detection

- Analyzes email content.
- Preprocesses textual information.
- Uses TF-IDF features and a trained classification model.
- Identifies potentially suspicious phishing-related emails.

### 3. Scam Message Detection (BSIS)

- Analyzes suspicious messages.
- Processes text using NLP techniques.
- Uses a trained model to classify message content.

### Machine Learning Workflow

```text
Input Text
    |
    v
Text Preprocessing
    |
    v
TF-IDF Vectorization
    |
    v
Trained ML Model
    |
    v
Prediction
    |
    v
API Response
```

The trained models and their corresponding vectorizers are stored in the `backend_ml/models/` directory.

## Frontend

The frontend is developed using Angular and provides the user interface for interacting with RecruitGuard.

Main frontend functionalities include:

- User registration and login.
- Dashboard and navigation.
- Job posting analysis form.
- Phishing email analysis form.
- Scam message analysis form.
- Displaying machine learning predictions.
- Analysis results and history.

The Angular frontend communicates with the Python backend through REST APIs.

## Application Backend

The `backend` directory contains the main application backend.

Its responsibilities include:

- Handling frontend API requests.
- User authentication and authorization.
- Input validation.
- Connecting the application with machine learning prediction services.
- Managing analysis records.
- Communicating with the PostgreSQL database.

## Database

RecruitGuard uses PostgreSQL for application data management.

The database is intended to store:

- User account information.
- Securely hashed passwords.
- User analysis history.
- Relevant application records.

Database schema and migration files are maintained in the `database/` directory.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | Python, REST APIs |
| ML Backend | Python, Flask, Scikit-learn |
| Machine Learning | TF-IDF, Classification Models |
| Data Processing | Pandas, NumPy |
| Database | PostgreSQL |
| Version Control | Git, GitHub |

## Important Note

RecruitGuard is an automated screening tool. Its predictions are intended to help users identify potentially suspicious content. A prediction should not be treated as definitive proof that a job posting, email, company, or recruiter is fraudulent or legitimate.

Always independently verify recruitment opportunities before sharing personal information or making payments.

## Project Status

RecruitGuard is under active development. The machine learning backend contains three detection components, with frontend, application backend, authentication, and database integration being developed as part of the complete platform.

---

**RecruitGuard – Making Online Recruitment Safer Through Machine Learning.**
