from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="WorldDominance API",
    version="0.1.0",
    description="Серверная основа геополитической стратегии WorldDominance.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok", "project": "WorldDominance"}


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "WorldDominance API is running"}
