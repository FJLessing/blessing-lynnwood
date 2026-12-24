import { Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LastWordFancyPipe } from '../../pipes/last-word-fancy-pipe';
import { environment } from '../../../environments/environment';
import { Language, LanguageService } from '../../services/language';

/** House Rules PDF, one per supported language, both living in public/assets/docs. */
const HOUSE_RULES_FILES: Record<Language, string> = {
  en: 'house-rules-en.pdf',
  af: 'house-rules-af.pdf',
};

interface StayInfoItem {
  icon: string;
  translationKey?: string;
  sameLine?: boolean;
  titleOnly?: boolean;
  pairedTranslationKeys?: [string, string];
}

@Component({
  selector: 'app-your-stay',
  imports: [TranslateModule, RouterLink, LastWordFancyPipe],
  templateUrl: './your-stay.html',
  styleUrl: './your-stay.css',
})
export class YourStay {
  private sanitizer = inject(DomSanitizer);
  private languageService = inject(LanguageService);

  readonly houseRulesUrl = computed(
    () => 'assets/docs/' + HOUSE_RULES_FILES[this.languageService.current()],
  );

  infoItems: StayInfoItem[] = [
    { icon: 'time', translationKey: 'yourStay.info.checkIn', sameLine: true },
    { icon: 'time-five', translationKey: 'yourStay.info.checkOut', sameLine: true },
    { icon: 'alert-circle', translationKey: 'yourStay.info.cancellation' },
    {
      icon: 'users',
      pairedTranslationKeys: ['yourStay.info.childPolicies', 'yourStay.info.cotPolicies'],
    },
    { icon: 'user', translationKey: 'yourStay.info.ageRestriction' },
    { icon: 'smoking-no', translationKey: 'yourStay.info.smoking', titleOnly: true },
    { icon: 'cake', translationKey: 'yourStay.info.parties', titleOnly: true },
    { icon: 'history', translationKey: 'yourStay.info.quietHours' },
    { icon: 'pet-paw', translationKey: 'yourStay.info.pets', titleOnly: true },
  ];

  googleMapsUrl: SafeResourceUrl | null = environment.googleMapsApiKey
    ? this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://www.google.com/maps/embed/v1/place?key=${environment.googleMapsApiKey}&q=358+Elizabeth+Grove+South,+Pretoria,+South+Africa,+0081`,
      )
    : null;
}
