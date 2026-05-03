import MetaTrader5 as mt5
import logging
from typing import Optional

class MT5Connection:
    """
    Handles the lifecycle of the connection to the MetaTrader 5 terminal.
    Ensures the terminal is initialized before any data or order operations.
    """
    def __init__(self, login: Optional[int] = None, password: Optional[str] = None, server: Optional[str] = None):
        self.login = login
        self.password = password
        self.server = server
        self.is_connected = False

    def initialize(self) -> bool:
        """
        Initializes the MT5 terminal connection.
        Returns True if successful, False otherwise.
        """
        # Initialize MT5 with provided credentials or use default terminal config
        if self.login and self.password and self.server:
            initialized = mt5.initialize(login=self.login, password=self.password, server=self.server)
        else:
            initialized = mt5.initialize()

        if initialized:
            logging.info("MT5 Terminal initialized successfully.")
            self.is_connected = True
            return True

        logging.error(f"MT5 Terminal initialization failed: {mt5.last_error()}")
        self.is_connected = False
        return False

    def shutdown(self):
        """Shuts down the MT5 connection."""
        mt5.shutdown()
        self.is_connected = False
        logging.info("MT5 Terminal connection closed.")
