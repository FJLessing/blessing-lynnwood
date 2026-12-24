import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import ICAL from 'ical.js';
import { BookingModal } from '../booking-modal/booking-modal';
import { isSameDate, monthKey, startOfDay } from '../../shared/date-utils';

interface DayObj {
  date: Date | null;
  isBooked: boolean;
  isPadding: boolean;
  isPast: boolean;
  dayNum: number;
}

interface BookedRange {
  start: Date;
  end: Date;
}

@Component({
  selector: 'app-availability',
  imports: [TranslateModule, BookingModal],
  templateUrl: './availability.html',
  styleUrl: './availability.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Availability implements OnInit {
  /** Local midnight today. Anything before this is not selectable. */
  private readonly today = startOfDay(new Date());

  /** The month currently on screen. */
  readonly currentDate = signal(startOfDay(new Date()));
  readonly bookedRanges = signal<BookedRange[]>([]);
  readonly loadFailed = signal(false);

  readonly weekdays = [
    'booking.calendar.days.sun',
    'booking.calendar.days.mon',
    'booking.calendar.days.tue',
    'booking.calendar.days.wed',
    'booking.calendar.days.thu',
    'booking.calendar.days.fri',
    'booking.calendar.days.sat',
  ];

  readonly checkIn = signal<Date | null>(null);
  readonly checkOut = signal<Date | null>(null);
  readonly modalOpen = signal(false);

  readonly monthKey = computed(() => monthKey(this.currentDate()));
  readonly year = computed(() => this.currentDate().getFullYear());

  /** The calendar never pages back past the current month. */
  readonly canGoBack = computed(() => {
    const current = this.currentDate();
    return (
      current.getFullYear() > this.today.getFullYear() ||
      (current.getFullYear() === this.today.getFullYear() &&
        current.getMonth() > this.today.getMonth())
    );
  });

  /**
   * Derived, not imperatively rebuilt — the grid renders on first paint with an
   * empty booked set and refreshes itself once the feed lands (or never, if the
   * feed fails).
   */
  readonly daysInMonth = computed<DayObj[]>(() => {
    const current = this.currentDate();
    const ranges = this.bookedRanges();
    const year = current.getFullYear();
    const month = current.getMonth();
    const days: DayObj[] = [];

    // Padding for the days before the 1st. getDay() returns 0 for Sunday, so a
    // month starting on Tuesday (2) needs 2 empty slots.
    const startDayOfWeek = new Date(year, month, 1).getDay();
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push({ date: null, isBooked: false, isPadding: true, isPast: false, dayNum: 0 });
    }

    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    for (let dayNum = 1; dayNum <= lastDayOfMonth; dayNum++) {
      const date = new Date(year, month, dayNum);
      days.push({
        date,
        dayNum,
        isBooked: this.isBooked(date, ranges),
        isPadding: false,
        isPast: date < this.today,
      });
    }

    return days;
  });

  private iCalUrl = '/ical/';
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);
  private translate = inject(TranslateService);

  /** Re-evaluates the month name once the active language changes. */
  private readonly langChange = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly monthName = computed(() => {
    this.langChange();
    return this.translate.instant('booking.calendar.months.' + monthKey(this.currentDate()));
  });

  ngOnInit() {
    this.fetchAvailability();
  }

  fetchAvailability() {
    this.http
      .get(this.iCalUrl, { responseType: 'text' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.loadFailed.set(false);
          this.parseICal(data);
        },
        error: () => {
          this.bookedRanges.set([]);
          this.loadFailed.set(true);
        },
      });
  }

  parseICal(icalData: string) {
    if (!icalData?.trim()) {
      this.bookedRanges.set([]);
      return;
    }

    try {
      const jcalData = ICAL.parse(icalData);
      const comp = new ICAL.Component(jcalData);
      const events = comp.getAllSubcomponents('vevent') as ICAL.Component[];

      const ranges = events
        .map((event: ICAL.Component) => {
          const vevent = new ICAL.Event(event);
          const start = vevent.startDate?.toJSDate();
          const end = (vevent.endDate ?? vevent.startDate)?.toJSDate();

          if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
            return null;
          }

          return { start: startOfDay(start), end: startOfDay(end) };
        })
        .filter((range): range is BookedRange => Boolean(range));

      this.bookedRanges.set(ranges);
    } catch {
      this.bookedRanges.set([]);
      this.loadFailed.set(true);
    }
  }

  changeMonth(delta: number) {
    if (delta < 0 && !this.canGoBack()) {
      return;
    }

    const current = this.currentDate();
    this.currentDate.set(new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  onDayClick(day: DayObj) {
    if (day.isPadding || day.isBooked || day.isPast || !day.date) {
      return;
    }

    const checkIn = this.checkIn();
    const checkOut = this.checkOut();

    // No selection yet, or a complete range — start over from this day
    if (!checkIn || checkOut) {
      this.checkIn.set(day.date);
      this.checkOut.set(null);
      return;
    }

    if (day.date <= checkIn) {
      this.checkIn.set(day.date);
      this.checkOut.set(null);
      return;
    }

    if (this.hasBookedInRange(checkIn, day.date)) {
      return;
    }

    this.checkOut.set(day.date);
  }

  isSelectedStart(day: DayObj): boolean {
    const checkIn = this.checkIn();
    return Boolean(checkIn && day.date && isSameDate(day.date, checkIn));
  }

  isSelectedEnd(day: DayObj): boolean {
    const checkOut = this.checkOut();
    return Boolean(checkOut && day.date && isSameDate(day.date, checkOut));
  }

  isInRange(day: DayObj): boolean {
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();

    if (!checkIn || !checkOut || !day.date) {
      return false;
    }

    return day.date > checkIn && day.date < checkOut;
  }

  isSelected(day: DayObj): boolean {
    return this.isSelectedStart(day) || this.isSelectedEnd(day) || this.isInRange(day);
  }

  /**
   * One class string per state. Kept out of the template so the background
   * colours can't fight each other over stylesheet order.
   */
  dayClass(day: DayObj): string {
    const base =
      'flex aspect-square w-full items-center justify-center rounded text-button font-light';

    if (day.isPadding) {
      return `${base} bg-white text-transparent`;
    }

    if (day.isPast) {
      return `${base} bg-sage-40 text-white opacity-50 cursor-not-allowed`;
    }

    if (day.isBooked) {
      return `${base} bg-primary-50 text-white cursor-not-allowed`;
    }

    if (this.isSelected(day)) {
      return `${base} bg-tan-60 text-white cursor-pointer transition-colors`;
    }

    return `${base} bg-sage-50 text-white cursor-pointer transition-colors hover:bg-sage-40`;
  }

  /** Human-readable date for the day cell's accessible name. */
  dayLabel(day: DayObj): string {
    return `${day.dayNum} ${this.monthName()} ${this.year()}`;
  }

  ariaKey(day: DayObj): string {
    if (day.isPast) {
      return 'booking.calendar.aria.dayPast';
    }
    return day.isBooked ? 'booking.calendar.aria.dayBooked' : 'booking.calendar.aria.dayAvailable';
  }

  openBookingModal() {
    this.modalOpen.set(true);
  }

  closeBookingModal() {
    this.modalOpen.set(false);
  }

  /**
   * Half-open range: the checkout day of an existing booking is available for a
   * new check-in.
   */
  private isBooked(dateToCheck: Date, ranges: BookedRange[]): boolean {
    return ranges.some((range) => dateToCheck >= range.start && dateToCheck < range.end);
  }

  /** Overlap test against the feed itself, so it holds across month boundaries. */
  private hasBookedInRange(start: Date, end: Date): boolean {
    return this.bookedRanges().some((range) => start < range.end && end > range.start);
  }
}
