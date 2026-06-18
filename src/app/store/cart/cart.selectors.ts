import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CART_FEATURE_KEY, CartState } from './cart.reducer';

/** Selector de la feature 'cart'. */
export const selectCartState = createFeatureSelector<CartState>(CART_FEATURE_KEY);

/** Líneas del carrito. */
export const selectCartItems = createSelector(selectCartState, (state) => state.items);

/** Nº total de unidades (memorizado). */
export const selectCartCount = createSelector(selectCartItems, (items) =>
  items.reduce((total, item) => total + item.quantity, 0),
);

/** Importe total del carrito (memorizado). */
export const selectCartSubtotal = createSelector(selectCartItems, (items) =>
  items.reduce((total, item) => total + item.product.price * item.quantity, 0),
);
