import asyncio
import MetaTrader5 as mt5
import pandas as pd
from datetime import datetime
from typing import List, Dict, Any
import logging

class TickFetcher:
    """
    Handles the asynchronous fetching of tick data from MT5.
    This class bridges the synchronous MT5 API with the async system loop.
    """
    def __init__(self, symbols: List[str], tick_count: int = 100):
        self.symbols = symbols
        self.tick_count = tick_count

    async def fetch_ticks_async(self, symbol: str) -> Dict[str, Any]:
        """
        Fetches the latest ticks for a specific symbol in a non-blocking manner.
        """
        # Run the synchronous MT5 call in a thread pool to avoid blocking the event loop
        loop = asyncio.get_running_loop()
        ticks = await loop.run_in_executor(None, self._get_mt5_ticks, symbol)

        if ticks is None or len(ticks) == 0:
            logging.warning(f"No tick data received for {symbol}")
            return {"symbol": symbol, "data": None, "timestamp": datetime.now()}

        # Convert to DataFrame for easier processing (keeping the chunk small)
        df = pd.DataFrame(ticks)
        latest_tick = df.iloc[-1].to_dict()

        return {
            "symbol": symbol,
            "bid": latest_tick.get('bid'),
            "ask": latest_tick.get('ask'),
            "last": latest_tick.get('last'),
            "timestamp": datetime.fromtimestamp(latest_tick.get('time'))
        }

    def _get_mt5_ticks(self, symbol: str) -> List:
        """Synchronous wrapper for MT5 copy_ticks_from."""
        return mt5.copy_ticks_from(symbol, datetime.now(), self.tick_count, mt5.COPY_TICKS_ALL)

    async def fetch_all_symbols(self) -> List[Dict[str, Any]]:
        """Fetches ticks for all configured symbols concurrently."""
        tasks = [self.fetch_ticks_async(symbol) for symbol in self.symbols]
        return await asyncio.gather(*tasks)
