import asyncio
import MetaTrader5 as mt5
import logging
from datetime import datetime
from typing import Dict, Any

from database_layer.connections.sqlite_client import SQLiteClient

class OrderRouter:
    """
    Asynchronous wrapper for MT5 order execution.
    Validates signals and logs outcomes to the SQLite database.
    """
    def __init__(self, db_client: SQLiteClient):
        self.db_client = db_client

    async def send_order(self, symbol: str, order_type: int, volume: float,
                        price: float, sl: float, tp: float) -> Dict[str, Any]:
        """
        Executes a trade request and logs the result.
        order_type: mt5.ORDER_TYPE_BUY or mt5.ORDER_TYPE_SELL
        """
        loop = asyncio.get_running_loop()

        request = {
            "action": mt5.TRADE_ACTION_DEAL,
            "symbol": symbol,
            "volume": volume,
            "type": order_type,
            "price": price,
            "sl": sl,
            "tp": tp,
            "magic": 123456,
            "comment": "AsyncEngine_v1",
            "type_time": mt5.ORDER_TIME_GTC,
            "type_filling": mt5.ORDER_FILLING_IOC,
        }

        # Execute synchronous MT5 call in executor
        result = await loop.run_in_executor(None, lambda: mt5.order_send(request))

        outcome = {
            "symbol": symbol,
            "volume": volume,
            "result": "SUCCESS" if result and result.retcode == mt5.TRADE_RETCODE_DONE else "FAILED",
            "retcode": result.retcode if result else -1,
            "ticket": result.order if result else None,
            "timestamp": datetime.now().isoformat()
        }

        # Async logging to SQLite
        log_msg = f"Order {outcome['result']} for {symbol}: {outcome['retcode']}"
        await self.db_client.execute(
            "INSERT INTO system_logs (level, module, message) VALUES (?, ?, ?)",
            ("INFO" if outcome['result'] == "SUCCESS" else "ERROR", "OrderRouter", log_msg)
        )

        return outcome
