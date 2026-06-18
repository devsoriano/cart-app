import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType, ROOT_EFFECTS_INIT } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { distinctUntilChanged, map, skip, tap } from 'rxjs';
import { CartActions } from './cart.actions';
import { selectCartItems } from './cart.selectors';
import { CartStorageService } from '../../services/cart-storage.service';

/**
 * Efectos del carrito: aíslan los side effects (persistencia) del reducer puro.
 *  - load$    : al iniciar la app (ROOT_EFFECTS_INIT) o LoadCart, hidrata la sesión.
 *  - save$    : persiste en cada CAMBIO DE ESTADO (no por acción), sin dispatch.
 *  - checkout$: el checkout (dummy) se traduce en vaciar el carrito.
 */
@Injectable()
export class CartEffects {
  private readonly actions$ = inject(Actions);
  private readonly store = inject(Store);
  private readonly storage = inject(CartStorageService);

  // Carga la sesión guardada al arrancar o bajo demanda.
  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ROOT_EFFECTS_INIT, CartActions.loadCart),
      map(() => CartActions.cartLoaded({ items: this.storage.read() })),
    ),
  );

  // Persistencia dirigida por ESTADO: desacopla la lista de acciones y evita
  // escrituras redundantes. `skip(1)` ignora el estado inicial vacío.
  save$ = createEffect(
    () =>
      this.store.select(selectCartItems).pipe(
        skip(1),
        distinctUntilChanged(),
        tap((items) => this.storage.write(items)),
      ),
    { dispatch: false },
  );

  // Checkout dummy → vaciar el carrito (clearCart, que a su vez persiste vía save$).
  checkout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CartActions.checkout),
      map(() => CartActions.clearCart()),
    ),
  );
}
