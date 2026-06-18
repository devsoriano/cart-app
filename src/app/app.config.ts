import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { CART_FEATURE_KEY, cartReducer } from './store/cart/cart.reducer';
import { CartEffects } from './store/cart/cart.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),

    // Redux / NgRx
    provideStore({ [CART_FEATURE_KEY]: cartReducer }),
    provideEffects([CartEffects]),
    // DevTools solo en desarrollo (no se incluyen en el bundle de producción).
    ...(isDevMode() ? [provideStoreDevtools({ maxAge: 25 })] : []),
  ],
};
