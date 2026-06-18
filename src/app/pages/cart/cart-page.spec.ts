import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { CartPage } from './cart-page';
import { CartService } from '../../services/cart.service';
import { CART_FEATURE_KEY, cartReducer } from '../../store/cart/cart.reducer';
import { CartEffects } from '../../store/cart/cart.effects';

describe('CartPage', () => {
  let component: CartPage;
  let fixture: ComponentFixture<CartPage>;
  let cart: CartService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        provideStore({ [CART_FEATURE_KEY]: cartReducer }),
        provideEffects([CartEffects]),
      ],
    }).compileComponents();

    cart = TestBed.inject(CartService);
    fixture = TestBed.createComponent(CartPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the empty state when there are no items', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('vacío');
  });

  it('confirms purchase and clears the cart (dummy checkout)', () => {
    cart.add({ id: 1, name: 'Test', description: 'd', price: 10 });
    component.checkout();
    expect(component.confirmed()).toBe(true);
    expect(cart.items().length).toBe(0);
  });
});
