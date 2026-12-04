# Inventario › Añadir producto

El formulario "Añadir producto" (`/inventario/nuevo`) crea un producto con su precio, su aviso de stock bajo y, si se quiere, su primer lote de stock. La pestaña del navegador, el menú y el título de la página dicen "Añadir producto". Se entra desde el botón "Añadir producto" de la lista, el menú (Inventario › Añadir producto), el buscador rápido y el inicio cuando todavía no hay productos. La edición (`/inventario/:id`) usa el mismo formulario; sus diferencias se marcan con **(edición)**.

## Qué tiene

### Encabezado y avisos

- Arriba de todo, el botón "Volver" (discreto, con una flecha a la izquierda). Mientras guarda queda deshabilitado.
- Título "Añadir producto" y debajo "Registra un producto para controlar su inventario y ventas." (**(edición)** título "Editar producto", sin texto debajo).
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios.".
- Mientras cargan las marcas y categorías: "Cargando formulario…" con el ícono girando y bloques de esqueleto.
- Si fallan: "No se pudieron cargar las marcas y categorías." con "Reintentar". El formulario no se muestra hasta que carguen.

### Formulario

- Al inicio de la tarjeta, la nota "* Obligatorio". Los campos obligatorios llevan un "*" junto a su nombre; los demás son opcionales y no lo dicen. El "*" es solo visual: el campo mismo se anuncia como obligatorio.
- Tres secciones con título, separadas por una línea: "Información del producto", "Precios" e "Inventario".
- En pantallas anchas (tarjeta de 28rem o más) los campos van de a dos: Marca y Categoría, los dos precios, Stock inicial y Stock mínimo. Nombre y Descripción ocupan todo el ancho. En el celular va un campo por fila.

### Sección "Información del producto"

| Campo | Obligatorio | Placeholder | Errores |
|-------|-------------|-------------|---------|
| Nombre | Sí, hasta 120 caracteres | "Ej. Crema hidratante facial" | "Escribe el nombre." y "Usa 120 caracteres o menos." |
| Marca | Sí | Primera opción "Seleccionar marca" ("No hay marcas" si no hay ninguna); debajo, el botón "Nueva marca" | "Elige una marca." (entre la lista y "Nueva marca") |
| Categoría | No | Primera opción "Seleccionar categoría" (dejarla así guarda el producto sin categoría); las categorías en orden alfabético con "Otros" al final | — |
| Descripción | No, hasta 1000 caracteres | "Agrega detalles del producto..." (3 líneas) | "Usa 1000 caracteres o menos." |

- Sin marcas cargadas, debajo de "Marca" dice "Todavía no hay marcas. Crea una con «Nueva marca» para poder guardar el producto.".
- "Nueva marca" abre un diálogo con "Nombre de la marca" (hasta 60 caracteres), "Cancelar" y "Guardar". Al guardarse muestra "Marca guardada" y la deja elegida en el formulario. Si ya existe una marca con ese nombre (sin importar mayúsculas ni tildes) avisa "Ya existe una marca con ese nombre. Elígela en la lista.". Sin conexión, "Guardar" queda deshabilitado con "Sin conexión. Conéctate para guardar.".

### Nombre repetido

Si ya hay un producto de la misma marca con el mismo nombre (activo o desactivado, sin importar mayúsculas, tildes ni espacios de más), aparece bajo el nombre el aviso "Ya existe un producto con este nombre en esta marca", con la lista de esos productos ("(desactivado)" cuando corresponde) y la casilla "Es otro producto: guardarlo igual". Se revisa medio segundo después de dejar de escribir el nombre o de cambiar la marca, y otra vez al guardar. Sin marcar la casilla no se guarda: avisa "Ya existe un producto con este nombre en esta marca. Si es otro producto, confírmalo para guardarlo." y lleva el foco a la casilla. **(edición)** Solo se revisa si cambió el nombre o la marca.

### Sección "Precios"

| Campo | Obligatorio | Placeholder | Errores |
|-------|-------------|-------------|---------|
| Precio de venta por unidad | Sí | "Ej. 9.990" | "Escribe el precio de venta por unidad." y "Usa un número entero entre 0 y $9.999.999.999." |
| Costo de compra por unidad | No | "Ej. 6.500" | "Usa un número entero entre 0 y $2.147.483.647." |

**(edición)** Solo tiene "Precio de venta por unidad"; el costo de compra es de cada lote y se maneja en la lista de lotes.

Con los dos precios, debajo de ambos: "Ganancia por unidad: $X", o "Pierdes $X por unidad: el costo de compra es mayor que el precio de venta." con un ícono de advertencia. No impide guardar.

### Sección "Inventario"

