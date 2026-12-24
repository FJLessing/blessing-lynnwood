import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { ProtectedContact } from '../../components/protected-contact/protected-contact';
import { LanguageService } from '../../services/language';
import { POLICY_SECTIONS } from './policy-sections';

@Component({
  selector: 'app-policies-and-rules',
  imports: [TranslateModule, ProtectedContact],
  templateUrl: './policies-and-rules.html',
  styleUrl: './policies-and-rules.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PoliciesAndRules {
  private languageService = inject(LanguageService);

  readonly sections = computed(() => POLICY_SECTIONS[this.languageService.current()]);
}
