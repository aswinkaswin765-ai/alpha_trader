"""Canonical filesystem paths for the database layer."""

from pathlib import Path

_CORE_ENGINE_V1_ROOT = Path(__file__).resolve().parent.parent
TRADING_DB_PATH = _CORE_ENGINE_V1_ROOT / "data" / "trading_system.db"