| Campo | Obligatorio | Placeholder o ayuda | Errores |
|-------|-------------|---------------------|---------|
| Stock inicial | No (vacío guarda 0) | "Ej. 20 unidades" | "Usa un número entero entre 0 y 2.147.483.647." y "Escribe el stock inicial para guardar la fecha de vencimiento y el costo de compra por unidad." (o solo una de las dos) |
| Stock mínimo | No (vacío: sin aviso) | "Ej. 5 unidades"; ayuda "Te avisamos cuando queden esta cantidad o menos." | "Usa un número entero entre 0 y 2.147.483.647." |
| Fecha de vencimiento | No | Selector de fecha del navegador | "Revisa la fecha: el año debe estar entre 2000 y 2100." y "La fecha está incompleta. Complétala o bórrala." |

**(edición)** Solo tiene "Stock mínimo"; el stock se maneja en la lista de lotes que va debajo de la tarjeta.

Con una fecha que ya pasó aparece "Esta fecha ya pasó: el stock quedará como vencido.". No impide guardar.

### Botones

- Al final de la tarjeta, tras una línea: "Guardar producto" (principal) y "Guardar y añadir otro" (secundario, solo al crear). En pantallas anchas van a la derecha, "Guardar producto" al extremo; en el celular van uno debajo del otro, "Guardar producto" primero.
- Mientras guarda, el botón tocado dice "Guardando…" con el ícono girando, y todos los campos y botones quedan deshabilitados.
- Sin conexión, los botones de guardar quedan deshabilitados y sobre ellos dice "Sin conexión. Conéctate para guardar.".
- **(edición)** Debajo de la tarjeta están la lista de lotes ("añadir stock" y "corregir lote") y la sección "Desactivar" con "Desactivar producto".

## Cómo funciona

### Precios y cantidades

- Los precios (venta y compra) aceptan solo pesos enteros: se guardan los dígitos de lo escrito o pegado, lo que va después de una coma se descarta y se muestra con formato chileno (`1990` se ve `$1.990`). No se pueden escribir más dígitos que los del máximo.
- Las cantidades (stock inicial y stock mínimo) aceptan solo dígitos. Si lo escrito o pegado tiene otra cosa, el cambio entero se ignora, para que "1.5" no se convierta en 15, y debajo aparece "Solo se pueden escribir números enteros, sin puntos, comas ni letras." (o "Se pueden escribir hasta 10 dígitos."). El mensaje se va con el siguiente cambio aceptado.
- Los campos de número abren el teclado numérico en el celular.

### El primer lote

El stock inicial, el costo de compra y la fecha forman el primer lote del producto:

- Sin stock inicial (o con 0) el producto se crea sin lote y con stock 0.
- Por eso, con fecha o costo de compra y sin stock inicial, no se guarda: aparece en "Stock inicial" el error "Escribe el stock inicial para guardar …". Se vuelve a revisar al cambiar la fecha o el costo de compra.
- El stock mínimo es del producto, no del lote, y se guarda aunque no haya stock inicial.

### Al tocar "Guardar producto" o "Guardar y añadir otro"

1. Se revisan los campos. Si hay errores, se muestran debajo de cada campo y el foco va al primero, en el orden de la pantalla (nombre, marca, descripción, precio de venta, costo de compra, stock inicial, stock mínimo, fecha). Desde entonces cada campo con error se revisa otra vez al cambiarlo, y el error se va apenas se corrige.
2. Una fecha a medio escribir marca el campo con "La fecha está incompleta. Complétala o bórrala." y lleva el foco ahí.
3. Un segundo toque mientras guarda no hace nada.
4. Se busca otra vez si el nombre está repetido (ver "Nombre repetido").
5. Se envía al servidor, con 15 segundos de espera máxima.

**(edición)** Antes, si hay un cambio de stock escrito sin guardar, avisa "Tienes un cambio de stock sin guardar. Guárdalo o descártalo antes de guardar el producto.".

### Resultados

| Resultado | Aviso | Qué pasa |
|-----------|-------|----------|
| Guardado con "Guardar producto" | "Producto guardado" | Vuelve a la lista **limpia**, sin búsqueda ni filtros, para que un filtro no esconda el producto nuevo |
| Guardado con "Guardar y añadir otro" | "Producto guardado" | Se queda en `/inventario/nuevo` con el formulario vacío y el foco en "Nombre". La lista se recarga en segundo plano y sus filtros se limpian |
| Nombre repetido (el servidor lo detectó) | El aviso de nombre repetido | Muestra el aviso con la casilla para confirmar |
| Marca o categoría borrada | "La marca o categoría elegida ya no existe. Elige otra." | Recarga las marcas y categorías; una marca que ya no existe se quita de la elección |
| Sesión vencida | "Tu sesión terminó. Vuelve a iniciar sesión." | Se queda en el formulario |
| **(edición)** El producto ya no existe | "Este producto ya no existe. Actualizamos la lista." | Recarga los productos |
| Otro rechazo | "No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo." | Se queda en el formulario con lo escrito |
| Sin confirmación (corte o espera vencida) | "No pudimos confirmar que se guardó. Revisa tu conexión. Si vuelves a tocar Guardar, primero revisamos si ya quedó guardado." Queda hasta tocar "Entendido" | Se queda en el formulario. El producto puede haberse creado |

