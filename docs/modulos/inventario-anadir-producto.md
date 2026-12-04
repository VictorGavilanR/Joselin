# Inventario › Añadir producto

El formulario "Añadir producto" (`/inventario/nuevo`) crea un producto con su precio, su aviso de stock bajo y, si se quiere, su primer lote de stock. La pestaña del navegador dice "Añadir producto" y el título de la página "Nuevo producto". Se entra desde el botón "Añadir producto" de la lista, el menú (Inventario › Añadir producto), el buscador rápido y el inicio cuando todavía no hay productos. La edición (`/inventario/:id`) usa el mismo formulario; sus diferencias se marcan con **(edición)**.

## Qué tiene

### Encabezado y avisos

- Título "Nuevo producto" (**(edición)** "Editar producto"; la pestaña dice "Editar producto").
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios.".
- Mientras cargan las marcas y categorías: "Cargando formulario…" con el ícono girando y bloques de esqueleto.
- Si fallan: "No se pudieron cargar las marcas y categorías." con "Reintentar". El formulario no se muestra hasta que carguen.

### Sección "Producto"

| Campo | Obligatorio | Placeholder o ayuda | Errores |
|-------|-------------|---------------------|---------|
| Nombre | Sí | "Ingresa nombre del producto" | "Escribe el nombre." |
| Marca | Sí | Primera opción "Elige una marca" | "Elige una marca." |
| Categoría (opcional) | No | Primera opción "Sin categoría"; las categorías en orden alfabético con "Otros" al final | — |
| Descripción (opcional) | No | Texto de 3 líneas | — |

### Sección "Precio"

| Campo | Obligatorio | Placeholder o ayuda | Errores |
|-------|-------------|---------------------|---------|
| Precio de venta por unidad | Sí | "$0" | "Escribe el precio de venta por unidad." y "Usa un número entero entre 0 y $9.999.999.999." |

### Sección "Stock"

**(edición)** La sección se llama "Aviso de stock bajo" y solo tiene "Stock mínimo"; el stock se maneja en la lista de lotes que va debajo del formulario.

| Campo | Obligatorio | Placeholder o ayuda | Errores |
|-------|-------------|---------------------|---------|
| Stock mínimo (opcional) | No | "Sin aviso"; ayuda "Te avisamos cuando queden esta cantidad o menos." | "Usa un número entero de 0 o más, sin puntos." |
| Cantidad | No (vacía guarda 0) | "Si la dejas vacía se guarda 0" | "Usa un número entero de 0 o más, sin puntos." y "Escribe la cantidad para guardar la fecha de vencimiento y el precio de compra por unidad." (o solo una de las dos) |
| Precio de compra por unidad (opcional) | No | "$0"; ayuda "Lo que te costó cada unidad. Sirve para calcular tus ganancias." | "Usa un número entero de 0 o más, sin puntos." |
| Fecha de vencimiento (opcional) | No | Selector de fecha del navegador | "Revisa la fecha: el año debe estar entre 2000 y 2100." |

### Botones

- "Guardar", al final del formulario. Mientras guarda dice "Guardando…" con el ícono girando, y todos los campos quedan deshabilitados.
- "Volver", debajo de la tarjeta, deshabilitado mientras guarda.
- **(edición)** Además están la lista de lotes ("añadir stock" y "corregir lote") y la sección "Desactivar" con "Desactivar producto".

## Cómo funciona

### Precios y cantidades

- Los precios (venta y compra) aceptan solo pesos enteros: se guardan los dígitos de lo escrito o pegado, lo que va después de una coma se descarta y se muestra con formato chileno (`1990` se ve `$1.990`). No se pueden escribir más dígitos que los del máximo.
- Las cantidades (stock mínimo y cantidad) aceptan solo dígitos. Si lo escrito o pegado tiene otra cosa, el cambio entero se ignora, para que "1.5" no se convierta en 15.
- Los campos de número abren el teclado numérico en el celular.

### El primer lote

