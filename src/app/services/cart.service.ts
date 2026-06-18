import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { ProductModel } from '../models/product.model';
import { CartActions } from '../store/cart/cart.actions';
import {
  selectCartCount,
  selectCartItems,
  selectCartSubtotal,
} from '../store/cart/cart.selectors';

/**
 * Facade del carrito sobre el store de NgRx.
 *
 * Expone el estado en dos formas para que los componentes elijan el paradigma:
 *   - Observables (RxJS): items$, count$, subtotal$  → ideales con `async` pipe.
 *   - Signals (interop):  items, count, subtotal      → ideales con OnPush.
 *
 * Las acciones se emiten vía `store.dispatch(...)` (dispatchers).
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly store = inject(Store);

  // --- Observables (RxJS) ---
  readonly items$ = this.store.select(selectCartItems);
  readonly count$ = this.store.select(selectCartCount);
  readonly subtotal$ = this.store.select(selectCartSubtotal);

  // --- Signals (interop con templates OnPush) ---
  readonly items = this.store.selectSignal(selectCartItems);
  readonly count = this.store.selectSignal(selectCartCount);
  readonly subtotal = this.store.selectSignal(selectCartSubtotal);

  // --- Dispatchers ---
  add(product: ProductModel): void {
    this.store.dispatch(CartActions.addProduct({ product }));
  }

  increment(productId: number): void {
    this.store.dispatch(CartActions.incrementItem({ productId }));
  }

  decrement(productId: number): void {
    this.store.dispatch(CartActions.decrementItem({ productId }));
  }

  remove(productId: number): void {
    this.store.dispatch(CartActions.removeItem({ productId }));
  }

  clear(): void {
    this.store.dispatch(CartActions.clearCart());
  }

  checkout(): void {
    this.store.dispatch(CartActions.checkout());
  }
}
