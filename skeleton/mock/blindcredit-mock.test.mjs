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
// D3 regressions: null inputs, address casing, invalid policy storage.
assert.equal(evaluate(null, null).ok, false);
assert.equal(m.createPolicy('lender1', null), -1);
const A='0x'+'aA'.repeat(20), B='0x'+'bB'.repeat(20);
const pidA=m.createPolicy(A,{minIncomeCents:1,maxDtiBps:10000,minCoverageBps:0});
assert.equal(m.apply({applicant:A.toLowerCase(),policyId:pidA,inputs:base}).reason,'self-dealing');
const rB=m.apply({applicant:B,policyId:pidA,inputs:base}); assert.ok(rB.ok);
assert.equal(m.apply({applicant:B.toLowerCase(),policyId:pidA,inputs:base}).reason,'one-shot-per-policy');
assert.ok(m.reveal(rB.id,B.toLowerCase()).ok,'checksum casing still reveals for owner');
// Continuation regressions: null guards, identity normalisation, tamper-proofing.
assert.equal(m.apply(null).reason, 'invalid-input');
assert.equal(m.apply().reason, 'invalid-input');
assert.equal(m.reveal('length', undefined).reason, 'not-found');
assert.equal(m.publicView('length'), null);
assert.equal(m.publicView(-1), null); assert.equal(m.reveal(0.5, 'alice').reason, 'not-found');
assert.equal(m.apply({ applicant: 'alice ', policyId: pid, inputs: base }).reason, 'one-shot-per-policy');
assert.equal(m.apply({ applicant: '  ', policyId: pid, inputs: base }).reason, 'invalid-applicant');
assert.equal(m.apply({ applicant: 42, policyId: pid, inputs: base }).reason, 'invalid-applicant');
assert.equal(m.createPolicy('  ', policy), -1);
assert.equal(m.policies, undefined); assert.equal(m.apps, undefined); assert.equal(m.applied, undefined);
assert.ok(Object.isFrozen(m)); assert.ok(Object.isFrozen(m.publicView(r.id)));
assert.ok(Object.isFrozen(evaluate(base, policy)));
// Getter TOCTOU: validation must see the same values that compute/store.
let reads = 0;
const evil = { minIncomeCents: 0, get maxDtiBps() { return ++reads <= 3 ? 0 : 999999; }, minCoverageBps: 0 };
assert.equal(evaluate({ ...base, debtCents: 300000 }, evil).tier, 0, 'getter cannot swap bps after validation');
const throwing = { get incomeCents() { throw new Error('boom'); } };
assert.equal(evaluate(throwing, policy).reason, 'invalid-input');
assert.equal(evaluate(base, { get minIncomeCents() { throw new Error('boom'); } }).reason, 'invalid-policy');
// Extra caller fields are dropped, not vaulted; mutating caller input is inert.
const m2 = new BlindCreditMock(); const p2 = m2.createPolicy('lender', policy);
const mutable = { ...base, secretNote: 'x' };
const r2 = m2.apply({ applicant: 'bob', policyId: p2, inputs: mutable, now: 'not-a-time' });
mutable.incomeCents = 1;
assert.ok(r2.ok && m2.reveal(r2.id, 'bob').tier === 3);
assert.ok(Number.isFinite(m2.publicView(r2.id).createdAt));
// Zero-width chars must not mint a fresh identity (2026-12-18 probe).
assert.equal(m.apply({ applicant: 'alice\u200b', policyId: pid, inputs: base }).reason, 'one-shot-per-policy');
assert.equal(m.apply({ applicant: 'al\u200bice', policyId: pid, inputs: base }).reason, 'one-shot-per-policy');
assert.equal(m.apply({ applicant: 'lender1\ufeff', policyId: pid, inputs: base }).reason, 'self-dealing');
assert.equal(m.apply({ applicant: '\u200b', policyId: pid, inputs: base }).reason, 'invalid-applicant');
console.log('OK blindcredit-mock');
