import { Routes } from '@angular/router';
import { Catalog } from './pages/catalog/catalog';
import { CartPage } from './pages/cart/cart-page';

export const routes: Routes = [
  { path: '', component: Catalog, title: 'Productos · cartapp' },
  { path: 'cart', component: CartPage, title: 'Carrito · cartapp' },
  { path: '**', redirectTo: '' },
];
