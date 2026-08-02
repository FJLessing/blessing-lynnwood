import { EnvironmentProviders, Provider, provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';

/**
 * Synchronous, empty translation source. The translate pipe falls back to
 * emitting the key itself, which keeps render tests from depending on the
 * contents of the real i18n files.
 */
export class FakeTranslateLoader implements TranslateLoader {
  getTranslation(): Observable<Record<string, string>> {
    return of({});
  }
}

export const TranslateTesting = TranslateModule.forRoot({
  loader: { provide: TranslateLoader, useClass: FakeTranslateLoader },
});

/**
 * The providers every component spec needs.
 *
 * - Zoneless change detection, because the app runs zoneless and zone.js is not
 *   in the test polyfills — without this, TestBed throws NG0908
 * - A stub router for RouterLink / RouterOutlet / ActivatedRoute
 * - An intercepting HTTP backend, so nothing reaches the network from Karma
 */
export function commonTestProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideZonelessChangeDetection(),
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting(),
  ];
}
