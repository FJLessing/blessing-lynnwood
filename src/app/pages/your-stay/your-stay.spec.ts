import { ComponentFixture, TestBed } from '@angular/core/testing';

import { YourStay } from './your-stay';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('YourStay', () => {
  let component: YourStay;
  let fixture: ComponentFixture<YourStay>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YourStay, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(YourStay);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
