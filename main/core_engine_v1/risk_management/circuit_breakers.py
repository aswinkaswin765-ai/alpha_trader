import MetaTrader5 as mt5
import logging
from typing import Dict

class CircuitBreaker:
    """
    Enforces hard-coded risk limits to ensure prop firm compliance.
    Prevents trade execution if daily drawdown or exposure limits are breached.
    """
    def __init__(self, max_daily_drawdown_pct: float = 2.0, max_total_exposure: float = 100000.0):
        self.max_daily_drawdown_pct = max_daily_drawdown_pct
        self.max_total_exposure = max_total_exposure

    def check_risk_status(self) -> Dict[str, any]:
        """
        Evaluates current account state against risk limits.
        Returns a dict indicating if trading is permitted and the reason if blocked.
        """
        account_info = mt5.account_info()
        if account_info is None:
            return {"allowed": False, "reason": "Could not retrieve account info"}

        equity = account_info.equity
        balance = account_info.balance

        # Calculate current day's drawdown based on balance vs equity
        current_drawdown_pct = ((balance - equity) / balance) * 100

        if current_drawdown_pct >= self.max_daily_drawdown_pct:
            return {"allowed": False, "reason": f"Daily drawdown limit reached: {current_drawdown_pct:.2f}%"}

        # Calculate total floating exposure (simplified as equity * leverage approximation or actual volume)
        # For prop firms, this usually refers to the sum of notionals of open positions
        total_exposure = 0.0
        positions = mt5.positions_get()
        if positions:
            for pos in positions:
                total_exposure += pos.volume * mt5.symbol_info(pos.symbol).trade_contract_size

        if total_exposure > self.max_total_exposure:
            return {"allowed": False, "reason": f"Max exposure limit breached: {total_exposure}"}

        return {"allowed": True, "reason": "Risk limits compliant"}
