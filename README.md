# 🛒 cartapp — Carrito de compras (Angular 22 + NgRx + Tailwind v4)

Aplicación de e-commerce de demostración con apariencia tipo **Amazon**: catálogo de
productos y carrito de compras con alta/baja de cantidades, eliminación de líneas y un
checkout *dummy*. Construida con **Angular 22** (standalone components + **signals**),
**NgRx (Redux)** para la gestión de estado del carrito con **persistencia de sesión**, y
**Tailwind CSS v4**.

> Este README es **documentación de traspaso y de repaso técnico**: explica la arquitectura, los
> flujos de información, componentes, servicios, store NgRx, modelos y rutas. Sirve tanto para
> **retomar el proyecto** como para **repasar conceptos de Angular/NgRx**. Cada sección indica su
> nivel de profundidad; no necesitas leerlo entero para empezar.

## Cómo leer esto según tu nivel

- **JR / primer contacto:** §2 (Arranque) → §3 (Capturas) → §12 (Flujo del carrito). Con eso corres
  la app y entiendes **qué hace**. ¿Te topas con un término nuevo (facade, reducer, hidratar…)?
  Consulta el §19 (Glosario rápido).
- **Mid:** suma §4 (Arquitectura), §8 (Servicios/Facade) y §10 (Componentes) para ver **cómo se
  conecta** todo.
