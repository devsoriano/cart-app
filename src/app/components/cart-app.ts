import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ProductModel } from '../models/product.model';
import { ProductService } from '../services/product.service';

@Component({
  selector: 'cart-app',
  imports: [CurrencyPipe],
  templateUrl: './cart-app.html',
  styleUrl: './cart-app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartApp implements OnInit {
  products: ProductModel[] = [];

  /** Escala fija para renderizar las 5 estrellas en el template. */
  readonly starScale = [1, 2, 3, 4, 5];

  constructor(private service: ProductService) {}

  ngOnInit(): void {
    this.products = this.service.findAll();
  }

  /**
   * Valoración de muestra (3.0–5.0) derivada del id de forma determinista.
   * NOTA: el modelo no incluye `rating`; es solo decorativo para la galería.
   */
  sampleRating(id: number): number {
    return Math.min(5, 3 + ((id * 7) % 21) / 10);
  }

  /** Nº de estrellas llenas (entero) para la valoración de muestra. */
  filledStars(id: number): number {
    return Math.round(this.sampleRating(id));
  }

  /** Nº de reseñas de muestra (determinista) para el look de Amazon. */
  sampleReviews(id: number): number {
    return 24 + ((id * 137) % 1800);
  }
}
