# Arquitectura Onion + Feature-Based + SCREAM

## Presentación técnica — Next.js + TypeScript

---

# Patrones arquitectónicos utilizados

| # | Patrón | Dónde se ve |
|---|--------|-------------|
| 1 | **Onion Architecture** | Capas `domain → application → infrastructure → ui → app` con dependencias hacia adentro |
| 2 | **Feature-Based** | Todo agrupado por feature: `features/catalog/` con su propia domain, application, infra, ui |
| 3 | **SCREAM** | Las carpetas gritan la intención: `entities/`, `use-cases/`, `repositories/`, `value-objects/` |
| 4 | **Ports & Adapters** | `RepositorioProducto` (puerto) implementado por `RepositorioProductoMock` y `RepositorioProductoDjango` (adaptadores) |
| 5 | **Repository Pattern** | Puerto en domain, implementación concreta en infrastructure |
| 6 | **Dependency Injection** | La página inyecta el repo en el caso de uso: `listarProductos(repositorioProductoMock)` |
| 7 | **DTO Pattern** | `ProductoDTO` desacopla la entidad de dominio de lo que recibe la UI |
| 8 | **Value Object** | `Precio` — inmutable, sin identidad, con validación propia |
| 9 | **Entity** | `Producto` — tiene identidad (`id`), mutable en sus atributos |
| 10 | **Use Case / Interactor** | `listarProductos` — orquesta el flujo de aplicación sin conocer infraestructura |
| 11 | **Mapper / Data Mapper** | `MapeadorProducto → aProducto()` convierte JSON externo a entidad de dominio |
| 12 | **Factory Functions** | `crearPrecio()`, `crearProducto()` — encapsulan creación y validación |
| 13 | **Module Pattern** | Cada archivo exporta un tipo + sus funciones asociadas (estilo funcional) |

---

# Estructura real del proyecto

```
src/
├── app/                          ← Next.js App Router (orquestación)
│   └── productos/
│       └── page.tsx              ← inyecta dependencias y renderiza
│
├── features/                     ← Feature-Based: una carpeta por caso de negocio
│   └── catalog/                  ← Feature "catálogo de productos"
│       │
│       ├── domain/               ← ⬤ Núcleo: sin dependencias externas
│       │   ├── entities/
│       │   │   └── Producto.ts
│       │   ├── value-objects/
│       │   │   └── Precio.ts
│       │   └── ports/
│       │       └── RepositorioProducto.ts
│       │
│       ├── application/          ← ⬤ Casos de uso: conoce el dominio, no la infra
│       │   ├── dto/
│       │   │   └── ProductoDTO.ts
│       │   └── use-cases/
│       │       └── ListarProductos.ts
│       │
│       ├── infraestructure/      ← ⬤ Adaptadores: implementaciones concretas
│       │   ├── http/
│       │   │   └── clienteDjango.ts
│       │   ├── mappers/
│       │   │   └── MapeadorProducto.ts
│       │   └── repositories/
│       │       ├── RepositorioProductoMock.ts
│       │       └── RepositorioProductoDjango.ts
│       │
│       └── ui/                   ← ⬤ Componentes React de la feature
│           └── ListaProductos.tsx
│
└── shared/                       ← Código compartido entre features
```

---

# Regla de dependencias (Onion)

```
  ┌──────────────────────────────────────────┐
  │                  app/                     │
  │  ┌────────────────────────────────────┐  │
  │  │              ui/                    │  │
  │  │  ┌──────────────────────────────┐  │  │
  │  │  │        infraestructure/      │  │  │
  │  │  │  ┌────────────────────────┐  │  │  │
  │  │  │  │     application/       │  │  │  │
  │  │  │  │  ┌──────────────────┐  │  │  │  │
  │  │  │  │  │     domain/      │  │  │  │  │
  │  │  │  │  │  (cero deps)     │  │  │  │  │
  │  │  │  │  └──────────────────┘  │  │  │  │
  │  │  │  └────────────────────────┘  │  │  │
  │  │  └──────────────────────────────┘  │  │
  │  └────────────────────────────────────┘  │
  └──────────────────────────────────────────┘

  → Las dependencias siempre apuntan hacia adentro
  → Domain no conoce a nadie
  → Application conoce solo a Domain
  → Infrastructure conoce a Domain + Application
  → UI conoce a Application
  → App conoce a todo (punto de composición)
```

