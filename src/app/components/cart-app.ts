import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ProductModel } from '../models/product.model';
import { ProductService } from '../services/product.service';
import { Navbar } from './navbar/navbar';
import { ProductList } from './product-list/product-list';

@Component({
  selector: 'cart-app',
  imports: [Navbar, ProductList],
  templateUrl: './cart-app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartApp {
  private readonly service = inject(ProductService);

  readonly products = signal<ProductModel[]>(this.service.findAll());
  readonly cartCount = signal(0);

  onAddToCart(_product: ProductModel): void {
    this.cartCount.update((count) => count + 1);
  }
}
