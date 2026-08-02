import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { BookingModal } from './booking-modal';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

const CHECK_IN = new Date(2030, 2, 5);
const CHECK_OUT = new Date(2030, 2, 9);

describe('BookingModal', () => {
  let component: BookingModal;
  let fixture: ComponentFixture<BookingModal>;
  let http: HttpTestingController;

  function fillValidForm() {
    component.updateField('name', 'Jane Guest');
    component.updateField('email', 'jane@example.com');
    component.updateField('phone', '+27 12 345 6789');
    component.updateField('message', 'Looking forward to it.');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingModal, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingModal);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);

    fixture.componentRef.setInput('checkIn', CHECK_IN);
    fixture.componentRef.setInput('checkOut', CHECK_OUT);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should compute the number of nights from the selected range', () => {
    expect(component.nights()).toBe(4);
  });

  it('should report no nights when the range is incomplete', () => {
    fixture.componentRef.setInput('checkOut', null);
    expect(component.nights()).toBeNull();
  });

  it('should prefill the message once rendered', () => {
    expect(component.formData().message.length).toBeGreaterThan(0);
  });

  it('should map a date to its month translation key', () => {
    expect(component.monthKeyFor(new Date(2030, 0, 1))).toBe('booking.calendar.months.1');
    expect(component.monthKeyFor(new Date(2030, 11, 1))).toBe('booking.calendar.months.12');
  });

  describe('validation', () => {
    it('should reject a submission with missing required fields', () => {
      component.updateField('name', '');
      component.updateField('email', 'jane@example.com');
      component.updateField('message', 'Hello');

      component.onSubmit();

      expect(component.submitStatus()).toBe('error');
      expect(component.isSubmitting()).toBeFalse();
      http.expectNone('/submission/index.php');
    });

    it('should reject whitespace-only required fields', () => {
      component.updateField('name', '   ');
      component.updateField('email', 'jane@example.com');
      component.updateField('message', '   ');

      component.onSubmit();

      expect(component.submitStatus()).toBe('error');
      http.expectNone('/submission/index.php');
    });

    it('should reject a malformed email address', () => {
      fillValidForm();
      component.updateField('email', 'not-an-email');

      component.onSubmit();

      expect(component.submitStatus()).toBe('error');
      http.expectNone('/submission/index.php');
    });
  });

  describe('submission', () => {
    it('should post the booking payload with ISO dates', () => {
      fillValidForm();
      component.onSubmit();

      const request = http.expectOne('/submission/index.php');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(
        jasmine.objectContaining({
          type: 'booking',
          checkIn: '2030-03-05',
          checkOut: '2030-03-09',
          name: 'Jane Guest',
          email: 'jane@example.com',
          phone: '+27 12 345 6789',
          message: 'Looking forward to it.',
        }),
      );

      request.flush({ success: true });
    });

    it('should send empty date strings when no dates were selected', () => {
      fixture.componentRef.setInput('checkIn', null);
      fixture.componentRef.setInput('checkOut', null);
      fillValidForm();

      component.onSubmit();

      const request = http.expectOne('/submission/index.php');
      expect(request.request.body).toEqual(jasmine.objectContaining({ checkIn: '', checkOut: '' }));

      request.flush({ success: true });
    });

    it('should report success and stop the spinner', () => {
      fillValidForm();
      component.onSubmit();

      expect(component.isSubmitting()).toBeTrue();

      http.expectOne('/submission/index.php').flush({ success: true });

      expect(component.isSubmitting()).toBeFalse();
      expect(component.submitStatus()).toBe('success');
    });

    it('should report an error when the handler fails', () => {
      fillValidForm();
      component.onSubmit();

      http
        .expectOne('/submission/index.php')
        .flush({ error: 'Failed to send email' }, { status: 500, statusText: 'Server Error' });

      expect(component.isSubmitting()).toBeFalse();
      expect(component.submitStatus()).toBe('error');
      expect(component.errorMessage().length).toBeGreaterThan(0);
    });

    it('should keep the guest input after a failed submission', () => {
      fillValidForm();
      component.onSubmit();

      http
        .expectOne('/submission/index.php')
        .flush({ error: 'boom' }, { status: 500, statusText: 'Server Error' });

      expect(component.formData().name).toBe('Jane Guest');
      expect(component.formData().message).toBe('Looking forward to it.');
    });
  });

  describe('closing', () => {
    it('should open as a modal dialog', () => {
      const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
      expect(dialog.open).toBeTrue();
    });

    it('should be centred in the viewport', () => {
      // Tailwind's preflight zeroes the margin the UA stylesheet uses to centre a
      // modal dialog, so assert the geometry rather than trusting the default
      const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
      const rect = dialog.getBoundingClientRect();
      // clientWidth/Height, not innerWidth/Height — the containing block for a
      // fixed-position box excludes any scrollbars
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;

      expect(rect.height).toBeGreaterThan(0);
      expect(rect.left + rect.width / 2).toBeCloseTo(viewportWidth / 2, 0);
      expect(rect.top + rect.height / 2).toBeCloseTo(viewportHeight / 2, 0);
      // It should hug its content, not stretch to the full viewport height
      expect(rect.height).toBeLessThan(viewportHeight);
    });

    it('should emit closed when the dialog closes', async () => {
      // The dialog's close event is queued as a task rather than dispatched
      // synchronously, so await the emission instead of a fixed timer
      const closed = new Promise<void>((resolve) => component.closed.subscribe(() => resolve()));

      component.close();
      await closed;

      const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
      expect(dialog.open).toBeFalse();
    });

    it('should emit closed when dismissed with Escape', async () => {
      const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
      const closed = new Promise<void>((resolve) => component.closed.subscribe(() => resolve()));

      // Escape triggers cancel, whose default action closes the dialog
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      dialog.close();
      await closed;

      expect(dialog.open).toBeFalse();
    });
  });
});
