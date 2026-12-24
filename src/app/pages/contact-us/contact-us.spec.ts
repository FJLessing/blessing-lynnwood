import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { ContactUs } from './contact-us';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('ContactUs', () => {
  let component: ContactUs;
  let fixture: ComponentFixture<ContactUs>;
  let http: HttpTestingController;

  const query = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;

  function fillValidForm() {
    component.updateField('name', 'Jane Guest');
    component.updateField('email', 'jane@example.com');
    component.updateField('message', 'Is there parking?');
    component.acceptedTerms.set(true);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactUs, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactUs);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should enable the submit button when the terms are ticked last', async () => {
    const button = query<HTMLButtonElement>('button[type="submit"]');
    expect(button.disabled).toBeTrue();

    // No manual detectChanges: the click alone has to schedule the update
    query<HTMLInputElement>('#acceptTerms').click();
    await fixture.whenStable();

    expect(button.disabled).toBeFalse();
  });

  it('should not submit without accepted terms', () => {
    fillValidForm();
    component.acceptedTerms.set(false);
    component.onSubmit();

    http.expectNone('/submission/index.php');
    expect(component.isSubmitting()).toBeFalse();
  });

  it('should show translated validation errors', () => {
    fillValidForm();
    component.updateField('name', ' ');
    component.onSubmit();
    expect(component.errorMessage()).toBe('contactPage.errorRequired');

    fillValidForm();
    component.updateField('email', 'not-an-email');
    component.onSubmit();
    expect(component.errorMessage()).toBe('contactPage.errorEmail');
  });

  it('should send once, then reset the form and the terms', async () => {
    fillValidForm();
    component.onSubmit();
    component.onSubmit();

    const request = http.expectOne('/submission/index.php');
    expect(request.request.body).toEqual({
      name: 'Jane Guest',
      email: 'jane@example.com',
      phone: '',
      message: 'Is there parking?',
      referralCode: '',
    });
    request.flush({ success: true });
    await fixture.whenStable();

    expect(component.submitStatus()).toBe('success');
    expect(component.formData().name).toBe('');
    expect(query<HTMLInputElement>('#acceptTerms').checked).toBeFalse();
  });

  it('should keep the input when sending fails', () => {
    fillValidForm();
    component.onSubmit();
    http
      .expectOne('/submission/index.php')
      .flush({ error: 'boom' }, { status: 500, statusText: 'Server Error' });

    expect(component.errorMessage()).toBe('contactPage.errorSend');
    expect(component.formData().name).toBe('Jane Guest');
  });

  it('should fall back to execCommand when the clipboard API rejects', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new Error('denied'));
    const execCommand = spyOn(document, 'execCommand').and.returnValue(true);

    await component.copyToClipboard('text', 'email');

    expect(execCommand).toHaveBeenCalledOnceWith('copy');
    expect(component.copyTarget()).toBe('email');
  });
});
