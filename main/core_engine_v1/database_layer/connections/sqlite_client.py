from pathlib import Path
from typing import Optional, Union

import aiosqlite
from database_layer.paths import TRADING_DB_PATH

class SQLiteClient:
    """
    Asynchronous SQLite client to handle decoupled state communication.
    Ensures non-blocking I/O for the high-performance trading engine.
    """
    def __init__(self, db_path: Optional[Union[str, Path]] = None):
        path = Path(db_path) if db_path is not None else TRADING_DB_PATH
        self.db_path = str(path.resolve())
        self._connection: Optional[aiosqlite.Connection] = None

    async def connect(self):
        """Initialize the asynchronous connection."""
        if self._connection is None:
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
            self._connection = await aiosqlite.connect(self.db_path)
            # Enable Write-Ahead Logging (WAL) for better concurrent read/write performance
            await self._connection.execute("PRAGMA journal_mode=WAL;")
            await self._connection.commit()

    async def disconnect(self):
        """Close the database connection."""
        if self._connection:
            await self._connection.close()
            self._connection = None

    async def execute(self, query: str, params: tuple = ()):
        """Execute a write operation (INSERT, UPDATE, DELETE)."""
        await self.connect()
        async with self._connection.execute(query, params) as cursor:
            await self._connection.commit()
            return cursor.rowcount

    async def fetch_all(self, query: str, params: tuple = ()):
        """Execute a read operation and return all results."""
        await self.connect()
        async with self._connection.execute(query, params) as cursor:
            return await cursor.fetchall()

    async def fetch_one(self, query: str, params: tuple = ()):
        """Execute a read operation and return a single result."""
        await self.connect()
        async with self._connection.execute(query, params) as cursor:
            return await cursor.fetchone()

    async def initialize_tables(self, schemas: list):
        """Apply all table schemas to the database."""
        await self.connect()
        for schema in schemas:
            await self.execute(schema)
