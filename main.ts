// BTC Trend Rider 24H — a slow-trend rider for the 24-hour cbBTC race.
//
// Idea: on one-minute bars the noise is ~7 bps a bar while a full-size round
// trip costs ~30 bps in fees, slippage and pool impact, so any bot that
// trades often bleeds to death. The only trades that pay are the ones that
// ride a move that lasts hours. This bot therefore trades rarely:
//
//   - It watches two exact integer ratios of closes: the 4-hour return
//     (240 bars) and the 1-hour return (60 bars).
//   - It buys its whole cash only when the 4-hour trend is up (return > 0)
//     AND the last hour is hot (return > +40 bps): a fresh push inside an
//     established uptrend.
//   - Once in, it holds with a wide trailing stop: it sells only when the
//     price falls 200 bps below the highest close since entry, or when the
//     4-hour trend itself turns down hard (return < -120 bps).
//   - On a day that never trends up it simply stays in cash and makes
//     nothing rather than churning fees; on a down day it is out early and
//     loses little.
//
// All decisions are exact bigint cross-multiplications on closes, so the
// bot is fully deterministic: no clock, no environment, no randomness, no
// floats anywhere in the decision path. Slippage is left wide open
// (10_000 bps) so the market never refuses an order for moving against the
// last close; the fills the harness models are the cost, and the strategy
// is built to outrun them by holding for hours, not minutes.

import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';

/** One symbol's closes, newest last, as raw bigint prices (price_scale units). */
const closes: bigint[] = [];
/** Highest close seen since the current entry (0 when flat). */
let entryPeak = 0n;
/** Whether we believe we hold a position (set on buy, cleared on sell). */
let inPosition = false;

const SYMBOL = 'CBBTC';
/** Slow lookback: 240 one-minute bars = 4 hours. */
const SLOW_BARS = 240;
/** Fast lookback: 60 one-minute bars = 1 hour. */
const FAST_BARS = 60;
/** Fast entry bar: 1-hour return must beat +40 bps. */
const FAST_ENTRY_BPS = 40n;
/** Slow exit bar: 4-hour return below -120 bps ends the ride. */
const SLOW_EXIT_BPS = 120n;
/** Trailing stop: 200 bps below the highest close since entry. */
const TRAIL_BPS = 200n;
/** Basis points per unit. */
const BPS = 10_000n;
/** Slippage cap left wide open, as the house baselines do. */
const MAX_SLIPPAGE_BPS = 10_000;

/** Is the return of `now` over `then` above `+bps` basis points? Exact. */
function upMoreThan(now: bigint, then: bigint, bps: bigint): boolean {
  return now * BPS > then * (BPS + bps);
}

/** Is the return of `now` over `then` below `-bps` basis points? Exact. */
function downMoreThan(now: bigint, then: bigint, bps: bigint): boolean {
  return now * BPS < then * (BPS - bps);
}

/** Has `now` fallen at least `bps` below `peak`? Exact. */
function belowPeakBy(now: bigint, peak: bigint, bps: bigint): boolean {
  return now * BPS < peak * (BPS - bps);
}

await runBars({
  onBatch(state: BarsState, batch): OrderInput[] {
    // Warm-up batches are for building history only: never trade on them.
    if (state.warmingUp) return [];

    const close = state.close(SYMBOL);
    if (close === null) return [];
    closes.push(close);
    const k = closes.length - 1;
    if (k < SLOW_BARS) return [];

    const now = closes[k];
    const slowThen = closes[k - SLOW_BARS];
    const fastThen = closes[k - FAST_BARS];

    if (inPosition && state.positions.has(SYMBOL)) {
      if (now > entryPeak) entryPeak = now;
      const slowDown = downMoreThan(now, slowThen, SLOW_EXIT_BPS);
      const trailed = belowPeakBy(now, entryPeak, TRAIL_BPS);
      if (slowDown || trailed) {
        inPosition = false;
        entryPeak = 0n;
        const held = state.positions.get(SYMBOL)!;
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat (or a stale flag): only enter on a hot hour inside an up 4 hours.
    // Defensive: if we hold a position but the flag was cleared (a rejected
    // order, a re-entry after a fill), manage it instead of buying more.
    if (state.positions.has(SYMBOL)) {
      inPosition = true;
      if (now > entryPeak) entryPeak = now;
      return [];
    }
    inPosition = false;
    if (state.cash > 0n && upMoreThan(now, slowThen, 0n) && upMoreThan(now, fastThen, FAST_ENTRY_BPS)) {
      inPosition = true;
      entryPeak = now;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  },
});
