# Inventario › Categorías

La pantalla "Categorías" (`/inventario/categorias`) lista las categorías de los productos y permite agregar nuevas y cambiarles el nombre. No se borran desde la app. Se entra desde el menú (Inventario › Categorías, también en el menú angosto) y el buscador rápido.

## Qué tiene

- Título "Categorías" con la línea "Sirven para ordenar y filtrar tus productos. Al cambiar un nombre, sus productos lo mantienen." y el botón "Nueva categoría".
- Sin conexión, el aviso "Sin conexión. No se pueden guardar cambios.".
- Mientras carga: "Cargando categorías…" con esqueletos. Si falla: "No se pudieron cargar las categorías." con "Reintentar". Sin categorías: "Todavía no hay categorías. Agrega la primera.".
- Una tarjeta con una fila por categoría (orden alfabético, "Otros" al final) y su botón "Cambiar nombre" (en el celular solo el ícono, con la etiqueta "Cambiar nombre de …"). Sin conexión los botones quedan deshabilitados.

## Cómo funciona

- "Nueva categoría" y "Cambiar nombre" abren el mismo diálogo con "Nombre de la categoría" (obligatorio, hasta 60 caracteres), "Cancelar" y "Guardar". Al renombrar el campo trae el nombre actual.
- Guardado: "Categoría guardada" o "Nombre cambiado", se cierra el diálogo y la lista se recarga.
- Nombre ya usado (sin importar mayúsculas, tildes ni espacios): "Ya existe una categoría con ese nombre." bajo el campo.
- Sesión vencida: "Tu sesión terminó. Vuelve a iniciar sesión.". Sin confirmación: el aviso queda hasta tocar "Entendido" y la lista se recarga.
- Sin conexión "Guardar" queda deshabilitado con "Sin conexión. Conéctate para guardar.".
- Los productos guardan el id de la categoría, así que un cambio de nombre se ve en todos ellos.

## Datos

| Tema | Detalle |
|------|---------|
| Lectura | `listCategories` (`src/services/products.ts`) |
| Escritura | `createCategory` y `renameCategory` (`src/services/catalog.ts`): `insert` y `update` de `name` en `categories` |
| Permisos | `authenticated` puede insertar y actualizar solo `name` (políticas `categories_insert` y `categories_update`); no hay permiso de borrar |
| Reglas | Índice único `categories_name_normalized_key` sobre `public.normalize_name(name)` y `categories_name_length` (60) |

## Mejoras propuestas

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Baja | No se puede borrar una categoría que nadie usa | Una función del servidor que la borre solo si ningún producto la usa |
| 2 | Baja | No se ve cuántos productos tiene cada categoría | Mostrar el número en cada fila |

## Archivos

| Parte | Archivo |
|-------|---------|
| Página | `src/pages/CategoriesPage.tsx` |
| Diálogo | `src/components/CatalogNameDialog.tsx`, `src/lib/catalogSchema.ts` |
| Datos | `src/services/catalog.ts` |
| Base de datos | `supabase/migrations/20261130000011_manage_brands_and_categories.sql` |
