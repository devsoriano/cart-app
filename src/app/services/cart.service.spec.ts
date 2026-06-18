import { TestBed } from '@angular/core/testing';
import { provideStore } from '@ngrx/store';
import { CartService } from './cart.service';
import { CART_FEATURE_KEY, cartReducer } from '../store/cart/cart.reducer';
import { ProductModel } from '../models/product.model';

function makeProduct(id: number, price: number): ProductModel {
  return { id, name: `Producto ${id}`, description: 'desc', price };
}

describe('CartService (facade NgRx)', () => {
  let service: CartService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideStore({ [CART_FEATURE_KEY]: cartReducer })],
    });
    service = TestBed.inject(CartService);
  });

  it('starts empty', () => {
    expect(service.items().length).toBe(0);
    expect(service.count()).toBe(0);
    expect(service.subtotal()).toBe(0);
  });

  it('dispatches add and increments quantity for an existing product', () => {
    const product = makeProduct(1, 10);
    service.add(product);
    service.add(product);
    expect(service.items().length).toBe(1);
    expect(service.count()).toBe(2);
  });

  it('decrement removes the line when it reaches zero', () => {
    service.add(makeProduct(1, 10));
    service.decrement(1);
    expect(service.items().length).toBe(0);
  });

  it('computes subtotal from price and quantity', () => {
    service.add(makeProduct(1, 10));
    service.add(makeProduct(1, 10));
    service.add(makeProduct(2, 5));
    expect(service.subtotal()).toBe(25);
  });

  it('clear empties the cart', () => {
    service.add(makeProduct(1, 10));
    service.clear();
    expect(service.items().length).toBe(0);
  });
});
