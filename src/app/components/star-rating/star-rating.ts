import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  imports: [],
  templateUrl: './star-rating.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StarRating {
  /** Valoración 0–5 (se redondea para pintar estrellas llenas). */
  readonly rating = input.required<number>();

  /** Nº de reseñas a mostrar junto a las estrellas (opcional). */
  readonly reviews = input<number | null>(null);

  /** Escala fija para renderizar las 5 estrellas en el template. */
  readonly starScale = [1, 2, 3, 4, 5];

  /** Nº de estrellas llenas (entero) a partir de `rating`. */
  readonly filled = computed(() => Math.round(this.rating()));

  /** Etiqueta accesible que resume la valoración. */
  readonly label = computed(() => {
    const base = `${this.rating().toFixed(1)} de 5 estrellas`;
    const reviews = this.reviews();
    return reviews === null ? base : `${base}, ${reviews} reseñas`;
  });
}
