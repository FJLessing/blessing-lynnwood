# CLAUDE.md

Agent guide for this repo.

## What

`blessing-lynnwood` = marketing/booking site for **Blessing@Lynnwood**, self-catering guest
apartment, Lynnwood Gardens Estate, Pretoria (myblessing.co.za). Small Angular 20 SPA.
Bilingual EN/AF. Static build, shared PHP hosting. No backend except two PHP scripts in `public/`.

## Stack

- **Angular 20** — standalone components, signals, **zoneless** (`provideZonelessChangeDetection()`), no NgModules
- **TypeScript 5.9** — `strict: true`, `strictTemplates`, `noPropertyAccessFromIndexSignature`
- **Tailwind v4** via `@tailwindcss/postcss`. Config lives in `src/styles.css` `@theme`, NOT `tailwind.config.ts` (that file only declares `content`)
- **@ngx-translate/core 17** + HTTP loader for i18n
- **swiper** (web-component build) carousels, **ical.js** calendar parsing
- **Karma + Jasmine** tests
- **bun** package manager. `angular.json` sets `cli.packageManager: "bun"`. `bun.lock` committed, no `package-lock.json`

## Commands

```bash
bun install
bun start          # ng serve → http://localhost:4200
bun run build      # production → dist/blessing-lynnwood/browser
bun run watch      # dev build, rebuild on change
bun test           # Karma + Jasmine, opens Chrome
```

No lint script, no ESLint config. Prettier configured inline in `package.json`:
`printWidth: 100`, `singleQuote: true`, Angular parser for `.html`. `.editorconfig` = 2-space indent.

## Layout

```
src/app/
  app.ts / app.html / app.config.ts / app.routes.ts   root shell: header, router-outlet, footer
                     routes lazy-load via loadComponent and carry `data.seo`
  components/        amenity, availability, booking-modal, footer, gallery-carousel, header,
                     language-switcher, legal-table, protected-contact (click-to-reveal email/phone)
  pages/             home, your-stay, gallery, contact-us, privacy-policy,
                     terms-of-service, not-found
  services/          language.ts (LanguageService), seo.ts (SeoService) — both providedIn: 'root'
  pipes/             last-word-fancy-pipe (wrap final word in script font)
src/environments/    environment.ts / environment.prod.ts (swapped by production build)
public/              copied verbatim to build output
  assets/i18n/       en.json, af.json
  assets/images/     gallery/, card/ (nearby places), icons/ (SVG)
  assets/docs/       House Rules PDF (EN/AF) + PAIA Manual PDF, linked from Your Stay / footer / privacy page
  ical/index.php     proxy + cache Booking.com iCal feed
  submission/index.php  contact-form mail handler
  .htaccess          SPA rewrite to index.html
docs/legal-source/   Word sources for the PDFs and privacy page; received/ holds the untouched originals
figma-ref/           design reference screenshots
```

Component/page folders flat: `name.ts`, `name.html`, `name.css`, optional `name.spec.ts`.
Class names PascalCase, no suffix (`Header`, `Home`, `YourStay`) — not `HeaderComponent`.
Selectors prefixed `app-`.

## Conventions

Convention only, nothing enforces. `.github/copilot-instructions.md` and `.gemini/GEMINI.md`
carry same rules — keep in sync if you change them.

- Standalone components. Never write `standalone: true`, it's default
- `input()` / `output()` functions, never `@Input()` / `@Output()`
- `host: { ... }` in decorator, never `@HostBinding` / `@HostListener`
- `@if` / `@for` / `@switch`, never `*ngIf` / `*ngFor` / `*ngSwitch`
- Class and style bindings, never `ngClass` / `ngStyle`
- Signals for local state (`set()` / `update()`, never `mutate()`), `computed()` for derived
- `inject()` for DI, not constructor injection
- `providedIn: 'root'` for services. `LanguageService` is the only one so far — most state still lives in components
- `NgOptimizedImage` for static images. Its required `width`/`height` = why gallery arrays carry explicit pixel dimensions
- `ChangeDetectionStrategy.OnPush` is target, not reality. `Amenity`, `Availability`, `ContactUs`, `ProtectedContact` set it. `Header`, `Footer`, `Home`, `YourStay`, `GalleryCarousel` don't. Set on anything new. Prefer adding when touching old
- Component `.css` stays empty unless style genuinely can't be Tailwind class

### Styling

