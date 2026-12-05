'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(id, name, price, qty, hsn) {
  return { id, name, sku: 'SKU-' + id, price, qty, hsn, gstRate: undefined };
}

const orders = {
  1001: {
    items: [
      line(1, 'Rice', 640, 1, '1006'),
      line(2, 'Ghee', 400, 1, '0405')
    ],
    coupon: ''
  },
  1002: {
    items: [
      line(1, 'Rice', 640, 1, '1006'),
      line(2, 'Ghee', 400, 1, '0405')
    ],
    coupon: 'SAVE10'
  },
  1004: {
    items: [
      line(1, 'Rice', 640, 1, '1006'),
      line(2, 'Ghee', 800, 2, '0405')
    ],
    coupon: 'SAVE10'
  },
  1008: {
    items: [
      line(8, 'Assam CTC Masala Chai', 140, 1, '0902'),
      line(12, 'Kokum Sherbet Concentrate', 180, 2, '2106')
    ],
    coupon: ''
  }
};

function calculate(order) {
  return {
    checkout: pricing.computeTotals(order.items, order.coupon),
    invoice: invoice.computeInvoiceFigures(order)
  };
}

function figures(result) {
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total
  };
}

test('INVOICE MATCHES CHECKOUT: order #1001 uses its 5% and 12% HSN slabs', function () {
  const result = calculate(orders[1001]);

  assert.deepEqual(figures(result.invoice), {
    subtotal: 1040,
    discount: 0,
    tax: 80,
    cgst: 40,
    sgst: 40,
    total: 1120
  });
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.gstPercent; }), [5, 12]);
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.lineTax; }), [32, 48]);
  assert.deepEqual(figures(result.checkout), {
    subtotal: 1040,
    discount: 0,
    tax: 80,
    cgst: 40,
    sgst: 40,
    total: 1120
  });
});

test('INVOICE MATCHES CHECKOUT: order #1002 applies SAVE10 before GST', function () {
  const result = calculate(orders[1002]);

  assert.deepEqual(figures(result.invoice), {
    subtotal: 1040,
    discount: 104,
    tax: 72,
    cgst: 36,
    sgst: 36,
    total: 1008
  });
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.gstPercent; }), [5, 12]);
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.lineTax; }), [28.8, 43.2]);
  assert.deepEqual(figures(result.checkout), {
    subtotal: 1040,
    discount: 104,
    tax: 72,
    cgst: 36,
    sgst: 36,
    total: 1008
  });
});

test('INVOICE MATCHES CHECKOUT: order #1004 applies the SAVE10 discount cap before GST', function () {
  const result = calculate(orders[1004]);

  assert.deepEqual(figures(result.invoice), {
    subtotal: 2240,
    discount: 150,
    tax: 209,
    cgst: 104.5,
    sgst: 104.5,
    total: 2299
  });
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.gstPercent; }), [5, 12]);
  assert.deepEqual(result.invoice.rows.map(function (row) { return row.lineTax; }), [29.86, 179.14]);
  assert.deepEqual(figures(result.checkout), {
    subtotal: 2240,
    discount: 150,
    tax: 209,
    cgst: 104.5,
    sgst: 104.5,
    total: 2299
  });
});

test('CURRENT BEHAVIOUR: order #1008 all-18% invoice matches checkout without a coupon', function () {
  const result = calculate(orders[1008]);

  assert.deepEqual(figures(result.invoice), {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590
  });
  assert.deepEqual(figures(result.checkout), figures(result.invoice));
});

test('FIXED BEHAVIOUR: invoice matches checkout totals and per-line HSN GST', function () {
  Object.keys(orders).forEach(function (id) {
    const result = calculate(orders[id]);

    assert.deepEqual(figures(result.invoice), figures(result.checkout), 'order #' + id + ' totals');
    assert.deepEqual(
      result.invoice.rows.map(function (row) {
        return { gstPercent: row.gstPercent, lineTax: row.lineTax };
      }),
      result.checkout.lines.map(function (line) {
        return { gstPercent: line.gstPercent, lineTax: line.tax };
      }),
      'order #' + id + ' GST rows'
    );
  });
});
