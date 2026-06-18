import { Injectable, computed, signal } from '@angular/core';
import { ProductModel } from '../models/product.model';
import { CartItem } from '../models/cart-item.model';

/**
 * Fuente única del estado del carrito (signals). Todas las mutaciones son
 * inmutables: se devuelven arrays/objetos nuevos en cada actualización.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>([]);

  /** Líneas del carrito (solo lectura). */
  readonly items = this._items.asReadonly();

  /** Nº total de unidades (suma de cantidades). */
  readonly count = computed(() => this._items().reduce((total, item) => total + item.quantity, 0));

  /** Importe total del carrito. */
  readonly subtotal = computed(() =>
    this._items().reduce((total, item) => total + item.product.price * item.quantity, 0),
  );

  /** Agrega un producto; si ya existe, incrementa su cantidad. */
  add(product: ProductModel): void {
    this._items.update((items) => {
      const exists = items.some((item) => item.product.id === product.id);
      if (exists) {
        return items.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...items, { product, quantity: 1 }];
    });
  }

  /** Suma una unidad a un producto del carrito. */
  increment(productId: number): void {
    this._items.update((items) =>
      items.map((item) =>
        item.product.id === productId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );
  }

  /** Resta una unidad; si la cantidad llega a 0, elimina la línea. */
  decrement(productId: number): void {
    this._items.update((items) =>
      items
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  /** Elimina por completo una línea del carrito. */
  remove(productId: number): void {
    this._items.update((items) => items.filter((item) => item.product.id !== productId));
  }

  /** Vacía el carrito. */
  clear(): void {
    this._items.set([]);
  }
}
