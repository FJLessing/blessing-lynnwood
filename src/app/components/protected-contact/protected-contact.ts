import { Component, ChangeDetectionStrategy, computed, input, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Click-to-reveal contact details, split into parts in the TS source so a
 * simple scraper reading the compiled bundle doesn't see a plain
 * `name@domain` or full phone number. Reused wherever the legal pages need to
 * publish a real point of contact (see contact-us.ts for the original
 * pattern this mirrors).
 */
@Component({
  selector: 'app-protected-contact',
  imports: [TranslateModule],
  templateUrl: './protected-contact.html',
  styleUrl: './protected-contact.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProtectedContact {
  name = input('Bets Lessing');
  emailParts = input<[string, string]>(['betsles', 'myblessing.co.za']);
  phoneParts = input<string[]>(['+27', '83', '881', '1734']);

  readonly revealedEmail = signal(false);
  readonly revealedPhone = signal(false);

  readonly email = computed(() => this.emailParts().join('@'));
  readonly phone = computed(() => this.phoneParts().join(' '));
  readonly mailtoHref = computed(() => 'mailto:' + this.email());
  readonly telHref = computed(() => 'tel:' + this.phoneParts().join(''));

  revealEmail(): void {
    this.revealedEmail.set(true);
  }

  revealPhone(): void {
    this.revealedPhone.set(true);
  }
}
