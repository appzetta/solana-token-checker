# Solana Token Checker (Long Tail hackathon, Analytics, Data and Media track)

Paste a Solana token mint and get one read-only page: price, 24h volume, liquidity, top DEX pools,
GT Score, mint and freeze authority, holder count and top-holder concentration, plus a Solana mainnet check.
Built 8 to 9 Dec 2026 (inside the Dec 1 to 15 hackathon window). No wallet, no login, no API key.

## Run
    python3 server.py 8787     # Python 3.9+, no dependencies
    open http://127.0.0.1:8787/            (checker)
    open http://127.0.0.1:8787/first.html  (first API call, raw JSON)
Tick "Show the API" to see the endpoint and HTTP status behind every card.

## How CoinGecko API is used
CoinGecko onchain DEX data through the keyless public GeckoTerminal API (https://api.geckoterminal.com/api/v2):
- GET /networks/solana/tokens/{mint}: name, price, 24h volume, liquidity in top pools, market cap, FDV, supply
- GET /networks/solana/tokens/{mint}/info: GT Score, mint/freeze authority, honeypot flag, holder count, holder distribution
- GET /networks/solana/tokens/{mint}/pools?page=1&include=dex: pools, DEX, liquidity, 24h volume, 24h change
The same paths exist on https://pro-api.coingecko.com/api/v3/onchain/... with a key (header x-cg-pro-api-key).
Without a key, api.coingecko.com/api/v3/onchain/... returned 401 (checked 8 Dec), so this build uses the public GeckoTerminal paths.
A hackathon Analyst key would add higher rate limits and endpoints such as top traders and wallet PnL. To use one, put it in
.env (see .env.example) and call it from server.py only. Never put it in app.js.

## How Solana is used
Read-only JSON-RPC to https://api.mainnet-beta.solana.com, proxied by server.py (method allowlist):
- getAccountInfo (jsonParsed) on the mint: onchain supply, mint authority, freeze authority, compared against CoinGecko's values
- getTokenLargestAccounts: top 20 holder accounts. On 8 and 14 Dec the public RPC returned HTTP 429 for this method on every try
  (JUP and BONK), so the page shows the refusal instead of a number. A private RPC would be needed for this part.

## Notes
- Responses are cached for 60 s in server.py to respect public rate limits.
- Data is attributed on the page. Nothing here is financial advice.

Credit free png images: https://pngpond.com
