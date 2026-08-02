import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContactUs } from './contact-us';
import { TranslateTesting, commonTestProviders } from '../../../testing/test-setup';

describe('ContactUs', () => {
  let component: ContactUs;
  let fixture: ComponentFixture<ContactUs>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactUs, TranslateTesting],
      providers: [...commonTestProviders()],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactUs);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
