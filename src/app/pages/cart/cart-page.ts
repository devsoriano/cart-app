import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { CartItem } from '../../models/cart-item.model';
import { ProductThumb } from '../../components/product-thumb/product-thumb';

@Component({
  selector: 'app-cart-page',
  imports: [CurrencyPipe, RouterLink, ProductThumb],
  templateUrl: './cart-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage {
  private readonly cart = inject(CartService);

  readonly items = this.cart.items;
  readonly count = this.cart.count;
  readonly subtotal = this.cart.subtotal;

  /** Bandera de compra confirmada (flujo dummy, sin backend). */
  readonly confirmed = signal(false);

  increment(item: CartItem): void {
    this.cart.increment(item.product.id);
  }

  decrement(item: CartItem): void {
    this.cart.decrement(item.product.id);
  }

  remove(item: CartItem): void {
    this.cart.remove(item.product.id);
  }

  /** Checkout dummy: marca la compra como confirmada y despacha la acción
   *  Checkout (el efecto checkout$ vacía el carrito y persiste la sesión). */
  checkout(): void {
    this.confirmed.set(true);
    this.cart.checkout();
  }
}
