import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar/navbar';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'cart-app',
  imports: [Navbar, RouterOutlet],
  templateUrl: './cart-app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartApp {
  private readonly cart = inject(CartService);

  /** Conteo del carrito para el badge del navbar. */
  readonly cartCount = this.cart.count;
}
