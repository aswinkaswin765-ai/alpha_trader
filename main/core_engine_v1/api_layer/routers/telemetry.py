from typing import Any

import aiosqlite
from fastapi import APIRouter, Query

from database_layer.paths import TRADING_DB_PATH

router = APIRouter(tags=["telemetry"])


async def _fetch_all_json(query: str, params: tuple[Any, ...]) -> list[dict[str, Any]]:
    async with aiosqlite.connect(TRADING_DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(query, params) as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]


@router.get("/ai-sentiment-state")
async def get_ai_sentiment_state(
    limit: int = Query(default=100, ge=1, le=1000, description="Max rows to return"),
) -> list[dict[str, Any]]:
    """Latest rows from `ai_sentiment_state`, most recently updated first."""
    query = """
    SELECT symbol, sentiment_score, bias, confidence, last_updated
    FROM ai_sentiment_state
    ORDER BY last_updated DESC
    LIMIT ?
    """
    return await _fetch_all_json(query, (limit,))


@router.get("/system-logs")
async def get_system_logs(
    limit: int = Query(default=200, ge=1, le=2000, description="Max rows to return"),
) -> list[dict[str, Any]]:
    """Latest rows from `system_logs`, most recent first."""
    query = """
    SELECT id, level, module, message, timestamp
    FROM system_logs
    ORDER BY timestamp DESC
    LIMIT ?
    """
    return await _fetch_all_json(query, (limit,))

