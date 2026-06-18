# 🛒 cartapp — Carrito de compras (Angular 22 + NgRx + Tailwind v4)

Aplicación de e-commerce de demostración con apariencia tipo **Amazon**: catálogo de
productos y carrito de compras con alta/baja de cantidades, eliminación de líneas y un
checkout *dummy*. Construida con **Angular 22** (standalone components + **signals**),
**NgRx (Redux)** para la gestión de estado del carrito con **persistencia de sesión**, y
**Tailwind CSS v4**.

> Este README está escrito como **documentación de traspaso / preparación de entrevista**:
> explica a detalle la arquitectura, los flujos de información, componentes, servicios,
> store NgRx, modelos y rutas, de modo que un programador SR pueda **retomar el proyecto** o
> **explicarlo en una entrevista** sin leer todo el código.

Para una versión extendida en Word (con las mismas capturas) ver
[`docs/flujo-carrito-de-compras.docx`](docs/flujo-carrito-de-compras.docx).

---

## Tabla de contenido

1. [Stack y versiones](#1-stack-y-versiones)
2. [Arranque rápido](#2-arranque-rápido)
3. [Capturas](#3-capturas)
4. [Arquitectura general](#4-arquitectura-general)
5. [Estructura del proyecto](#5-estructura-del-proyecto)
6. [Sistema de diseño (Tailwind v4 `@theme`)](#6-sistema-de-diseño-tailwind-v4-theme)
7. [Modelos de datos](#7-modelos-de-datos)
8. [Servicios y facade](#8-servicios-y-facade)
9. [Gestión de estado con NgRx (Redux)](#9-gestión-de-estado-con-ngrx-redux)
10. [Componentes](#10-componentes)
11. [Rutas y navegación](#11-rutas-y-navegación)
12. [Flujo del carrito (paso a paso)](#12-flujo-del-carrito-paso-a-paso)
13. [Por qué se actualiza "en vivo"](#13-por-qué-se-actualiza-en-vivo)
14. [Persistencia de sesión y el tema del router](#14-persistencia-de-sesión-y-el-tema-del-router)
15. [Pruebas](#15-pruebas)
16. [Convenciones y decisiones de diseño](#16-convenciones-y-decisiones-de-diseño)
17. [Preguntas de entrevista (Q&A)](#17-preguntas-de-entrevista-qa)
18. [Roadmap / pendientes](#18-roadmap--pendientes)

---

## 1. Stack y versiones

| Pieza | Versión / detalle |
|-------|-------------------|
| Angular | **22.0.x** (standalone, sin NgModules) |
| Estado | **NgRx 21** (`@ngrx/store` + `@ngrx/effects` + `@ngrx/store-devtools`) |
| Interop de estado | **Signals** (`store.selectSignal`) + **Observables** (`store.select`) |
| Detección de cambios | `ChangeDetectionStrategy.OnPush` en todos los componentes |
| Estilos | **Tailwind CSS v4** (`@import 'tailwindcss'` + `@theme`), sin `tailwind.config.js` |
| Router | `@angular/router` (`provideRouter`) |
| Test runner | **Vitest** (`ng test`) |
| Build | `@angular/build` (esbuild) |

> ⚠️ **Compatibilidad NgRx ↔ Angular 22.** La última versión de NgRx es **21.1.1**, cuyo
> `peerDependency` declara Angular `^21`. Como el proyecto usa Angular **22**, NgRx se instaló
> con `--legacy-peer-deps`. En runtime funciona sin problemas (NgRx 21 usa APIs estables de
> Angular). No se modificó ninguna versión existente del `package.json`; solo se añadió NgRx.

---

## 2. Arranque rápido

```bash
npm install --legacy-peer-deps   # requerido por el peer de NgRx (ver §1)
npm start                        # = ng serve  → http://localhost:4200/
npm run build                    # build de producción en dist/
npm test                         # pruebas unitarias (Vitest)
```

Rutas disponibles: `/` (catálogo) y `/cart` (carrito). El estado del carrito se **persiste en
`localStorage`**, así que sobrevive a recargas (F5).

---

## 3. Capturas

| Catálogo (`/`) | Carrito (`/cart`) | Checkout (dummy) |
|---|---|---|
| ![Catálogo](docs/img/catalog.png) | ![Carrito](docs/img/cart.png) | ![Confirmación](docs/img/checkout-confirmed.png) |

En el catálogo, al pulsar **“Agregar al carrito”** el badge del navbar sube **en vivo**.
En el carrito se ajustan cantidades (**+ / −**), se elimina y se ve el subtotal. El botón
**“Confirmar compra”** es de demostración: muestra el mensaje de éxito y vacía el carrito.

---

## 4. Arquitectura general

Patrón **Smart / Dumb (container / presentational) + estado centralizado en un store NgRx,
accedido vía un Facade**.

| Capa | Responsabilidad | Piezas |
|------|------------------|--------|
| **Store (NgRx)** | Única fuente de verdad: actions, reducer puro, selectors, effects | `store/cart/*` |
| **Facade** | API simple sobre el store (dispatch + selectores como signals/observables) | `CartService` |
| **Páginas (smart)** | Inyectan el facade, orquestan, conocen el dominio | `Catalog`, `CartPage` |
| **Shell (smart)** | Layout persistente: navbar + `<router-outlet>` | `CartApp` |
| **Componentes (dumb)** | Reciben `input()`, emiten `output()`, sin estado global | `ProductList`, `ProductCard`, `Navbar`, `StarRating`, `ProductThumb` |
| **Modelos** | Formas de datos puras | `ProductModel`, `CartItem` |

**Regla de oro:** ni los componentes ni las páginas importan `Store`, acciones o selectores
directamente — todos pasan por `CartService` (facade). Esto desacopla la UI del store: se podría
cambiar la implementación interna (incluso quitar NgRx) sin tocar componentes.

```mermaid
flowchart TD
    subgraph Catalogo["Pagina Catalog (ruta /)"]
        PC["ProductCard<br/>click -> emit addToCart"] --> PL["ProductList<br/>reemite addToCart"]
        PL --> CAT["Catalog.onAddToCart<br/>cart.add(product)"]
    end

    subgraph Shell["CartApp (shell)"]
        NAV["Navbar<br/>badge = count$ | async"]
    end

    subgraph Carrito["Pagina CartPage (ruta /cart)"]
        CP["+ / - / eliminar / checkout"]
    end

    CAT -->|"cart.add()"| FAC[["CartService (facade)<br/>dispatch + selectores"]]
    CP -->|"increment / decrement / remove / checkout"| FAC
    FAC -->|"store.dispatch(action)"| STORE[("NgRx Store<br/>reducer puro")]
    STORE -->|"selectores (signals/observables)"| FAC
    FAC -->|"count$ / items / subtotal"| NAV
    FAC --> CP
    STORE -.->|"cambios de estado"| EFF["CartEffects<br/>save$ -> localStorage"]
    EFF -.->|"ROOT_EFFECTS_INIT: load$"| STORE

    style STORE fill:#131921,color:#fff
    style FAC fill:#FF9900,color:#000
    style EFF fill:#007185,color:#fff
```

**Clave:** la UI dispara `dispatch(action)` a través del facade; el **reducer puro** produce el
nuevo estado; los **selectores memorizados** recalculan derivados (`count`, `subtotal`); el
facade los expone como **signals** y **observables** que la UI consume; y los **effects**
persisten cada cambio en `localStorage` (sin tocar el reducer).

---

## 5. Estructura del proyecto

```
src/app/
├── app.ts / app.html              # bootstrap root (app-root)
├── app.config.ts                  # provideRouter + provideStore + provideEffects + devtools
├── app.routes.ts                  # rutas '/' y '/cart'
│
├── components/
│   ├── cart-app.ts / .html        # SHELL: navbar + <router-outlet>, badge con count$ | async
│   ├── navbar/                     # dumb: logo, badge, routerLink
│   ├── product-list/               # dumb: grilla, reemite addToCart
│   ├── product-card/               # dumb: tarjeta, origina addToCart
│   ├── product-thumb/              # dumb: miniatura placeholder (reutilizable)
│   └── star-rating/                # dumb: estrellas a partir de un número (reutilizable)
│
├── pages/
│   ├── catalog/                    # smart: catálogo, llama cart.add()
│   └── cart/                        # smart: carrito, +/- / eliminar / checkout
│
├── services/
│   ├── product.service.ts          # findAll() → productos del catálogo
│   ├── cart.service.ts             # ⭐ FACADE sobre el store NgRx (dispatch + selectores)
│   └── cart-storage.service.ts     # persistencia localStorage (SSR-safe + validación)
│
├── store/
│   └── cart/                       # ⭐ Store NgRx del carrito
│       ├── cart.actions.ts         # createActionGroup
│       ├── cart.reducer.ts         # CartState + cartReducer + CART_FEATURE_KEY
│       ├── cart.selectors.ts       # selectCartItems / Count / Subtotal
│       └── cart.effects.ts         # load$ / save$ / checkout$
│
├── models/
│   ├── product.model.ts            # ProductModel
│   └── cart-item.model.ts          # CartItem
│
├── data/products.data.ts          # 26 productos de ejemplo
└── utils/sample-rating.ts         # rating de muestra (funciones puras)
```

Organización **por característica**, una pieza por archivo (convención Angular CLI, prefijo `app`).

---

## 6. Sistema de diseño (Tailwind v4 `@theme`)

En Tailwind v4 **no hay `tailwind.config.js`**: los design tokens viven en CSS dentro de
[`src/styles.css`](src/styles.css), en el bloque `@theme`. Es el **pivote único** de estilos
(paleta tipo Amazon + breakpoints). Cada token genera utilidades automáticamente
(`--color-amazon-orange` → `bg-amazon-orange`, `text-amazon-orange`, …).

```css
@import 'tailwindcss';

@theme {
  --color-amazon-navy:   #131921;  /* barra superior      */
  --color-amazon-orange: #ff9900;  /* acento              */
  --color-amazon-yellow: #ffd814;  /* botón comprar       */
  --color-amazon-link:   #007185;  /* enlaces (teal)      */
  --color-amazon-price:  #b12704;  /* precio (rojo)        */
  --color-amazon-bg:     #eaeded;  /* fondo de página     */
  /* breakpoints estándar: sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536 */
}
```

**Buena práctica del repo:** no hardcodear hex en componentes; usar tokens. Los detalles
*scoped* (hover, `prefers-reduced-motion`) viven en el CSS del componente correspondiente.

---

## 7. Modelos de datos

### `ProductModel` — [`models/product.model.ts`](src/app/models/product.model.ts)
Producto del catálogo: `id`, `name`, `description`, `price`.

### `CartItem` — [`models/cart-item.model.ts`](src/app/models/cart-item.model.ts)
Línea del carrito: asocia un producto con su cantidad. Es una **interface** (forma de datos pura).

```ts
export interface CartItem {
  product: ProductModel;
  quantity: number;
}
```

> **Decisión:** se guarda el producto completo dentro de `CartItem` (no solo el `id`), para que
> el carrito pueda pintar nombre/precio/imagen sin reconsultar el catálogo (KISS).

---

## 8. Servicios y facade

### `ProductService` — [`services/product.service.ts`](src/app/services/product.service.ts)
Acceso a datos del catálogo. Expone `findAll(): ProductModel[]` desde
[`data/products.data.ts`](src/app/data/products.data.ts) (26 productos de ejemplo).

### ⭐ `CartService` (Facade) — [`services/cart.service.ts`](src/app/services/cart.service.ts)

Es la **cara pública del store NgRx**. Los componentes solo conocen este facade: nunca importan
`Store`, acciones ni selectores. Expone el estado en **dos paradigmas** (signals y observables)
y métodos que **despachan acciones**.

```ts
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly store = inject(Store);

  // Observables (RxJS) — ideales con `async` pipe
  readonly items$ = this.store.select(selectCartItems);
  readonly count$ = this.store.select(selectCartCount);
  readonly subtotal$ = this.store.select(selectCartSubtotal);

  // Signals (interop) — ideales con OnPush
  readonly items = this.store.selectSignal(selectCartItems);
  readonly count = this.store.selectSignal(selectCartCount);
  readonly subtotal = this.store.selectSignal(selectCartSubtotal);

  // Dispatchers
  add(product: ProductModel)   { this.store.dispatch(CartActions.addProduct({ product })); }
  increment(productId: number) { this.store.dispatch(CartActions.incrementItem({ productId })); }
  decrement(productId: number) { this.store.dispatch(CartActions.decrementItem({ productId })); }
  remove(productId: number)    { this.store.dispatch(CartActions.removeItem({ productId })); }
  clear()                      { this.store.dispatch(CartActions.clearCart()); }
  checkout()                   { this.store.dispatch(CartActions.checkout()); }
}
```

### `CartStorageService` — [`services/cart-storage.service.ts`](src/app/services/cart-storage.service.ts)
Encapsula `localStorage` (la usan los effects). **SSR-safe** (guarda `isPlatformBrowser`),
**valida el esquema** al leer (descarta líneas corruptas) y usa **clave versionada**
(`cartapp.cart.v1`) para futuras migraciones.

---

## 9. Gestión de estado con NgRx (Redux)

El estado del carrito sigue el ciclo unidireccional de Redux. La lógica que antes vivía en
signals dentro de `CartService` ahora está en un **store** con sus cuatro piezas clásicas.

```mermaid
flowchart LR
    UI["Componente / Página"] -->|"dispatch(action)"| R["Reducer (puro)"]
    R -->|"nuevo estado"| S[("Store")]
    S -->|"selectores"| UI
    A["Actions"] -.-> R
    S -.->|"acciones / cambios"| E["Effects<br/>(side effects)"]
    E -.->|"nuevas acciones"| R
    E <-->|"read / write"| LS[("localStorage")]
```

### 9.1 Actions — [`store/cart/cart.actions.ts`](src/app/store/cart/cart.actions.ts)
Definidas con `createActionGroup` (un grupo, fuente `'Cart'`).

```ts
export const CartActions = createActionGroup({
  source: 'Cart',
  events: {
    'Add Product':     props<{ product: ProductModel }>(),
    'Increment Item':  props<{ productId: number }>(),
    'Decrement Item':  props<{ productId: number }>(),
    'Remove Item':     props<{ productId: number }>(),
    'Clear Cart':      emptyProps(),
    Checkout:          emptyProps(),
    'Load Cart':       emptyProps(),       // sesión
    'Cart Loaded':     props<{ items: CartItem[] }>(),
  },
});
```

### 9.2 Reducer — [`store/cart/cart.reducer.ts`](src/app/store/cart/cart.reducer.ts)
Función **pura e inmutable**: cada handler devuelve un nuevo estado (misma semántica que tenía el
servicio de signals). Estado: `{ items: CartItem[] }`, feature key `'cart'`.

```ts
export const cartReducer = createReducer(
  initialCartState,
  on(CartActions.addProduct, (state, { product }) => { /* +1 si existe, si no añade */ }),
  on(CartActions.incrementItem, (state, { productId }) => ({ ...state, items: /* map +1 */ })),
  on(CartActions.decrementItem, (state, { productId }) => ({ ...state, items: /* map -1, filter>0 */ })),
  on(CartActions.removeItem,    (state, { productId }) => ({ ...state, items: /* filter id */ })),
  on(CartActions.clearCart,     (state) => ({ ...state, items: [] })),
  on(CartActions.cartLoaded,    (state, { items }) => ({ ...state, items })),
);
```

### 9.3 Selectores — [`store/cart/cart.selectors.ts`](src/app/store/cart/cart.selectors.ts)
Derivados **memorizados** (solo recalculan si cambian sus inputs).

```ts
export const selectCartState    = createFeatureSelector<CartState>(CART_FEATURE_KEY);
export const selectCartItems    = createSelector(selectCartState, (s) => s.items);
export const selectCartCount    = createSelector(selectCartItems, (i) => i.reduce((t, x) => t + x.quantity, 0));
export const selectCartSubtotal = createSelector(selectCartItems, (i) => i.reduce((t, x) => t + x.product.price * x.quantity, 0));
```

### 9.4 Effects (side effects + save session) — [`store/cart/cart.effects.ts`](src/app/store/cart/cart.effects.ts)
Aíslan los efectos colaterales (acceso a `localStorage`) del reducer puro.

```ts
@Injectable()
export class CartEffects {
  private readonly actions$ = inject(Actions);
  private readonly store = inject(Store);
  private readonly storage = inject(CartStorageService);

  // Carga la sesión guardada al arrancar la app.
  load$ = createEffect(() => this.actions$.pipe(
    ofType(ROOT_EFFECTS_INIT, CartActions.loadCart),
    map(() => CartActions.cartLoaded({ items: this.storage.read() })),
  ));

  // Persiste en cada CAMBIO DE ESTADO (no por acción). Efecto sin dispatch.
  save$ = createEffect(() => this.store.select(selectCartItems).pipe(
    skip(1), distinctUntilChanged(),
    tap((items) => this.storage.write(items)),
  ), { dispatch: false });

  // Checkout dummy → vaciar el carrito (que a su vez persiste vía save$).
  checkout$ = createEffect(() => this.actions$.pipe(
    ofType(CartActions.checkout),
    map(() => CartActions.clearCart()),
  ));
}
```

**Decisiones SR validadas por el arquitecto:**
- `save$` observa el **estado**, no la lista de acciones → no hay que recordar añadir cada acción
  nueva; cero escrituras redundantes (`distinctUntilChanged`).
- `load$` en `ROOT_EFFECTS_INIT` hidrata el carrito al arrancar (**save session**).
- La persistencia vive en `CartStorageService` (SSR-safe + validación), no embebida en el effect.

### 9.5 Configuración — [`app.config.ts`](src/app/app.config.ts)

```ts
provideStore({ [CART_FEATURE_KEY]: cartReducer }),
provideEffects([CartEffects]),
...(isDevMode() ? [provideStoreDevtools({ maxAge: 25 })] : []),  // devtools solo en dev
```

> **Redux DevTools:** en desarrollo puedes inspeccionar cada acción y viajar en el tiempo con la
> extensión *Redux DevTools* del navegador.

### 9.6 Cómo despachar (dispatch)
La UI nunca llama `store.dispatch` directamente: usa el facade.
`CartPage` → `cart.increment(item.product.id)` → `store.dispatch(CartActions.incrementItem(...))`
→ reducer → selectores → signals/observables → UI.

---

## 10. Componentes

### Mapa rápido

| Componente | Tipo | `input()` | `output()` | Estado |
|------------|------|-----------|------------|--------|
| `CartApp` (shell) | smart | — | — | facade `count$` (observable + async) |
| `Navbar` | dumb | `cartCount` | — | no |
| `Catalog` (page) | smart | — | — | `ProductService`, facade `add()` |
| `ProductList` | dumb | `products` | `addToCart` | no |
| `ProductCard` | dumb | `product` | `addToCart` | no |
| `CartPage` (page) | smart | — | — | facade `items/count/subtotal` (signals) |
| `StarRating` | dumb | `rating`, `reviews` | — | no |
| `ProductThumb` | dumb | `name` | — | no |

### 10.1 `ProductCard` — origina el evento
```ts
readonly product   = input.required<ProductModel>();
readonly addToCart = output<ProductModel>();
onAdd() { this.addToCart.emit(this.product()); }
```

### 10.2 `ProductList` — reemite hacia arriba
```html
@for (product of products(); track product.id) {
  <app-product-card [product]="product" (addToCart)="addToCart.emit($event)" />
}
```
> `@for` exige `track product.id`: identidad estable de cada fila para reusar el DOM.

### 10.3 `Catalog` (page) — despacha al store vía facade
```ts
private readonly cart = inject(CartService);
readonly products = signal<ProductModel[]>(inject(ProductService).findAll());
onAddToCart(product: ProductModel) { this.cart.add(product); }  // → dispatch addProduct
```

### 10.4 `CartApp` (shell) + `Navbar` — contador en vivo con OBSERVABLE
El shell consume el conteo como **observable** con `async` pipe (demostrando el paradigma RxJS):
```ts
// cart-app.ts
readonly cartCount$ = inject(CartService).count$;     // observable del selector
```
```html
<!-- cart-app.html -->
<app-navbar [cartCount]="(cartCount$ | async) ?? 0" />
<main><router-outlet /></main>
```

### 10.5 `CartPage` (page) — sumar, restar, eliminar con SIGNALS
```ts
readonly items     = this.cart.items;       // signal del selector
readonly subtotal  = this.cart.subtotal;    // signal
readonly confirmed = signal(false);         // estado LOCAL de la vista

increment(i: CartItem) { this.cart.increment(i.product.id); }
decrement(i: CartItem) { this.cart.decrement(i.product.id); }
remove(i: CartItem)    { this.cart.remove(i.product.id); }
checkout()             { this.confirmed.set(true); this.cart.checkout(); }  // dispatch Checkout
```
> **Signals + Observables conviven:** el shell usa observables (`async`) y la página usa signals;
> ambos leen los **mismos selectores** del store. Es una demostración intencional de los dos
> paradigmas sobre una única fuente de verdad.

### 10.6 Reutilizables de apoyo
- **`ProductThumb`**: miniatura placeholder (inicial del producto). Reusada en catálogo y carrito.
- **`StarRating`**: pinta 5 estrellas a partir de un número (`rating`, `reviews`). Genérico.

---

## 11. Rutas y navegación

[`app.routes.ts`](src/app/app.routes.ts):

```ts
export const routes: Routes = [
  { path: '',     component: Catalog,  title: 'Productos · cartapp' },
  { path: 'cart', component: CartPage, title: 'Carrito · cartapp' },
  { path: '**',   redirectTo: '' },
];
```

Navegación con `routerLink` (logo → `/`, carrito → `/cart`). El router intercambia el componente
del `<router-outlet>`; **navbar y shell permanecen montados**.

---

## 12. Flujo del carrito (paso a paso)

### 12.1 Agregar al carrito + contador en vivo

```mermaid
sequenceDiagram
    participant U as Usuario
    participant Card as ProductCard
    participant Cat as Catalog
    participant Fac as CartService (facade)
    participant St as NgRx Store
    participant Eff as CartEffects
    participant Nav as Navbar

    U->>Card: click "Agregar al carrito"
    Card->>Cat: emit addToCart(product)
    Cat->>Fac: cart.add(product)
    Fac->>St: dispatch(addProduct)
    Note over St: reducer crea nuevo estado (inmutable)
    St-->>Fac: selectores (count$/items) recalculan
    Fac-->>Nav: count$ | async → badge en vivo
    St-->>Eff: cambio de estado → save$ persiste en localStorage
```

1. El usuario pulsa **“Agregar al carrito”**.
2. `ProductCard` emite `addToCart`; `Catalog.onAddToCart` lo recibe.
3. `Catalog` llama `cart.add(product)` (facade) → `dispatch(addProduct)`.
4. El **reducer** produce el nuevo estado (inmutable).
5. Los **selectores** recalculan `count`/`subtotal`; el badge (observable) se repinta **en vivo**.
6. `save$` detecta el cambio de estado y **persiste** el carrito en `localStorage`.

### 12.2 Ir al carrito y modificar cantidades
1. Clic en el ícono del carrito (`routerLink="/cart"`).
2. El router monta `CartPage`; navbar y shell siguen vivos.
3. `CartPage` lee `items()/count()/subtotal()` (signals) del **mismo store**.
4. **+** → `incrementItem` · **−** → `decrementItem` (elimina si llega a 0) · **Eliminar** → `removeItem`.
5. Cada acción pasa por el reducer; selectores, subtotal y badge se recalculan; `save$` persiste.
6. **“Confirmar compra”** despacha `checkout` → effect `checkout$` → `clearCart` → carrito vacío
   y `localStorage` limpio; la vista muestra el mensaje de éxito.

> Detalle UI: a cantidad **1** el botón “−” se transforma en **ícono de papelera** (como Amazon).

---

## 13. Por qué se actualiza "en vivo"

- **Store + selectores memorizados** — `selectCartCount`/`selectCartSubtotal` se derivan de
  `items`; solo recalculan cuando el estado cambia.
- **Interop con signals/observables** — `store.selectSignal` y `store.select` emiten el nuevo
  valor a quien lo lea (página, navbar) sin “pegamento” manual.
- **OnPush** — con `ChangeDetectionStrategy.OnPush`, Angular refresca un componente cuando un
  signal que lee cambia, llega un input nuevo o el `async` pipe emite. **No escribimos
  `detectChanges()` ni suscriptores manuales.**

Como todo lee del mismo store, un `dispatch` se propaga a catálogo, navbar y carrito a la vez.

> **Inmutabilidad = reactividad correcta.** El reducer siempre devuelve objetos/arrays nuevos; si
> algo “no se actualiza en la UI”, el primer sospechoso es una mutación en sitio.

---

## 14. Persistencia de sesión y el tema del router

- La navegación con **`routerLink` es del lado del cliente**: cambia el componente del outlet sin
  recargar; el store en memoria se conserva.
- Una **recarga completa** (F5 / URL directa) reinicia la app y el store vuelve a su estado
  inicial **en memoria**… pero el effect `load$` corre en `ROOT_EFFECTS_INIT` y **rehidrata** el
  carrito desde `localStorage`. Resultado: **el carrito sobrevive a la recarga** (save session).
- Flujo de persistencia: `save$` escribe en cada cambio de estado; `load$` lee al arrancar;
  `CartStorageService` valida el contenido (datos corruptos se descartan) y es SSR-safe.
- Por eso la navegación interna usa `routerLink` y **nunca** `window.location` (forzaría recarga;
  aun así el estado se recuperaría desde `localStorage`, pero perderíamos la fluidez SPA).

---

## 15. Pruebas

Runner: **Vitest** (`ng test`). Los componentes/servicios que consumen el store reciben
`provideStore({ [CART_FEATURE_KEY]: cartReducer })` (y `provideEffects([CartEffects])` cuando se
prueban efectos).

| Spec | Qué valida |
|------|------------|
| `store/cart/cart.reducer.spec.ts` | Reducer puro: add/increment/decrement (auto-eliminar en 0), remove, clear, cartLoaded |
| `services/cart-storage.service.spec.ts` | Persistencia: round-trip, descarte de datos corruptos, JSON inválido |
| `services/cart.service.spec.ts` | Facade: dispatch → selectores (count/subtotal) |
| `pages/cart/cart-page.spec.ts` | Estado vacío + checkout (con effects) limpia el carrito |
| `pages/catalog/catalog.spec.ts` | Creación + carga de productos |
| `components/cart-app.spec.ts` | Shell se crea (con `provideRouter` + `provideStore`) |
| `app.spec.ts` | Render del shell de navegación |

```bash
npm test    # ng test
```

---

## 16. Convenciones y decisiones de diseño

- **Standalone + signals + OnPush** en todo componente nuevo.
- **NgRx con Facade**: la UI nunca toca `Store` directamente; pasa por `CartService`.
- **Reducer puro e inmutable**; side effects (persistencia) aislados en effects/servicio.
- **`inject()`** sobre constructor injection.
- **Tokens de diseño centralizados** en `@theme` (sin hex hardcodeados en componentes).
- **Accesibilidad**: `aria-label` en steppers/eliminar/carrito, `role="img"` en rating,
  `role="status"` en confirmación, foco visible (navy), `prefers-reduced-motion`.

---

## 17. Preguntas de entrevista (Q&A)

**P: ¿Por qué NgRx si el carrito ya funcionaba con signals?**
R: NgRx aporta un flujo unidireccional auditable (acciones tipadas), DevTools/time-travel,
selectores memorizados, y effects para side effects (persistencia). Escala mejor cuando crecen
las features de estado y varios componentes comparten/derivan el mismo estado.

**P: ¿Qué es el patrón Facade y por qué se usó?**
R: `CartService` es la única superficie pública del store. Los componentes no importan `Store`,
acciones ni selectores; solo llaman métodos del facade. Desacopla la UI de NgRx (se podría
cambiar la implementación sin tocar componentes) y simplifica los tests.

**P: ¿Dónde vive el estado y cómo se modifica?**
R: En el store NgRx (feature `'cart'`). Se modifica **solo** despachando acciones que pasa el
reducer puro; nunca se muta el estado directamente.

**P: ¿Cómo se actualiza el contador "en vivo"?**
R: `selectCartCount` (selector memorizado) alimenta `count$`/`count`; el shell lo consume con
`async` pipe y lo pasa al navbar. Al despachar `addProduct`, el reducer cambia el estado, el
selector recalcula y el badge se repinta. Todo con `OnPush`, sin `detectChanges()`.

**P: ¿Para qué sirven los effects aquí?**
R: Para los side effects: `save$` persiste el carrito en `localStorage` en cada cambio de estado,
`load$` lo rehidrata al arrancar (`ROOT_EFFECTS_INIT`) y `checkout$` traduce el checkout en
vaciar el carrito. El reducer se mantiene puro.

**P: ¿Cómo sobrevive el carrito a una recarga (F5)?**
R: `save$` escribe en `localStorage` y `load$` lee al iniciar. La clave está versionada
(`cartapp.cart.v1`) y los datos se validan al leer (se descartan líneas corruptas).

**P: ¿`withLatestFrom` o persistir por estado?**
R: Se eligió persistir observando el **estado** (`store.select(selectCartItems)` + `skip(1)` +
`distinctUntilChanged`) en vez de por acción. Evita acoplarse a la lista de acciones y elimina
escrituras redundantes (recomendación del arquitecto).

**P: ¿Signals o RxJS con NgRx?**
R: Ambos: `store.selectSignal` (signals, ideal con OnPush) y `store.select` (observables, ideal
con `async`). En esta app conviven a propósito sobre la misma fuente de verdad.

**P: ¿Por qué `--legacy-peer-deps`?**
R: NgRx 21 declara peer Angular `^21` y el proyecto usa Angular 22; el flag salta esa
restricción. NgRx 21 funciona en runtime con Angular 22 (APIs estables).

**P: ¿Cómo escalarías el estado a más features?**
R: `provideState`/`provideEffects` por feature lazy-loaded en sus rutas, un `CartStorageService`
genérico o meta-reducer para persistencia transversal, y acciones `Checkout Success/Failure` para
un checkout real con manejo de errores.

---

## 18. Roadmap / pendientes

- [x] **Estado con NgRx (Redux)**: actions, reducer, selectors, effects.
- [x] **Persistencia de sesión** del carrito en `localStorage` (sobrevive recargas).
- [ ] Checkout real: acciones `Checkout Success/Failure` + manejo de error (hoy es *dummy*).
- [ ] **Mini-carrito** desplegable al pasar el cursor por el ícono.
- [ ] Reemplazar `ProductThumb` por imágenes reales (`image` en `ProductModel`).
- [ ] Buscador y filtros (se removieron del header en esta etapa).
- [ ] `rating`/`reviews` reales (hoy son de muestra deterministas, ver
      [`utils/sample-rating.ts`](src/app/utils/sample-rating.ts)).
- [ ] Migrar a NgRx alineado con Angular 22 cuando exista (quitar `--legacy-peer-deps`).
```
