import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CarouselSlide, GalleryCarousel } from './gallery-carousel';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

const SLIDES: CarouselSlide[] = [
  {
    src: 'assets/images/gallery/0. Home Entrance.webp',
    alt: 'Home Entrance',
    title: 'Home Entrance',
    width: 2160,
    height: 1620,
  },
  {
    src: 'assets/images/gallery/1. Street view entrance.webp',
    alt: 'Street view entrance',
    width: 2160,
    height: 1620,
  },
];

describe('GalleryCarousel', () => {
  let component: GalleryCarousel;
  let fixture: ComponentFixture<GalleryCarousel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GalleryCarousel, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(GalleryCarousel);
    component = fixture.componentInstance;
    // slides is input.required, so it has to be set before the first render
    fixture.componentRef.setInput('slides', SLIDES);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render one slide per item', () => {
    const slides = fixture.nativeElement.querySelectorAll('swiper-slide');
    expect(slides.length).toBe(SLIDES.length);
  });

  it('should give the next button a translated accessible name', () => {
    const next = fixture.nativeElement.querySelector('button');

    // The fake loader returns no translations, so the pipe emits the key —
    // which is exactly what distinguishes a translated label from a hardcoded one
    expect(next.getAttribute('aria-label')).toBe('gallery.aria.nextImage');
  });
});
