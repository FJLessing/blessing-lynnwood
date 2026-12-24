import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { Availability } from './availability';
import { TranslateTesting } from '../../../testing/test-setup';

/**
 * Past dates are no longer selectable, so fixtures are anchored to a month a few
 * months out from "now" rather than to hardcoded calendar dates that would rot.
 */
const now = new Date();
const futureMonth = new Date(now.getFullYear(), now.getMonth() + 3, 1);
const YEAR = futureMonth.getFullYear();
const MONTH = futureMonth.getMonth();

function day(dayNum: number, monthOffset = 0): Date {
  return new Date(YEAR, MONTH + monthOffset, dayNum);
}

function iCal(events: { start: string; end: string }[]): string {
  const vevents = events
    .map(
      (e) => `BEGIN:VEVENT
DTSTART;VALUE=DATE:${e.start}
DTEND;VALUE=DATE:${e.end}
SUMMARY:Booked
END:VEVENT`,
    )
    .join('\n');

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Calendar//EN
${vevents}
END:VCALENDAR`;
}

function iso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const dayNum = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}${month}${dayNum}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeDay(date: Date | null, overrides: Partial<any> = {}): any {
  return {
    date,
    dayNum: date ? date.getDate() : 0,
    isBooked: false,
    isPadding: false,
    isPast: false,
    ...overrides,
  };
}

describe('Availability', () => {
  let component: Availability;
  let fixture: ComponentFixture<Availability>;
  let httpGet: jasmine.Spy;

  beforeEach(async () => {
    const mockHttp = jasmine.createSpyObj<HttpClient>('HttpClient', ['get']);
    httpGet = mockHttp.get;
    httpGet.and.returnValue(of(''));

    await TestBed.configureTestingModule({
      imports: [Availability, TranslateTesting],
      // A spy rather than HttpTestingController — these tests need to drive the
      // feed with of(...) and throwError(...) to cover the load-failure path
      providers: [provideZonelessChangeDetection(), { provide: HttpClient, useValue: mockHttp }],
    }).compileComponents();

    fixture = TestBed.createComponent(Availability);
    component = fixture.componentInstance;
  });

  describe('creation', () => {
    it('should create the component', () => {
      fixture.detectChanges();
      expect(component).toBeTruthy();
    });

    it('should render the grid before the feed responds', () => {
      // No detectChanges, so ngOnInit/fetch has not run yet
      expect(component.daysInMonth().length).toBeGreaterThan(0);
      expect(component.bookedRanges().length).toBe(0);
    });
  });

  // ── changeMonth ───────────────────────────────────────────────

  describe('changeMonth', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should navigate to the next month', () => {
      component.currentDate.set(new Date(YEAR, MONTH, 1));
      component.changeMonth(1);
      expect(component.currentDate().getFullYear()).toBe(
        new Date(YEAR, MONTH + 1, 1).getFullYear(),
      );
      expect(component.currentDate().getMonth()).toBe(new Date(YEAR, MONTH + 1, 1).getMonth());
    });

    it('should navigate to the previous month when it is not in the past', () => {
      component.currentDate.set(new Date(YEAR, MONTH, 1));
      component.changeMonth(-1);
      expect(component.currentDate().getMonth()).toBe(new Date(YEAR, MONTH - 1, 1).getMonth());
    });

    it('should wrap the year boundary forward', () => {
      component.currentDate.set(new Date(2030, 11, 1));
      component.changeMonth(1);
      expect(component.currentDate().getFullYear()).toBe(2031);
      expect(component.currentDate().getMonth()).toBe(0);
    });

    it('should refuse to page back past the current month', () => {
      component.currentDate.set(new Date(now.getFullYear(), now.getMonth(), 1));
      expect(component.canGoBack()).toBeFalse();

      component.changeMonth(-1);
      expect(component.currentDate().getMonth()).toBe(now.getMonth());
      expect(component.currentDate().getFullYear()).toBe(now.getFullYear());
    });

    it('should allow paging back from a future month', () => {
      component.currentDate.set(new Date(YEAR, MONTH, 1));
      expect(component.canGoBack()).toBeTrue();
    });
  });

  // ── daysInMonth ───────────────────────────────────────────────

  describe('daysInMonth', () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.currentDate.set(new Date(YEAR, MONTH, 1));
    });

    it('should pad with one empty cell per weekday before the 1st', () => {
      const expectedPadding = new Date(YEAR, MONTH, 1).getDay();
      const days = component.daysInMonth();
      const padding = days.filter((d) => d.isPadding);

      expect(padding.length).toBe(expectedPadding);
      for (let i = 0; i < expectedPadding; i++) {
        expect(days[i].isPadding).toBeTrue();
        expect(days[i].date).toBeNull();
      }
      expect(days[expectedPadding].dayNum).toBe(1);
    });

    it('should emit one cell per day of the month after the padding', () => {
      const daysInMonth = new Date(YEAR, MONTH + 1, 0).getDate();
      const days = component.daysInMonth();

      expect(days.filter((d) => !d.isPadding).length).toBe(daysInMonth);
      expect(days[days.length - 1].dayNum).toBe(daysInMonth);
    });

    it('should recompute when the month changes, without an explicit rebuild', () => {
      const first = component.daysInMonth();
      component.changeMonth(1);
      const second = component.daysInMonth();

      expect(second).not.toBe(first);
      expect(second.filter((d) => !d.isPadding).length).toBe(
        new Date(YEAR, MONTH + 2, 0).getDate(),
      );
    });

    it('should recompute when booked ranges arrive', () => {
      expect(component.daysInMonth().some((d) => d.isBooked)).toBeFalse();

      component.bookedRanges.set([{ start: day(5), end: day(8) }]);

      expect(component.daysInMonth().some((d) => d.isBooked)).toBeTrue();
    });

    it('should mark booked days half-open, leaving the checkout day available', () => {
      component.bookedRanges.set([{ start: day(5), end: day(8) }]);
      const days = component.daysInMonth();
      const at = (n: number) => days.find((d) => !d.isPadding && d.dayNum === n);

      expect(at(4)?.isBooked).toBeFalse();
      expect(at(5)?.isBooked).toBeTrue();
      expect(at(7)?.isBooked).toBeTrue();
      expect(at(8)?.isBooked).toBeFalse();
    });

    it('should mark days before today as past in the current month', () => {
      component.currentDate.set(new Date(now.getFullYear(), now.getMonth(), 1));
      const days = component.daysInMonth().filter((d) => !d.isPadding);

      const past = days.filter((d) => d.isPast);
      expect(past.length).toBe(now.getDate() - 1);
      expect(days.find((d) => d.dayNum === now.getDate())?.isPast).toBeFalse();
    });

    it('should mark no days as past in a future month', () => {
      expect(component.daysInMonth().some((d) => d.isPast)).toBeFalse();
    });
  });

  // ── onDayClick ────────────────────────────────────────────────

  describe('onDayClick', () => {
    beforeEach(() => {
      fixture.detectChanges();
      component.currentDate.set(new Date(YEAR, MONTH, 1));
    });

    it('should set checkIn on first click', () => {
      component.onDayClick(makeDay(day(10)));
      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toBeNull();
    });

    it('should set checkOut when clicking a later available day', () => {
      component.onDayClick(makeDay(day(10)));
      component.onDayClick(makeDay(day(15)));
      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toEqual(day(15));
    });

    it('should restart the range on a third click', () => {
      component.onDayClick(makeDay(day(10)));
      component.onDayClick(makeDay(day(15)));
      component.onDayClick(makeDay(day(20)));
      expect(component.checkIn()).toEqual(day(20));
      expect(component.checkOut()).toBeNull();
    });

    it('should ignore padding days', () => {
      component.onDayClick(makeDay(day(10)));
      component.onDayClick(makeDay(null, { isPadding: true }));
      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toBeNull();
    });

    it('should ignore booked days', () => {
      component.onDayClick(makeDay(day(5), { isBooked: true }));
      expect(component.checkIn()).toBeNull();
    });

    it('should ignore past days', () => {
      component.onDayClick(makeDay(day(5), { isPast: true }));
      expect(component.checkIn()).toBeNull();
    });

    it('should move checkIn back when clicking before the current checkIn', () => {
      component.onDayClick(makeDay(day(15)));
      component.onDayClick(makeDay(day(10)));
      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toBeNull();
    });

    it('should refuse a range that straddles a booking in the same month', () => {
      component.bookedRanges.set([{ start: day(12), end: day(14) }]);

      component.onDayClick(makeDay(day(10)));
      component.onDayClick(makeDay(day(20)));

      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toBeNull();
    });

    it('should refuse a range that straddles a booking in an intervening month', () => {
      // Regression: the old check only scanned the rendered month, so a booking
      // between check-in and check-out went unnoticed once the user paged past it.
      component.bookedRanges.set([{ start: day(10, 1), end: day(14, 1) }]);

      component.onDayClick(makeDay(day(20)));
      component.currentDate.set(new Date(YEAR, MONTH + 2, 1));
      component.onDayClick(makeDay(day(5, 2)));

      expect(component.checkIn()).toEqual(day(20));
      expect(component.checkOut()).toBeNull();
    });

    it('should allow a clean range spanning several months', () => {
      component.bookedRanges.set([{ start: day(10, 5), end: day(14, 5) }]);

      component.onDayClick(makeDay(day(20)));
      component.currentDate.set(new Date(YEAR, MONTH + 2, 1));
      component.onDayClick(makeDay(day(5, 2)));

      expect(component.checkIn()).toEqual(day(20));
      expect(component.checkOut()).toEqual(day(5, 2));
    });

    it('should allow checking in on the day an existing booking ends', () => {
      component.bookedRanges.set([{ start: day(5), end: day(10) }]);

      component.onDayClick(makeDay(day(10)));
      component.onDayClick(makeDay(day(12)));

      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toEqual(day(12));
    });
  });

  // ── Selection state ───────────────────────────────────────────

  describe('selection state', () => {
    beforeEach(() => fixture.detectChanges());

    it('should be unselected when nothing is chosen', () => {
      const cell = makeDay(day(10));
      expect(component.isSelectedStart(cell)).toBeFalse();
      expect(component.isSelectedEnd(cell)).toBeFalse();
      expect(component.isInRange(cell)).toBeFalse();
      expect(component.isSelected(cell)).toBeFalse();
    });

    it('should identify the checkIn and checkOut days', () => {
      component.checkIn.set(day(10));
      component.checkOut.set(day(15));

      expect(component.isSelectedStart(makeDay(day(10)))).toBeTrue();
      expect(component.isSelectedEnd(makeDay(day(15)))).toBeTrue();
      expect(component.isSelectedStart(makeDay(day(15)))).toBeFalse();
    });

    it('should highlight days strictly between checkIn and checkOut', () => {
      component.checkIn.set(day(10));
      component.checkOut.set(day(15));

      expect(component.isInRange(makeDay(day(11)))).toBeTrue();
      expect(component.isInRange(makeDay(day(10)))).toBeFalse();
      expect(component.isInRange(makeDay(day(15)))).toBeFalse();
      expect(component.isInRange(makeDay(day(20)))).toBeFalse();
    });

    it('should not highlight a range when only checkIn is set', () => {
      component.checkIn.set(day(10));
      expect(component.isInRange(makeDay(day(15)))).toBeFalse();
    });
  });

  // ── dayClass ──────────────────────────────────────────────────

  describe('dayClass', () => {
    beforeEach(() => fixture.detectChanges());

    it('should yield exactly one background class per state', () => {
      const backgrounds = (classes: string) =>
        classes.split(' ').filter((c) => c.startsWith('bg-'));

      expect(backgrounds(component.dayClass(makeDay(null, { isPadding: true })))).toEqual([
        'bg-white',
      ]);
      expect(backgrounds(component.dayClass(makeDay(day(5), { isPast: true })))).toEqual([
        'bg-sage-40',
      ]);
      expect(backgrounds(component.dayClass(makeDay(day(5), { isBooked: true })))).toEqual([
        'bg-primary-50',
      ]);
      expect(backgrounds(component.dayClass(makeDay(day(5))))).toEqual(['bg-sage-50']);
    });

    it('should not attach a hover background to a selected day', () => {
      component.checkIn.set(day(10));
      const classes = component.dayClass(makeDay(day(10)));

      expect(classes).toContain('bg-tan-60');
      expect(classes).not.toContain('hover:bg-');
    });

    it('should let past take precedence over booked', () => {
      const classes = component.dayClass(makeDay(day(5), { isPast: true, isBooked: true }));
      expect(classes).toContain('bg-sage-40');
      expect(classes).not.toContain('bg-primary-50');
    });

    it('should not mark booked or past days as clickable', () => {
      expect(component.dayClass(makeDay(day(5), { isBooked: true }))).toContain(
        'cursor-not-allowed',
      );
      expect(component.dayClass(makeDay(day(5), { isPast: true }))).toContain('cursor-not-allowed');
      expect(component.dayClass(makeDay(day(5)))).toContain('cursor-pointer');
    });
  });

  // ── ariaKey ───────────────────────────────────────────────────

  describe('ariaKey', () => {
    beforeEach(() => fixture.detectChanges());

    it('should describe each day state', () => {
      expect(component.ariaKey(makeDay(day(5)))).toBe('booking.calendar.aria.dayAvailable');
      expect(component.ariaKey(makeDay(day(5), { isBooked: true }))).toBe(
        'booking.calendar.aria.dayBooked',
      );
      expect(component.ariaKey(makeDay(day(5), { isPast: true }))).toBe(
        'booking.calendar.aria.dayPast',
      );
    });
  });

  // ── Modal wiring ──────────────────────────────────────────────

  describe('booking modal', () => {
    beforeEach(() => fixture.detectChanges());

    it('should be closed initially', () => {
      expect(component.modalOpen()).toBeFalse();
    });

    it('should open and close on request', () => {
      component.openBookingModal();
      expect(component.modalOpen()).toBeTrue();

      component.closeBookingModal();
      expect(component.modalOpen()).toBeFalse();
    });

    it('should keep the selected dates when the modal closes', () => {
      component.checkIn.set(day(10));
      component.checkOut.set(day(15));

      component.openBookingModal();
      component.closeBookingModal();

      expect(component.checkIn()).toEqual(day(10));
      expect(component.checkOut()).toEqual(day(15));
    });
  });

  // ── parseICal ─────────────────────────────────────────────────

  describe('parseICal', () => {
    it('should parse a single booked event', () => {
      component.parseICal(iCal([{ start: iso(day(5)), end: iso(day(8)) }]));
      const ranges = component.bookedRanges();

      expect(ranges.length).toBe(1);
      expect(ranges[0].start).toEqual(day(5));
      expect(ranges[0].end).toEqual(day(8));
    });

    it('should parse multiple booked events', () => {
      component.parseICal(
        iCal([
          { start: iso(day(5)), end: iso(day(8)) },
          { start: iso(day(15)), end: iso(day(17)) },
        ]),
      );
      expect(component.bookedRanges().length).toBe(2);
    });

    it('should normalise parsed dates to local midnight', () => {
      component.parseICal(iCal([{ start: iso(day(5)), end: iso(day(8)) }]));
      const { start } = component.bookedRanges()[0];

      expect(start.getHours()).toBe(0);
      expect(start.getMinutes()).toBe(0);
    });

    it('should clear ranges for empty, blank and malformed input', () => {
      component.bookedRanges.set([{ start: day(5), end: day(8) }]);
      component.parseICal('');
      expect(component.bookedRanges().length).toBe(0);

      component.bookedRanges.set([{ start: day(5), end: day(8) }]);
      component.parseICal('   ');
      expect(component.bookedRanges().length).toBe(0);

      component.bookedRanges.set([{ start: day(5), end: day(8) }]);
      component.parseICal('this is not valid iCal data at all');
      expect(component.bookedRanges().length).toBe(0);
    });
  });

  // ── fetchAvailability ─────────────────────────────────────────

  describe('fetchAvailability', () => {
    it('should call HttpClient.get with the iCal URL', () => {
      fixture.detectChanges();
      expect(httpGet).toHaveBeenCalledWith(
        '/ical/',
        jasmine.objectContaining({ responseType: 'text' }),
      );
    });

    it('should populate booked ranges from the response', () => {
      httpGet.and.returnValue(of(iCal([{ start: iso(day(5)), end: iso(day(8)) }])));
      fixture.detectChanges();

      expect(component.bookedRanges().length).toBe(1);
      expect(component.loadFailed()).toBeFalse();
    });

    it('should keep rendering the calendar when the feed fails', () => {
      httpGet.and.returnValue(throwError(() => new Error('network down')));
      fixture.detectChanges();

      expect(component.loadFailed()).toBeTrue();
      expect(component.bookedRanges().length).toBe(0);
      expect(component.daysInMonth().length).toBeGreaterThan(0);
    });

    it('should report a failure when the feed returns a web page instead of iCal', () => {
      httpGet.and.returnValue(of('<!doctype html><html><body>Not a calendar</body></html>'));
      fixture.detectChanges();

      expect(component.loadFailed()).toBeTrue();
    });

    it('should leave every day selectable when the feed fails', () => {
      httpGet.and.returnValue(throwError(() => new Error('network down')));
      fixture.detectChanges();
      component.currentDate.set(new Date(YEAR, MONTH, 1));

      expect(component.daysInMonth().some((d) => d.isBooked)).toBeFalse();
    });
  });
});