La cantidad, el precio de compra y la fecha forman el primer lote del producto:

- Sin cantidad (o con 0) el producto se crea sin lote y con stock 0.
- Por eso, con fecha o precio de compra y sin cantidad, no se guarda: aparece en "Cantidad" el error "Escribe la cantidad para guardar …".
- El stock mínimo es del producto, no del lote, y se guarda aunque no haya cantidad.

### Al tocar "Guardar"

1. Se revisan los campos. Si hay errores, se muestran debajo de cada campo y el foco va al primero, en el orden de la pantalla. Los errores se vuelven a revisar recién en el siguiente "Guardar".
2. Un segundo toque mientras guarda no hace nada.
3. Si la fecha quedó a medio escribir, avisa "La fecha está incompleta. Complétala o bórrala." y no guarda.
4. Sin conexión avisa "No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo." y no guarda. El botón sigue activo.
5. Se envía al servidor, con 15 segundos de espera máxima.

**(edición)** Antes del paso 3, si hay un cambio de stock escrito sin guardar, avisa "Tienes un cambio de stock sin guardar. Guárdalo o descártalo antes de guardar el producto.".

### Resultados

| Resultado | Aviso | Qué pasa |
|-----------|-------|----------|
| Guardado | "Producto guardado" | Vuelve a la lista **limpia**, sin búsqueda ni filtros, para que un filtro no esconda el producto nuevo. La lista ya cargada se ve de inmediato y se actualiza en segundo plano, sin esqueleto |
| El servidor lo rechazó | "No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo." | Se queda en el formulario con lo escrito |
| Sin confirmación (corte o espera vencida) | "No pudimos confirmar que se guardó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo." Queda hasta tocar "Entendido" | Se queda en el formulario. El producto puede haberse creado |

**(edición)** Al guardar se vuelve a la lista con la misma búsqueda y filtros que tenía.

### Volver

- Abierto desde la lista, "Volver" regresa a la lista tal como estaba (misma dirección y filtros), igual que el botón Atrás.
- Abierto de otra forma (menú, buscador rápido, inicio), "Volver" reemplaza el formulario por la lista con la última búsqueda que mostró.

### Protección al salir

- Con algo escrito, cualquier salida (Volver, enlaces del menú, notificaciones, Atrás y Adelante del navegador, cerrar sesión) pregunta "¿Salir sin guardar?" ("Los cambios que hiciste se van a perder."), con "Seguir editando" (con el foco) y "Descartar cambios".
- Mientras guarda no se puede salir: avisa "Espera a que termine de guardarse antes de salir.".
- Recargar o cerrar la pestaña con cambios muestra el aviso del navegador.
- Una fecha a medio escribir cuenta como cambio.

## Datos

| Tema | Detalle |
|------|---------|
| Marcas y categorías | `listFormOptions` las carga al abrir el formulario: marcas por nombre en el servidor, categorías por nombre en la app con "Otros" al final |
| Crear | Función `create_product_with_stock` (security invoker, solo `authenticated`): inserta el producto y, si la cantidad no es 0, su primer lote, en una sola transacción. Si algo falla no queda nada guardado |
| Validación en el servidor | La función no valida nada por su cuenta: solo cuentan las restricciones de las tablas (nombre no vacío, precio, cantidad, mínimo y costo no negativos, marca y categoría existentes). El nombre del producto puede repetirse |
| Stock | `products.stock_quantity` lo calcula un trigger con la suma de los lotes; la app no puede escribirlo |
| Precio de compra | Vive en el lote (`product_batches.unit_cost`). `products.purchase_price` es una columna antigua que la app ya no puede escribir |
| Espera | 15 s (`SAVE_TIMEOUT_MS`); sin respuesta en ese tiempo, el resultado es "sin confirmación" |
| Después de guardar | Al salir del formulario, `AppLayout` recarga los productos sin ocultar la lista |
| **(edición)** Guardar | `update` del producto (sin tocar el stock) |

