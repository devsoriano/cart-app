import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar/navbar';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'cart-app',
  imports: [Navbar, RouterOutlet, AsyncPipe],
  templateUrl: './cart-app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartApp {
  private readonly cart = inject(CartService);

  /** Conteo del carrito como OBSERVABLE (se consume con async pipe). */
  readonly cartCount$ = this.cart.count$;
}