**Reintento después de "sin confirmación":** al volver a guardar con el mismo nombre y marca, primero se buscan los productos con ese nombre. Si aparece uno que no estaba antes del intento anterior, no se crea otro: avisa "El producto sí se había guardado, así que no lo guardamos de nuevo." con el botón "Abrir" (abre ese producto) y sigue como un guardado normal. Si no se pudo saber qué había antes, la revisión de nombre repetido del servidor impide crearlo dos veces.

**(edición)** Al guardar se vuelve a la lista con la misma búsqueda y filtros que tenía.

### Volver

- Abierto desde la lista, "Volver" regresa a la lista tal como estaba (misma dirección y filtros), igual que el botón Atrás.
- Abierto de otra forma (menú, buscador rápido, inicio), "Volver" reemplaza el formulario por la lista.

### Protección al salir

- Con algo escrito, cualquier salida (Volver, enlaces del menú, notificaciones, Atrás y Adelante del navegador, cerrar sesión) pregunta "¿Salir sin guardar?" ("Los cambios que hiciste se van a perder."), con "Seguir editando" (con el foco) y "Descartar cambios".
- Mientras guarda (también mientras revisa el nombre repetido) no se puede salir: avisa "Espera a que termine de guardarse antes de salir.".
- Recargar o cerrar la pestaña con cambios muestra el aviso del navegador.
- Una fecha a medio escribir cuenta como cambio.

## Datos

| Tema | Detalle |
|------|---------|
| Marcas y categorías | `listFormOptions` las carga al abrir el formulario: marcas por nombre en el servidor, categorías por nombre en la app con "Otros" al final |
| Nueva marca | `createBrand` (`src/services/catalog.ts`): `insert` en `brands`. El índice único `brands_name_normalized_key` rechaza nombres repetidos sin importar mayúsculas, tildes ni espacios (23505) |
| Nombre repetido | `findSameNameProducts` lee los productos de la marca y compara con `normalizeName` (`src/lib/search.ts`), igual que `public.normalize_name` en la base |
| Crear | Función `create_product_with_stock` (security invoker, solo `authenticated`): bloquea el par nombre-marca con un candado de transacción, rechaza un nombre repetido con `duplicate_product` (SQLSTATE 23505) salvo que `p_allow_duplicate` sea `true`, e inserta el producto y, si la cantidad no es 0, su primer lote, en una sola transacción |
| Límites en la base | `products_name_length` (120) y `products_description_length` (1000) |
| Errores del servidor | `toDetailedSaveResult` (`src/services/saveResult.ts`): 23505 → repetido, 23503 → marca o categoría borrada, 401 o `PGRST301`–`PGRST303` → sin sesión, `PGRST116` → no existe |
| Stock | `products.stock_quantity` lo calcula un trigger con la suma de los lotes; la app no puede escribirlo |
| Costo de compra | Vive en el lote (`product_batches.unit_cost`); los formularios de lotes ("Agregar stock", "Corregir lote") y la lista de lotes usan el mismo nombre |
| Espera | 15 s (`SAVE_TIMEOUT_MS`); sin respuesta en ese tiempo, el resultado es "sin confirmación" |
| Después de guardar | Al salir del formulario, `AppLayout` recarga los productos sin ocultar la lista |
| **(edición)** Guardar | `update` del producto (sin tocar el stock); el nombre repetido se revisa solo en la app |

## Mejoras propuestas

Las 17 mejoras de la versión anterior de este documento están hechas. Quedan:

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Baja | Al editar, el nombre repetido solo se revisa en la app | Pasar la edición por una función del servidor si llega a ser un problema |
| 2 | Baja | Las marcas no se pueden renombrar desde la app | Una pantalla de marcas como la de categorías |

## Archivos

| Parte | Archivo |
|-------|---------|
| Páginas | `src/pages/ProductEditorPages.tsx`, `src/pages/ProductFormPage.tsx` |
| Esquemas | `src/lib/productSchema.ts`, `src/lib/stockSchema.ts`, `src/lib/catalogSchema.ts` |
| Componentes | `src/components/PriceInput.tsx`, `src/components/QuantityInput.tsx`, `src/components/CatalogNameDialog.tsx`, `src/components/Field.tsx`, `src/components/DiscardDialog.tsx`, `src/components/saveFeedback.ts` |
| Salida y regreso | `src/lib/leaveGuard.ts`, `src/hooks/useCloseForm.ts`, `src/pages/AppLayout.tsx` |
| Datos | `src/services/products.ts`, `src/services/catalog.ts`, `src/services/saveResult.ts` |
| Base de datos | `supabase/migrations/20261130000000_create_brands_and_products.sql`, `…01_add_categories.sql`, `…02_add_stock_batches.sql`, `…05_add_min_stock.sql`, `…07_add_batch_unit_cost.sql`, `…08_drop_product_purchase_price.sql`, `…10_add_product_name_rules.sql`, `…11_manage_brands_and_categories.sql` |
