import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { monthKey, nightsBetween, toIsoDate } from '../../shared/date-utils';

interface BookingFormData {
  name: string;
  email: string;
  phone: string;
  message: string;
}

@Component({
  selector: 'app-booking-modal',
  imports: [FormsModule, RouterLink, TranslateModule],
  templateUrl: './booking-modal.html',
  styleUrl: './booking-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingModal {
  /** Selected on the calendar. Read-only here — the calendar is the date picker. */
  readonly checkIn = input<Date | null>(null);
  readonly checkOut = input<Date | null>(null);

  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private http = inject(HttpClient);
  private translate = inject(TranslateService);

  readonly formData = signal<BookingFormData>({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  /** Honeypot, hidden from people. The mail handler rejects anything that fills it in. */
  readonly referralCode = signal('');

  readonly acceptedTerms = signal(false);
  readonly isSubmitting = signal(false);
  readonly submitStatus = signal<'idle' | 'success' | 'error'>('idle');
  readonly errorMessage = signal('');

  readonly nights = computed(() => {
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();
    return checkIn && checkOut ? nightsBetween(checkIn, checkOut) : null;
  });

  constructor() {
    // showModal() gives focus trapping, Esc-to-close and an inert background for
    // free, so none of that is hand-rolled here.
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      dialog.showModal();
      this.formData.update((data) => ({ ...data, message: this.buildPrefilledMessage() }));
    });
  }

  /** Translation key for a date's month, so the template can render it localised. */
  monthKeyFor(date: Date): string {
    return 'booking.calendar.months.' + monthKey(date);
  }

  updateField(field: keyof BookingFormData, value: string) {
    this.formData.update((data) => ({ ...data, [field]: value }));
  }

  onSubmit() {
    if (this.isSubmitting()) {
      return;
    }

    const data = this.formData();

    if (!data.name.trim() || !data.email.trim() || !data.message.trim()) {
      this.errorMessage.set(this.translate.instant('booking.modal.errorRequired'));
      this.submitStatus.set('error');
      return;
    }

    if (!this.isValidEmail(data.email)) {
      this.errorMessage.set(this.translate.instant('booking.modal.errorEmail'));
      this.submitStatus.set('error');
      return;
    }

    const checkIn = this.checkIn();
    const checkOut = this.checkOut();

    this.isSubmitting.set(true);
    this.submitStatus.set('idle');

    this.http
      .post('/submission/index.php', {
        type: 'booking',
        checkIn: checkIn ? toIsoDate(checkIn) : '',
        checkOut: checkOut ? toIsoDate(checkOut) : '',
        ...data,
        referralCode: this.referralCode(),
      })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.submitStatus.set('success');
        },
        error: (error) => {
          this.isSubmitting.set(false);
          this.submitStatus.set('error');
          this.errorMessage.set(this.translate.instant('booking.modal.errorSend'));
          console.error('Booking request submission error:', error);
        },
      });
  }

  close() {
    this.dialog().nativeElement.close();
  }

  /** Fires for Esc and for close(), so both paths notify the parent once. */
  onDialogClose() {
    this.closed.emit();
  }

  /** A click landing on the dialog element itself is a click on the backdrop. */
  onBackdropClick(event: MouseEvent) {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  private buildPrefilledMessage(): string {
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();

    if (!checkIn || !checkOut) {
      return this.translate.instant('booking.modal.messagePrefillNoDates');
    }

    return this.translate.instant('booking.modal.messagePrefill', {
      checkIn: toIsoDate(checkIn),
      checkOut: toIsoDate(checkOut),
    });
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
