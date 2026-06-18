import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Miniatura placeholder de producto (el modelo aún no tiene `image`).
 * Rellena el contenedor padre; el tamaño se controla desde fuera.
 */
@Component({
  selector: 'app-product-thumb',
  imports: [],
  templateUrl: './product-thumb.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductThumb {
  /** Nombre del producto; se usa la inicial como marcador visual. */
  readonly name = input.required<string>();
}
