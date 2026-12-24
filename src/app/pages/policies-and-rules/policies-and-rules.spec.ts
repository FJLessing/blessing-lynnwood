import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoliciesAndRules } from './policies-and-rules';
import { POLICY_SECTIONS } from './policy-sections';
import { Language, LanguageService } from '../../services/language';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('PoliciesAndRules', () => {
  let fixture: ComponentFixture<PoliciesAndRules>;
  let language: LanguageService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoliciesAndRules, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    language = TestBed.inject(LanguageService);
    fixture = TestBed.createComponent(PoliciesAndRules);
    fixture.detectChanges();
  });

  afterEach(() => language.use('en'));

  it('should carry the same rules per section in both languages', () => {
    const counts = (key: Language) => POLICY_SECTIONS[key].map((s) => s.rules.length);

    expect(counts('af')).toEqual(counts('en'));
  });

  it('should render all 20 rules', () => {
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(20);
  });

  it('should switch the rules with the site language', () => {
    expect(fixture.nativeElement.textContent).toContain('Pets are not allowed.');

    language.use('af');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Troeteldiere word nie toegelaat nie.');
    expect(fixture.nativeElement.textContent).not.toContain('Pets are not allowed.');
  });
});
