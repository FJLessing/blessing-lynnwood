import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TranslateModule, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { Observable, of, throwError } from 'rxjs';

import { LanguageService } from './language';

class FakeTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<Record<string, string>> {
    return of({ greeting: lang === 'af' ? 'Hallo' : 'Hello' });
  }
}

class FailingTranslateLoader implements TranslateLoader {
  getTranslation(): Observable<Record<string, string>> {
    return throwError(() => new Error('404'));
  }
}

const COOKIE_NAME = 'blessing_lang';

function clearLanguageCookie() {
  document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`;
}

function readLanguageCookie(): string | null {
  const match = document.cookie.split('; ').find((entry) => entry.startsWith(`${COOKIE_NAME}=`));
  return match ? match.slice(COOKIE_NAME.length + 1) : null;
}

function makeService(): LanguageService {
  TestBed.configureTestingModule({
    imports: [
      TranslateModule.forRoot({
        loader: { provide: TranslateLoader, useClass: FakeTranslateLoader },
      }),
    ],
    providers: [provideZonelessChangeDetection()],
  });
  return TestBed.inject(LanguageService);
}

describe('LanguageService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    clearLanguageCookie();
    document.documentElement.lang = '';
  });

  afterEach(() => {
    clearLanguageCookie();
  });

  describe('initialise', () => {
    it('should fall back to English when nothing is stored', async () => {
      const service = makeService();
      await service.initialise().toPromise();

      expect(service.current()).toBe('en');
      expect(TestBed.inject(TranslateService).currentLang).toBe('en');
    });

    it('should restore a stored preference', async () => {
      document.cookie = `${COOKIE_NAME}=af; Path=/`;

      const service = makeService();
      await service.initialise().toPromise();

      expect(service.current()).toBe('af');
      expect(TestBed.inject(TranslateService).currentLang).toBe('af');
    });

    it('should ignore an unsupported stored value', async () => {
      document.cookie = `${COOKIE_NAME}=de; Path=/`;

      const service = makeService();
      await service.initialise().toPromise();

      expect(service.current()).toBe('en');
    });

    it('should ignore an empty stored value', async () => {
      document.cookie = `${COOKIE_NAME}=; Path=/`;

      const service = makeService();
      await service.initialise().toPromise();

      expect(service.current()).toBe('en');
    });

    it('should resolve only once translations are loaded', async () => {
      const service = makeService();
      const translate = TestBed.inject(TranslateService);

      await service.initialise().toPromise();

      expect(translate.instant('greeting')).toBe('Hello');
    });

    it('should register both supported languages', async () => {
      const service = makeService();
      await service.initialise().toPromise();

      expect(TestBed.inject(TranslateService).getLangs()).toEqual(['en', 'af']);
    });

    it('should set the document language', async () => {
      document.cookie = `${COOKIE_NAME}=af; Path=/`;

      const service = makeService();
      await service.initialise().toPromise();

      expect(document.documentElement.lang).toBe('af');
    });

    it('should still complete when the translation file fails to load', async () => {
      // Rejecting here would abort bootstrap and leave a blank page
      TestBed.configureTestingModule({
        imports: [
          TranslateModule.forRoot({
            loader: { provide: TranslateLoader, useClass: FailingTranslateLoader },
          }),
        ],
        providers: [provideZonelessChangeDetection()],
      });
      const service = TestBed.inject(LanguageService);
      spyOn(console, 'error');

      await expectAsync(service.initialise().toPromise()).toBeResolved();
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('use', () => {
    let service: LanguageService;

    beforeEach(async () => {
      service = makeService();
      await service.initialise().toPromise();
    });

    it('should switch the active language', () => {
      service.use('af');

      expect(service.current()).toBe('af');
      expect(TestBed.inject(TranslateService).currentLang).toBe('af');
    });

    it('should load the new translations', () => {
      service.use('af');
      expect(TestBed.inject(TranslateService).instant('greeting')).toBe('Hallo');
    });

    it('should persist the choice so it survives a reload', () => {
      service.use('af');
      expect(readLanguageCookie()).toBe('af');
    });

    it('should update the document language', () => {
      service.use('af');
      expect(document.documentElement.lang).toBe('af');
    });

    it('should be restored by a freshly constructed service', async () => {
      service.use('af');

      // Stand in for a page reload: brand new injector, same cookie jar
      TestBed.resetTestingModule();
      const reloaded = makeService();
      await reloaded.initialise().toPromise();

      expect(reloaded.current()).toBe('af');
    });

    it('should ignore a switch to the language already active', () => {
      const translate = TestBed.inject(TranslateService);
      const use = spyOn(translate, 'use').and.callThrough();

      service.use('en');

      expect(use).not.toHaveBeenCalled();
      expect(service.current()).toBe('en');
    });

    it('should round-trip back to English', () => {
      service.use('af');
      service.use('en');

      expect(service.current()).toBe('en');
      expect(readLanguageCookie()).toBe('en');
      expect(document.documentElement.lang).toBe('en');
    });
  });
});
