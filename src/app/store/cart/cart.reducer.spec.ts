import { cartReducer, initialCartState } from './cart.reducer';
import { CartActions } from './cart.actions';
import { ProductModel } from '../../models/product.model';

function makeProduct(id: number, price: number): ProductModel {
  return { id, name: `Producto ${id}`, description: 'desc', price };
}

describe('cartReducer', () => {
  it('returns the initial state', () => {
    const state = cartReducer(undefined, { type: '@@init' } as never);
    expect(state).toEqual(initialCartState);
  });

  it('addProduct adds a new line with quantity 1', () => {
    const state = cartReducer(initialCartState, CartActions.addProduct({ product: makeProduct(1, 10) }));
    expect(state.items.length).toBe(1);
    expect(state.items[0].quantity).toBe(1);
  });

  it('addProduct increments quantity when the product already exists', () => {
    const p = makeProduct(1, 10);
    let state = cartReducer(initialCartState, CartActions.addProduct({ product: p }));
    state = cartReducer(state, CartActions.addProduct({ product: p }));
    expect(state.items.length).toBe(1);
    expect(state.items[0].quantity).toBe(2);
  });

  it('decrementItem removes the line at zero', () => {
    let state = cartReducer(initialCartState, CartActions.addProduct({ product: makeProduct(1, 10) }));
    state = cartReducer(state, CartActions.decrementItem({ productId: 1 }));
    expect(state.items.length).toBe(0);
  });

  it('removeItem deletes the whole line', () => {
    let state = cartReducer(initialCartState, CartActions.addProduct({ product: makeProduct(1, 10) }));
    state = cartReducer(state, CartActions.addProduct({ product: makeProduct(2, 20) }));
    state = cartReducer(state, CartActions.removeItem({ productId: 1 }));
    expect(state.items.map((i) => i.product.id)).toEqual([2]);
  });

  it('clearCart empties the cart', () => {
    let state = cartReducer(initialCartState, CartActions.addProduct({ product: makeProduct(1, 10) }));
    state = cartReducer(state, CartActions.clearCart());
    expect(state.items.length).toBe(0);
  });

  it('cartLoaded hydrates items from a saved session', () => {
    const items = [{ product: makeProduct(9, 99), quantity: 3 }];
    const state = cartReducer(initialCartState, CartActions.cartLoaded({ items }));
    expect(state.items).toEqual(items);
  });
});
