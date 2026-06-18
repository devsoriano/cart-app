import { createReducer, on } from '@ngrx/store';
import { CartItem } from '../../models/cart-item.model';
import { CartActions } from './cart.actions';

export const CART_FEATURE_KEY = 'cart';

export interface CartState {
  items: CartItem[];
}

export const initialCartState: CartState = {
  items: [],
};

/**
 * Reducer puro e inmutable: cada handler devuelve un nuevo estado.
 * Misma semántica que tenía el CartService basado en signals.
 */
export const cartReducer = createReducer(
  initialCartState,

  on(CartActions.addProduct, (state, { product }) => {
    const exists = state.items.some((i) => i.product.id === product.id);
    const items = exists
      ? state.items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...state.items, { product, quantity: 1 }];
    return { ...state, items };
  }),

  on(CartActions.incrementItem, (state, { productId }) => ({
    ...state,
    items: state.items.map((i) =>
      i.product.id === productId ? { ...i, quantity: i.quantity + 1 } : i,
    ),
  })),

  on(CartActions.decrementItem, (state, { productId }) => ({
    ...state,
    items: state.items
      .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0),
  })),

  on(CartActions.removeItem, (state, { productId }) => ({
    ...state,
    items: state.items.filter((i) => i.product.id !== productId),
  })),

  on(CartActions.clearCart, (state) => ({ ...state, items: [] })),

  on(CartActions.cartLoaded, (state, { items }) => ({ ...state, items })),
);
