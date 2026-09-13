import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { TranslateTesting } from '../../testing/test-setup';
import { environment } from '../../environments/environment';
import { SeoService } from './seo';

@Component({ template: '' })
class Blank {}

const ROUTES = [
  {
    path: '',
    component: Blank,
    data: { seo: { titleKey: 'seo.home.title', descriptionKey: 'seo.home.description' } },
  },
  {
    path: 'your-stay',
    component: Blank,
    data: { seo: { titleKey: 'seo.yourStay.title', descriptionKey: 'seo.yourStay.description' } },
  },
  {
    path: 'bare',
    component: Blank,
  },
  {
    path: '**',
    component: Blank,
    data: {
      seo: {
        titleKey: 'seo.notFound.title',
        descriptionKey: 'seo.notFound.description',
        indexable: false,
      },
    },
  },
];

const COPY: Record<string, string> = {
  'seo.home.title': 'Home title',
  'seo.home.description': 'Home description',
  'seo.yourStay.title': 'Your Stay title',
  'seo.yourStay.description': 'Your Stay description',
  'seo.notFound.title': 'Not found title',
  'seo.notFound.description': 'Not found description',
};

describe('SeoService', () => {
  let router: Router;
  let document: Document;
  let translate: TranslateService;

  const canonical = () => document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const metaContent = (selector: string) =>
    document.head.querySelector<HTMLMetaElement>(selector)?.content;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [TranslateTesting],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(ROUTES),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    router = TestBed.inject(Router);
    document = TestBed.inject(DOCUMENT);
    translate = TestBed.inject(TranslateService);

    translate.setTranslation('en', COPY);
    translate.use('en');

    // Leftovers from a previous spec would otherwise mask a missing write
    canonical()?.remove();

    TestBed.inject(SeoService).initialise();
  });

  afterEach(() => canonical()?.remove());

  it('writes the title and description for the active route', async () => {
    await router.navigateByUrl('/your-stay');

    expect(document.title).toBe('Your Stay title');
    expect(metaContent('meta[name="description"]')).toBe('Your Stay description');
  });

  it('mirrors the copy onto the social tags', async () => {
    await router.navigateByUrl('/your-stay');

    expect(metaContent('meta[property="og:title"]')).toBe('Your Stay title');
    expect(metaContent('meta[property="og:description"]')).toBe('Your Stay description');
    expect(metaContent('meta[name="twitter:title"]')).toBe('Your Stay title');
    expect(metaContent('meta[name="twitter:description"]')).toBe('Your Stay description');
  });

  it('creates a canonical pointing at the current route, not the homepage', async () => {
    await router.navigateByUrl('/your-stay');

    expect(canonical()?.href).toBe(`${environment.siteUrl}/your-stay`);
  });

  it('keeps the trailing slash on the root and nowhere else', async () => {
    await router.navigateByUrl('/');
    expect(canonical()?.href).toBe(`${environment.siteUrl}/`);

    await router.navigateByUrl('/your-stay');
    expect(canonical()?.href).toBe(`${environment.siteUrl}/your-stay`);
  });

  it('strips query strings and fragments from the canonical', async () => {
    await router.navigateByUrl('/your-stay?utm_source=test#booking');

    expect(canonical()?.href).toBe(`${environment.siteUrl}/your-stay`);
  });

  it('reuses one canonical element across navigations', async () => {
    await router.navigateByUrl('/');
    await router.navigateByUrl('/your-stay');

    expect(document.head.querySelectorAll('link[rel="canonical"]').length).toBe(1);
  });

  it('noindexes the catch-all route and removes its canonical', async () => {
    await router.navigateByUrl('/your-stay');
    expect(canonical()).not.toBeNull();

    await router.navigateByUrl('/no-such-page');

    expect(metaContent('meta[name="robots"]')).toBe('noindex, follow');
    expect(canonical()).toBeNull();
  });

  it('restores the canonical when leaving the catch-all route', async () => {
    await router.navigateByUrl('/no-such-page');
    await router.navigateByUrl('/');

    expect(metaContent('meta[name="robots"]')).toBe('index, follow');
    expect(canonical()?.href).toBe(`${environment.siteUrl}/`);
  });

  it('follows the language switcher without navigating', async () => {
    await router.navigateByUrl('/your-stay');
    expect(document.title).toBe('Your Stay title');

    translate.setTranslation('af', { 'seo.yourStay.title': 'Jou Verblyf titel' }, true);
    translate.use('af');

    expect(document.title).toBe('Jou Verblyf titel');
  });

  it('falls back rather than printing a raw key when a translation is missing', async () => {
    translate.setTranslation('en', {}, false);
    translate.use('en');

    await router.navigateByUrl('/');

    expect(document.title).not.toContain('seo.home.title');
    expect(document.title.length).toBeGreaterThan(0);
  });

  it('falls back on a route that declares no seo data', async () => {
    await router.navigateByUrl('/bare');

    expect(document.title).not.toContain('seo.');
    expect(metaContent('meta[name="description"]')?.length).toBeGreaterThan(0);
  });
});
