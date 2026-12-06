# El Closet de Cata

Tienda en línea premium + panel administrativo para **El Closet de Cata** (boutique de ropa de mujer y hombre).

> **Modo demo:** por ahora los datos son simulados y viven en el navegador (IndexedDB). Cada visitante ve los productos, pedidos y clientes de ejemplo, y lo que cambie en el admin solo se guarda en su navegador. El siguiente paso es conectar Supabase: cada acción de `src/lib/store.ts` corresponde 1:1 a una llamada a la base de datos, así que la UI no cambia.

## Stack

- Next.js 16 (App Router, Turbopack, Cache Components) + React 19 + TypeScript
- Tailwind CSS 4
- Zustand (estado + persistencia en IndexedDB/localStorage)
- pnpm
- Fuentes self-hosted (Cormorant Garamond + Jost) con `next/font/local`

## Correr en local

```bash
pnpm install
pnpm dev
```

Abre http://localhost:3000. Panel: http://localhost:3000/admin (contraseña demo: `cata2026`).

## Tienda

- Inicio editorial: hero, Mujer / Hombre, categorías, favoritas, Total Black, línea masculina, novedades, tienda física, mayoristas y medios de pago.
- `/mujer`, `/hombre`, `/tienda` (+ `/[categoria]`): filtros por talla, color, precio, disponibles y ordenamiento.
- `/producto/[slug]`: galería con swipe, colores, tallas con stock real por variante, favoritos, “Pedir por WhatsApp”, barra fija de compra en el celular.
- Bolsa (drawer), checkout con datos, envío o recoger en tienda, medio de pago, cupones y aceptación de datos.
- Confirmación del pedido con mensaje listo para WhatsApp.
- Favoritos, registro de mayoristas, políticas (envíos, cambios, datos, cookies), búsqueda, banner sin conexión.

## Panel administrativo (`/admin`)

| Sección | Qué hace |
| --- | --- |
| Resumen | Ventas y ganancia neta de 30 días, ventas de hoy, por cobrar, gráfica, recordatorios, pedidos por atender, más vendidos, stock bajo |
| Pedidos | Filtros por estado/canal, detalle con flujo de estados, pago recibido, guía, plantillas de WhatsApp, cancelación (devuelve stock), **registrar venta** en tienda |
| Productos | Crear/editar/duplicar/ocultar, mujer/hombre/unisex, costo, precio, precio antes, precio por mayor, margen, colores con fotos (se convierten a WebP solas), stock por talla |
| Inventario | Stock por variante, ingresos/salidas/conteo, valor del inventario, movimientos |
| Clientes | Detal y mayoristas, historial, total comprado, cumpleaños, notas, WhatsApp |
| Apartados | Separar prendas con abono, registrar abonos, saldo, vencimientos; al completar se vuelve venta |
| Recordatorios | Automáticos (cumpleaños, saldo de apartados, pagos pendientes, envíos atrasados, clientes inactivos) + manuales, con mensaje de WhatsApp listo |
| Ganancias y gastos | Ventas, costo de mercancía, gastos, utilidad neta y margen por periodo; por categoría, línea, medio de pago y canal; registro de gastos |
| Cupones | Porcentaje o valor fijo, compra mínima, vencimiento, límite de usos |
| Ajustes | WhatsApp, Instagram, dirección, horario, envíos, alerta de stock, barra de anuncios, respaldo JSON, restablecer demo |

## Estructura

```
src/
  app/(store)/...        rutas de la tienda
  app/admin/...          rutas del panel
  components/store/      vistas de la tienda
  components/admin/      vistas del panel
  components/ui/         botones con loading, select propio, modales, drawers, skeletons, toasts
  lib/                   tipos, catálogo, datos de ejemplo, store, cálculos (finanzas, recordatorios)
public/images/           fotos (WebP) y logo
```

## SEO y vista previa al compartir

- La URL base sale de `src/lib/site.ts`: usa `NEXT_PUBLIC_SITE_URL` si existe; si no, el dominio de producción de Vercel (`VERCEL_PROJECT_PRODUCTION_URL`); si no, `https://elclosetdecata.vercel.app`.
- Imagen general para compartir (WhatsApp, Instagram, Facebook, X): `src/app/opengraph-image.jpg` y `twitter-image.jpg` (1200×630).
- Cada producto tiene su propia tarjeta (`public/images/og/<slug>.jpg`) con foto, nombre y precio, y su propio título, descripción y canonical.
- Mujer, Hombre, Tienda y sus categorías tienen título y canonical propios. El inicio incluye datos estructurados `ClothingStore` (JSON-LD).
- `sitemap.xml` y `robots.txt` se generan solos; `/admin` y `/checkout` no se indexan.
- Si se agregan productos nuevos, hay que generar su tarjeta en `public/images/og/` (o pasar a imágenes dinámicas cuando se conecte la base de datos).

## Pendiente antes de producción

- Conectar Supabase (tablas, RLS, auth del admin) y R2 para las fotos.
- Reemplazar las fotos provisionales de hombre y capilar por fotos reales.
- Precios, tallas, dirección, horario y textos legales reales.
- Pasarela de pago (Wompi / Sistecrédito / Addi) si la clienta la quiere.
- Cuando haya dominio propio, poner `NEXT_PUBLIC_SITE_URL=https://dominio.com` en Vercel.