Design tokens = CSS custom properties in `@theme` block of `src/styles.css`: sage / lime /
yellow-green / gold / tan palettes, page surfaces, font sizes, weights. Use generated Tailwind
utilities (`bg-sage-50`, `text-gold-30`, `bg-page-dark`), not hex.

Typography uses named utility classes from `@layer utilities`: `text-heading-1`,
`text-subheading-2-accent`, `text-body-1`, etc.

Two fonts, Google Fonts in `index.html`: **Outfit** (primary), **Satisfy** (script accent,
`font-secondary`). Headings default to Satisfy in base styles.

### i18n

- Keys in `public/assets/i18n/en.json` and `af.json`. Dot notation (`nav.home`, `yourStay.info.checkIn`). **Update both together** — currently key-for-key identical
- Display-only components: `imports: [TranslateModule]` + `{{ 'key' | translate }}`
- `services/language.ts` (`LanguageService`) is the single source of truth. It owns the active
  language signal, persists the choice to the `blessing_lang` cookie, and keeps `<html lang>` in
  sync. **Nothing else should call `translate.use()`** — `LanguageSwitcher` reads its
  `current` signal and calls `use()`. Three switchers render at once (header desktop, header
  mobile, footer), which is why the state is shared rather than per-component
- Resolved at bootstrap by `provideAppInitializer` in `app.config.ts`, which waits on the
  translation load so the first paint isn't raw keys. A failed load is logged and swallowed —
  it must not abort bootstrap. `app.config.ts` therefore sets only `fallbackLang: 'en'`, no `lang`
- Month names for the availability calendar come from `booking.calendar.months.1`–`.12`, not
  `DatePipe` — `DatePipe` has no `af` locale data registered and would stay English

### Legal documents

- Everything in `public/` is published, so keep Word files in `docs/legal-source/`, never `public/assets/docs/`
- PDFs keep fixed names (`house-rules-en.pdf`, `house-rules-af.pdf`, `paia-manual.pdf`) and are replaced in place. `.htaccess` makes browsers revalidate them
- The privacy policy text lives in `pages/privacy-policy`, not the i18n files: it is English only, and i18n files load on every page. Keep it verbatim with `privacy-policy.docx` and update `privacyPolicy.lastUpdatedDate` in both languages
- The guestroom house rules (`Huisreels gastekamer`) aren't published, the site only offers the apartment

## External integrations

- **Availability calendar** (`components/availability`) fetches iCal from `https://blessing.fjlessing.co.za/ical/` = `public/ical/index.php` deployed. Proxies Booking.com export, caches to `booking_cache.ics` for 1 hour. Date-range select builds deep link to Booking.com property page. CORS on that script is restricted to `https://myblessing.co.za` and the staging mirror `https://blessing.fjlessing.co.za`
- **Contact form** POSTs JSON to `/submission/index.php`. Validates, sanitizes, sends via PHP `mail()` to `betsles@myblessing.co.za`. Only works on real host
- **Google Maps embed** on Your Stay. Key from `environment.googleMapsApiKey`, passed through `DomSanitizer.bypassSecurityTrustResourceUrl`. Key committed in both environment files — public, referrer-restricted
- **SEO** — see the dedicated section below

## SEO

The site is client-rendered with no prerendering, so every SEO signal that varies per page
has to be written by JavaScript. `services/seo.ts` (`SeoService`) owns title, meta
description, robots, canonical and the `og:`/`twitter:` mirrors. `App`'s constructor starts
it; it listens to `NavigationEnd` and `TranslateService.onLangChange`.

- Copy comes from `data.seo.{titleKey,descriptionKey}` on each route, resolved through
  ngx-translate. A crawler carries no `blessing_lang` cookie, so it falls back to `en` —
  that is how English stays the indexed language without any `hreflang`
- `index.html` deliberately has **no** `<link rel="canonical">` and no `meta keywords`.
  A static canonical would mark all six routes duplicates of the homepage; an absent one
  lets a crawler self-canonicalise, which is the correct fallback if scripting fails
- **Three files move together**: `app.routes.ts`, `public/sitemap.xml`, and the rewrite
  allowlist in `public/.htaccess`. Add a route to one, add it to all three. Miss the
  `.htaccess` entry and the new route returns a hard 404
- `environment.siteUrl` builds canonical URLs and must match `sitemap.xml` exactly: the root
  carries a trailing slash, nothing else does
- `og:`/`twitter:` updates are for DOM consistency only. Link-preview scrapers don't run JS,
  so they read the static homepage values out of `index.html` until the site is prerendered
