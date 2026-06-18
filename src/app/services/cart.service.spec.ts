import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { ProductModel } from '../models/product.model';

function makeProduct(id: number, price: number): ProductModel {
  return { id, name: `Producto ${id}`, description: 'desc', price };
}

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('starts empty', () => {
    expect(service.items().length).toBe(0);
    expect(service.count()).toBe(0);
    expect(service.subtotal()).toBe(0);
  });

  it('adds a new product with quantity 1', () => {
    service.add(makeProduct(1, 10));
    expect(service.items().length).toBe(1);
    expect(service.items()[0].quantity).toBe(1);
  });

  it('increments quantity when adding an existing product', () => {
    const product = makeProduct(1, 10);
    service.add(product);
    service.add(product);
    expect(service.items().length).toBe(1);
    expect(service.count()).toBe(2);
  });

  it('increments and decrements quantity', () => {
    service.add(makeProduct(1, 10));
    service.increment(1);
    expect(service.count()).toBe(2);
    service.decrement(1);
    expect(service.count()).toBe(1);
  });

  it('removes the line when quantity reaches zero', () => {
    service.add(makeProduct(1, 10));
    service.decrement(1);
    expect(service.items().length).toBe(0);
  });

  it('removes a product entirely', () => {
    service.add(makeProduct(1, 10));
    service.add(makeProduct(2, 20));
    service.remove(1);
    expect(service.items().length).toBe(1);
    expect(service.items()[0].product.id).toBe(2);
  });

  it('computes subtotal from price and quantity', () => {
    service.add(makeProduct(1, 10));
    service.add(makeProduct(1, 10));
    service.add(makeProduct(2, 5));
    expect(service.subtotal()).toBe(25);
  });

  it('clears the cart', () => {
    service.add(makeProduct(1, 10));
    service.clear();
    expect(service.items().length).toBe(0);
  });
});
