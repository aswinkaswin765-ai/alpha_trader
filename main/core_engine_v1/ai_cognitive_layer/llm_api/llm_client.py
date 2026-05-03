import asyncio
import aiohttp
import json
import logging
from typing import Dict, Any, Optional

class LLMClient:
    """
    Lightweight async client for interacting with LLM endpoints.
    Expects a JSON response containing sentiment_score and bias.
    """
    def __init__(self, api_key: str, endpoint_url: str):
        self.api_key = api_key
        self.endpoint_url = endpoint_url
        self.session: aiohttp.ClientSession = None

    async def init_session(self):
        """Initialize the shared HTTP session."""
        if self.session is None:
            self.session = aiohttp.ClientSession()

    async def close_session(self):
        """Close the HTTP session."""
        if self.session:
            await self.session.close()

    async def analyze_sentiment(self, text: str) -> Optional[Dict[str, Any]]:
        """
        Sends text to the LLM and parses the cognitive output.
        Target Response Format: {"sentiment_score": float, "bias": string, "confidence": float}
        """
        await self.init_session()

        payload = {
            "model": "gpt-4-turbo-preview", # Example model
            "messages": [
                {"role": "system", "content": "You are a financial analyst. Respond ONLY in JSON format with keys: sentiment_score (-1.0 to 1.0), bias (string), and confidence (0.0 to 1.0)."},
                {"role": "user", "content": text}
            ],
            "response_format": {"type": "json_object"}
        }

        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}

        try:
            async with self.session.post(self.endpoint_url, json=payload, headers=headers, timeout=15) as response:
                if response.status == 200:
                    data = await response.json()
                    content = data['choices'][0]['message']['content']
                    return json.loads(content)
                else:
                    logging.error(f"LLM API error: {response.status}")
                    return None
        except Exception as e:
            logging.error(f"Exception during LLM analysis: {e}")
            return None
