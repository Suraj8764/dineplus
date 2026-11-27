import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBps, computeBill, formatPaise, percentToBps, rupeesToPaise } from "./money";

test("rupeesToPaise avoids float drift", () => {
  assert.equal(rupeesToPaise(19.99), 1999);
  assert.equal(rupeesToPaise("0.1"), 10);
  assert.equal(rupeesToPaise("250"), 25000);
});

test("rupeesToPaise rejects invalid input", () => {
  assert.throws(() => rupeesToPaise("-5"));
  assert.throws(() => rupeesToPaise("abc"));
  assert.throws(() => rupeesToPaise("1.234"));
});

test("applyBps rounds half up using integers", () => {
  assert.equal(applyBps(10000, 500), 500);
  assert.equal(applyBps(999, 500), 50);
  assert.equal(applyBps(0, 500), 0);
  assert.throws(() => applyBps(1.5, 500));
});

test("percentToBps converts and validates", () => {
  assert.equal(percentToBps(5), 500);
  assert.equal(percentToBps(2.5), 250);
  assert.throws(() => percentToBps(101));
});

test("computeBill: discount, service charge, then GST", () => {
  const bill = computeBill({ subtotalPaise: 100000, taxBps: 500, serviceChargeBps: 1000, discountPaise: 10000 });
  assert.equal(bill.serviceChargePaise, 9000);
  assert.equal(bill.taxPaise, 4950);
  assert.equal(bill.totalPaise, 90000 + 9000 + 4950);
  assert.ok(Object.values(bill).every(Number.isInteger));
});

test("computeBill caps discount at the subtotal", () => {
  const bill = computeBill({ subtotalPaise: 5000, taxBps: 500, serviceChargeBps: 0, discountPaise: 99999 });
  assert.equal(bill.discountPaise, 5000);
  assert.equal(bill.totalPaise, 0);
});

test("formatPaise formats INR", () => {
  assert.match(formatPaise(49900), /499/);
  assert.match(formatPaise(49950), /499\.50/);
});
