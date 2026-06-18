import { TestBed } from '@angular/core/testing';
import { CartStorageService } from './cart-storage.service';
import { CartItem } from '../models/cart-item.model';

describe('CartStorageService', () => {
  let storage: CartStorageService;
  const KEY = 'cartapp.cart.v1';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    storage = TestBed.inject(CartStorageService);
  });

  it('returns [] when there is nothing stored', () => {
    expect(storage.read()).toEqual([]);
  });

  it('persists and rehydrates a valid cart (round-trip)', () => {
    const items: CartItem[] = [
      { product: { id: 1, name: 'A', description: 'd', price: 10 }, quantity: 2 },
    ];
    storage.write(items);
    expect(storage.read()).toEqual(items);
  });

  it('discards corrupt / invalid lines on read', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([
        { product: { id: 1, price: 10 }, quantity: 1 }, // válido
        { product: { id: 2 }, quantity: 1 }, // sin price → descartado
        { product: { id: 3, price: 5 }, quantity: 0 }, // quantity 0 → descartado
        { foo: 'bar' }, // basura → descartado
      ]),
    );
    const result = storage.read();
    expect(result.length).toBe(1);
    expect(result[0].product.id).toBe(1);
  });

  it('returns [] when the stored JSON is malformed', () => {
    localStorage.setItem(KEY, '{ not json');
    expect(storage.read()).toEqual([]);
  });
});
