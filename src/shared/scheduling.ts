// Asia/Tashkent is permanently UTC+05:00 (no daylight saving time)
export const TASHKENT_OFFSET_MINUTES = 5 * 60;
export const SLOT_GRANULARITY_MINUTES = 15;
export const SLOT_STEP_MINUTES = 30;
export const MIN_LEAD_TIME_MINUTES = 30;

export interface WorkScheduleRule {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  isWorking: boolean;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  breakStart: string | null;
  breakEnd: string | null;
}

export interface ScheduleExceptionRule {
  dateLocal: string; // YYYY-MM-DD
  isClosedAllDay: boolean;
  startTime: string | null;
  endTime: string | null;
}

export interface ExistingBookingInterval {
  startAt: Date;
  endAt: Date;
  status: string;
}

export interface AvailableSlot {
  startTimeLocal: string; // HH:MM
  endTimeLocal: string; // HH:MM
  startAtIso: string;
  endAtIso: string;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`Invalid HH:MM time: ${hhmm}`);
  }
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Returns local calendar date, minutes since midnight, and dayOfWeek in Asia/Tashkent.
 */
export function getTashkentNowParts(now: Date = new Date()): {
  dateLocal: string;
  minutesSinceMidnight: number;
  dayOfWeek: number;
} {
  const shifted = new Date(now.getTime() + TASHKENT_OFFSET_MINUTES * 60_000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  return {
    dateLocal: `${year}-${month}-${day}`,
    minutesSinceMidnight: hours * 60 + minutes,
    dayOfWeek: shifted.getUTCDay(),
  };
}

/**
 * Returns dayOfWeek (0=Sunday .. 6=Saturday) for a YYYY-MM-DD date in Asia/Tashkent.
 */
export function getDayOfWeekForLocalDate(dateLocal: string): number {
  const [y, m, d] = dateLocal.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return utcDate.getUTCDay();
}

/**
 * Converts a local Asia/Tashkent YYYY-MM-DD + HH:MM into a real UTC Date object.
 */
export function tashkentDateTimeToUtc(dateLocal: string, timeLocal: string): Date {
  const [y, m, d] = dateLocal.split('-').map(Number);
  const totalMin = timeToMinutes(timeLocal);
  const h = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  // Local time in UTC+5 minus 5 hours = UTC timestamp
  return new Date(Date.UTC(y, m - 1, d, h, min, 0, 0) - TASHKENT_OFFSET_MINUTES * 60_000);
}

/**
 * Builds discrete 15-minute UTC timestamps covering a booking duration for DB-level slot locking.
 */
export function buildSlotLockTimestamps(
  dateLocal: string,
  startTimeLocal: string,
  durationMinutes: number
): Date[] {
  const startUtc = tashkentDateTimeToUtc(dateLocal, startTimeLocal);
  const blockCount = Math.max(1, Math.ceil(durationMinutes / SLOT_GRANULARITY_MINUTES));
  const locks: Date[] = [];
  for (let i = 0; i < blockCount; i++) {
    locks.push(new Date(startUtc.getTime() + i * SLOT_GRANULARITY_MINUTES * 60_000));
  }
  return locks;
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function computeAvailableSlots(params: {
  dateLocal: string;
  durationMinutes: number;
  schedule: WorkScheduleRule | undefined;
  exceptions: ScheduleExceptionRule[];
  existingBookings: ExistingBookingInterval[];
  now?: Date;
  stepMinutes?: number;
}): AvailableSlot[] {
  const {
    dateLocal,
    durationMinutes,
    schedule,
    exceptions,
    existingBookings,
    now = new Date(),
    stepMinutes = SLOT_STEP_MINUTES,
  } = params;

  if (!schedule || !schedule.isWorking) {
    return [];
  }

  const nowParts = getTashkentNowParts(now);
  if (dateLocal < nowParts.dateLocal) {
    return [];
  }

  const dayExceptions = exceptions.filter((ex) => ex.dateLocal === dateLocal);
  if (dayExceptions.some((ex) => ex.isClosedAllDay)) {
    return [];
  }

  const workStartMin = timeToMinutes(schedule.startTime);
  const workEndMin = timeToMinutes(schedule.endTime);
  if (workEndMin <= workStartMin || durationMinutes <= 0) {
    return [];
  }

  const breakRange =
    schedule.breakStart && schedule.breakEnd
      ? {
          start: timeToMinutes(schedule.breakStart),
          end: timeToMinutes(schedule.breakEnd),
        }
      : null;

  const blockedExceptionRanges = dayExceptions
    .filter((ex) => !ex.isClosedAllDay && ex.startTime && ex.endTime)
    .map((ex) => ({
      start: timeToMinutes(ex.startTime!),
      end: timeToMinutes(ex.endTime!),
    }));

  const activeBookings = existingBookings.filter((b) => b.status !== 'CANCELLED');
  // Padded duration rounded up to 15-min grid to match DB lock granularity
  const lockMinutes =
    Math.max(1, Math.ceil(durationMinutes / SLOT_GRANULARITY_MINUTES)) * SLOT_GRANULARITY_MINUTES;

  const slots: AvailableSlot[] = [];

  for (let startMin = workStartMin; startMin + durationMinutes <= workEndMin; startMin += stepMinutes) {
    const endMin = startMin + durationMinutes;
    const lockEndMin = startMin + lockMinutes;

    // Must not be in the past (plus lead time if booking today in Tashkent)
    if (dateLocal === nowParts.dateLocal) {
      if (startMin < nowParts.minutesSinceMidnight + MIN_LEAD_TIME_MINUTES) {
        continue;
      }
    }

    // Must not overlap lunch / break
    if (breakRange && intervalsOverlap(startMin, endMin, breakRange.start, breakRange.end)) {
      continue;
    }

    // Must not overlap partial-day schedule exceptions
    if (blockedExceptionRanges.some((r) => intervalsOverlap(startMin, endMin, r.start, r.end))) {
      continue;
    }

    const startTimeLocal = minutesToTime(startMin);
    const endTimeLocal = minutesToTime(endMin);
    const slotStartUtc = tashkentDateTimeToUtc(dateLocal, startTimeLocal);
    const slotLockEndUtc = new Date(slotStartUtc.getTime() + lockMinutes * 60_000);

    // Check against active bookings (using lock-aligned end so no 15m grid collision occurs)
    const overlapsBooking = activeBookings.some((b) => {
      const bLockMinutes =
        Math.max(
          1,
          Math.ceil((b.endAt.getTime() - b.startAt.getTime()) / 60_000 / SLOT_GRANULARITY_MINUTES)
        ) * SLOT_GRANULARITY_MINUTES;
      const bLockEnd = new Date(b.startAt.getTime() + bLockMinutes * 60_000);
      return slotStartUtc < bLockEnd && b.startAt < slotLockEndUtc;
    });

    if (overlapsBooking || lockEndMin > 24 * 60) {
      continue;
    }

    const slotEndUtc = new Date(slotStartUtc.getTime() + durationMinutes * 60_000);
    slots.push({
      startTimeLocal,
      endTimeLocal,
      startAtIso: slotStartUtc.toISOString(),
      endAtIso: slotEndUtc.toISOString(),
    });
  }

  return slots;
}
