from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

app = FastAPI(title="Ascend Fit API", version="0.1.0")

# CORS: em desenvolvimento permite localhost; em produção defina ALLOWED_ORIGINS (separado por vírgula)
_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {"name": "Ascend Fit API", "status": "online", "note": "MVP local-first: progressão salva no dispositivo."}
