import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable, catchError, of } from 'rxjs';

export type Language = 'en' | 'af';

const SUPPORTED: Language[] = ['en', 'af'];
const FALLBACK: Language = 'en';

/**
 * Declared as an essential cookie on the Cookies Settings page ("Language
 * preferences"), so it needs no consent gate.
 */
const COOKIE_NAME = 'blessing_lang';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Single source of truth for the active language. Owns persistence and the
 * document's `lang` attribute so no component can drift out of sync.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);

  private readonly _current = signal<Language>(FALLBACK);
  readonly current = this._current.asReadonly();
  readonly supported = SUPPORTED;

  /**
   * Restore the stored preference and load its translations. The observable is
   * returned so the app initializer can wait on it — without that, the first
   * paint would show raw translation keys.
   */
  initialise(): Observable<unknown> {
    this.translate.addLangs(SUPPORTED);
    this.translate.setFallbackLang(FALLBACK);

    // A missing or malformed translation file must not stop the app booting —
    // rejecting here would leave the visitor with a blank page
    return this.apply(this.stored() ?? FALLBACK).pipe(
      catchError((error) => {
        console.error('Failed to load translations:', error);
        return of(null);
      }),
    );
  }

  use(language: Language): void {
    if (language === this._current()) {
      return;
    }
    this.apply(language).subscribe({
      error: (error) => console.error('Failed to load translations:', error),
    });
  }

  private apply(language: Language): Observable<unknown> {
    this._current.set(language);
    this.document.documentElement.lang = language;
    this.persist(language);
    return this.translate.use(language);
  }

  /** The stored preference, or null when absent, unreadable or unrecognised. */
  private stored(): Language | null {
    const cookies = this.document.cookie ? this.document.cookie.split('; ') : [];

    for (const entry of cookies) {
      const separator = entry.indexOf('=');
      if (separator < 0) {
        continue;
      }

      if (entry.slice(0, separator) !== COOKIE_NAME) {
        continue;
      }

      const value = decodeURIComponent(entry.slice(separator + 1));
      return this.isSupported(value) ? value : null;
    }

    return null;
  }

  private persist(language: Language): void {
    // Secure is omitted over plain HTTP, otherwise the cookie is dropped in dev
    const secure = this.document.location.protocol === 'https:' ? '; Secure' : '';
    this.document.cookie = `${COOKIE_NAME}=${language}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  }

  private isSupported(value: string): value is Language {
    return (SUPPORTED as string[]).includes(value);
  }
}
