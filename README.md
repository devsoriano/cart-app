# 🛒 cartapp — Carrito de compras (Angular 22 + Tailwind v4)

Aplicación de e-commerce de demostración con apariencia tipo **Amazon**: catálogo de
productos y carrito de compras con alta/baja de cantidades, eliminación de líneas y un
checkout *dummy*. Construida con **Angular 22** (standalone components + **signals**) y
**Tailwind CSS v4**.

> Este README está escrito como **documentación de traspaso / preparación de entrevista**:
> explica a detalle la arquitectura, los flujos de información, componentes, servicios,
> modelos y rutas, de modo que un programador SR pueda **retomar el proyecto** o **explicarlo
> en una entrevista** sin leer todo el código.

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
8. [Servicios](#8-servicios)
9. [Componentes](#9-componentes)
10. [Rutas y navegación](#10-rutas-y-navegación)
11. [Flujo del carrito (paso a paso)](#11-flujo-del-carrito-paso-a-paso)
12. [Por qué se actualiza "en vivo"](#12-por-qué-se-actualiza-en-vivo)
13. ["Considera el tema del router" (estado vs. recarga)](#13-considera-el-tema-del-router-estado-vs-recarga)
14. [Pruebas](#14-pruebas)
15. [Convenciones y decisiones de diseño](#15-convenciones-y-decisiones-de-diseño)
16. [Preguntas de entrevista (Q&A)](#16-preguntas-de-entrevista-qa)
17. [Roadmap / pendientes](#17-roadmap--pendientes)

---

## 1. Stack y versiones

| Pieza | Versión / detalle |
|-------|-------------------|
| Angular | **22.0.x** (standalone, sin NgModules) |
| Estado | **Signals** (`signal`, `computed`) — sin RxJS para el carrito |
| Detección de cambios | `ChangeDetectionStrategy.OnPush` en todos los componentes |
| Estilos | **Tailwind CSS v4** (`@import 'tailwindcss'` + `@theme`), sin `tailwind.config.js` |
| Router | `@angular/router` (`provideRouter`) |
| Test runner | **Vitest** (`ng test`) |
| Build | `@angular/build` (esbuild) |

> ⚠️ **No se cambian versiones de dependencias.** Cualquier mejora respeta el `package.json` actual.

---

## 2. Arranque rápido

```bash
npm install        # instala dependencias
npm start          # = ng serve  → http://localhost:4200/
npm run build      # build de producción en dist/
npm test           # pruebas unitarias (Vitest)
```

Rutas disponibles: `/` (catálogo) y `/cart` (carrito).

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

Patrón **Smart / Dumb (container / presentational) + estado centralizado en un servicio**.

| Capa | Responsabilidad | Piezas |
|------|------------------|--------|
| **Servicio (estado)** | Única fuente de verdad del carrito + lógica de negocio | `CartService` |
| **Páginas (smart)** | Inyectan servicios, orquestan, conocen el dominio | `Catalog`, `CartPage` |
| **Shell (smart)** | Layout persistente: navbar + `<router-outlet>` | `CartApp` |
| **Componentes (dumb)** | Reciben `input()`, emiten `output()`, sin servicios | `ProductList`, `ProductCard`, `Navbar`, `StarRating`, `ProductThumb` |
| **Modelos** | Formas de datos puras | `ProductModel`, `CartItem` |

**Regla de oro:** los componentes *dumb* **nunca** inyectan `CartService`. Solo emiten
eventos hacia arriba; quien inyecta el servicio es la **página** (smart). Esto mantiene los
componentes reutilizables y testeables de forma aislada.

```mermaid
flowchart TD
    subgraph Catalogo["Pagina Catalog (ruta /)"]
        PC["ProductCard<br/>click -> emit addToCart"] --> PL["ProductList<br/>reemite addToCart"]
        PL --> CAT["Catalog.onAddToCart<br/>cart.add(product)"]
    end

    subgraph Shell["CartApp (shell, siempre visible)"]
        NAV["Navbar<br/>badge = cartCount"]
    end

    subgraph Carrito["Pagina CartPage (ruta /cart)"]
        CP["+ / - / eliminar / checkout"]
    end

    CAT -->|muta _items| SVC[("CartService<br/>_items: signal<br/>count / subtotal: computed")]
    SVC -->|count| NAV
    SVC -->|items, count, subtotal| CP
    CP -->|increment/decrement/remove| SVC

    style SVC fill:#131921,color:#fff
    style NAV fill:#FF9900,color:#000
```

**Clave:** no hay “push” manual de datos entre componentes. `count` y `subtotal` son
`computed` que dependen de `_items`. Cuando `_items` cambia, Angular recalcula los derivados
y refresca **solo** las vistas que los leen (catálogo, navbar y carrito a la vez).

---

## 5. Estructura del proyecto

```
src/app/
├── app.ts / app.html              # bootstrap root (app-root)
├── app.config.ts                  # provideRouter(routes)
├── app.routes.ts                  # rutas '/' y '/cart'
│
├── components/
│   ├── cart-app.ts / .html        # SHELL: navbar + <router-outlet>, lee cart.count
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
│   └── cart.service.ts             # ⭐ estado del carrito (signals)
│
├── models/
│   ├── product.model.ts            # ProductModel
│   └── cart-item.model.ts          # CartItem
│
├── data/
│   └── products.data.ts            # 26 productos de ejemplo
│
└── utils/
    └── sample-rating.ts            # rating de muestra (funciones puras)
```

Organización **por característica/componente**, una pieza por archivo (convención Angular CLI,
prefijo `app`).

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
*scoped* (hover, `prefers-reduced-motion`) viven en el CSS del componente correspondiente
(p. ej. `product-card.css`).

---

## 7. Modelos de datos

### `ProductModel` — [`models/product.model.ts`](src/app/models/product.model.ts)
Producto del catálogo: `id`, `name`, `description`, `price`.

### `CartItem` — [`models/cart-item.model.ts`](src/app/models/cart-item.model.ts)
Línea del carrito: asocia un producto con su cantidad. Es una **interface** (forma de datos
pura, sin runtime).

```ts
export interface CartItem {
  product: ProductModel;
  quantity: number;
}
```

> **Decisión:** se guarda el producto completo dentro de `CartItem` (no solo el `id`), para
> que el carrito pueda pintar nombre/precio/imagen sin reconsultar el catálogo. Para un carrito
> pequeño es lo más simple (KISS); en un sistema grande se guardaría `productId` y se resolvería
> por referencia.

---

## 8. Servicios

### `ProductService` — [`services/product.service.ts`](src/app/services/product.service.ts)
Acceso a datos del catálogo. Expone `findAll(): ProductModel[]` desde
[`data/products.data.ts`](src/app/data/products.data.ts) (26 productos de ejemplo).

### ⭐ `CartService` — [`services/cart.service.ts`](src/app/services/cart.service.ts)

**El corazón del flujo.** Singleton (`providedIn: 'root'`) que mantiene el estado en un signal
privado y expone derivados de solo lectura. **Toda mutación es inmutable**: cada método
devuelve arrays/objetos nuevos, nunca modifica los existentes.

```ts
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>([]);

  readonly items    = this._items.asReadonly();                 // solo lectura
  readonly count    = computed(() =>                            // unidades totales
    this._items().reduce((t, i) => t + i.quantity, 0));
  readonly subtotal = computed(() =>                            // importe total
    this._items().reduce((t, i) => t + i.product.price * i.quantity, 0));
}
```

| Método | Qué hace | Detalle clave |
|--------|----------|---------------|
| `add(product)` | Agrega; si ya existe, **+1** | Evita duplicados (busca por `product.id`) |
| `increment(id)` | +1 a la línea | `map` inmutable |
| `decrement(id)` | −1 a la línea | Si llega a **0**, elimina la línea (`filter > 0`) |
| `remove(id)` | Elimina la línea completa | `filter` por id distinto |
| `clear()` | Vacía el carrito | Usado por el checkout dummy |

```ts
add(product: ProductModel): void {
  this._items.update((items) => {
    const exists = items.some((i) => i.product.id === product.id);
    if (exists) {
      return items.map((i) =>
        i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
    }
    return [...items, { product, quantity: 1 }];
  });
}
```

> **Por qué inmutable:** los signals detectan cambios comparando **referencias**. Si mutáramos
> el array en sitio (`items[0].quantity++`), la referencia no cambia y la UI **no se enteraría**.
> Por eso se crean copias con `{ ...i }` y `[...items]`.

---

## 9. Componentes

### Mapa rápido

| Componente | Tipo | `input()` | `output()` | Inyecta servicio |
|------------|------|-----------|------------|------------------|
| `CartApp` (shell) | smart | — | — | `CartService` (lee `count`) |
| `Navbar` | dumb | `cartCount` | — | no |
| `Catalog` (page) | smart | — | — | `ProductService`, `CartService` |
| `ProductList` | dumb | `products` | `addToCart` | no |
| `ProductCard` | dumb | `product` | `addToCart` | no |
| `CartPage` (page) | smart | — | — | `CartService` |
| `StarRating` | dumb | `rating`, `reviews` | — | no |
| `ProductThumb` | dumb | `name` | — | no |

### 9.1 `ProductCard` — origina el evento
Recibe un `product` y expone un `output addToCart`. No conoce el carrito: solo avisa “quieren
agregar este producto”.

```ts
readonly product   = input.required<ProductModel>();
readonly addToCart = output<ProductModel>();
onAdd() { this.addToCart.emit(this.product()); }
```

### 9.2 `ProductList` — reemite hacia arriba
Renderiza la grilla de `ProductCard` y reenvía cada evento sin tocar el dato.

```html
@for (product of products(); track product.id) {
  <app-product-card [product]="product" (addToCart)="addToCart.emit($event)" />
}
```
> `@for` exige `track product.id`: da identidad estable a cada fila para reusar el DOM y no
> “desordenar” el estado interno al reordenar/insertar. Usar el índice sería un error clásico.

### 9.3 `Catalog` (page) — aquí entra el servicio
Primera capa que conoce el dominio. Traduce el evento en una acción real sobre el carrito.

```ts
private readonly cart = inject(CartService);
readonly products = signal<ProductModel[]>(inject(ProductService).findAll());
onAddToCart(product: ProductModel) { this.cart.add(product); }
```

### 9.4 `CartApp` (shell) + `Navbar` — el contador en vivo
El shell es el layout permanente (navbar + `<router-outlet>`). Lee `cart.count` y lo pasa al
navbar por `input`.

```ts
// cart-app.ts
readonly cartCount = inject(CartService).count;   // referencia al computed
```
```html
<!-- cart-app.html -->
<app-navbar [cartCount]="cartCount()" />
<main><router-outlet /></main>

<!-- navbar.html: badge + navegación -->
<a routerLink="/cart"><span class="badge">{{ cartCount() }}</span></a>
```

### 9.5 `CartPage` (page) — sumar, restar, eliminar
Lee los signals del servicio y delega cada acción de UI en un método del servicio.

```ts
readonly items     = this.cart.items;      // solo lectura
readonly subtotal  = this.cart.subtotal;   // computed
readonly confirmed = signal(false);        // estado LOCAL de la vista

increment(i: CartItem) { this.cart.increment(i.product.id); }
decrement(i: CartItem) { this.cart.decrement(i.product.id); }
remove(i: CartItem)    { this.cart.remove(i.product.id); }
checkout()             { this.confirmed.set(true); this.cart.clear(); }  // DUMMY
```
> **Estado local vs. dominio:** `confirmed` vive en la página (solo importa mientras estás en el
> carrito). `items/count/subtotal` viven en el servicio porque se comparten. Saber dónde colocar
> cada estado es una decisión SR.

### 9.6 Reutilizables de apoyo
- **`ProductThumb`**: miniatura placeholder (inicial del producto). Reusada en catálogo y carrito.
- **`StarRating`**: pinta 5 estrellas a partir de un número (`rating`, `reviews`). Genérico.

---

## 10. Rutas y navegación

[`app.routes.ts`](src/app/app.routes.ts):

```ts
export const routes: Routes = [
  { path: '',     component: Catalog,  title: 'Productos · cartapp' },
  { path: 'cart', component: CartPage, title: 'Carrito · cartapp' },
  { path: '**',   redirectTo: '' },
];
```

La navegación se hace con `routerLink` (logo → `/`, carrito → `/cart`). El router intercambia
el componente del `<router-outlet>`; **navbar y shell permanecen montados** (no se recargan).

---

## 11. Flujo del carrito (paso a paso)

### 11.1 Agregar al carrito + contador en vivo

```mermaid
sequenceDiagram
    participant U as Usuario
    participant Card as ProductCard
    participant List as ProductList
    participant Cat as Catalog (page)
    participant Svc as CartService
    participant Shell as CartApp (shell)
    participant Nav as Navbar

    U->>Card: click "Agregar al carrito"
    Card->>List: emit addToCart(product)
    List->>Cat: (addToCart) reemitido
    Cat->>Svc: cart.add(product)
    Note over Svc: _items se actualiza (inmutable)<br/>count/subtotal se invalidan
    Svc-->>Shell: count() recalculado
    Shell-->>Nav: [cartCount] nuevo valor
    Nav-->>U: badge se repinta (en vivo)
```

1. El usuario pulsa **“Agregar al carrito”** en una tarjeta.
2. `ProductCard.onAdd()` → `addToCart.emit(product)`.
3. `ProductList` reemite; `Catalog.onAddToCart(product)` lo recibe.
4. `Catalog` llama `cart.add(product)` → el servicio actualiza `_items` (inmutable).
5. `count` y `subtotal` quedan invalidados y se recalculan al leerse.
6. El shell lee `cartCount()` y lo pasa al navbar → el **badge sube de inmediato**, sin recargar.

### 11.2 Ir al carrito y modificar cantidades
1. Clic en el ícono del carrito (`routerLink="/cart"`).
2. El router monta `CartPage`; navbar y shell siguen vivos.
3. `CartPage` lee `items()`, `count()`, `subtotal()` del **mismo** `CartService`.
4. **+** → `increment(id)` · **−** → `decrement(id)` (elimina si llega a 0) · **Eliminar** → `remove(id)`.
5. Cada cambio actualiza `_items`; subtotal, total por línea y badge se recalculan al unísono.
6. **“Confirmar compra”** (dummy) muestra el mensaje de éxito y vacía el carrito con `clear()`.

> Detalle UI: en el control de cantidad, a cantidad **1** el botón “−” se transforma en **ícono
> de papelera** (igual que Amazon).

---

## 12. Por qué se actualiza "en vivo"

Tres mecanismos de Angular se combinan:

- **Signals** — `_items` es una fuente reactiva. Leerlo en un template o `computed` crea una
  dependencia automática.
- **Computed** — `count` y `subtotal` se derivan de `_items`; se memorizan y solo se recalculan
  cuando su dependencia cambia (no en cada render).
- **OnPush + signals** — con `ChangeDetectionStrategy.OnPush`, Angular solo revisa un componente
  cuando un signal que lee cambió, llega un input nuevo o dispara un evento. Eficiente y
  predecible. **No escribimos suscriptores ni `detectChanges()`.**

Como todos comparten el mismo singleton, un cambio en el servicio se propaga a tres lugares a la
vez (catálogo, navbar, carrito) sin “pegamento” adicional.

> **Inmutabilidad = reactividad correcta.** Si algo “no se actualiza en la UI”, el primer
> sospechoso siempre es una mutación en sitio.

---

## 13. "Considera el tema del router" (estado vs. recarga)

- La navegación con **`routerLink` es del lado del cliente**: cambia el componente del outlet
  **sin recargar** la página, por lo que el singleton `CartService` y su estado en memoria
  **se conservan**.
- Una **recarga completa** (F5 o entrar por URL directa a `/cart`) **reinicia** la app Angular y
  el servicio vuelve a `[]`: el carrito aparece vacío. Es el comportamiento esperado de un estado
  solo-en-memoria.
- **Implicación SR:** si se requiere persistencia entre recargas, se añade `localStorage` (o
  backend) sincronizando el signal `_items`. Por eso la navegación interna usa `routerLink` y
  nunca `window.location`, que forzaría recarga y pérdida de estado.

---

## 14. Pruebas

Runner: **Vitest** (`ng test`). Cobertura actual:

| Spec | Qué valida |
|------|------------|
| `cart.service.spec.ts` | Lógica pura: add/increment/decrement (auto-eliminar en 0), remove, subtotal, count, clear |
| `catalog.spec.ts` | Creación + carga de productos |
| `cart-page.spec.ts` | Creación, estado vacío, checkout dummy limpia el carrito |
| `cart-app.spec.ts` | Shell se crea (con `provideRouter`) |
| `app.spec.ts` | Render del shell de navegación |

```bash
npm test    # ng test
```

---

## 15. Convenciones y decisiones de diseño

- **Standalone + signals + OnPush** en todo componente nuevo.
- **`inject()`** sobre constructor injection; `signal()/computed()` sobre estado mutable.
- **Smart/Dumb**: las páginas inyectan servicios; los componentes presentacionales solo
  `input()/output()`.
- **Inmutabilidad** en todas las mutaciones de estado (regla del estándar del equipo).
- **Tokens de diseño centralizados** en `@theme` (sin hex hardcodeados en componentes).
- **Accesibilidad**: `aria-label` en steppers/eliminar/carrito, `role="img"` en rating,
  `role="status"` en confirmación, foco visible (navy), `prefers-reduced-motion`.

---

## 16. Preguntas de entrevista (Q&A)

Respuestas cortas y “de pizarrón” a las preguntas típicas sobre este flujo.

**P: ¿Dónde vive el estado del carrito y por qué?**
R: En un servicio singleton (`CartService`, `providedIn: 'root'`) con signals. Centraliza la
lógica, se comparte entre páginas y evita duplicar estado en componentes.

**P: ¿Cómo se actualiza el contador sin recargar?**
R: `count` es un `computed` sobre el signal `_items`. Al cambiar `_items`, el computed se
invalida; el shell lo lee y lo pasa al navbar por `input`. Detección de cambios automática con
`OnPush` + signals.

**P: Al navegar al carrito, ¿cómo llegan los datos?**
R: No se pasan por la ruta ni por parámetros. `CartPage` inyecta el **mismo** `CartService`. El
router solo cambia el componente visible; el estado es independiente de la navegación.

**P: ¿Por qué todo es inmutable?**
R: Los signals detectan cambios por **referencia**. Mutar en sitio no cambiaría la referencia y
la UI no reaccionaría. Por eso `add/increment/decrement` devuelven copias nuevas (`{ ...i }`,
`[...items]`).

**P: ¿Por qué los componentes "dumb" no inyectan el servicio?**
R: Para mantenerlos reutilizables y testeables. Solo emiten `output()`; la página (smart) decide
qué hacer. Es el patrón Smart/Dumb (container/presentational).

**P: ¿Qué pasa al restar hasta 0?**
R: `decrement()` filtra las líneas con `quantity > 0`, así que al llegar a 0 la línea desaparece.
En la UI, a cantidad 1 el botón “−” se transforma en ícono de papelera.

**P: ¿Por qué `@for` necesita `track`?**
R: Da identidad estable a cada fila para reutilizar el DOM y no perder estado al
reordenar/insertar. Se usa `product.id`, nunca el índice.

**P: ¿Por qué signals en lugar de RxJS para el carrito?**
R: El estado del carrito es sincrónico y local a la app; los signals dan reactividad fina,
integración directa con `OnPush` y menos boilerplate que un `BehaviorSubject` + `async` pipe.
RxJS seguiría siendo la opción para flujos asíncronos (HTTP, websockets).

**P: ¿Cómo escalarías esto a producción?**
R: Persistir `_items` en `localStorage`/backend, mover el rating de muestra a datos reales,
añadir `image` al modelo, un `CartService` con `HttpClient` para sincronizar, y guards/resolvers
en las rutas si el carrito requiere sesión.

---

## 17. Roadmap / pendientes

- [ ] **Persistencia** del carrito en `localStorage` (sobrevivir recargas — ver §13).
- [ ] **Mini-carrito** desplegable al pasar el cursor por el ícono.
- [ ] Reemplazar `ProductThumb` por imágenes reales (`image` en `ProductModel`).
- [ ] Flujo de checkout real (hoy es *dummy*).
- [ ] Buscador y filtros (se removieron del header en esta etapa).
- [ ] Datos de `rating`/`reviews` reales (hoy son de muestra deterministas, ver
      [`utils/sample-rating.ts`](src/app/utils/sample-rating.ts)).
