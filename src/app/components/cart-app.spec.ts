import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CartApp } from './cart-app';

describe('CartApp', () => {
  let component: CartApp;
  let fixture: ComponentFixture<CartApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartApp],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CartApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