- **SR / repaso técnico:** §9 (NgRx), §13 ("en vivo"), §14 (Persistencia) y §16 (Decisiones)
  concentran el **por qué**. Comprueba tu dominio con la §17 (Autoevaluación).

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
17. [Autoevaluación (preguntas sin respuestas)](#17-autoevaluación-preguntas-sin-respuestas)
18. [Roadmap y deuda técnica](#18-roadmap-y-deuda-técnica)
19. [Glosario rápido](#19-glosario-rápido)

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

**Prerequisitos:** Node **≥ 20.19** (recomendado 22.x LTS) y **npm 11.x** (el repo declara
`"packageManager": "npm@11.12.1"` en [`package.json`](package.json)). Angular 22 + TypeScript 6 no
arrancan en Node 18.

```bash
npm install --legacy-peer-deps   # requerido por el peer de NgRx (ver §1)
npm start                        # = ng serve  → http://localhost:4200/
npm run build                    # build de producción en dist/
npm test                         # pruebas unitarias (Vitest, headless)
```

Rutas disponibles: `/` (catálogo) y `/cart` (carrito). El estado del carrito se **persiste en
`localStorage`**, así que sobrevive a recargas (F5).

> **Formato:** no hay script `lint` configurado todavía (no existe `npm run lint`). Para formatear
> se usa Prettier (`.prettierrc` en la raíz): `npx prettier --write .`.

### Troubleshooting de `--legacy-peer-deps`

- `npm install` **sin** el flag falla con `ERESOLVE` por el peer de NgRx (`@angular ^21` vs Angular
  22 del proyecto, ver §1).
- **Cualquier `npm install <paquete>` futuro también necesita el flag**, o romperá el árbol de deps.
- Para no depender de la memoria, puedes fijarlo en un `.npmrc` en la raíz: `legacy-peer-deps=true`.
  Así `npm install` se vuelve idempotente sin escribir el flag cada vez.
- Si el árbol queda inconsistente: borra `node_modules` y `package-lock.json` y reinstala con el flag.

---

## 3. Capturas

El usuario navega el catálogo, agrega productos, ajusta su carrito y confirma una compra de
demostración.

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
├── app.ts / app.html              # root de bootstrap (selector 'app-root'); solo renderiza <cart-app>
├── app.config.ts                  # provideRouter + provideStore + provideEffects + devtools
├── app.routes.ts                  # rutas '/' y '/cart'
│
├── components/
│   ├── cart-app.ts / .html        # SHELL (selector 'cart-app'): navbar + <router-outlet>, badge con count$ | async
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

> **Dos raíces, no una.** `App` (`app.ts`, selector `app-root`) es el componente que arranca con el
> bootstrap y su única misión es montar `<cart-app>`. `CartApp` (`components/cart-app.ts`, selector
> `cart-app`) es el **shell** real: navbar persistente + `<router-outlet>`. Esta separación deja el
> root de bootstrap trivial y concentra el layout en el shell.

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
Producto del catálogo: `id`, `name`, `description`, `price`. Hoy está declarado como **`class`** con
valores por defecto (no como `interface`). Implicación práctica: los items que vienen de
`localStorage` (`JSON.parse`) son **objetos planos**, nunca instancias de `ProductModel` — funciona
porque nada usa `instanceof`. Normalizarlo a `interface` (coherente con `CartItem`) está en la deuda
técnica del §18.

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

**Límites e implicaciones de `localStorage`** (a tener en cuenta al evolucionar):
- Cupo ~5 MB por origen y **datos no cifrados** → no guardar nada sensible (hoy solo líneas de
  carrito, ok).
- En modo incógnito o con `localStorage` deshabilitado, [`CartStorageService`](src/app/services/cart-storage.service.ts)
  degrada con gracia (es SSR-safe y valida el esquema al leer); el carrito simplemente no persiste.
- **Migración de esquema (`cartapp.cart.v1` → v2):** al cambiar la forma de los datos, leer la clave
  v1, transformar y escribir la v2; mantener la versión en la clave evita romper carritos guardados.
- La persistencia asume que el reducer **siempre devuelve arrays nuevos**: `save$` compara por
  referencia (`distinctUntilChanged`). Si alguien introduce una mutación en sitio, la escritura se
  rompería en silencio (ver §13).

---

## 15. Pruebas

Runner: **Vitest** (`ng test`). Los componentes/servicios que consumen el store reciben
`provideStore({ [CART_FEATURE_KEY]: cartReducer })` (y `provideEffects([CartEffects])` cuando se
prueban efectos).

| Spec | Qué valida |
|------|------------|
| [`store/cart/cart.reducer.spec.ts`](src/app/store/cart/cart.reducer.spec.ts) | Reducer puro: estado inicial, `addProduct` (alta nueva + incremento si ya existe), `decrementItem` (auto-eliminar en 0), `removeItem`, `clearCart`, `cartLoaded` |
| [`services/cart-storage.service.spec.ts`](src/app/services/cart-storage.service.spec.ts) | Persistencia: round-trip, descarte de datos corruptos, JSON inválido |
| [`services/cart.service.spec.ts`](src/app/services/cart.service.spec.ts) | Facade: dispatch → selectores (count/subtotal), decrement a 0, clear |
| [`services/product.service.spec.ts`](src/app/services/product.service.spec.ts) | Servicio de catálogo: se crea correctamente (smoke test) |
| [`pages/cart/cart-page.spec.ts`](src/app/pages/cart/cart-page.spec.ts) | Estado vacío + checkout (con effects) limpia el carrito |
| [`pages/catalog/catalog.spec.ts`](src/app/pages/catalog/catalog.spec.ts) | Creación + carga de productos desde el servicio |
| [`components/cart-app.spec.ts`](src/app/components/cart-app.spec.ts) | Shell se crea (con `provideRouter` + `provideStore`) |
| [`app.spec.ts`](src/app/app.spec.ts) | Render del shell de navegación |

> **Huecos de cobertura conocidos:** los effects `save$` y `load$` **no tienen tests** propios (la
> persistencia se prueba a nivel de `CartStorageService`, no del effect); tampoco se cubre la rama
> SSR (`isPlatformBrowser === false`), porque los tests corren en jsdom. `incrementItem` se ejercita
> indirectamente vía `addProduct`, pero no hay un test del action `incrementItem` aislado. Cerrar
> estos huecos está en el §18.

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

## 17. Autoevaluación (preguntas sin respuestas)

Si puedes responder esto sin volver al código, dominas la app. **No hay respuestas aquí a
propósito**: las pistas están repartidas en las secciones citadas entre paréntesis. Úsalo como
repaso o checklist de comprensión.

### Estado y NgRx

1. ¿Por qué elegir NgRx sobre un servicio con signals para este carrito, y a partir de qué punto de complejidad se justifica? (§9, §16)
2. ¿Dónde vive el estado y cuál es la **única** forma de modificarlo? (§9)
3. ¿Qué garantiza que el reducer sea puro e inmutable, y qué síntoma observarías si se mutara el estado en sitio? (§9.2, §13)
4. ¿Cómo funciona la memoización de un `createSelector` y cuándo se invalida la caché? (§9.3)
5. ¿Por qué `selectCartCount` y `selectCartSubtotal` se derivan de `selectCartItems` en vez de leer el estado completo? (§9.3)

### Effects y side effects

1. ¿Por qué `save$` observa `store.select(selectCartItems)` en lugar de escuchar acciones concretas? ¿Qué se gana y qué se pierde? (§9.4)
2. ¿Qué pasaría si quitaras `skip(1)`? ¿Y si quitaras `distinctUntilChanged()`? (§9.4)
3. ¿Qué significa `{ dispatch: false }` y qué error ocurre si lo omites en un effect que no retorna acción? (§9.4)
4. ¿Por qué `checkout$` traduce `Checkout` en `clearCart` en vez de vaciar el estado dentro de un reducer de checkout? (§9.4)
5. ¿Qué es `ROOT_EFFECTS_INIT` y por qué es el lugar correcto para hidratar la sesión? (§9.4, §14)

### Facade y arquitectura

1. ¿Qué problema concreto resuelve el patrón Facade y qué podrías intercambiar sin tocar componentes? (§4, §8)
2. ¿Por qué el facade expone el estado como signals **y** observables a la vez, y cuándo usarías cada uno? (§8, §10)
3. ¿Cuál es la "regla de oro" sobre quién puede importar `Store`, acciones o selectores? (§4)

### Detección de cambios y reactividad

1. ¿Por qué la UI se actualiza "en vivo" con `OnPush` sin llamar `detectChanges()`? (§13)
2. ¿Qué exige el `@for` con `track product.id` y qué ocurre con el DOM si el `track` es incorrecto? (§10.2)

### Persistencia y SSR

1. ¿Cómo sobrevive el carrito a un F5 y por qué `routerLink` no pierde el estado pero `window.location` sí? (§14)
2. ¿Por qué la clave de `localStorage` está versionada (`cartapp.cart.v1`) y cómo harías una migración v1→v2? (§8, §14)
3. ¿Qué significa "SSR-safe" aquí y qué previene el `isPlatformBrowser`? (§8, §14)
4. Los items rehidratados son objetos planos, no instancias de `ProductModel`: ¿en qué casos esto rompería algo? (§7)

### Testing / QA

1. ¿Cómo pruebas un **reducer puro** sin montar `TestBed` ni el store completo? (§15)
2. ¿Cómo verificas que un reducer respeta la **inmutabilidad** (no muta la entrada)? (§15)
3. ¿Cómo testearías un effect como `save$` (`{ dispatch: false }`, observa estado) y un `load$` disparado por `ROOT_EFFECTS_INIT`? (§9.4, §15)
4. ¿Cómo testeas el **facade** verificando que `dispatch` produce los selectores correctos sin espiar `Store.dispatch`? (§8, §15)
5. ¿Cómo aislarías `CartStorageService` al probar los effects para no depender de `localStorage` real? (§8, §15)
6. ¿Qué pruebas E2E cubrirían el flujo crítico agregar → modificar cantidades → checkout y la persistencia tras F5? (§12, §14)

### Escalabilidad y dependencias

1. ¿Cómo escalarías a múltiples features de estado con lazy loading (`provideState`/`provideEffects` por ruta)? (§9.5, §16)
2. ¿Cuándo introducirías un meta-reducer o `@ngrx/entity` y qué problema resolverían en este carrito? (§9)
3. ¿Qué implica instalar NgRx 21 con `--legacy-peer-deps` sobre Angular 22 y qué riesgo aceptas? (§1, §2)

---

## 18. Roadmap y deuda técnica

### Hecho

- [x] **Estado con NgRx (Redux)**: actions, reducer, selectors, effects.
- [x] **Persistencia de sesión** del carrito en `localStorage` (sobrevive recargas).

### Roadmap (features), por prioridad

- **P0** — Checkout real: acciones `Checkout Success/Failure` + manejo de error (hoy es *dummy*).
- **P1** — **Mini-carrito** desplegable al pasar el cursor por el ícono.
- **P1** — Añadir campo `image` a `ProductModel` y reemplazar `ProductThumb` por imágenes reales
  (el campo `image` **aún no existe** en el modelo).
- **P2** — Buscador y filtros (se removieron del header en esta etapa).
- **P2** — `rating`/`reviews` reales (hoy son de muestra deterministas, ver
  [`utils/sample-rating.ts`](src/app/utils/sample-rating.ts)).

### Deuda técnica conocida

- **Sin linter:** no hay `npm run lint` configurado (ver §2). Considerar `ng add @angular/eslint`.
- **`ProductModel` es `class`**, debería ser `interface` para alinearse con "formas de datos puras"
  (§7).
- **Cobertura de effects:** `save$` y `load$` no tienen tests; falta cubrir la rama SSR (§15).
- **NgRx 21 + Angular 22 vía `--legacy-peer-deps`:** revisar en cada bump de Angular y migrar a una
  versión de NgRx con peer `^22` cuando exista, para quitar el flag (ver §1).

---

## 19. Glosario rápido

Términos que aparecen en el README, en una línea cada uno (pensado para quien llega de JR):

- **Facade (fachada):** clase servicio que es la **única puerta de entrada** al store; la UI llama
  métodos simples y no conoce NgRx por dentro. Aquí es `CartService` (§8).
- **Flujo unidireccional:** los datos van en un solo sentido — la UI **despacha** una acción → el
  reducer produce un estado nuevo → la UI lo lee. Nunca al revés (§9).
- **Reducer puro:** función `(estado, acción) → estado nuevo` que con la misma entrada da la misma
  salida y **no modifica nada externo**; devuelve objetos/arrays **nuevos** (§9.2).
- **Selector memorizado (*memoized*):** guarda su último resultado y solo recalcula si cambian sus
  entradas; evita recomputar `count`/`subtotal` en cada ciclo (§9.3).
- **Effect (side effect):** lógica que reacciona a acciones o cambios de estado para hacer cosas
  "externas" (escribir en `localStorage`), manteniendo el reducer puro (§9.4).
- **`{ dispatch: false }`:** marca un effect que **no** devuelve una acción nueva (solo ejecuta un
  side effect); sin este flag NgRx esperaría una acción y fallaría (§9.4).
- **`ROOT_EFFECTS_INIT`:** acción que NgRx despacha **una vez** al arrancar los effects; la usamos
  como "evento de inicio de app" para rehidratar el carrito (§9.4).
- **Hidratar / rehidratar:** reconstruir el estado en memoria a partir de datos guardados (aquí,
  leer el carrito desde `localStorage` al arrancar) (§14).
- **SSR-safe:** código que no asume que existe el navegador; en render de servidor no hay
  `localStorage`, así que se protege con `isPlatformBrowser` (§8, §14).
- **`OnPush`:** estrategia de detección de cambios que solo revisa un componente cuando cambia una
  referencia de input, emite un signal que lee, o el `async` pipe emite (§13).
- **Smart / Dumb (container / presentational):** los componentes *smart* conocen el dominio e
  inyectan servicios; los *dumb* solo reciben `input()` y emiten `output()` (§4, §10).
