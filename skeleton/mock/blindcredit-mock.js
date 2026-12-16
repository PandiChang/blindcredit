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
export function evaluate({ incomeCents, debtCents, collateralCents, requestedCents }, policy) {
  if (![incomeCents, debtCents, collateralCents, requestedCents].every(isAmt))
    return { ok: false, reason: 'invalid-input' }; // mock: reject; contract: encrypted range AND
  if (!policy || !isAmt(policy.minIncomeCents)
      || !Number.isSafeInteger(policy.maxDtiBps) || policy.maxDtiBps < 0 || policy.maxDtiBps > MAX_DTI_BPS
      || !Number.isSafeInteger(policy.minCoverageBps) || policy.minCoverageBps < 0 || policy.minCoverageBps > MAX_COVERAGE_BPS)
    return { ok: false, reason: 'invalid-policy' };
  const B = BigInt;
  const approved = incomeCents > 0 && requestedCents > 0
    && incomeCents >= policy.minIncomeCents
    && B(debtCents) * 10000n <= B(incomeCents) * B(policy.maxDtiBps)
    && B(collateralCents) * 10000n >= B(requestedCents) * B(policy.minCoverageBps);
  const tier = !approved ? 0
    : requestedCents <= incomeCents ? 3
    : B(requestedCents) <= B(incomeCents) * 3n ? 2 : 1;
  return { ok: true, approved, tier };
}
// Frozen policies + one-shot-per-address (probe defence, DESIGN #5) + ACL.
export class BlindCreditMock {
  constructor() { this.policies = []; this.apps = []; this.applied = new Set(); }
  createPolicy(lender, policy) { // frozen at creation; a new policy is a new id
    this.policies.push({ lender, ...policy, frozen: true });
    return this.policies.length - 1;
  }
  apply({ applicant, policyId, inputs, now = Date.now() }) {
    const policy = this.policies[policyId];
    if (!policy) return { ok: false, reason: 'no-policy' };
    if (!applicant || applicant === policy.lender) return { ok: false, reason: 'self-dealing' };
    const key = policyId + '\u0000' + applicant;
    if (this.applied.has(key)) return { ok: false, reason: 'one-shot-per-policy' };
    const result = evaluate(inputs, policy);
    if (!result.ok) return result;
    this.applied.add(key);
    const id = this.apps.length;
    // Plaintext lives ONLY in this mock vault; publicView() mirrors the
    // contract event/storage surface and must never contain it (tested).
    this.apps.push({ id, applicant, lender: policy.lender, policyId, inputs, result, createdAt: now });
    return { ok: true, id };
  }
  publicView(id) {
    const a = this.apps[id]; if (!a) return null;
    return { id: a.id, applicant: a.applicant, lender: a.lender, policyId: a.policyId, decided: true, createdAt: a.createdAt };
  }
  reveal(id, caller) { // ACL: applicant + lender only, tier only, no reason codes
    const a = this.apps[id]; if (!a) return { ok: false, reason: 'not-found' };
    if (caller !== a.applicant && caller !== a.lender) return { ok: false, reason: 'acl-denied' };
    return { ok: true, tier: a.result.tier };
  }
}
