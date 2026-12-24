import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProtectedContact } from './protected-contact';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('ProtectedContact', () => {
  let fixture: ComponentFixture<ProtectedContact>;

  function buttons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  function links(): HTMLAnchorElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('a'));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProtectedContact, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(ProtectedContact);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show the contact name', () => {
    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Bets Lessing');
  });

  it('should hide the email and phone behind reveal buttons by default', () => {
    // A scraper reading the rendered markup finds no @-address or digit string
    expect(buttons().length).toBe(2);
    expect(links().length).toBe(0);
  });

  it('should reveal the email as a mailto link on click', async () => {
    buttons()[0].click();
    await fixture.whenStable();

    const link = links()[0];
    expect(link.getAttribute('href')).toBe('mailto:betsles@myblessing.co.za');
    expect(link.textContent?.trim()).toBe('betsles@myblessing.co.za');
  });

  it('should reveal the phone as a tel link on click', async () => {
    buttons()[1].click();
    await fixture.whenStable();

    const link = links()[0];
    expect(link.getAttribute('href')).toBe('tel:+27838811734');
    expect(link.textContent?.trim()).toBe('+27 83 881 1734');
  });

  it('should not reveal the phone when only the email button is clicked', async () => {
    buttons()[0].click();
    await fixture.whenStable();

    expect(links().length).toBe(1);
    expect(buttons().length).toBe(1);
  });

  it('should allow overriding the default contact details', async () => {
    fixture.componentRef.setInput('name', 'Test Person');
    fixture.componentRef.setInput('emailParts', ['test', 'example.com']);
    fixture.componentRef.setInput('phoneParts', ['+1', '555', '0100']);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Test Person');

    buttons()[0].click();
    await fixture.whenStable();

    expect(links()[0].getAttribute('href')).toBe('mailto:test@example.com');
  });
});
