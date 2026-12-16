# BlindCredit — blind underwriting on BNB Chain

Borrowers encrypt income, debt and collateral. Lenders encrypt their
underwriting thresholds. The contract computes **approve/reject + credit tier**
entirely on ciphertext (Zama Protocol FHE) — neither side, nor the public,
ever sees the other's numbers.

Built for the BNB Privacy Hackathon, Zama track (10,000 cUSDT ≈ $10,000 USD,
up to 5 winners; deadline 2027-01-15 23:59 UTC).

## Why

Credit underwriting today means handing over payslips and bank statements:
the lender sees your whole hand, and the data leaks. BlindCredit keeps both
sides' inputs encrypted end to end; only a coarse decision (tier 0–3) is
decryptable, and only by the two parties (ACL).

## Design highlights

- **No division, no overflow:** DTI and collateral coverage use cross
  multiplication in basis points; every operand is range-gated inside the
  encrypted decision (amounts ≤ 10^12 cents), so wraparound can never approve.
- **Probe defence:** policies freeze at creation, one application per address
  per policy, aggregate result only — no per-check reason codes to binary
  search against.
- **ACL minimalism:** input handles are never granted to the counterparty;
  results are never publicly decryptable; the contract is immutable with no
  owner decryption path.
- **Honest boundaries:** metadata (addresses, timing) is public; demo inputs
  are self-reported and labelled; attested-input interface is stubbed.

## Layout

| Path | What |
|---|---|
| `DESIGN.md` | Full design: confidentiality matrix, threat model, demo script |
| `skeleton/contracts/BlindCredit.sol` | Contract skeleton (SDK wiring pending workshop) |
| `skeleton/mock/` | Runnable mock of the exact decision logic + tests (not FHE) |
| `skeleton/frontend/index.html` | Judge-mode demo page running the mock |
| `RECHECK.md` | Review record (30-pass floor, continued to consecutive zero-findings) |
| `X-DRAFT.md` | X thread draft (unpublished) |

## Try the mock

```bash
node skeleton/mock/blindcredit-mock.test.mjs   # decision-logic tests
python3 -m http.server -d skeleton 8000        # then open /frontend/
```

## Status

Design + mock complete and reviewed. BSC testnet deployment waits on the
2026-12-22 Zama workshop (config/SDK/relayer confirmation); nothing here
claims a live deployment yet.
