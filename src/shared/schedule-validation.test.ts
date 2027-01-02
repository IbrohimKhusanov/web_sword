import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleExceptionCreateSchema, workScheduleItemSchema } from './validation';

test('working schedules require ordered hours and a complete in-range break', () => {
  const schedule = {
    dayOfWeek: 1,
    isWorking: true,
    startTime: '09:00',
    endTime: '17:00',
    breakStart: '12:00',
    breakEnd: '13:00',
  };

  assert.equal(workScheduleItemSchema.safeParse(schedule).success, true);
  assert.equal(workScheduleItemSchema.safeParse({ ...schedule, endTime: '08:00' }).success, false);
  assert.equal(workScheduleItemSchema.safeParse({ ...schedule, breakStart: null }).success, false);
  assert.equal(workScheduleItemSchema.safeParse({ ...schedule, breakStart: '08:30' }).success, false);
  assert.equal(workScheduleItemSchema.safeParse({ ...schedule, breakEnd: '17:30' }).success, false);
});

test('schedule exceptions require closed-all-day or a valid complete time range', () => {
  assert.equal(
    scheduleExceptionCreateSchema.safeParse({ dateLocal: '2026-11-20', isClosedAllDay: true }).success,
    true
  );
  assert.equal(
    scheduleExceptionCreateSchema.safeParse({
      dateLocal: '2026-11-20',
      isClosedAllDay: false,
      startTime: '10:00',
      endTime: '14:00',
    }).success,
    true
  );
  assert.equal(
    scheduleExceptionCreateSchema.safeParse({
      dateLocal: '2026-11-20',
      isClosedAllDay: false,
      startTime: '14:00',
      endTime: '10:00',
    }).success,
    false
  );
  assert.equal(
    scheduleExceptionCreateSchema.safeParse({
      dateLocal: '2026-11-20',
      isClosedAllDay: true,
      startTime: '10:00',
      endTime: null,
    }).success,
    false
  );
});
