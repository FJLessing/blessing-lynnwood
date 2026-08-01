import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

interface GalleryImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

@Component({
  selector: 'app-gallery-page',
  imports: [NgOptimizedImage, TranslateModule],
  templateUrl: './gallery.html',
  styleUrl: './gallery.css',
})
export class GalleryPage {
  readonly roomImages: GalleryImage[] = [
    {
      src: 'assets/images/gallery/10. Living room seating.webp',
      alt: 'Living room seating',
      width: 2160,
      height: 1620,
    },
    {
      src: 'assets/images/gallery/13. Bedroom entrance view.webp',
      alt: 'Bedroom entrance view',
      width: 2160,
      height: 1620,
    },
    {
      src: 'assets/images/gallery/14. Bedroom view from bed.webp',
      alt: 'Bedroom view from bed',
      width: 2160,
      height: 1620,
    },
  ];

  readonly amenityImages: GalleryImage[] = [
    {
      src: 'assets/images/gallery/16. Kitchenette overall view.webp',
      alt: 'Kitchenette overall view',
      width: 2160,
      height: 1620,
    },
    {
      src: 'assets/images/gallery/18. Kitchenette fridge and freezer.webp',
      alt: 'Kitchenette fridge and freezer',
      width: 1620,
      height: 2160,
    },
    {
      src: 'assets/images/gallery/19. Bathroom & shower.webp',
      alt: 'Bathroom and shower',
      width: 1620,
      height: 2160,
    },
  ];
}
