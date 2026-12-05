'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function makeOrdersDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function makeLedgerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 32.01,
      totalBilled: 2400,
      totalSettled: 1200,
      balance: 1232.01,
      creditLimit: 5000
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('ORDERS SORT: orders.list returns newest DD/MM/YYYY dates first', function () {
  const result = orders.list(makeOrdersDb());

  assert.deepEqual(result.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('ORDERS FILTER: YYYY-MM-DD picker bounds compare calendar dates inclusively', function () {
  const db = makeOrdersDb();

  assert.deepEqual(
    orders.list(db, { from: '2022-01-30' }).map(function (order) { return order.id; }),
    [1, 2]
  );
  assert.deepEqual(
    orders.list(db, { to: '2022-01-30' }).map(function (order) { return order.id; }),
    [2, 3]
  );
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts picker dates to DD/MM/YYYY text', function () {
  assert.equal(dates.normalizeDateKey('2022-01-30'), '30/01/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey('2022-13-40'), '40/13/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance by ₹500', function () {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'test');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('SETTLEMENT: numeric string amount is added numerically', function () {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'test');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', function () {
  [0, -500].forEach(function (amount) {
    const db = makeLedgerDb();
    const result = ledger.recordSettlement(db, 1, amount, 'upi', 'test');

    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});

test('SETTLEMENT: non-numeric amount is rejected without changing the customer', function () {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number', 'upi', 'test');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('FIXED BEHAVIOUR: orders sort newest first and picker date filters use calendar order', function () {
  const db = makeOrdersDb();

  assert.deepEqual(
    orders.list(db).map(function (order) { return order.id; }),
    [1, 2, 3]
  );
  assert.deepEqual(
    orders.list(db, { from: '2022-01-30' }).map(function (order) { return order.id; }),
    [1, 2]
  );
  assert.deepEqual(
    orders.list(db, { to: '2022-01-30' }).map(function (order) { return order.id; }),
    [2, 3]
  );
  assert.deepEqual(
    orders.list(db, { from: '2021-12-29', to: '2022-03-15' }).map(function (order) { return order.id; }),
    [1, 2]
  );
});

test('FIXED BEHAVIOUR: numeric string settlement is accepted and invalid amounts are rejected', function () {
  const db = makeLedgerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'test');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);

  [0, -500, 'not-a-number', ''].forEach(function (amount) {
    const invalidDb = makeLedgerDb();
    const invalidResult = ledger.recordSettlement(invalidDb, 1, amount, 'upi', 'test');

    assert.equal(invalidResult.ok, false, 'amount ' + String(amount) + ' should be rejected');
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  });
});
