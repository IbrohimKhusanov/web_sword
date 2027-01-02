import test from 'node:test';
import assert from 'node:assert/strict';
import { adminBookingUpdateSchema } from './validation';

test('admin booking updates require paired real date and time values', () => {
  assert.equal(adminBookingUpdateSchema.safeParse({ status: 'CONFIRMED' }).success, true);
  assert.equal(adminBookingUpdateSchema.safeParse({ dateLocal: '2028-02-31', startTimeLocal: '10:00' }).success, false);
  assert.equal(adminBookingUpdateSchema.safeParse({ dateLocal: '2028-02-29' }).success, false);
  assert.equal(adminBookingUpdateSchema.safeParse({ startTimeLocal: '10:00' }).success, false);
  assert.equal(adminBookingUpdateSchema.safeParse({ dateLocal: '2028-02-29', startTimeLocal: '25:00' }).success, false);
  assert.equal(adminBookingUpdateSchema.safeParse({ dateLocal: '2028-02-29', startTimeLocal: '10:00' }).success, true);
  assert.equal(adminBookingUpdateSchema.safeParse({}).success, false);
});
