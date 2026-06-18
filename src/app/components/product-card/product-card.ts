import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ProductModel } from '../../models/product.model';
import { sampleRating, sampleReviews } from '../../utils/sample-rating';
import { StarRating } from '../star-rating/star-rating';
import { ProductThumb } from '../product-thumb/product-thumb';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, StarRating, ProductThumb],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  /** Producto a renderizar. */
  readonly product = input.required<ProductModel>();

  /** Se emite al pulsar "Agregar al carrito". */
  readonly addToCart = output<ProductModel>();

  /** Valoración de muestra derivada del producto (ver utils/sample-rating). */
  readonly rating = computed(() => sampleRating(this.product().id));
  readonly reviews = computed(() => sampleReviews(this.product().id));

  onAdd(): void {
    this.addToCart.emit(this.product());
  }
}
