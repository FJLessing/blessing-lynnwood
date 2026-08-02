import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Header } from './header';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('mobile menu button', () => {
    function toggle(): HTMLButtonElement {
      return fixture.nativeElement.querySelector('button[aria-expanded]');
    }

    it('should describe the action it will perform', async () => {
      // The fake loader returns no translations, so the pipe emits the key —
      // which is what distinguishes a translated label from a hardcoded one
      expect(toggle().getAttribute('aria-label')).toBe('nav.aria.openMenu');
      expect(toggle().getAttribute('aria-expanded')).toBe('false');

      toggle().click();
      await fixture.whenStable();

      expect(toggle().getAttribute('aria-label')).toBe('nav.aria.closeMenu');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });
  });
});
