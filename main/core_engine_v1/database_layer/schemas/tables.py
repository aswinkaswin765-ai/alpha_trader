import sqlite3

# Table: live_positions
# Purpose: Tracks current open trades and their parameters
LIVE_POSITIONS_SCHEMA = """
CREATE TABLE IF NOT EXISTS live_positions (
    ticket INTEGER PRIMARY KEY,
    symbol TEXT NOT NULL,
    type TEXT NOT NULL,
    volume REAL NOT NULL,
    price_open REAL NOT NULL,
    sl REAL,
    tp REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
"""

# Table: system_logs
# Purpose: Auditing system events, errors, and execution flow
SYSTEM_LOGS_SCHEMA = """
CREATE TABLE IF NOT EXISTS system_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TEXT NOT NULL,
    module TEXT NOT NULL,
    message TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);
"""

# Table: ai_sentiment_state
# Purpose: Decouples LLM cognitive output from execution layer
AI_SENTIMENT_STATE_SCHEMA = """
CREATE TABLE IF NOT EXISTS ai_sentiment_state (
    symbol TEXT PRIMARY KEY,
    sentiment_score REAL NOT NULL,
    bias TEXT NOT NULL,
    confidence REAL NOT NULL,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
);
"""

ALL_SCHEMAS = [
    LIVE_POSITIONS_SCHEMA,
    SYSTEM_LOGS_SCHEMA,
    AI_SENTIMENT_STATE_SCHEMA
]