---

# 1. Domain — El núcleo (sin dependencias)

### Value Object (`domain/value-objects/Precio.ts`)

```typescript
export type Precio = {
  readonly cantidad: number;
  readonly moneda: string;
};

export function crearPrecio(cantidad: number, moneda: string): Precio {
  if (cantidad <= 0) throw new Error('El precio debe ser positivo');
  return { cantidad, moneda };
}
```

> **Qué resuelve:** Validación encapsulada. Nadie puede crear un precio inválido. Inmutable, sin ID.

### Entity (`domain/entities/Producto.ts`)

```typescript
import type { Precio } from '../value-objects/Precio';

export type Producto = {
  readonly id: string;   // ← identidad única
  nombre: string;        // mutable
  precio: Precio;        // mutable (se reemplaza el VO entero)
  enStock: boolean;
};

export function crearProducto(id: string, nombre: string, precio: Precio, enStock: boolean): Producto {
  if (!nombre || nombre.length < 2) throw new Error('Nombre muy corto');
  return { id, nombre, precio, enStock };
}
```

> **Qué resuelve:** El producto siempre nace válido. La factory `crearProducto` es el único punto de entrada.

### Port / Contract (`domain/ports/RepositorioProducto.ts`)

```typescript
import type { Producto } from '../entities/Producto';

export type RepositorioProducto = {
  obtenerTodos(): Promise<Producto[]>;
};
```

> **Qué resuelve:** Define QUÉ necesita el dominio, sin decir CÓMO. Inversión de dependencias: el dominio no depende de HTTP, DB, ni fetch.

---

# 2. Application — Casos de uso

### DTO (`application/dto/ProductoDTO.ts`)

```typescript
export type ProductoDTO = {
  id: string;
  nombre: string;
  precioCantidad: number;
  precioMoneda: string;
  enStock: boolean;
};
```

> **Qué resuelve:** La UI recibe datos planos, no entidades. Si la entidad cambia, el DTO absorbe el impacto.

### Use Case (`application/use-cases/ListarProductos.ts`)

```typescript
import type { RepositorioProducto } from '../../domain/ports/RepositorioProducto';
import type { ProductoDTO } from '../dto/ProductoDTO';

export async function listarProductos(repo: RepositorioProducto): Promise<ProductoDTO[]> {
  const productos = await repo.obtenerTodos();
  return productos.map(p => ({
    id: p.id,
    nombre: p.nombre,
    precioCantidad: p.precio.cantidad,
    precioMoneda: p.precio.moneda,
    enStock: p.enStock,
  }));
}
```

> **Qué resuelve:** Orquesta el flujo. Recibe el puerto por parámetro (dependency injection). No sabe si los datos vienen de mock, Django, o memoria.

---

# 3. Infrastructure — Implementaciones concretas

### HTTP Client (`infraestructure/http/clienteDjango.ts`)

```typescript
const BASE_URL = process.env.NEXT_PUBLIC_DJANGO_API_URL || 'https://api.django.com';

async function request<T>(ruta: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${ruta}`);
  if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
  return res.json();
}

export const clienteDjango = {
  get: <T>(ruta: string) => request<T>(ruta),
};
```

### Mapper (`infraestructure/mappers/MapeadorProducto.ts`)

```typescript
import { Producto, crearProducto } from '@/features/catalog/domain/entities/Producto';
import { crearPrecio } from '@/features/catalog/domain/value-objects/Precio';

export type RespuestaDjango = {
  id: string;
  nombre: string;
  precio: { cantidad: number; moneda: string };
  en_stock: boolean;
};

export function aProducto(dato: RespuestaDjango): Producto {
  const precio = crearPrecio(dato.precio.cantidad, dato.precio.moneda);
  return crearProducto(dato.id, dato.nombre, precio, dato.en_stock);
}
```

> **Qué resuelve:** Traduce `snake_case` de Django a la entidad del dominio. Las factories validan los datos durante la conversión.

### Mock Repository (`infraestructure/repositories/RepositorioProductoMock.ts`)

```typescript
import type { RepositorioProducto } from '@/features/catalog/domain/ports/RepositorioProducto';
import { crearProducto } from '@/features/catalog/domain/entities/Producto';
import { crearPrecio } from '@/features/catalog/domain/value-objects/Precio';

