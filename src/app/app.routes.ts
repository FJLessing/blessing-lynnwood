import { Routes } from '@angular/router';

/**
 * Routes lazy-load so each page is its own chunk — eager imports put all seven
 * pages, Swiper and ical.js into the initial bundle.
 *
 * `data.seo` drives SeoService (title, description, canonical). Keys resolve
 * through ngx-translate and must exist in both en.json and af.json.
 *
 * Adding a route here also means updating public/sitemap.xml and the rewrite
 * allowlist in public/.htaccess, which is what keeps unknown paths returning a
 * genuine 404 instead of a soft one.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    data: {
      stickyHeader: true,
      seo: { titleKey: 'seo.home.title', descriptionKey: 'seo.home.description' },
    },
  },
  {
    path: 'your-stay',
    loadComponent: () => import('./pages/your-stay/your-stay').then((m) => m.YourStay),
    data: {
      seo: { titleKey: 'seo.yourStay.title', descriptionKey: 'seo.yourStay.description' },
    },
  },
  {
    path: 'contact-us',
    loadComponent: () => import('./pages/contact-us/contact-us').then((m) => m.ContactUs),
    data: {
      seo: { titleKey: 'seo.contact.title', descriptionKey: 'seo.contact.description' },
    },
  },
  {
    path: 'gallery',
    loadComponent: () => import('./pages/gallery/gallery').then((m) => m.GalleryPage),
    data: {
      seo: { titleKey: 'seo.gallery.title', descriptionKey: 'seo.gallery.description' },
    },
  },
  {
    path: 'privacy-policy',
    loadComponent: () =>
      import('./pages/privacy-policy/privacy-policy').then((m) => m.PrivacyPolicy),
    data: {
      seo: { titleKey: 'seo.privacy.title', descriptionKey: 'seo.privacy.description' },
    },
  },
  {
    path: 'policies-and-rules',
    loadComponent: () =>
      import('./pages/policies-and-rules/policies-and-rules').then((m) => m.PoliciesAndRules),
    data: {
      seo: { titleKey: 'seo.policies.title', descriptionKey: 'seo.policies.description' },
    },
  },
  // Everything else goes to:
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    data: {
      seo: {
        titleKey: 'seo.notFound.title',
        descriptionKey: 'seo.notFound.description',
        indexable: false,
      },
    },
  },
];
