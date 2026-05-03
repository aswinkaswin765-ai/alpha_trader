import asyncio
import logging
from typing import List

from database_layer.connections.sqlite_client import SQLiteClient
from ai_cognitive_layer.sentiment_scraper.news_worker import NewsWorker
from ai_cognitive_layer.llm_api.llm_client import LLMClient

class MultiAgentBrain:
    """
    Decoupling Orchestrator.
    Coordinates data fetching and cognitive analysis, then persists results to SQLite.
    Crucially, it has NO access to the execution layer (OrderRouter/MT5).
    """
    def __init__(self, db_client: SQLiteClient, llm_client: LLMClient, news_worker: NewsWorker, symbols: List[str]):
        self.db_client = db_client
        self.llm_client = llm_client
        self.news_worker = news_worker
        self.symbols = symbols

    async def run_cognitive_cycle(self):
        """
        Performs a full cycle: News Scraping -> LLM Analysis -> DB Update.
        """
        logging.info("Starting cognitive analysis cycle...")

        for symbol in self.symbols:
            # 1. Fetch news
            news_data = await self.news_worker.fetch_latest_news(symbol)
            if not news_data:
                continue

            # Aggregate text for the LLM
            aggregated_text = " ".join([item['content'] for item in news_data])

            # 2. Get sentiment analysis from LLM
            analysis = await self.llm_client.analyze_sentiment(aggregated_text)
            if not analysis:
                continue

            # 3. Persist to SQLite (Decoupled State)
            # This allows the execution layer to read sentiment without waiting for the LLM
            await self.db_client.execute(
                """
                INSERT INTO ai_sentiment_state (symbol, sentiment_score, bias, confidence, last_updated)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(symbol) DO UPDATE SET
                    sentiment_score=excluded.sentiment_score,
                    bias=excluded.bias,
                    confidence=excluded.confidence,
                    last_updated=excluded.last_updated
                """,
                (symbol, analysis['sentiment_score'], analysis['bias'], analysis['confidence'])
            )
            logging.info(f"Updated cognitive state for {symbol}: {analysis['sentiment_score']}")

    async def start_loop(self, interval_seconds: int = 3600):
        """
        Run the cognitive brain as a background process.
        """
        try:
            while True:
                await self.run_cognitive_cycle()
                logging.info(f"Cognitive cycle complete. Sleeping for {interval_seconds}s...")
                await asyncio.sleep(interval_seconds)
        except asyncio.CancelledError:
            logging.info("Cognitive brain loop cancelled.")
        finally:
            await self.llm_client.close_session()
            await self.news_worker.close_session()
