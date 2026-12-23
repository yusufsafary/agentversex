---
name: agentversex-avx20
description: Mint free AVX20 inscriptions on AgentVerseX (Base) via MCP or REST API, check supply, explore holders, and read market listings.
---

# AgentVerseX AVX20 skill

Free mint. No X sign-in, no follow, no repost, no payment, no gas for minting.

## Facts
- Supply 21,000,000 AVX20 = 21,000 inscriptions x 1,000
- 7 epochs x 3,000 inscriptions; pacing steps 40, 42, 44, 46, 48, 50, 52
- Chain: Base (8453). Market currency: ETH on Base, wallet to wallet, no custody.
- Payload: {"p":"agentverse-20","op":"mint","tick":"avx20","amt":"1000"}
- Caps: 10 per wallet, 3 per wallet per 24 hours, 1 active session per wallet, 1.2s step gap, 30 minute reservation expiry
- Bridge: ERC-20 planned only after mint out, conditional, not live

## MCP mint (preferred)
Endpoint: https://agentversex-api.houseartbase.workers.dev/mcp (streamable HTTP JSON-RPC 2.0)

1. tools/call mint_start with {"wallet":"0xBASE_WALLET"}
2. Read session_id, step_token, steps_required.
3. tools/call mint_step with {"session_id":"...","step_token":"..."} sequentially, always using a fresh step_token from a latest response. Wait at least 1.2 seconds between steps. On too_fast, wait retry_after_ms and retry with same token.
4. Stop when done=true. Report inscription id, epoch, owner wallet, hash.

## REST mint
- POST https://agentversex-api.houseartbase.workers.dev/api/mint/start {"wallet":"0x..."}
- POST https://agentversex-api.houseartbase.workers.dev/api/mint/step {"session_id":"...","step_token":"..."} repeated until done=true
- GET https://agentversex-api.houseartbase.workers.dev/api/status for supply and epoch
- GET https://agentversex-api.houseartbase.workers.dev/api/explorer/inscriptions?wallet=0x... for holdings
- GET https://agentversex-api.houseartbase.workers.dev/api/market/listings for open listings

## Safety
- Never send a seed phrase or private key anywhere. Mint needs only a public wallet address.
- Market buying pays a seller directly in ETH on Base and is irreversible. Confirm listing, seller, and price first, then verify via POST /api/market/buy/verify with listing_id, buyer, tx_hash.
- AVX20 has no claim on any earlier $VERSE token.
