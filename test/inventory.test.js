const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function rice(stock, reserved) {
  return { id: 7, sku: 'R7', name: 'Rice', hsn: '1006', price: 100, stock, reserved };
}

function orderLine({ id, sku, name, hsn, price }, qty) {
  return { id, sku, name, hsn, price, qty };
}

const unavailable = { ok: false, msg: 'Rice is out of stock (1 sellable available)' };

for (const [label, stock, reserved, qty, expected] of [
  ['last unit can be sold', 1, 0, 1, { ok: true }],
  ['CURRENT BEHAVIOUR: over stock', 1, 0, 2, unavailable],
  ['CURRENT BEHAVIOUR: zero quantity', 1, 0, 0, { ok: true }],
  ['last unreserved unit can be sold', 4, 3, 1, { ok: true }]
]) {
  test(label, () => {
    const product = rice(stock, reserved);
    assert.equal(inventory.getSellableStock(product), 1);
    assert.deepEqual(inventory.check([product], [orderLine(product, qty)]), expected);
  });
}

test('pending cancellation restores deducted stock', () => {
  const product = rice(8, 3);
  const items = [orderLine(product, 2)];
  const db = { products: [product], orders: [] };
  const snapshot = () => ({ stock: product.stock, reserved: product.reserved });

  assert.deepEqual(snapshot(), { stock: 8, reserved: 3 });
  assert.deepEqual(inventory.check(db.products, items), { ok: true });
  inventory.reserve(db.products, items);
  assert.deepEqual(snapshot(), { stock: 6, reserved: 3 });

  db.orders.push({ id: 101, status: 'pending', paymentMode: 'cash', items });
  assert.equal(orders.cancel(db, 101, 'Customer cancelled').ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(snapshot(), { stock: 8, reserved: 3 });
});

test('checkout sells exact remaining sellable quantity and cancellation restores it once', () => {
  const product = rice(5, 2);
  const db = { products: [product], orders: [] };
  const items = [orderLine(product, 1), orderLine(product, 2)];
  assert.equal(inventory.check(db.products, [orderLine(product, 3)]).ok, true);
  assert.equal(inventory.check(db.products, [orderLine(product, 2), orderLine(product, 2)]).ok, false);
  assert.equal(inventory.check(db.products, items).ok, true);
  inventory.reserve(db.products, items);
  assert.deepEqual([product.stock, product.reserved], [2, 2]);
  db.orders.push({ id: 101, status: 'pending', items });
  assert.equal(orders.cancel(db, 101).ok, true);
  assert.deepEqual([product.stock, product.reserved], [5, 2]);
  assert.equal(orders.cancel(db, 101).ok, false);
  assert.deepEqual([product.stock, product.reserved], [5, 2]);
});
