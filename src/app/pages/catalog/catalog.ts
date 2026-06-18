import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ProductModel } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { ProductList } from '../../components/product-list/product-list';

@Component({
  selector: 'app-catalog',
  imports: [ProductList],
  templateUrl: './catalog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Catalog {
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);

  readonly products = signal<ProductModel[]>(this.productService.findAll());

  onAddToCart(product: ProductModel): void {
    this.cart.add(product);
  }
}
