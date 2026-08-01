import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  TranslateModule,
  TranslateLoader,
} from '@ngx-translate/core';
import { Observable, of } from 'rxjs';

import { Availability } from './availability';

class FakeTranslateLoader implements TranslateLoader {
  getTranslation(): Observable<Record<string, string>> {
    return of({});
  }
}

const iCalBooked = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Calendar//EN
BEGIN:VEVENT
DTSTART;VALUE=DATE:20260105
DTEND;VALUE=DATE:20260108
SUMMARY:Booked
END:VEVENT
END:VCALENDAR`;

const iCalMultipleEvents = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Calendar//EN
BEGIN:VEVENT
DTSTART;VALUE=DATE:20260105
DTEND;VALUE=DATE:20260108
SUMMARY:Booked
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20260115
DTEND;VALUE=DATE:20260117
SUMMARY:Booked
END:VEVENT
END:VCALENDAR`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeDay(
  date: any,
  isBooked: boolean,
  isPadding: boolean,
  dayNum: number,
): any {
  return { date, isBooked, isPadding, dayNum };
}

describe('Availability', () => {
  let component: Availability;
  let fixture: ComponentFixture<Availability>;
  let httpGet: jasmine.Spy;

  beforeEach(async () => {
    // Create a mock HttpClient that returns empty string by default
    const mockHttp = jasmine.createSpyObj<HttpClient>('HttpClient', ['get']);
    httpGet = mockHttp.get;
    httpGet.and.returnValue(of(''));

    await TestBed.configureTestingModule({
      imports: [
        Availability,
        TranslateModule.forRoot({
          loader: { provide: TranslateLoader, useClass: FakeTranslateLoader },
        }),
      ],
      providers: [
        provideZonelessChangeDetection(),
        { provide: HttpClient, useValue: mockHttp },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Availability);
    component = fixture.componentInstance;
  });

  describe('creation', () => {
    it('should create the component', () => {
      fixture.detectChanges();
      expect(component).toBeTruthy();
    });
  });

  // ── changeMonth ───────────────────────────────────────────────

  describe('changeMonth', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should navigate to the next month', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.changeMonth(1);
      const newDate = component.currentDate();
      expect(newDate.getFullYear()).toBe(2026);
      expect(newDate.getMonth()).toBe(1);
    });

    it('should navigate to the previous month', () => {
      component['currentDate'].set(new Date(2026, 1, 15));
      component.changeMonth(-1);
      const newDate = component.currentDate();
      expect(newDate.getFullYear()).toBe(2026);
      expect(newDate.getMonth()).toBe(0);
    });

    it('should wrap year boundary forward', () => {
      component['currentDate'].set(new Date(2026, 11, 15));
      component.changeMonth(1);
      expect(component.currentDate().getFullYear()).toBe(2027);
      expect(component.currentDate().getMonth()).toBe(0);
    });

    it('should wrap year boundary backward', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.changeMonth(-1);
      expect(component.currentDate().getFullYear()).toBe(2025);
      expect(component.currentDate().getMonth()).toBe(11);
    });

    it('should regenerate the calendar after month change', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.generateCalendar();
      expect(component.daysInMonth().length).toBe(35);

      component.changeMonth(1);
      expect(component.daysInMonth().length).toBe(28);
    });
  });

  // ── generateCalendar ──────────────────────────────────────────

  describe('generateCalendar', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should generate 35 cells for January 2026 (starts Thursday)', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.generateCalendar();
      const days = component.daysInMonth();

      expect(days.length).toBe(35);
      expect(days[0].isPadding).toBeTrue();
      expect(days[1].isPadding).toBeTrue();
      expect(days[2].isPadding).toBeTrue();
      expect(days[3].isPadding).toBeTrue();
      expect(days[4].isPadding).toBeFalse();
      expect(days[4].dayNum).toBe(1);
      expect(days[34].dayNum).toBe(31);
    });

    it('should generate 28 cells for February 2026 (starts Sunday)', () => {
      component['currentDate'].set(new Date(2026, 1, 15));
      component.generateCalendar();
      const days = component.daysInMonth();

      expect(days.length).toBe(28);
      expect(days[0].isPadding).toBeFalse();
      expect(days[0].dayNum).toBe(1);
      expect(days[27].dayNum).toBe(28);
    });

    it('should mark booked days correctly', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.bookedRanges.set([
        { start: new Date(2026, 0, 5), end: new Date(2026, 0, 8) },
      ]);
      component.generateCalendar();

      const days = component.daysInMonth();
      const day5 = days.find((d) => d.dayNum === 5);
      const day7 = days.find((d) => d.dayNum === 7);
      const day8 = days.find((d) => d.dayNum === 8);
      const day4 = days.find((d) => d.dayNum === 4);

      expect(day5?.isBooked).toBeTrue();
      expect(day7?.isBooked).toBeTrue();
      expect(day8?.isBooked).toBeFalse();
      expect(day4?.isBooked).toBeFalse();
    });
  });

  // ── checkIfBooked ─────────────────────────────────────────────

  describe('checkIfBooked', () => {
    beforeEach(() => {
      component.bookedRanges.set([
        { start: new Date(2026, 0, 5), end: new Date(2026, 0, 10) },
      ]);
    });

    it('should return true for a date equal to the range start', () => {
      expect(component.checkIfBooked(new Date(2026, 0, 5))).toBeTrue();
    });

    it('should return true for a date inside the range', () => {
      expect(component.checkIfBooked(new Date(2026, 0, 7))).toBeTrue();
    });

    it('should return false for the end date (exclusive)', () => {
      expect(component.checkIfBooked(new Date(2026, 0, 10))).toBeFalse();
    });

    it('should return false for a date before the range', () => {
      expect(component.checkIfBooked(new Date(2026, 0, 4))).toBeFalse();
    });

    it('should return false for a date after the range', () => {
      expect(component.checkIfBooked(new Date(2026, 0, 11))).toBeFalse();
    });

    it('should return false when no booked ranges exist', () => {
      component.bookedRanges.set([]);
      expect(component.checkIfBooked(new Date(2026, 0, 7))).toBeFalse();
    });

    it('should handle multiple booked ranges', () => {
      component.bookedRanges.set([
        { start: new Date(2026, 0, 5), end: new Date(2026, 0, 8) },
        { start: new Date(2026, 0, 15), end: new Date(2026, 0, 20) },
      ]);
      expect(component.checkIfBooked(new Date(2026, 0, 7))).toBeTrue();
      expect(component.checkIfBooked(new Date(2026, 0, 16))).toBeTrue();
      expect(component.checkIfBooked(new Date(2026, 0, 10))).toBeFalse();
    });
  });

  // ── onDayClick ────────────────────────────────────────────────

  describe('onDayClick', () => {
    const jan10 = makeDay(new Date(2026, 0, 10), false, false, 10);
    const jan15 = makeDay(new Date(2026, 0, 15), false, false, 15);
    const jan20 = makeDay(new Date(2026, 0, 20), false, false, 20);
    const paddingDay = makeDay(null, false, true, 0);
    const bookedDay = makeDay(new Date(2026, 0, 5), true, false, 5);

    it('should set checkIn on first click', () => {
      component.onDayClick(jan10);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toBeNull();
    });

    it('should set checkOut when clicking a later available day', () => {
      component.onDayClick(jan10);
      component.onDayClick(jan15);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toEqual(new Date(2026, 0, 15));
    });

    it('should reset when clicking a third day after both are set', () => {
      component.onDayClick(jan10);
      component.onDayClick(jan15);
      component.onDayClick(jan20);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 20));
      expect(component.checkOut()).toBeNull();
    });

    it('should not select padding days', () => {
      component.onDayClick(jan10);
      component.onDayClick(paddingDay);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toBeNull();
    });

    it('should not select booked days', () => {
      component.onDayClick(bookedDay);
      expect(component.checkIn()).toBeNull();
      expect(component.checkOut()).toBeNull();
    });

    it('should reset to earlier day when clicking before current checkIn', () => {
      component.onDayClick(jan15);
      component.onDayClick(jan10);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toBeNull();
    });

    it('should reset to same day when clicking the current checkIn again', () => {
      component.onDayClick(jan10);
      component.onDayClick(jan10);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toBeNull();
    });

    it('should not set checkOut when a booked day exists in the range', () => {
      component['currentDate'].set(new Date(2026, 0, 15));
      component.bookedRanges.set([
        { start: new Date(2026, 0, 12), end: new Date(2026, 0, 14) },
      ]);
      component.generateCalendar();

      component.onDayClick(jan10);
      component.onDayClick(jan20);
      expect(component.checkIn()).toEqual(new Date(2026, 0, 10));
      expect(component.checkOut()).toBeNull();
    });
  });

  // ── Selection visuals ─────────────────────────────────────────

  describe('selection state', () => {
    const jan10 = makeDay(new Date(2026, 0, 10), false, false, 10);
    const jan15 = makeDay(new Date(2026, 0, 15), false, false, 15);
    const jan20 = makeDay(new Date(2026, 0, 20), false, false, 20);
    const jan11 = makeDay(new Date(2026, 0, 11), false, false, 11);

    it('should return false for all when nothing selected', () => {
      expect(component.isSelectedStart(jan10)).toBeFalse();
      expect(component.isSelectedEnd(jan10)).toBeFalse();
      expect(component.isInRange(jan10)).toBeFalse();
    });

    it('should identify the selected checkIn day', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      expect(component.isSelectedStart(jan10)).toBeTrue();
      expect(component.isSelectedStart(jan15)).toBeFalse();
    });

    it('should identify the selected checkOut day', () => {
      component.checkOut.set(new Date(2026, 0, 15));
      expect(component.isSelectedEnd(jan15)).toBeTrue();
      expect(component.isSelectedEnd(jan10)).toBeFalse();
    });

    it('should highlight days between checkIn and checkOut', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      component.checkOut.set(new Date(2026, 0, 15));

      expect(component.isInRange(jan11)).toBeTrue();
      expect(component.isInRange(jan10)).toBeFalse();
      expect(component.isInRange(jan15)).toBeFalse();
      expect(component.isInRange(jan20)).toBeFalse();
    });

    it('should not highlight range when only checkIn is set', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      expect(component.isInRange(jan15)).toBeFalse();
    });

    it('isSelectedStart and isSelectedEnd can be true for the same day', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      component.checkOut.set(new Date(2026, 0, 10));
      expect(component.isSelectedStart(jan10)).toBeTrue();
      expect(component.isSelectedEnd(jan10)).toBeTrue();
    });
  });

  // ── bookingUrl ────────────────────────────────────────────────

  describe('bookingUrl', () => {
    const baseUrl =
      'https://www.booking.com/hotel/za/myblessing-apartment-guest-rooms.en-gb.html';

    it('should return the base URL when no dates are selected', () => {
      expect(component.bookingUrl()).toBe(baseUrl);
    });

    it('should include only checkin when checkout is null', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      expect(component.bookingUrl()).toBe(`${baseUrl}?checkin=2026-01-10`);
    });

    it('should include both checkin and checkout when both are set', () => {
      component.checkIn.set(new Date(2026, 0, 10));
      component.checkOut.set(new Date(2026, 0, 15));
      expect(component.bookingUrl()).toBe(
        `${baseUrl}?checkin=2026-01-10;checkout=2026-01-15`,
      );
    });

    it('should zero-pad single digit months and days', () => {
      component.checkIn.set(new Date(2026, 2, 5));
      component.checkOut.set(new Date(2026, 10, 9));
      expect(component.bookingUrl()).toBe(
        `${baseUrl}?checkin=2026-03-05;checkout=2026-11-09`,
      );
    });
  });

  // ── parseICal ─────────────────────────────────────────────────

  describe('parseICal', () => {
    it('should parse a single booked event', () => {
      component['parseICal'](iCalBooked);
      const ranges = component.bookedRanges();
      expect(ranges.length).toBe(1);
      expect(ranges[0].start.getDate()).toBe(5);
      expect(ranges[0].end.getDate()).toBe(8);
    });

    it('should parse multiple booked events', () => {
      component['parseICal'](iCalMultipleEvents);
      const ranges = component.bookedRanges();
      expect(ranges.length).toBe(2);
    });

    it('should return empty array for empty string', () => {
      component['parseICal']('');
      expect(component.bookedRanges().length).toBe(0);
    });

    it('should return empty array for whitespace-only string', () => {
      component['parseICal']('   ');
      expect(component.bookedRanges().length).toBe(0);
    });

    it('should return empty array for malformed data', () => {
      component['parseICal']('this is not valid iCal data at all');
      expect(component.bookedRanges().length).toBe(0);
    });
  });

  // ── fetchAvailability (HTTP) ──────────────────────────────────

  describe('fetchAvailability', () => {
    it('should call HttpClient.get with the iCal URL', () => {
      fixture.detectChanges();
      expect(httpGet).toHaveBeenCalledWith(
        'https://blessing.fjlessing.co.za/ical/',
        jasmine.objectContaining({ responseType: 'text' }),
      );
    });

    it('should populate booked ranges after fetch returns data', () => {
      httpGet.and.returnValue(of(iCalBooked));
      fixture.detectChanges();
      expect(component.bookedRanges().length).toBe(1);
    });

    it('should handle empty response', () => {
      httpGet.and.returnValue(of(''));
      fixture.detectChanges();
      expect(component.bookedRanges().length).toBe(0);
    });

    it('should generate calendar days after fetch', () => {
      httpGet.and.returnValue(of(iCalBooked));
      fixture.detectChanges();
      expect(component.daysInMonth().length).toBeGreaterThan(0);
    });
  });
});
