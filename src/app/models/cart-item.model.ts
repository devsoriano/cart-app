import { ProductModel } from './product.model';

/** Línea del carrito: un producto con su cantidad seleccionada. */
export interface CartItem {
  product: ProductModel;
  quantity: number;
}
