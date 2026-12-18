
from pathlib import Path
import json
import re
from typing import Any

import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# Setting project and model paths
PROJECT_DIR = Path(__file__).resolve().parents[1]
MODEL_DIR = PROJECT_DIR / "models"


# Creating the ML API
app = FastAPI(
    title="RecruitGuard ML API",
    version="2.0.0"
)


# Allowing frontend to connect with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Cleaning job posting text
def clean_text(value: Any) -> str:
    if value is None:
        return ""

    text = str(value).lower().strip()

    text = re.sub(
        r"https?://\S+|www\.\S+|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b",
        " ",
        text
    )

    text = re.sub(r"[^a-z0-9\s]", " ", text)

    return re.sub(r"\s+", " ", text).strip()


# Loading trained models and salary data
def load_artifacts():

    required_files = [
        "emscad_model.pkl",
        "emscad_tfidf.pkl",
        "salary_benchmarks.pkl"
    ]

    # Checking if all required files are available
    missing = [
        filename for filename in required_files
        if not (MODEL_DIR / filename).exists()
    ]

    if missing:
        raise FileNotFoundError(
            f"Missing artifacts in {MODEL_DIR}: {missing}"
        )

    # Loading the trained files
    model = joblib.load(MODEL_DIR / "emscad_model.pkl")
    vectorizer = joblib.load(MODEL_DIR / "emscad_tfidf.pkl")
    salary_data = joblib.load(MODEL_DIR / "salary_benchmarks.pkl")

    # Loading model information
    metadata_path = MODEL_DIR / "emscad_metadata.json"

    metadata = {}

    if metadata_path.exists():
        metadata = json.loads(
            metadata_path.read_text(encoding="utf-8")
        )

    return model, vectorizer, salary_data, metadata


# Loading models when the application starts
try:
    JOB_MODEL, JOB_TFIDF, SALARY_DATA, METADATA = load_artifacts()
    ARTIFACT_ERROR = None

    print("EMSCAD model loaded successfully.")
    print("Salary benchmarks loaded successfully.")

except Exception as error:
    JOB_MODEL = None
    JOB_TFIDF = None
    SALARY_DATA = None
    METADATA = {}

    ARTIFACT_ERROR = str(error)

    print("Artifact loading error:", error)


# Defining the data received from frontend
class JobRequest(BaseModel):

    title: str | None = None
    company_profile: str | None = None
    description: str | None = None
    requirements: str | None = None
    benefits: str | None = None

    # Monthly salary in INR
    salary: float | None = Field(default=None, ge=0)

    # Required experience in years
    experience_years: float = Field(default=0, ge=0, le=60)

    # Recruitment fee details
    employer_requests_fee: bool = False
    fee_amount_inr: float = Field(default=0, ge=0)


# Checking if models are available
def check_artifacts():

    if JOB_MODEL is None or JOB_TFIDF is None or SALARY_DATA is None:
        raise HTTPException(
            status_code=503,
            detail=f"Models unavailable. {ARTIFACT_ERROR}"
        )


# Grouping experience into different ranges
def experience_band(years):

    if years < 1:
        return "0-1"
    elif years < 3:
        return "1-3"
    elif years < 5:
        return "3-5"
    elif years < 8:
        return "5-8"
    else:
        return "8+"


# Cleaning job titles for matching
def normalize_role(value):

    return re.sub(
        r"[^a-z0-9]+",
        " ",
        str(value).lower()
    ).strip()


# Finding the salary benchmark
def get_salary_benchmark(job_title, experience_years):

    band = experience_band(float(experience_years))
    role_key = normalize_role(job_title)

    role_rows = SALARY_DATA.get(
        "role_experience_benchmarks", []
    )

    experience_rows = SALARY_DATA.get(
        "experience_benchmarks", []
    )

    overall = SALARY_DATA.get("overall", {})

    selected = None
    source = None

    # Finding salary data for the exact job title and experience
    for row in role_rows:

        if (
            normalize_role(row.get("role", "")) == role_key
            and row.get("experience_band") == band
            and int(row.get("sample_count", 0)) >= 5
        ):
            selected = row
            source = "role_and_experience"
            break

    # Using experience-based salary data if exact match is not found
    if selected is None:

        for row in experience_rows:

            if (
                row.get("experience_band") == band
                and int(row.get("sample_count", 0)) >= 5
            ):
                selected = row
                source = "experience_band_fallback"
                break

    # Using overall salary data if other matches are not found
    if selected is None:
        selected = overall
        source = "overall_fallback"

    if not selected:
        raise HTTPException(
            status_code=503,
            detail="Salary benchmark data is unavailable."
        )

    return {
        "p10": float(selected["salary_p10"]),
        "median": float(selected["salary_median"]),
        "p90": float(selected["salary_p90"]),
        "sample_count": int(selected.get("sample_count", 0)),
        "source": source,
        "experience_band": band
    }


