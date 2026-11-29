const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const march = '15/03/2022';
const january = '30/01/2022';
const december = '28/12/2021';

function listDates(filters) {
  const db = { orders: [march, january, december].map((date, i) => ({ id: i + 1, date })) };
  return orders.list(db, filters).map(order => order.date);
}

test('orders.list default sort orders newest first by real date', () => {
  assert.deepEqual(listDates(), [march, january, december]);
});

test('orders.list picker lower bound filters DD/MM/YYYY data using YYYY-MM-DD', () => {
  assert.deepEqual(listDates({ from: '2022-03-15' }), [march]);
});

test('orders.list picker upper bound filters DD/MM/YYYY data using YYYY-MM-DD', () => {
  assert.deepEqual(listDates({ to: '2021-12-28' }), [december]);
});

test('orders.list combined picker bounds return matching range', () => {
  assert.deepEqual(listDates({ from: '2022-01-30', to: '2022-03-15' }), [march, january]);
});

test('CURRENT BEHAVIOUR: normalized date key', () => {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), march);
  assert.equal(dates.normalizeDateKey(march), march);
  assert.equal(dates.normalizeDateKey(''), '');
});

function ledgerFixture() {
  return {
    customers: [{ id: 1, name: 'Meera Joshi', openingBalance: 0, totalBilled: 2432.01,
      totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: numeric payment', () => {
  const db = ledgerFixture();
  const result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('recordSettlement treats string payment as number without corrupting balance', () => {
  const db = ledgerFixture();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

for (const [name, amount] of [['zero payment', 0], ['negative payment', -500], ['NaN payment', NaN]]) {
  test('CURRENT BEHAVIOUR: ' + name, () => {
    const db = ledgerFixture();
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false, error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, ledgerFixture());
  });
}

test('recordSettlement rejects non-numeric string without mutating ledger', () => {
  const db = ledgerFixture();
  assert.deepEqual(ledger.recordSettlement(db, 1, 'oops'), {
    ok: false, error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(db, ledgerFixture());
});

test('correct behaviour: chronological order history, YYYY-MM-DD filtering, and numeric Khata settlements', () => {
  assert.deepEqual(listDates(), [march, january, december]);
  const sameDay = [{ id: 1, date: march }, { id: 2, date: march }];
  assert.deepEqual(orders.list({ orders: sameDay }).map(o => o.id), [2, 1]);
  assert.deepEqual(listDates({ from: '2022-03-15' }), [march]);
  assert.deepEqual(listDates({ to: '2021-12-28' }), [december]);
  assert.deepEqual(listDates({ from: '2022-01-30', to: '2022-03-15' }), [march, january]);

  const db = ledgerFixture();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);

  for (const bad of [0, -500, NaN, 'oops', true, [500], {}, 'Infinity', ' ', 0.004]) {
    const cleanDb = ledgerFixture();
    assert.equal(ledger.recordSettlement(cleanDb, 1, bad).ok, false);
    assert.deepEqual(cleanDb, ledgerFixture());
  }
});