export const repositorioProductoMock: RepositorioProducto = {
  obtenerTodos: async () => {
    return [
      crearProducto('1', 'Laptop', crearPrecio(999, 'USD'), true),
      crearProducto('2', 'Mouse', crearPrecio(25, 'USD'), true),
      crearProducto('3', 'Teclado mecánico', crearPrecio(120, 'USD'), false),
      crearProducto('4', 'Monitor 27"', crearPrecio(350, 'USD'), true),
      crearProducto('5', 'Auriculares', crearPrecio(80, 'USD'), false),
    ];
  },
};
```

### Django Repository (`infraestructure/repositories/RepositorioProductoDjango.ts`)

```typescript
import type { RepositorioProducto } from '@/features/catalog/domain/ports/RepositorioProducto';
import { clienteDjango } from '../http/clienteDjango';
import { aProducto } from '../mappers/MapeadorProducto';
import type { RespuestaDjango } from '../mappers/MapeadorProducto';

export const repositorioProductoDjango: RepositorioProducto = {
  obtenerTodos: async () => {
    const data = await clienteDjango.get<RespuestaDjango[]>('/productos');
    return data.map(aProducto);
  },
};
```

> **Qué resuelve:** Dos implementaciones del mismo puerto. Cambiar de una a otra es cambiar UNA línea en la página. Esto es el patrón Strategy + Ports & Adapters.

---

# 4. UI — Componentes React (solo presentación)

### ListaProductos (`ui/ListaProductos.tsx`)

```typescript
import type { ProductoDTO } from '../application/dto/ProductoDTO';

export function ListaProductos({ productos }: { productos: ProductoDTO[] }) {
  if (productos.length === 0) return <p>No hay productos</p>;
  return (
    <ul>
      {productos.map(p => (
        <li key={p.id}>
          <strong>{p.nombre}</strong> - {p.precioCantidad} {p.precioMoneda}
          {!p.enStock && ' (sin stock)'}
        </li>
      ))}
    </ul>
  );
}
```

> **Qué resuelve:** Componente tonto. Recibe DTOs, no entidades. Sin lógica de negocio, sin fetch, sin useEffect.

---

# 5. App — Composición final (punto de entrada)

### Página Next.js (`app/productos/page.tsx`)

```typescript
import { repositorioProductoMock } from '@/features/catalog/infraestructure/repositories/RepositorioProductoMock';
import { listarProductos } from '@/features/catalog/application/use-cases/ListarProductos';
import { ListaProductos } from '@/features/catalog/ui/ListaProductos';

export default async function ProductosPage() {
  const productos = await listarProductos(repositorioProductoMock);
  return (
    <main>
      <h1>Catálogo de productos</h1>
      <ListaProductos productos={productos} />
    </main>
  );
}
```

> **Qué resuelve:** Único punto donde se acoplan las piezas. Para cambiar de mock a Django: cambiar `repositorioProductoMock` por `repositorioProductoDjango`. Nada más.

---

# Flujo completo de ejecución

```
1. app/productos/page.tsx
   ↓  inyecta repositorioProductoMock
2. application/use-cases/ListarProductos.ts
   ↓  llama a repo.obtenerTodos() (no sabe qué implementación)
3. infraestructure/repositories/RepositorioProductoMock.ts
   ↓  usa las factories del dominio
4. domain/entities/Producto.ts + domain/value-objects/Precio.ts
   ↓  validan reglas de negocio
5. El caso de uso mapea Producto → ProductoDTO
   ↓  retorna DTO[]
6. ui/ListaProductos.tsx
   ↓  recibe DTO[], renderiza JSX
7. El usuario ve la lista en el navegador
```

**Con Django el flujo es idéntico**, solo cambia el paso 3:
```
3. infraestructure/repositories/RepositorioProductoDjango.ts
   → clienteDjango.get('/productos')
   → MapeadorProducto.aProducto() convierte JSON → Producto
