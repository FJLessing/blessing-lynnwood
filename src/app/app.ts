import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Footer } from './components/footer/footer';
import { SeoService } from './services/seo';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Language setup lives in LanguageService, wired up via provideAppInitializer.
  // SEO starts here rather than in an initializer because it listens for router
  // events, which only begin once the shell is bootstrapped.
  constructor() {
    inject(SeoService).initialise();
  }
}
