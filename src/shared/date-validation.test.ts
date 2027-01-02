import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingSchema, scheduleExceptionCreateSchema } from './validation';

test('booking and schedule exception dates must be real calendar dates', () => {
  const booking = {
    serviceId: 1,
    dateLocal: '2028-02-31',
    startTimeLocal: '10:00',
    customerName: 'Test User',
    customerPhone: '+998901234567',
  };

  assert.equal(createBookingSchema.safeParse(booking).success, false);
  assert.equal(createBookingSchema.safeParse({ ...booking, dateLocal: '2028-02-29' }).success, true);
  assert.equal(createBookingSchema.safeParse({ ...booking, dateLocal: '2027-02-29' }).success, false);
  assert.equal(createBookingSchema.safeParse({ ...booking, dateLocal: '2027-13-01' }).success, false);
  assert.equal(
    scheduleExceptionCreateSchema.safeParse({ dateLocal: '2027-13-01', isClosedAllDay: true }).success,
    false
  );
});
