import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Language, LanguageService } from '../../services/language';

@Component({
  selector: 'app-language-switcher',
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitcher {
  private language = inject(LanguageService);

  /** Shared signal, so every switcher instance on the page stays in sync. */
  readonly currentLanguage = this.language.current;

  switchLanguage(language: Language) {
    this.language.use(language);
  }
}