# Checking whether the advertised salary is suspicious
def verify_salary(job_title, experience_years, monthly_salary):

    # Skipping salary check if salary is not provided
    if monthly_salary is None or monthly_salary <= 0:

        return {
            "salary_provided": False,
            "salary_warning": False,
            "salary_status": "NOT_PROVIDED"
        }

    # Getting the salary benchmark
    benchmark = get_salary_benchmark(
        job_title,
        experience_years
    )

    # Converting monthly salary into annual salary
    annual_salary = float(monthly_salary) * 12

    # Checking whether salary is outside the benchmark range
    suspicious = (
        annual_salary < benchmark["p10"]
        or annual_salary > benchmark["p90"]
    )

    return {
        "salary_provided": True,
        "advertised_monthly_salary_inr": float(monthly_salary),
        "advertised_annual_salary_inr": annual_salary,

        "benchmark_monthly_p10_inr":
            round(benchmark["p10"] / 12, 2),

        "benchmark_monthly_median_inr":
            round(benchmark["median"] / 12, 2),

        "benchmark_monthly_p90_inr":
            round(benchmark["p90"] / 12, 2),

        "benchmark_source": benchmark["source"],
        "benchmark_sample_count": benchmark["sample_count"],
        "experience_band": benchmark["experience_band"],

        "salary_warning": suspicious,

        "salary_status":
            "OUTSIDE_BENCHMARK_RANGE"
            if suspicious else "WITHIN_BENCHMARK_RANGE"
    }


# Predicting whether the job posting is fake or genuine
def predict_job(data):

    # Taking the five fields used during EMSCAD training
    fields = [
        data.title,
        data.company_profile,
        data.description,
        data.requirements,
        data.benefits
    ]

    # Cleaning and combining all job posting fields
    text = " ".join(
        clean_text(value)
        for value in fields
        if clean_text(value)
    )

    if not text:
        raise HTTPException(
            status_code=422,
            detail="Enter at least one job posting text field."
        )

    # Converting text into numerical features using TF-IDF
    vector = JOB_TFIDF.transform([text])

    # Getting the prediction from the trained model
    prediction = int(float(JOB_MODEL.predict(vector)[0]))

    return {
        "prediction": prediction,
        "label": (
            "FRAUDULENT"
            if prediction == 1
            else "LIKELY_GENUINE"
        )
    }


# Checking whether the API is working
@app.get("/")
def home():

    return {
        "success": True,
        "name": "RecruitGuard ML API",
        "docs": "/docs"
    }


# Checking backend and model status
@app.get("/api/health")
def health():

    return {
        "success": True,
        "status": "running",
        "emscad_loaded": JOB_MODEL is not None,
        "salary_benchmark_loaded": SALARY_DATA is not None,
        "artifact_error": ARTIFACT_ERROR
    }


# Running complete job posting analysis
@app.post("/api/job-analysis")
def job_analysis(data: JobRequest):

    # Checking model availability
    check_artifacts()

    # 1. Checking job posting using EMSCAD
    job_result = predict_job(data)

    # 2. Checking advertised salary
    salary_result = verify_salary(
        data.title or "",
        data.experience_years,
        data.salary
    )

    # 3. Checking recruitment fee
    fee_flag = (
        data.employer_requests_fee
        and data.fee_amount_inr > 0
    )

    # 4. Calculating the overall risk score
    risk_score = 70 if job_result["prediction"] == 1 else 0

    if salary_result.get("salary_warning"):
        risk_score += 20

    if fee_flag:
        risk_score += 30

    risk_score = min(risk_score, 100)

    # 5. Deciding the final risk status
    if fee_flag or job_result["prediction"] == 1:
        overall_status = "HIGH RISK"

    elif risk_score >= 20:
        overall_status = "REVIEW REQUIRED"

    else:
        overall_status = "LOWER RISK"

    # 6. Sending the final result to frontend
    return {
        "success": True,
        "task": "job_posting",

        "overall_status": overall_status,
        "overall_risk_score": risk_score,

        "is_fraudulent": (
            job_result["prediction"] == 1
        ),

        "job_text_analysis": job_result,

        "salary_analysis": salary_result,

        "recruitment_fee_requested":
            data.employer_requests_fee,

        "recruitment_fee_amount_inr":
            data.fee_amount_inr,

        "recruitment_fee_flag": fee_flag,

        "disclaimer": (
            "Automated screening only. "
            "Salary deviations and model predictions "
            "are warning signals, not proof of fraud."
        )
    }
