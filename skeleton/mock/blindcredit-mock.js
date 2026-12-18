// BlindCredit MOCK decision logic — NOT FHE, NOT cryptography.
// Mirrors DESIGN.md v2 + skeleton/contracts/BlindCredit.sol exactly, so the
// workshop SDK wiring swaps only the encryption box:
//   okIncome   income >= minIncome
//   okDti      debt*10000 <= income*maxDtiBps        (no division)
//   okCoverage collateral*10000 >= requested*minCoverageBps
//   okRange    every amount in (0..MAX_CENTS], bps caps sane
//   tier       0 reject; else 3 if requested<=income, 2 if <=3*income, else 1
// Amounts integer USD cents; ratios basis points. BigInt keeps products
// exact at MAX_CENTS=10^12 (x50000 bps = 5e16 < 2^64, the euint64 bound).
export const MAX_CENTS = 1_000_000_000_000;
export const MAX_DTI_BPS = 10000, MAX_COVERAGE_BPS = 50000;
const isAmt = v => Number.isSafeInteger(v) && v >= 0 && v <= MAX_CENTS;
const isBps = (v, cap) => Number.isSafeInteger(v) && v >= 0 && v <= cap;
// Snapshot each field exactly once, then validate the snapshot. Reading a
// caller object repeatedly would let a getter pass validation with one
// value and compute/store another (TOCTOU); a throwing getter/Proxy must
// fail closed, never crash the caller.
function snapshotInputs(inputs) {
  try {
    if (!inputs || typeof inputs !== 'object') return null;
    const s = { incomeCents: inputs.incomeCents, debtCents: inputs.debtCents,
      collateralCents: inputs.collateralCents, requestedCents: inputs.requestedCents };
    return Object.values(s).every(isAmt) ? Object.freeze(s) : null;
  } catch { return null; }
}
function snapshotPolicy(policy) {
  try {
    if (!policy || typeof policy !== 'object') return null;
    const s = { minIncomeCents: policy.minIncomeCents, maxDtiBps: policy.maxDtiBps,
      minCoverageBps: policy.minCoverageBps };
    return isAmt(s.minIncomeCents) && isBps(s.maxDtiBps, MAX_DTI_BPS)
      && isBps(s.minCoverageBps, MAX_COVERAGE_BPS) ? Object.freeze(s) : null;
  } catch { return null; }
}
export function evaluate(inputs, policy) {
  const inp = snapshotInputs(inputs);
  if (!inp) return Object.freeze({ ok: false, reason: 'invalid-input' });
  const pol = snapshotPolicy(policy);
  if (!pol) return Object.freeze({ ok: false, reason: 'invalid-policy' });
  const B = BigInt;
  const approved = inp.incomeCents > 0 && inp.requestedCents > 0
    && inp.incomeCents >= pol.minIncomeCents
    && B(inp.debtCents) * 10000n <= B(inp.incomeCents) * B(pol.maxDtiBps)
    && B(inp.collateralCents) * 10000n >= B(inp.requestedCents) * B(pol.minCoverageBps);
  const tier = !approved ? 0
    : inp.requestedCents <= inp.incomeCents ? 3
    : B(inp.requestedCents) <= B(inp.incomeCents) * 3n ? 2 : 1;
  return Object.freeze({ ok: true, approved, tier });
}
// Frozen policies + one-shot-per-address (probe defence, DESIGN #5) + ACL.
// Identity: strings only, trimmed, non-empty. EVM addresses are
// case-insensitive (0xABC == 0xabc); without normalising, checksum casing
// or stray whitespace bypassed one-shot + self-dealing. Non-address demo
// ids stay case-sensitive. Anything else is not an identity.
const normId = a => {
  if (typeof a !== 'string') return null;
  // Strip zero-width chars anywhere: 'alice\u200b' / 'al\u200bice' must not
  // mint a fresh identity past one-shot or self-dealing (probe 2026-12-18).
  const t = a.replace(/[\u200b-\u200d\ufeff]/g, '').trim();
  if (!t) return null;
  return /^0x[0-9a-fA-F]{40}$/.test(t) ? t.toLowerCase() : t;
};
const isId = id => Number.isSafeInteger(id) && id >= 0;
export class BlindCreditMock {
  // Private state: callers cannot reach in to rewrite a frozen policy,
  // forge a tier, or clear the one-shot set (all possible when these were
  // plain public arrays). Stored records are frozen canonical copies.
  #policies = []; #apps = []; #applied = new Set();
  constructor() { Object.freeze(this); }
  createPolicy(lender, policy) { // frozen at creation; a new policy is a new id
    const who = normId(lender), pol = snapshotPolicy(policy);
    if (!who || !pol) return -1; // invalid policy is never stored
    this.#policies.push(Object.freeze({ lender: who, ...pol, frozen: true }));
    return this.#policies.length - 1;
  }
  apply(args) {
    if (!args || typeof args !== 'object') return Object.freeze({ ok: false, reason: 'invalid-input' });
    let applicant, policyId, inputs, now;
    try { ({ applicant, policyId, inputs, now = Date.now() } = args); }
    catch { return Object.freeze({ ok: false, reason: 'invalid-input' }); }
    const policy = isId(policyId) ? this.#policies[policyId] : undefined;
    if (!policy) return Object.freeze({ ok: false, reason: 'no-policy' });
    applicant = normId(applicant);
    if (!applicant) return Object.freeze({ ok: false, reason: 'invalid-applicant' });
    if (applicant === policy.lender) return Object.freeze({ ok: false, reason: 'self-dealing' });
    const key = policyId + '\u0000' + applicant;
    if (this.#applied.has(key)) return Object.freeze({ ok: false, reason: 'one-shot-per-policy' });
    const inp = snapshotInputs(inputs);
    if (!inp) return Object.freeze({ ok: false, reason: 'invalid-input' });
    const result = evaluate(inp, policy);
    if (!result.ok) return result;
    this.#applied.add(key);
    const id = this.#apps.length;
    // Plaintext lives ONLY in this mock vault (canonical frozen copy, extra
    // caller fields dropped); publicView() mirrors the contract
    // event/storage surface and must never contain it (tested).
    this.#apps.push(Object.freeze({ id, applicant, lender: policy.lender, policyId,
      inputs: inp, result, createdAt: Number.isFinite(now) ? now : Date.now() }));
    return Object.freeze({ ok: true, id });
  }
  publicView(id) {
    const a = isId(id) ? this.#apps[id] : undefined;
    if (!a) return null;
    return Object.freeze({ id: a.id, applicant: a.applicant, lender: a.lender,
      policyId: a.policyId, decided: true, createdAt: a.createdAt });
  }
  reveal(id, caller) { // ACL: applicant + lender only, tier only, no reason codes
    const a = isId(id) ? this.#apps[id] : undefined;
    if (!a) return Object.freeze({ ok: false, reason: 'not-found' });
    const who = normId(caller);
    if (!who || (who !== a.applicant && who !== a.lender))
      return Object.freeze({ ok: false, reason: 'acl-denied' });
    return Object.freeze({ ok: true, tier: a.result.tier });
  }
}
