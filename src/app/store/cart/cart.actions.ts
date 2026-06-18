import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { ProductModel } from '../../models/product.model';
import { CartItem } from '../../models/cart-item.model';

/**
 * Acciones del carrito (patrón Redux/NgRx).
 * - Origen "Cart": disparadas por la UI (catálogo / página de carrito).
 * - Eventos de sesión: cargar/persistir el carrito desde localStorage.
 */
export const CartActions = createActionGroup({
  source: 'Cart',
  events: {
    // Interacciones de UI
    'Add Product': props<{ product: ProductModel }>(),
    'Increment Item': props<{ productId: number }>(),
    'Decrement Item': props<{ productId: number }>(),
    'Remove Item': props<{ productId: number }>(),
    'Clear Cart': emptyProps(),
    Checkout: emptyProps(),

    // Sesión (persistencia)
    'Load Cart': emptyProps(),
    'Cart Loaded': props<{ items: CartItem[] }>(),
  },
});
