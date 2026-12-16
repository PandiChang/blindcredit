import assert from 'node:assert';
import { evaluate, BlindCreditMock, MAX_CENTS } from './blindcredit-mock.js';
// $3,000/mo floor, DTI<=40%, coverage>=150%
const policy = { minIncomeCents: 300000, maxDtiBps: 4000, minCoverageBps: 15000 };
const base = { incomeCents: 300000, debtCents: 120000, collateralCents: 450000, requestedCents: 300000 };
// All three boundaries inclusive at once.
assert.deepEqual(evaluate(base, policy), { ok: true, approved: true, tier: 3 });
assert.equal(evaluate({ ...base, incomeCents: 299999 }, policy).tier, 0);
assert.equal(evaluate({ ...base, debtCents: 120001 }, policy).tier, 0);
assert.equal(evaluate({ ...base, collateralCents: 449999 }, policy).tier, 0);
assert.equal(evaluate({ ...base, requestedCents: 900000, collateralCents: 1350000 }, policy).tier, 2);
assert.equal(evaluate({ ...base, requestedCents: 900001, collateralCents: 1350002 }, policy).tier, 1);
assert.equal(evaluate({ ...base, incomeCents: 0, debtCents: 0 }, policy).tier, 0, 'zero income fails closed');
assert.equal(evaluate({ ...base, requestedCents: 0, collateralCents: 0 }, policy).tier, 0);
assert.equal(evaluate({ ...base, incomeCents: MAX_CENTS + 1 }, policy).ok, false, 'over MAX rejected, not clamped');
assert.equal(evaluate({ ...base, debtCents: 1.5 }, policy).ok, false, 'float cents rejected');
assert.equal(evaluate(base, { ...policy, maxDtiBps: 10001 }).ok, false, 'DTI cap >100% invalid');
const m = new BlindCreditMock();
const pid = m.createPolicy('lender1', policy);
const r = m.apply({ applicant: 'alice', policyId: pid,
  inputs: { incomeCents: 876543, debtCents: 111111, collateralCents: 999999, requestedCents: 555555 } });
assert.equal(r.ok, true);
const pub = JSON.stringify(m.publicView(r.id));
for (const secret of ['876543', '111111', '999999', '555555', '300000']) assert.ok(!pub.includes(secret), 'public view leaks ' + secret);
assert.equal(m.reveal(r.id, 'mallory').reason, 'acl-denied');
assert.ok(m.reveal(r.id, 'alice').tier > 0);
assert.equal(m.apply({ applicant: 'alice', policyId: pid, inputs: base }).reason, 'one-shot-per-policy');
assert.equal(m.apply({ applicant: 'lender1', policyId: pid, inputs: base }).reason, 'self-dealing');
// Frozen: tightening means a NEW policy; the old application is untouched.
const pid2 = m.createPolicy('lender1', { minIncomeCents: 99999999, maxDtiBps: 1, minCoverageBps: 50000 });
assert.notEqual(pid2, pid); assert.ok(m.reveal(r.id, 'lender1').tier > 0);
console.log('OK blindcredit-mock');
