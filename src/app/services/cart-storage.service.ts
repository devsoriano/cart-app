import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CartItem } from '../models/cart-item.model';

/** Clave versionada para permitir migraciones futuras del esquema. */
const STORAGE_KEY = 'cartapp.cart.v1';

/**
 * Encapsula la persistencia del carrito en localStorage.
 *  - Guarda de plataforma: no-op fuera del navegador (SSR-safe).
 *  - Validación de esquema al leer: descarta líneas corruptas/antiguas.
 *  - Tolerante a errores (cuota / modo privado / JSON inválido).
 */
@Injectable({ providedIn: 'root' })
export class CartStorageService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  read(): CartItem[] {
    if (!this.isBrowser) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidCartItem) : [];
    } catch {
      return [];
    }
  }

  write(items: CartItem[]): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // almacenamiento no disponible (cuota / modo privado): se ignora.
    }
  }
}

/** Narrowing defensivo: nunca confiar en datos externos (localStorage). */
function isValidCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as { quantity?: unknown; product?: unknown };
  const product = item.product as { id?: unknown; price?: unknown } | undefined;
  return (
    typeof item.quantity === 'number' &&
    item.quantity > 0 &&
    !!product &&
    typeof product.id === 'number' &&
    typeof product.price === 'number'
  );
}