```

---

# ¿Qué problema resuelve cada capa?

| Capa | Problema que resuelve | Sin esto... |
|------|----------------------|-------------|
| **Domain** | Lógica de negocio dispersa en componentes y hooks | Validaciones duplicadas, reglas inconsistentes |
| **Application** | Componentes que hacen fetch + lógica + renderizado | Efectos secundarios imposibles de testear |
| **Ports** | Acoplamiento directo a APIs/DBs | Cambiar de backend = reescribir toda la app |
| **Infrastructure** | Fetch, axios, fetch, axios por todos lados | Código HTTP repetido en 20 archivos |
| **DTOs** | Entidades del dominio expuestas a la UI | Un cambio en el modelo rompe 50 componentes |
| **UI** | Lógica de negocio mezclada con JSX | Componentes de 500 líneas imposibles de mantener |

---

# ¿Por qué Feature-Based en vez de capas planas?

```
❌ Enfoque por capas (tradicional):
src/
├── domain/
│   └── Producto.ts, Usuario.ts, Orden.ts  ← TODO mezclado
├── application/
│   └── ListarProductos.ts, CrearUsuario.ts ← TODO mezclado
└── ui/
    └── ListaProductos.tsx, FormUsuario.tsx ← TODO mezclado

✅ Enfoque Feature-Based:
src/features/
├── catalog/          ← Todo sobre productos en UN solo lugar
│   ├── domain/
│   ├── application/
│   └── ui/
├── users/            ← Todo sobre usuarios en UN solo lugar
│   ├── domain/
│   ├── application/
│   └── ui/
└── orders/           ← Todo sobre órdenes en UN solo lugar
```

> **Ventaja:** Si necesito modificar "productos", toco una sola carpeta. Con el enfoque por capas, toco 5 carpetas dispersas.

---

# ¿Por qué SCREAM?

**SCREAM = Screaming Architecture** — Las carpetas deben "gritar" qué hace la aplicación, no qué frameworks usa.

```
❌ No-SCREAM:           ✅ SCREAM:
src/                    src/
├── controllers/        ├── features/catalog/
├── services/           │   ├── domain/entities/
├── models/             │   ├── application/use-cases/
├── views/              │   └── ui/
└── utils/              └── features/orders/

(Las carpetas gritan      (Las carpetas gritan "catálogo",
"MVC", no "productos")    "órdenes", "usuarios")
```

---

# Beneficios concretos de esta arquitectura

| Beneficio | Cómo se logra |
|-----------|---------------|
| **Testeabilidad** | Cada capa se prueba aislada. El caso de uso recibe un mock del puerto |
| **Cambiar de backend sin reescribir** | Solo se cambia la implementación del puerto (1 línea en page.tsx) |
| **Onboarding rápido** | Las carpetas cuentan la historia del negocio |
| **Código predecible** | Siempre sabés dónde va cada cosa: `feature/capa/archivo` |
| **Reglas de negocio centralizadas** | Las factories del domain son el single source of truth |
| **UI desacoplada** | El componente no sabe si los datos vienen de mock, API o localStorage |

---

# ¿Cuándo NO usar esta arquitectura?

- **Prototipos rápidos / MVPs de 1 semana** — Overhead innecesario
- **Landing pages estáticas** — No hay lógica de negocio que proteger
- **Equipos de 1 persona sin proyección de crecimiento** — El costo de estructura supera el beneficio
- **Aplicaciones con 2 endpoints** — No necesitás puertos, mappers ni DTOs

---

# Stack tecnológico real

| Tecnología | Versión | Rol |
|-----------|---------|-----|
| Next.js | 16.2.6 | Framework full-stack (App Router) |
| React | 19.2.4 | Librería de UI |
| TypeScript | 5.x | Tipado estático |
| Tailwind CSS | 4.x | Estilos utilitarios |
| Turbopack | — | Bundler (Next.js 16 default) |

---

# Resumen

```
Onion + Feature-Based + SCREAM = Arquitectura que:

1. PROTEJE la lógica de negocio en el centro (domain)
2. AGRUPA por lo que el negocio hace, no por capas técnicas (features/)
3. GRITA la intención desde los nombres de carpeta (SCREAM)
4. PERMITE cambiar infraestructura sin tocar dominio (ports & adapters)
5. FACILITA el testing aislando cada responsabilidad
```

---

# Gracias

**Repositorio:** `onion-featurebased-scream-arquitecture`

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS

**Contacto:** [Tu nombre / email / GitHub]
