import MetaTrader5 as mt5
import logging
from typing import Optional

class PositionSizer:
    """
    Calculates precise lot sizes based on account equity and risk percentage.
    Handles asset-specific contract sizes (Forex vs Commodities).
    """
    def __init__(self, risk_per_trade_pct: float = 0.01):
        self.risk_per_trade_pct = risk_per_trade_pct

    def calculate_lot_size(self, symbol: str, stop_loss_pips: float) -> Optional[float]:
        """
        Calculates the lot size required to risk a specific percentage of equity.
        """
        account_info = mt5.account_info()
        if not account_info:
            return None

        equity = account_info.equity
        risk_amount = equity * self.risk_per_trade_pct

        symbol_info = mt5.symbol_info(symbol)
        if not symbol_info:
            return None

        # Tick value is the profit/loss of 1 lot for a 1-point move in the quote currency
        # stop_loss_pips is assumed to be in points for precision
        tick_value = symbol_info.trade_tick_value
        tick_size = symbol_info.trade_tick_size

        if stop_loss_pips == 0:
            return None

        # Risk amount / (stop loss in points * value of one point per lot)
        # Lot size = Risk / (Points * TickValue / TickSize)
        raw_lot_size = risk_amount / (stop_loss_pips * (tick_value / tick_size))

        # Constrain to MT5 symbol limits
        lot_step = symbol_info.trade_tick_size # Approximation, usually volume_step
        # Use volume_step for actual lot rounding
        vol_step = symbol_info.volume_step

        rounded_lot = round(raw_lot_size / vol_step) * vol_step

        # Final bounds check
        final_lot = max(symbol_info.volume_min, min(symbol_info.volume_max, rounded_lot))

        return final_lot
