import { ComponentFixture, TestBed } from '@angular/core/testing';

import { YourStay } from './your-stay';
import { LanguageService } from '../../services/language';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('YourStay', () => {
  let component: YourStay;
  let fixture: ComponentFixture<YourStay>;
  let language: LanguageService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YourStay, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    language = TestBed.inject(LanguageService);
    fixture = TestBed.createComponent(YourStay);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not render a missing text key for title-only items', () => {
    const text = fixture.nativeElement.textContent;

    for (const item of ['smoking', 'parties', 'pets']) {
      expect(text).not.toContain(`yourStay.info.${item}.text`);
    }
  });

  describe('house rules download link', () => {
    function link(): HTMLAnchorElement {
      return fixture.nativeElement.querySelector('a[download]');
    }

    it('should point at the English PDF by default', () => {
      const expected = 'assets/docs/house-rules-en.pdf';

      expect(component.houseRulesUrl()).toBe(expected);
      expect(link().getAttribute('href')).toBe(expected);
    });

    it('should switch to the Afrikaans PDF when the language changes', () => {
      language.use('af');
      fixture.detectChanges();

      const expected = 'assets/docs/house-rules-af.pdf';

      expect(component.houseRulesUrl()).toBe(expected);
      expect(link().getAttribute('href')).toBe(expected);
    });

    it('should switch back to the English PDF when the language reverts', () => {
      language.use('af');
      fixture.detectChanges();
      language.use('en');
      fixture.detectChanges();

      const expected = 'assets/docs/house-rules-en.pdf';
      expect(link().getAttribute('href')).toBe(expected);
    });
  });
});
