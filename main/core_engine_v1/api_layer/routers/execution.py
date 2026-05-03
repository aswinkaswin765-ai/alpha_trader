from typing import Any

import aiosqlite
from fastapi import APIRouter

from database_layer.paths import TRADING_DB_PATH

router = APIRouter(tags=["execution"])


async def _fetch_all_json(query: str, params: tuple[Any, ...]) -> list[dict[str, Any]]:
    async with aiosqlite.connect(TRADING_DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(query, params) as cursor:
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]


@router.get("/live-positions")
async def get_live_positions() -> list[dict[str, Any]]:
    """Active order ledger from `live_positions` (all open rows, newest first)."""
    query = """
    SELECT ticket, symbol, type, volume, price_open, sl, tp, timestamp
    FROM live_positions
    ORDER BY timestamp DESC
    """
    return await _fetch_all_json(query, ())
