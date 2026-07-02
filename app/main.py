from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth_router
from app.routers import admin_router
from app.routers import academic_router
from app.routers import teacher_router
from app.routers import student_router
from app.routers import dashboard_router
from app.routers import transcript_router
from app.routers import account_router
from app.routers import setup_router

app = FastAPI(
    title="University Management System"
)

app.add_middleware(
    CORSMiddleware,
  allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8080",
    "http://127.0.0.1:8080"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(admin_router.router)
app.include_router(academic_router.router)
app.include_router(teacher_router.router)
app.include_router(student_router.router)
app.include_router(transcript_router.router)
app.include_router(setup_router.router)
app.include_router(dashboard_router.router)
app.include_router(account_router.router)


@app.get("/")
def home():
    return {
        "message": "University Management System API Running"
    }