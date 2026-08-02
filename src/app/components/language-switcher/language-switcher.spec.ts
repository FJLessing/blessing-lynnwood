import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';

import { LanguageSwitcher } from './language-switcher';
import { LanguageService } from '../../services/language';
import { TranslateTesting } from '../../../testing/test-setup';

const COOKIE_NAME = 'blessing_lang';

describe('LanguageSwitcher', () => {
  let fixture: ComponentFixture<LanguageSwitcher>;
  let language: LanguageService;

  function buttons(host: ComponentFixture<unknown>): HTMLButtonElement[] {
    return Array.from(host.nativeElement.querySelectorAll('button'));
  }

  beforeEach(async () => {
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;

    await TestBed.configureTestingModule({
      imports: [LanguageSwitcher, TranslateTesting],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    language = TestBed.inject(LanguageService);
    await language.initialise().toPromise();

    fixture = TestBed.createComponent(LanguageSwitcher);
    await fixture.whenStable();
  });

  afterEach(() => {
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
  });

  it('should create the component', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should mark the active language as pressed', () => {
    const [english, afrikaans] = buttons(fixture);

    expect(english.getAttribute('aria-pressed')).toBe('true');
    expect(afrikaans.getAttribute('aria-pressed')).toBe('false');
  });

  it('should switch language on click', async () => {
    buttons(fixture)[1].click();
    await fixture.whenStable();

    expect(language.current()).toBe('af');

    const [english, afrikaans] = buttons(fixture);
    expect(afrikaans.getAttribute('aria-pressed')).toBe('true');
    expect(english.getAttribute('aria-pressed')).toBe('false');
  });

  it('should keep every instance in sync', async () => {
    // The header renders a desktop and a mobile switcher, the footer a third
    const second = TestBed.createComponent(LanguageSwitcher);
    await second.whenStable();

    buttons(fixture)[1].click();
    await fixture.whenStable();
    await second.whenStable();

    expect(buttons(second)[1].getAttribute('aria-pressed')).toBe('true');
    expect(buttons(second)[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('should reflect a language changed elsewhere', async () => {
    language.use('af');
    await fixture.whenStable();

    expect(buttons(fixture)[1].getAttribute('aria-pressed')).toBe('true');
  });
});
