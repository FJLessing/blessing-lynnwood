import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { filter, merge } from 'rxjs';

import { environment } from '../../environments/environment';

/** Per-route SEO copy, supplied via `Route.data.seo` in app.routes.ts. */
export interface SeoRouteData {
  titleKey: string;
  descriptionKey: string;
  /** False for routes that must never be indexed, e.g. the 404 catch-all. */
  indexable?: boolean;
}

const FALLBACK_TITLE =
  'Blessing@Lynnwood - Self-Catering Accommodation in Pretoria | Lynnwood Gardens Estate';
const FALLBACK_DESCRIPTION =
  'Comfortable self-catering accommodation at Blessing@Lynnwood in the secure Lynnwood ' +
  'Gardens Estate, Pretoria. Fully equipped kitchenette, secure parking, WiFi and more.';

/**
 * Owns the document title, meta description, canonical link and the social tags
 * that mirror them.
 *
 * The app is client-rendered, so `index.html` ships homepage-level metadata as a
 * fallback and this service overwrites it on every navigation. `index.html`
 * deliberately carries **no** `<link rel="canonical">`: if scripting fails an
 * absent canonical lets a crawler self-canonicalise each URL correctly, whereas
 * a static one would declare every route a duplicate of the homepage.
 *
 * Copy resolves through ngx-translate, so a crawler — which carries no language
 * cookie and therefore falls back to `en` — always receives English. Visitors who
 * switch to Afrikaans get a localised tab title. There is no `hreflang`, because
 * both languages share one set of URLs and only English is targeted for search.
 *
 * Note that `og:*` and `twitter:*` are updated here for DOM consistency only.
 * Link-preview scrapers do not execute JavaScript, so they will keep reading the
 * static homepage values out of `index.html` until the site is prerendered.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);

  private started = false;

  /** Idempotent, so it is safe to call from the app shell's constructor. */
  initialise(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    // Two triggers, one handler: a route change swaps which copy applies, a
    // language change swaps the copy itself. Both re-read the active route.
    //
    // No startWith here on purpose. App's constructor runs during bootstrap,
    // before the router's initial navigation, so the first NavigationEnd is
    // always caught. Priming the handler early would instead publish a canonical
    // for a route that has not resolved yet.
    merge(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd)),
      this.translate.onLangChange,
    ).subscribe(() => this.apply());
  }

  private apply(): void {
    const seo = this.deepestChild().snapshot.data['seo'] as SeoRouteData | undefined;
    const indexable = seo?.indexable ?? true;

    const title = this.resolve(seo?.titleKey, FALLBACK_TITLE);
    const description = this.resolve(seo?.descriptionKey, FALLBACK_DESCRIPTION);

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });

    if (indexable) {
      const url = this.absoluteUrl();
      this.meta.updateTag({ name: 'robots', content: 'index, follow' });
      this.meta.updateTag({ property: 'og:url', content: url });
      this.setCanonical(url);
    } else {
      this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
      this.removeCanonical();
    }
  }

  /**
   * ngx-translate echoes the key back when a lookup misses, which would put a
   * raw key in the SERP if the translation files ever failed to load — the
   * LanguageService swallows that failure by design so the app still boots.
   */
  private resolve(key: string | undefined, fallback: string): string {
    if (!key) {
      return fallback;
    }
    const value = this.translate.instant(key);
    return !value || value === key ? fallback : value;
  }

  /** Canonical and `og:url` share this, so they can never disagree. */
  private absoluteUrl(): string {
    const path = this.router.url.split('#')[0].split('?')[0];
    return path === '/' ? `${environment.siteUrl}/` : `${environment.siteUrl}${path}`;
  }

  private setCanonical(href: string): void {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }

    link.setAttribute('href', href);
  }

  private removeCanonical(): void {
    this.document.head.querySelector('link[rel="canonical"]')?.remove();
  }

  private deepestChild(): ActivatedRoute {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route;
  }
}
