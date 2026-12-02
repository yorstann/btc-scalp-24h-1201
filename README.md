# btc-scalp-24h-1201

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/yorstann/btc-scalp-24h-1201/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/yorstann/btc-scalp-24h-1201/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

BTC Trend Rider 24H — a slow-trend rider for make.fun's "Race a BTC trading bot live for 24 hours" bounty, $100 in USDC. It trades cbBTC against USDC on one-minute bars, paper money only, and only rides moves that last hours: it buys its whole cash when the 4-hour trend is up and the last hour is hot (+40 bps), then holds with a 200 bps trailing stop until the 4-hour trend turns down hard (-120 bps). All decisions are exact bigint comparisons on closes — no clock, no randomness, fully deterministic. Dev window (24h): net PnL +$18.70 after fees, 2 trades, max drawdown 2.02%.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=2qd39n6s&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
