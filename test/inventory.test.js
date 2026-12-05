'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'TEST-1', name: 'Test Product', stock, reserved, price: 10 };
}

test('INVENTORY CHECK: buying exactly one sellable unit is allowed', function () {
  const products = [product(1, 0)];

  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }]).ok, true);
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantities over stock but accepts zero', function () {
  const products = [product(1, 0)];

  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 1, qty: 0 }]).ok, true);
});

test('INVENTORY CHECK: exactly remaining stock is allowed after reservations', function () {
  const products = [product(4, 3)];

  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }]).ok, true);
});

test('ORDER CANCELLATION: pending order stock is restored after reserve', function () {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 42,
      status: 'pending',
      paymentMode: 'cash',
      items: [{
        id: 1,
        sku: 'TEST-1',
        name: 'Test Product',
        hsn: '1006',
        price: 10,
        qty: 2
      }]
    }]
  };
  const before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const cancelled = orders.cancel(db, 42, 'test cancellation');
  const afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
});

test('FIXED BEHAVIOUR: inventory.check allows exact sellable quantity but rejects more', function () {
  const products = [product(1, 0)];

  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }]).ok, true);
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);

  const reservedProduct = [product(4, 3)];
  assert.equal(inventory.check(reservedProduct, [{ id: 1, qty: 1 }]).ok, true);
  assert.equal(inventory.check(reservedProduct, [{ id: 1, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: cancelling a pending order restores stock exactly once', function () {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 42,
      status: 'pending',
      paymentMode: 'cash',
      items: [{
        id: 1,
        sku: 'TEST-1',
        name: 'Test Product',
        hsn: '1006',
        price: 10,
        qty: 2
      }]
    }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 3, reserved: 2 });

  const firstCancel = orders.cancel(db, 42, 'test cancellation');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 5, reserved: 2 });

  const secondCancel = orders.cancel(db, 42, 'repeat cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 5, reserved: 2 });
});