- **JSON-LD carries no `aggregateRating` and no `starRating`, on purpose.** Google's
  review-snippet rules say "Don't aggregate reviews or ratings from other websites", and a
  self-controlled `LocalBusiness` (which `LodgingBusiness` subtypes) is "ineligible for star
  review feature" when the reviewed entity publishes reviews about itself. The old 4.7/25
  blended LekkeSlaap and Booking.com scores on different scales. `starRating` means the
  official TGCSA grading, not a guest average, and the property holds none. The individual
  `review` nodes stay because they're genuine and visible on-page; Rich Results Test raises
  a **non-critical warning** about the missing aggregate, which is expected
- Review content lives in `home.ts`, not the i18n files — guest quotes are verbatim and
  aren't translated. The JSON-LD mirrors that array; keep the two in sync
- Staging is kept out of the index by an `X-Robots-Tag: noindex` header that
  `deploy-staging.ps1` injects into a staging-only copy of `.htaccess`. Never put that
  header in `public/.htaccess`

## Deploy

Production output `dist/blessing-lynnwood/browser`, uploaded to Apache shared hosting.
`public/.htaccess` rewrites the six known routes to `index.html` for client routing and
returns a genuine 404 (via `ErrorDocument 404 /index.html`, which preserves the status) for
anything else — the previous blind catch-all made every dead link a soft 404. It also sets
compression and cache headers, and strips `www` using `%{HTTP_HOST}` rather than a hardcoded
domain so the same file is safe on staging. There is deliberately no HTTPS-force rule:
staging sits behind Cloudflare, where `%{HTTPS}` reads `off` at the origin and would loop.
Two PHP directories ship alongside built assets. No CI — `.github/` holds only Copilot
instructions.

`deploy-staging.ps1` builds and scp's `dist/blessing-lynnwood/browser` to the staging mirror
(`media-server:/var/www/blessing.fjlessing.co.za/public`). Needs an SSH key trusted by that
host, ideally via a `media-server` entry in `~/.ssh/config`. Run with `-SkipBuild` to redeploy
an existing build, or `-RemoteHost`/`-RemotePath` to point elsewhere.

### Production launch checklist (not live yet, delete once done)

`myblessing.co.za` still 301s to the LekkeSlaap listing and there is no production deploy script.

- [ ] **Calendar feed: switch to the site's own `/ical/`.** Agreed with FJ, do it as part of the
  production deploy. Change `iCalUrl` in `components/availability/availability.ts` from
  `https://blessing.fjlessing.co.za/ical/` to `/ical/`, and the URL asserted in
  `availability.spec.ts`. Otherwise the live calendar depends on the staging server. The
  production host needs the PHP curl extension, without it `/ical/` returns an empty 500, and
  `ical/` must be writable by PHP for the cache. Update "External integrations" above after
- [ ] Lawyer approval: Information Regulator's Woodmead address (PAIA manual), "Transfers outside
  South Africa" wording (privacy policy), and whether the Occupational Health and Safety Act
  stays in the PAIA manual
- [ ] Signed PAIA manual saved over `public/assets/docs/paia-manual.pdf` (FJ)
- [ ] Remove the LekkeSlaap redirect (FJ). Leave DNS alone, email runs on the same domain
- [ ] Submit both forms on production and confirm `betsles@myblessing.co.za` receives them

## Gotchas

- Specs are a mix: `availability`, `booking-modal`, `language` (service), `language-switcher`,
  `header`, `gallery-carousel`, `protected-contact`, and `your-stay` have real, substantive test
  coverage. `home`, `contact-us`, `footer`, `not-found`, and `app` are still close to default
  Angular scaffolding ("should create"). Don't assume the suite is a safety net for those —
  verify in browser
- `GalleryCarousel` wraps Swiper web component. Needs `CUSTOM_ELEMENTS_SCHEMA` + `register()`. Its `reflowDuringExpand` calls `swiper.update()` every frame for ~320ms on purpose — active slide animates width under `slidesPerView: 'auto'`. Remove it and carousel clips
- Header sticky only on routes with `data: { stickyHeader: true }` — home only right now
- The canonical business contact is Bets Lessing (`betsles@myblessing.co.za`, 083 881 1734) —
  used everywhere: contact page, terms page (`ProtectedContact` component), privacy page, form
  recipient, the `LodgingBusiness` JSON-LD in `src/index.html`, and the PAIA manual. Keep all six
  in sync if it changes. The privacy page names ID (Div) Lessing as Information Officer.
  The contact page also lists a valid second number, 083 324 3172
- Some commit messages Afrikaans. Either language fine
