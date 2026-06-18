import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';

import { CartApp } from './cart-app';
import { CART_FEATURE_KEY, cartReducer } from '../store/cart/cart.reducer';

describe('CartApp', () => {
  let component: CartApp;
  let fixture: ComponentFixture<CartApp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartApp],
      providers: [provideRouter([]), provideStore({ [CART_FEATURE_KEY]: cartReducer })],
    }).compileComponents();

    fixture = TestBed.createComponent(CartApp);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
