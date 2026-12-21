import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateAdvanceBalancePaise,
  calculateRemainingPaise,
  deriveRentStatus,
  formatINRFromPaise,
  paiseToRupees,
  rupeesToPaise,
  sumPaise,
} from './money';

test('rupeesToPaise avoids binary floating-point errors', () => {
  assert.equal(rupeesToPaise(8000), 800000);
  assert.equal(rupeesToPaise(19.99), 1999);
  assert.equal(rupeesToPaise(0.1) + rupeesToPaise(0.2), 30);
  assert.equal(rupeesToPaise(50000.5), 5000050);
  assert.equal(paiseToRupees(5000050), 50000.5);
});

test('sumPaise aggregates exact integer paise totals', () => {
  const total = sumPaise([300000, 250000, 249999, 1]);
  assert.equal(total, 800000);
});

test('calculateRemainingPaise handles partial and full payments', () => {
  assert.equal(calculateRemainingPaise(800000, 0), 800000);
  assert.equal(calculateRemainingPaise(800000, 300000), 500000);
  assert.equal(calculateRemainingPaise(800000, 800000), 0);
  assert.equal(calculateRemainingPaise(800000, 850000), 0);
});

test('calculateAdvanceBalancePaise applies exact formula', () => {
  // 50,000 received - 10,000 refunded - 2,500 adjusted = 37,500
  const balance = calculateAdvanceBalancePaise(5000000, 1000000, 250000);
  assert.equal(balance, 3750000);
});

test('deriveRentStatus returns accurate payment status', () => {
  assert.equal(
    deriveRentStatus({
      rentDuePaise: 800000,
      amountPaidPaise: 800000,
      dueDateIso: '2026-01-05',
      todayIso: '2026-02-01',
    }),
    'Paid',
  );
  assert.equal(
    deriveRentStatus({
      rentDuePaise: 800000,
      amountPaidPaise: 300000,
      dueDateIso: '2026-01-05',
      todayIso: '2026-02-01',
    }),
    'Partially Paid',
  );
  assert.equal(
    deriveRentStatus({
      rentDuePaise: 800000,
      amountPaidPaise: 0,
      dueDateIso: '2026-01-05',
      todayIso: '2026-02-01',
    }),
    'Overdue',
  );
  assert.equal(
    deriveRentStatus({
      rentDuePaise: 800000,
      amountPaidPaise: 0,
      dueDateIso: '2026-12-30',
      todayIso: '2026-12-19',
    }),
    'Pending',
  );
});

test('formatINRFromPaise formats Indian Rupees cleanly', () => {
  const formatted = formatINRFromPaise(5000000);
  assert.ok(formatted.includes('50,000.00'));
});
