const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function figures(result) {
  const { subtotal, discount, tax, cgst, sgst, total } = result;
  return { subtotal, discount, tax, cgst, sgst, total };
}

function characterize(order, expectedInvoice, expectedCheckout, expectedRows) {
  const printed = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(figures(printed), expectedInvoice, 'printable invoice');
  assert.deepEqual(figures(billed), expectedCheckout, 'checkout');
  assert.deepEqual(printed.rows.map(row => [row.gstPercent, row.lineTax]), expectedRows);
}

test('#1001 invoice uses the 5% and 12% HSN slabs', () => {
  // HSN-only order lines have no explicit gstRate.
  const order = { id: 1001, coupon: '', items: [
    { name: 'Rice', price: 100, qty: 2, hsn: '1006' },
    { name: 'Ghee', price: 100, qty: 1, hsn: '0405' }
  ] };
  characterize(order,
    { subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322 },
    { subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322 },
    [[5, 10], [12, 12]]);
});

test('#1002 invoice applies SAVE10 before GST', () => {
  const order = { id: 1002, coupon: 'SAVE10', items: [
    { name: 'Tea', price: 250, qty: 2, hsn: '0902', gstRate: 18 }
  ] };
  characterize(order,
    { subtotal: 500, discount: 50, tax: 81, cgst: 40.5, sgst: 40.5, total: 531 },
    { subtotal: 500, discount: 50, tax: 81, cgst: 40.5, sgst: 40.5, total: 531 },
    [[18, 81]]);
});

test('#1004 invoice respects the SAVE10 cap', () => {
  const order = { id: 1004, coupon: 'SAVE10', items: [
    { name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508', gstRate: 5 }
  ] };
  characterize(order,
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    [[5, 104.5]]);
});

test('CURRENT BEHAVIOUR: #1008 all 18% items agree without a coupon', () => {
  const order = { id: 1008, coupon: '', items: [
    { name: 'Tea', price: 80, qty: 2, hsn: '0902' },
    { name: 'Coffee', price: 140, qty: 1, hsn: '0901' }
  ] };
  const expected = { subtotal: 300, discount: 0, tax: 54, cgst: 27, sgst: 27, total: 354 };
  characterize(order, expected, expected, [[18, 28.8], [18, 25.2]]);
});

test('mixed HSN invoice matches checkout with a capped coupon', () => {
  const order = { coupon: 'SAVE10', items: [
    { name: 'Rice', price: 1000, qty: 1, hsn: '1006' },
    { name: 'Ghee', price: 620, qty: 2, hsn: '0405' }
  ] };
  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);
  assert.deepEqual(figures(printed), figures(billed));
  assert.deepEqual(printed.rows.map(row => [row.gstPercent, row.lineTax]),
    billed.lines.map(line => [line.gstPercent, line.tax]));
});
