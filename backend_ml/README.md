# Backend ML Part

## About the Project

RecruitGuard is a machine learning-based system that helps identify fake job postings.

It checks job descriptions, compares the advertised salary with salary data, and checks whether the employer is asking candidates to pay any recruitment fee.

The main goal is to help users identify suspicious job postings before applying.

## How Does It Work?

RecruitGuard uses three main checks:

### 1. Job Description Check

- I use a machine learning model trained on real and fake job posting examples.
- The model reads five fields:
  - Job Title
  - Company Profile
  - Job Description
  - Requirements
  - Benefits
- It converts the text into numbers using TF-IDF.
- The trained model then predicts whether the job looks fraudulent or likely genuine.

### 2. Salary Check

- I use a separate salary dataset containing job roles, experience levels, and salary information.
- The system compares the advertised salary with the expected salary range.
- It checks the 10th percentile (P10), median, and 90th percentile (P90).
- If the advertised salary is outside the expected range, it gives a warning.

### 3. Recruitment Fee Check

- The system checks whether the employer is asking candidates to pay a fee.
- If a fee is requested and the amount is greater than zero, it flags the job posting.

## Datasets Used

### 1. EMSCAD Dataset

- Used for training the fake job detection model.
- Contains real and fraudulent job postings.
- The model uses five text fields: title, company profile, description, requirements, and benefits.
- Target column: `fraudulent`
  - `0` = Real job posting
  - `1` = Fake job posting

### 2. India Salary Benchmark Dataset

- Source: Hugging Face
- Dataset: `HarshitKZ/india-salary-benchmarks-2026`
- Used for salary verification.
- Contains job titles, experience ranges, and salary information.
- Salary values are already in annual INR.

## How Does the Model Predict?

First, the job posting text is cleaned by converting it to lowercase and removing unnecessary characters, links, and extra spaces.

Next, TF-IDF converts the text into numerical values.

The trained machine learning model uses these values to make a prediction:

- `0` = LIKELY_GENUINE
- `1` = FRAUDULENT

The model was trained by comparing different machine learning algorithms and selecting the best one based on validation results.

The final model is evaluated using test data.

## Overall Risk Score

After all checks, RecruitGuard calculates an overall risk score.

| Check | Risk Points |
|---|---:|
| Fraudulent job prediction | +70 |
| Salary outside benchmark | +20 |
| Recruitment fee requested with a positive amount | +30 |
| Maximum score | 100 |

### Final Result

| Risk Score / Condition | Result |
|---|---|
| Fraudulent prediction or recruitment fee flag | HIGH RISK |
| Score of 20 or above | REVIEW REQUIRED |
| Score below 20 | LOWER RISK |

The salary check gives a warning, not proof that a job is fake.

The overall score is a simple risk score. It is not the probability that a job is fraudulent.

## Technologies Used

- Python
- Pandas and NumPy
- Scikit-learn
- TF-IDF
- LinearSVC and Logistic Regression
- Joblib
- FastAPI
- Hugging Face Datasets

## Project Structure

```text
backend_ml/
│
├── backend/
│   ├── main.py
│   └── requirements.txt
│
├── models/
│   ├── emscad_model.pkl
│   ├── emscad_tfidf.pkl
│   ├── emscad_metadata.json
│   └── salary_benchmarks.pkl
│
├── notebooks/
│   └── final notebook.ipynb
│
├── processed_data/
│
├── .gitignore
└── README.md
```

## How to Run the Backend

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
```

### 2. Open the project folder

```bash
cd backend_ml
```

### 3. Create a virtual environment

```bash
python -m venv .venv
```

### 4. Activate the environment

For Windows:

```powershell
.venv\Scripts\activate
```

### 5. Install required packages

```bash
pip install -r backend/requirements.txt
```

### 6. Start the FastAPI server

```bash
uvicorn backend.main:app --reload --port 8001
```

### 7. Open the API

```text
http://127.0.0.1:8001
```

To test the API, open:

```text
http://127.0.0.1:8001/docs
```

## Important Notes

- The trained models are saved inside the `models` folder.
- The backend loads these saved models to check job postings.
- The notebook is used for data preparation, model training, testing, and saving model files.
- The salary dataset is used separately from the EMSCAD fraud detection model.
- A salary warning alone does not mean a job is fake.
- The model prediction is based on patterns learned from the training dataset.

**Note:** The EMSCAD dataset is licensed under CC BY-NC 4.0. Commercial use requires separate permission.