## Mejoras propuestas

Prioridad: **Alta** confunde o puede llevar a error hoy, **Media** ahorra tiempo en el uso diario, **Baja** detalle o preparación.

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Alta | No avisa si ya existe un producto con ese nombre, y reintentar después de "No pudimos confirmar que se guardó" puede crear el producto dos veces | Avisar de nombres repetidos (en la app y con una revisión en el servidor) y, tras un guardado sin confirmar, buscar el producto antes de reintentar |
| 2 | Alta | Sin marcas cargadas no se puede guardar y no se explica por qué; tampoco se puede crear una marca desde la app | Mensaje cuando no hay marcas y una forma de crear una |
| 3 | Alta | "Guardar" sigue activo sin conexión y recién al tocarlo avisa | Deshabilitarlo sin conexión, como "Eliminar" en la lista |
| 4 | Alta | El título "Nuevo producto" no coincide con la pestaña y el menú, que dicen "Añadir producto" | Usar las mismas palabras |
| 5 | Media | Los errores quedan visibles después de corregirlos, hasta el siguiente "Guardar" | Revisar cada campo al cambiarlo una vez que ya mostró un error |
| 6 | Media | El aviso de "fecha incompleta" no lleva el foco a la fecha | Mover el foco al campo y marcarlo |
| 7 | Media | "Cantidad" no dice "(opcional)" y su instrucción está en el placeholder, que desaparece al escribir | Etiqueta "Cantidad (opcional)" y la instrucción como ayuda debajo |
| 8 | Media | "Stock mínimo" va antes que "Cantidad" | Poner primero la cantidad y después el aviso |
| 9 | Media | Acepta fechas de vencimiento ya pasadas sin avisar | Avisar (sin impedir) cuando la fecha ya pasó |
| 10 | Media | No avisa si el precio de compra es mayor que el de venta, ni muestra la ganancia por unidad | Mostrar la ganancia por unidad y avisar si es negativa |
| 11 | Media | El error de números grandes en cantidades ("Usa un número entero de 0 o más, sin puntos.") no dice cuál es el límite | Decir el máximo, como ya hace el precio de venta |
| 12 | Media | No hay "Guardar y añadir otro" para cargar varios productos seguidos | Agregar ese botón, que limpia el formulario y deja el foco en Nombre |
| 13 | Baja | No hay límite de largo en nombre y descripción | Limitar el largo en la app y en la base |
| 14 | Baja | "Volver" está lejos de "Guardar", debajo de la tarjeta | Ponerlos juntos al final del formulario |
| 15 | Baja | Las categorías solo se cambian con una migración | Pantalla para administrar categorías |
| 16 | Baja | "Cantidad" ignora en silencio lo que no son dígitos | Mostrar por qué no se escribió lo pegado |
| 17 | Baja | Un rechazo del servidor siempre muestra el mismo mensaje general | Mensajes propios para los casos conocidos (marca borrada, sin sesión) |

## Archivos

| Parte | Archivo |
|-------|---------|
| Páginas | `src/pages/ProductEditorPages.tsx`, `src/pages/ProductFormPage.tsx` |
| Esquemas | `src/lib/productSchema.ts`, `src/lib/stockSchema.ts` |
| Componentes | `src/components/PriceInput.tsx`, `src/components/QuantityInput.tsx`, `src/components/Field.tsx`, `src/components/DiscardDialog.tsx`, `src/components/saveFeedback.ts` |
| Salida y regreso | `src/lib/leaveGuard.ts`, `src/hooks/useCloseForm.ts`, `src/pages/AppLayout.tsx` |
| Datos | `src/services/products.ts`, `src/services/saveResult.ts` |
| Base de datos | `supabase/migrations/20261130000000_create_brands_and_products.sql`, `…01_add_categories.sql`, `…02_add_stock_batches.sql`, `…05_add_min_stock.sql`, `…07_add_batch_unit_cost.sql`, `…08_drop_product_purchase_price.sql` |
