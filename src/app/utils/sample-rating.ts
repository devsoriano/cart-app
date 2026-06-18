/**
 * Valoraciones de muestra (decorativas) derivadas del id de forma determinista.
 * NOTA: el ProductModel no incluye `rating` ni `reviews`; estas funciones solo
 * generan datos estables para el look de galería. Sustituir por datos reales
 * cuando el backend los provea.
 */

/** Valoración de muestra en el rango 3.0–5.0. */
export function sampleRating(id: number): number {
  return Math.min(5, 3 + ((id * 7) % 21) / 10);
}

/** Nº de estrellas llenas (entero 0–5) para la valoración de muestra. */
export function filledStars(id: number): number {
  return Math.round(sampleRating(id));
}

/** Nº de reseñas de muestra (determinista). */
export function sampleReviews(id: number): number {
  return 24 + ((id * 137) % 1800);
}
