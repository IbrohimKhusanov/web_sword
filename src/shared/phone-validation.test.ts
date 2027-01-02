import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingSchema, createOrderSchema, formatPhoneForInput } from './validation';

test('phone input mask formats Uzbekistan numbers and preserves international country codes', () => {
  assert.equal(formatPhoneForInput('901234567'), '+998 90 123 45 67');
  assert.equal(formatPhoneForInput('998 (90) 123-45-67'), '+998 90 123 45 67');
  assert.equal(formatPhoneForInput('+441234567890'), '+441234567890');
  assert.equal(formatPhoneForInput(''), '');
});

test('order and booking phones normalize to E.164 and reject short numbers', () => {
  const order = {
    deliveryMethod: 'PICKUP',
    customerName: 'Aziz',
    customerPhone: '90 123-45-67',
    items: [{ productId: 1, quantity: 1 }],
  };
  const parsedOrder = createOrderSchema.safeParse(order);
  assert.equal(parsedOrder.success, true);
  if (parsedOrder.success) assert.equal(parsedOrder.data.customerPhone, '+998901234567');

  const booking = {
    serviceId: 1,
    dateLocal: '2028-02-29',
    startTimeLocal: '10:00',
    customerName: 'Aziz',
    customerPhone: '998 (90) 123-45-67',
  };
  const parsedBooking = createBookingSchema.safeParse(booking);
  assert.equal(parsedBooking.success, true);
  if (parsedBooking.success) assert.equal(parsedBooking.data.customerPhone, '+998901234567');

  assert.equal(createOrderSchema.safeParse({ ...order, customerPhone: '1234567' }).success, false);
  assert.equal(createBookingSchema.safeParse({ ...booking, customerPhone: '+998 abc 123456' }).success, false);
});
