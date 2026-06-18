import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ProductModel } from '../../models/product.model';
import { ProductCard } from '../product-card/product-card';

@Component({
  selector: 'app-product-list',
  imports: [ProductCard],
  templateUrl: './product-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductList {
  /** Productos a listar en la galería. */
  readonly products = input<ProductModel[]>([]);

  /** Se reemite cuando una tarjeta solicita agregar al carrito. */
  readonly addToCart = output<ProductModel>();
}
