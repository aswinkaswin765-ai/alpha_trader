import asyncio
import logging
import sys
import os
from typing import List

# 1. Anchor the Python path to the core_engine_v1 directory
current_dir = os.path.dirname(os.path.abspath(__file__))
core_engine_dir = os.path.dirname(os.path.dirname(current_dir))
sys.path.append(core_engine_dir)

# 2. Corrected Imports (No numbers, no absolute master_trading_system path)
from database_layer.connections.sqlite_client import SQLiteClient
from database_layer.schemas.tables import ALL_SCHEMAS
from mt5_backend.connection.mt5_connection import MT5Connection
from mt5_backend.data_ingestion.tick_fetcher import TickFetcher
from mt5_backend.order_routing.order_router import OrderRouter
from risk_management.circuit_breakers import CircuitBreaker
from risk_management.position_sizing import PositionSizer
from ai_cognitive_layer.sentiment_scraper.news_worker import NewsWorker
from ai_cognitive_layer.llm_api.llm_client import LLMClient
from ai_cognitive_layer.orchestrator.multi_agent_brain import MultiAgentBrain

# System Configuration
SYMBOLS = ["EURUSD", "XAUUSD", "WTI"]
LLM_API_KEY = "your_api_key_here"
LLM_ENDPOINT = "https://api.openai.com/v1/chat/completions"

async def run_brain_loop(brain: MultiAgentBrain):
    """Loop 1: The Brain - Periodic cognitive updates (Every 5 minutes)."""
    while True:
        try:
            await brain.run_cognitive_cycle()
        except Exception as e:
            logging.error(f"Brain Loop Error: {e}")
        await asyncio.sleep(300)

async def run_eyes_loop(fetcher: TickFetcher, db: SQLiteClient):
    """Loop 2: The Eyes - High-frequency tick ingestion (Every 1 second)."""
    while True:
        try:
            ticks = await fetcher.fetch_all_symbols()
            for tick in ticks:
                logging.debug(f"Tick update {tick['symbol']}: {tick['bid']}")
        except Exception as e:
            logging.error(f"Eyes Loop Error: {e}")
        await asyncio.sleep(1)

async def run_trigger_loop(fetcher: TickFetcher, db: SQLiteClient, router: OrderRouter,
                           breaker: CircuitBreaker, sizer: PositionSizer):
    """Loop 3: The Trigger - Signal evaluation and execution (Every 1 second)."""
    while True:
        try:
            ticks = await fetcher.fetch_all_symbols()
            for tick in ticks:
                symbol = tick['symbol']
                
                # Read decoupled AI sentiment from DB
                sentiment_data = await db.fetch_one(
                    "SELECT sentiment_score FROM ai_sentiment_state WHERE symbol = ?", (symbol,)
                )
                if not sentiment_data:
                    continue
                sentiment_score = sentiment_data[0]
                
                # Simplified Trigger Logic
                if sentiment_score > 0.5:
                    risk_check = breaker.check_risk_status()
                    if risk_check["allowed"]:
                        lot = sizer.calculate_lot_size(symbol, 200)
                        if lot:
                            logging.info(f"Sourcing TRADE for {symbol} based on sentiment {sentiment_score}")
                            await router.send_order(
                                symbol=symbol,
                                order_type=0, # mt5.ORDER_TYPE_BUY
                                volume=lot,
                                price=tick['ask'],
                                sl=tick['ask'] - (200 * 0.0001), 
                                tp=tick['ask'] + (400 * 0.0001)  
                            )
        except Exception as e:
            logging.error(f"Trigger Loop Error: {e}")
        await asyncio.sleep(1)

async def main():
    logging.basicConfig(level=logging.INFO)
    
    # Initialization
    db = SQLiteClient()
    await db.initialize_tables(ALL_SCHEMAS)
    
    mt5_conn = MT5Connection()
    if not mt5_conn.initialize():
        logging.critical("Failed to initialize MT5. Exiting.")
        return

    # Dependency Injection
    fetcher = TickFetcher(SYMBOLS)
    router = OrderRouter(db)
    breaker = CircuitBreaker()
    sizer = PositionSizer()
    news_worker = NewsWorker()
    llm_client = LLMClient(LLM_API_KEY, LLM_ENDPOINT)
    brain = MultiAgentBrain(db, llm_client, news_worker, SYMBOLS)

    logging.info("Starting master asynchronous trading engine...")
    try:
        await asyncio.gather(
            run_brain_loop(brain),
            run_eyes_loop(fetcher, db),
            run_trigger_loop(fetcher, db, router, breaker, sizer)
        )
    except KeyboardInterrupt:
        logging.info("Shutting down engine...")
    finally:
        mt5_conn.shutdown()
        await db.disconnect()

if __name__ == "__main__":
    asyncio.run(main())
