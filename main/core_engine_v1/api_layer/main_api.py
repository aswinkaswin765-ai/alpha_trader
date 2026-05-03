from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api_layer.routers import execution, telemetry

app = FastAPI(
    title="Trading system API gateway",
    description="Read-only access to data/trading_system.db for the custom frontend.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(telemetry.router, prefix="/telemetry")
app.include_router(execution.router, prefix="/execution")
