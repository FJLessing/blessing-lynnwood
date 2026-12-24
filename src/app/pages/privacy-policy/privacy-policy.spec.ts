import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrivacyPolicy } from './privacy-policy';
import { LanguageService } from '../../services/language';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('PrivacyPolicy', () => {
  let fixture: ComponentFixture<PrivacyPolicy>;
  let language: LanguageService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrivacyPolicy, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    language = TestBed.inject(LanguageService);
    fixture = TestBed.createComponent(PrivacyPolicy);
    fixture.detectChanges();
  });

  afterEach(() => language.use('en'));

  function notice(): HTMLElement | null {
    return fixture.nativeElement.querySelector('[data-testid="language-notice"]');
  }

  it('should render all eight sections and five data tables', () => {
    expect(fixture.nativeElement.querySelectorAll('article > section').length).toBe(8);
    expect(fixture.nativeElement.querySelectorAll('app-legal-table').length).toBe(5);
  });

  it('should link to the PAIA manual', () => {
    const links = fixture.nativeElement.querySelectorAll('a[href="assets/docs/paia-manual.pdf"]');
    expect(links.length).toBe(2);
  });

  it('should show the English-only notice in Afrikaans but not in English', () => {
    expect(notice()).toBeNull();

    language.use('af');
    fixture.detectChanges();

    expect(notice()).not.toBeNull();
  });

  it('should mark the policy text as English regardless of page language', () => {
    language.use('af');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('article').getAttribute('lang')).toBe('en');
  });
});
