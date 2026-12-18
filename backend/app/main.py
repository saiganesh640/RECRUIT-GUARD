
import os
import json
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import create_engine, String, DateTime, Integer, Text, ForeignKey
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker, Session


DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/recruitguard"
)
JWT_SECRET = os.getenv("JWT_SECRET", "CHANGE_THIS_SECRET")
JWT_ALGORITHM = "HS256"
TOKEN_EXPIRY = 1440
ML_API_URL = os.getenv("ML_API_URL", "http://127.0.0.1:8001")


engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


class Analysis(Base):
    __tablename__ = "analysis_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True
    )
    analysis_type: Mapped[str] = mapped_column(String(40))
    input_summary: Mapped[str] = mapped_column(Text)
    prediction: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


app = FastAPI(
    title="RecruitGuard Application API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)


class SignupBody(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginBody(BaseModel):
    email: EmailStr
    password: str


def make_token(user_id: int):
    expiry = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRY)

    return jwt.encode(
        {"sub": str(user_id), "exp": expiry},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM
    )


def current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM]
        )
        user_id = int(payload["sub"])

    except (JWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session."
        )

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Account not found."
        )

    return user


@app.get("/")
def home():
    return {
        "success": True,
        "name": "RecruitGuard Application API",
        "docs": "/docs"
    }


@app.get("/api/health")
def health():
    return {
        "success": True,
        "status": "running",
        "modules": ["job"]
    }


@app.post("/api/auth/signup")
def signup(data: SignupBody, db: Session = Depends(get_db)):

    email = data.email.lower()

    existing = db.query(User).filter(
        User.email == email
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        password_hash=pwd_context.hash(data.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "success": True,
        "access_token": make_token(user.id),
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
    }


@app.post("/api/auth/login")
def login(data: LoginBody, db: Session = Depends(get_db)):

    user = db.query(User).filter(
        User.email == data.email.lower()
    ).first()

    if not user or not pwd_context.verify(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password."
        )

    return {
        "success": True,
        "access_token": make_token(user.id),
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email
        }
    }


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email
    }


@app.post("/api/auth/logout")
def logout(user: User = Depends(current_user)):
    return {
        "success": True,
        "message": "Logged out on this client."
    }


@app.post("/api/analyze/job")
async def analyze_job(
    payload: dict,
    user: User = Depends(current_user),
    db: Session = Depends(get_db)
):

    async with httpx.AsyncClient(timeout=120) as client:

        try:
            response = await client.post(
                f"{ML_API_URL}/api/job-analysis",
                json=payload
            )

        except httpx.HTTPError:
            raise HTTPException(
                status_code=503,
                detail="ML service is unavailable."
            )

    if response.status_code >= 400:
        try:
            detail = response.json().get("detail", response.text)
        except ValueError:
            detail = response.text

        raise HTTPException(
            status_code=response.status_code,
            detail=detail
        )

    result = response.json()

    db.add(
        Analysis(
            user_id=user.id,
            analysis_type="job",
            input_summary=json.dumps(payload, ensure_ascii=False)[:8000],
            prediction=str(result.get("overall_status", "Unknown"))
        )
    )

    db.commit()

    return result


@app.get("/api/history")
def history(
    user: User = Depends(current_user),
    db: Session = Depends(get_db)
):

    rows = (
        db.query(Analysis)
        .filter(Analysis.user_id == user.id)
        .order_by(Analysis.created_at.desc())
        .limit(100)
        .all()
    )

    return [
        {
            "id": row.id,
            "analysis_type": row.analysis_type,
            "input_summary": row.input_summary,
            "prediction": row.prediction,
            "created_at": row.created_at.isoformat()
        }
        for row in rows
    ]
