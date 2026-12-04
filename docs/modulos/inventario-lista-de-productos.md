# Inventario › Lista de productos

La lista de productos (`/inventario`) muestra todos los productos activos con su marca, categoría, vencimiento, precio y cantidad. Desde aquí se busca, se filtra, se ordena y se abre cada producto para editarlo, desactivarlo o eliminarlo. Se llega desde el menú (Inventario › Lista de productos), el buscador rápido o el inicio.

## Qué tiene

### Encabezado

- Título "Lista de productos" y debajo "N productos activos · M necesitan atención" (M cuenta los productos sin stock, con stock bajo, por vencer o vencidos; si es 0 se omite esa parte).
- Botón "Añadir producto", que abre `/inventario/nuevo`, y al lado el enlace "Ver desactivados", que abre `/inventario/desactivados`. En el celular ocupan todo el ancho y "Añadir producto" va primero.
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios." y la lista ya cargada sigue visible.

### Tarjetas de estado

Debajo del encabezado, cuatro tarjetas (grupo "Filtrar por estado"): **Sin stock**, **Stock bajo**, **Por vencer** y **Vencidos**. Cada una muestra cuántos productos activos tienen ese estado (sobre todos los productos, no sobre el resultado filtrado) y un punto de color: gris en Sin stock, amarillo en Stock bajo y Por vencer, rojo en Vencidos. Son botones que se marcan y desmarcan (`aria-pressed`); la marcada se ve con fondo coral suave, borde coral y un ✓. En pantallas anchas son tarjetas con el número grande; en el celular, una fila de pastillas que se desliza hacia el lado.

### Búsqueda, filtros y orden

Todo lo de la lista va dentro de una sola tarjeta: arriba la búsqueda y los filtros, después una barra con el contador, la tabla y al final "Mostrar más".

| Control | Opciones |
|---------|----------|
| Buscar (placeholder "Buscar por nombre, marca o categoría"; en el celular "Nombre, marca o categoría") | Texto libre |
| Marca | "Todas las marcas" y cada marca |
| Categoría | "Todas las categorías" y cada categoría, en orden alfabético con "Otros" al final |
| Ordenar | Nombre (A–Z), Precio: menor a mayor, Precio: mayor a menor, Cantidad: menor a mayor, Vencimiento más próximo |
| Quitar filtros | Aparece en la barra del contador cuando hay búsqueda o filtros. Los borra, deja el orden y lleva el foco a la búsqueda |

- En pantallas anchas la búsqueda va arriba y los tres selectores en una fila debajo (en una sola fila solo si caben).
- En el celular, Marca y Categoría se abren con el botón "Marca y categoría" y el orden con "Ordenar": dos botones del mismo ancho que abren un panel. "Marca y categoría" lleva un punto coral cuando hay una marca o categoría elegida.

### Contador y "Mostrar más"

- En la barra sobre la tabla se lee "40 productos", o "12 de 40 productos" cuando hay búsqueda o filtros, junto a "Quitar filtros". Los lectores de pantalla lo anuncian cuando cambia.
- Se muestran las primeras 50 filas. Si hay más, al final aparece "Mostrar más (quedan N)", que suma 50 y lleva el foco a la primera fila nueva.

### Tabla o tarjetas

El diseño depende del ancho del espacio de la lista, no de la pantalla:

- **Desde 56rem (pantallas anchas): tabla** con las columnas Producto, Stock, Vencimiento, Precio y Acciones. Los encabezados van en mayúsculas pequeñas; las filas se separan con una línea, sin sombreado alternado ni números de fila.
- **Más angosto: tarjetas** separadas por una línea. Muestran el nombre con "Marca · Categoría" debajo, el precio a la derecha, una fila de etiquetas (cantidad "N u.", Sin stock o Stock bajo, y el vencimiento "Por vencer · dd-mm-aaaa", "Vencido · dd-mm-aaaa" o "Vence dd-mm-aaaa") y abajo las acciones.

Esta tabla la comparte la página Desactivados, así que las etiquetas de abajo también se ven allí.

| Dato | Cómo se muestra |
|------|-----------------|
| Producto | Nombre en negrita y debajo "Marca · Categoría" (solo la marca si no tiene categoría) |
| Stock | La cantidad en negrita con su etiqueta, si tiene |
| Vencimiento | "—" cuando no hay |
| Vencimiento | Fecha `dd-mm-aaaa` del lote con unidades que vence primero |
| Vencido | Etiqueta roja si esa fecha ya pasó |
| Por vencer | Etiqueta amarilla si vence entre hoy y 90 días más (el día del vencimiento todavía cuenta como bueno) |
| Otros lotes | Si la fecha mostrada ya venció y hay lotes por vencer, una línea "+1 lote por vencer" o "+N lotes por vencer" |
| Precio | Pesos chilenos, sin decimales (`$5.990`) |
| Sin stock | Etiqueta con borde y el ícono de caja tachada cuando la cantidad es 0 |
| Stock bajo | Etiqueta amarilla con triángulo cuando quedan unidades, pero no más que el mínimo |

### Acciones de cada producto

"Editar" se ve siempre (ícono y texto; en las tarjetas ocupa el ancho). Desactivar y Eliminar están en el menú "Más acciones" (botón de tres puntos, "Más acciones para «nombre»"). Sin conexión los dos aparecen deshabilitados y el menú dice "Sin conexión". El diálogo se abre cuando el menú ya se cerró, así el foco entra al diálogo; al cancelar vuelve al botón del menú y al confirmar queda en la lista.

| Acción | Qué hace |
|--------|----------|
| Editar | Abre el formulario del producto |
| Desactivar | Pide confirmación y oculta el producto de la lista, el inicio y las notificaciones; se puede reactivar en Desactivados. Deshabilitado sin conexión |
| Eliminar | Pide confirmación y borra el producto y sus lotes para siempre; solo si nada depende de él. Deshabilitado sin conexión |

### Estados de la página

| Situación | Qué se ve |
|-----------|-----------|
| Cargando (solo la primera vez) | "Cargando productos…" con el ícono girando y bloques de esqueleto |
| Error al cargar | "No se pudieron cargar los productos." con botón "Reintentar" |
| Sin productos | "Todavía no hay productos. Agrega el primero." |
| Nada coincide | "No hay productos con esa búsqueda", "…con esos filtros" o "…con esa búsqueda y esos filtros", según lo que esté puesto. El contador dice "0 de N productos" |
| Fallan marcas y categorías | "No se pudieron cargar las marcas y categorías." con "Reintentar"; esos filtros quedan deshabilitados |

## Cómo funciona

### Búsqueda

- Busca en el **nombre**, la **marca** y la **categoría** del producto: "avon" muestra todos los productos Avon.
- Ignora mayúsculas, acentos y espacios al inicio y al final: "crema" encuentra "Crema de Manos".
- Encuentra el texto en cualquier parte y filtra mientras se escribe.

### Filtros

Marca, categoría, estado y búsqueda se combinan: un producto aparece solo si cumple **todos**. Dentro de Estado basta con cumplir **alguno** de los marcados: "Stock bajo" y "Vencido" muestran los productos con stock bajo y también los vencidos.

| Estado | Regla |
|--------|-------|
| Sin stock | Cantidad igual a 0 |
| Stock bajo | Tiene mínimo, quedan unidades y la cantidad no pasa el mínimo. Con 0 unidades no cuenta como bajo, y sin mínimo no hay alerta |
| Por vencer | Algún lote con unidades vence entre hoy y 90 días más |
| Vencidos | Algún lote con unidades ya venció |

### Orden

Se ordena en la app, con las reglas del español. Los empates van por nombre. En "Vencimiento más próximo" los productos sin fecha van al final. Cambiar el orden no cuenta como filtro: no cambia el contador ni lo borra "Quitar filtros".

### Filtros en la dirección

La búsqueda, los filtros y el orden viven en la dirección de la página, por ejemplo `/inventario?q=crema&marca=<id>&estado=stock-bajo,vencido&orden=precio-menor`:

| Parámetro | Valor |
|-----------|-------|
| `q` | Texto buscado |
| `marca`, `categoria` | Id de la marca o la categoría |
| `estado` | Lista separada por comas: `sin-stock`, `stock-bajo`, `por-vencer`, `vencido`. El antiguo `con-stock` ya no tiene botón y se ignora |
| `orden` | `precio-menor`, `precio-mayor`, `cantidad-menor` o `vencimiento`; sin parámetro, por nombre |

- Solo se escribe lo que difiere de "todo", así que una lista limpia tiene la dirección `/inventario`. Los valores desconocidos se ignoran.
- Cambiar un filtro reemplaza la dirección actual en vez de agregar una entrada al historial, así el botón Atrás no recorre cada letra escrita.
- Por eso los filtros **se mantienen** al recargar, se pueden compartir y vuelven al regresar de un formulario: abierto desde la lista, "Volver" y Atrás regresan a la misma dirección; abierto de otra forma (notificación, buscador rápido), el formulario vuelve a la última búsqueda que mostró la lista, que la app recuerda mientras está abierta.
- Al **guardar un producto nuevo** se vuelve a la lista limpia, para que un filtro no lo esconda.
- Los enlaces del menú y del buscador rápido llevan a `/inventario` sin filtros.

### Mostrar más

Las filas se cuentan sobre el resultado ya filtrado y ordenado. Al cambiar la búsqueda, un filtro o el orden se vuelve a 50.

### Volver de un formulario

Al salir de un formulario de producto la lista se recarga en segundo plano: la que ya estaba se sigue viendo, sin esqueleto, y se actualiza cuando llega la respuesta.

### Desactivar

1. Pide confirmación: "¿Desactivar este producto?". El foco empieza en "Cancelar".
2. Sin conexión la opción del menú "Más acciones" está deshabilitada. Si la conexión se corta con el diálogo abierto, aparece "Sin conexión. Conéctate para desactivarlo." y el botón de confirmar se deshabilita.
3. Mientras guarda, el botón dice "Desactivando…" y el diálogo no se puede cerrar.
4. Si se guardó, avisa "Producto desactivado", quita la fila de inmediato y recarga los datos (inicio y notificaciones incluidos).
5. Si el servidor no confirma (por ejemplo, si se corta la conexión), muestra un aviso que queda hasta que se cierra y recarga la lista para ver el estado real.

### Eliminar

1. Pide confirmación: "¿Eliminar este producto?", y advierte que no se puede deshacer y que, si solo se quiere dejar de ver, conviene desactivarlo.
2. Sin conexión el botón está deshabilitado, y dentro del diálogo aparece "Sin conexión. Conéctate para eliminarlo.".
3. El servidor borra los lotes y el producto en una sola operación. Si algo depende del producto, se niega y la app avisa que no se puede eliminar y sugiere desactivarlo. **Un producto que ya se vendió nunca se puede eliminar.**
4. El éxito y el caso sin confirmación funcionan igual que en Desactivar.

Después de desactivar o eliminar, el foco pasa a la lista, porque la fila ya no existe.

### Mensajes de error propios

Desactivar, eliminar, reactivar (en Desactivados) y "Desactivar producto" (en la edición) reconocen dos respuestas del servidor:

| Respuesta | Mensaje | Qué más pasa |
|-----------|---------|--------------|
| El producto ya no existe (se borró en otro dispositivo) | "Este producto ya no existe. Actualizamos la lista." | Recarga la lista; en la edición, cierra el formulario |
| La sesión terminó | "Tu sesión terminó. Vuelve a iniciar sesión." | Nada se guardó |

Las demás negativas siguen mostrando el mensaje general ("No se pudo desactivar el producto. Inténtalo de nuevo.").

## Datos

| Tema | Detalle |
|------|---------|
| Consulta | `products` activos con su marca, su categoría y los lotes (`quantity`, `expiry_date`), ordenados por nombre en el servidor; sin límite |
| Dónde se carga | En `AppLayout`, una sola vez, compartida por la lista, el inicio, las notificaciones y el formulario de edición |
| Marcas y categorías | Se cargan aparte al abrir la lista |
| Cantidad | `products.stock_quantity` es la suma de los lotes y la mantiene un trigger de la base; la app no puede escribirla |
| Vencimiento | Se calcula en la app con los lotes que tienen unidades (`expiryDates`, `expiryCounts` en `productStatus.ts`) |
| Búsqueda, filtros y orden | En la app, sobre la lista completa en memoria; se leen de la dirección y se escriben en ella (`filtersFromParams`, `filtersToSearch`) |
| Última búsqueda | `AppLayout` recuerda la dirección de la lista (`productListSearch`) para que los formularios vuelvan a ella |
| Recarga | Al entrar, con "Reintentar", después de desactivar o eliminar, al salir de un formulario (sin esqueleto) y cuando un formulario cambia el stock. No se actualiza sola ni al reconectarse |
| Desactivar | `update` de `is_active` a `false`, con 15 s de espera máxima. Si no actualiza ninguna fila responde PGRST116 ("ya no existe") |
| Eliminar | Función `delete_product(p_id)` (security definer); responde `product_in_use` (23503) si algo depende del producto y `product_not_found` (P0002) si ya no existe |
| Sesión vencida | Estado 401 o los códigos PGRST301–303 del token; se traducen en `toRecordError` (`saveResult.ts`), compartida con clientes |

## Mejoras hechas

| # | Problema | Qué se hizo |
|---|----------|-------------|
| 1 | Sin stock no tenía etiqueta: solo un "0" amarillo, igual que stock bajo | Etiqueta "Sin stock" con borde y el ícono de caja tachada; la pastilla de cantidad queda neutra y solo stock bajo usa amarillo. También en Desactivados |
| 2 | La etiqueta de vencimiento miraba solo el lote más cercano y los filtros todos los lotes | Si la fecha mostrada ya venció y hay lotes por vencer, se agrega la línea "+N lote(s) por vencer". El caso contrario no puede pasar: una fecha vencida siempre es anterior a una por vencer |
| 3 | La etiqueta decía "Vence pronto" y el filtro "Por vencer" | La etiqueta dice "Por vencer" en la lista, Desactivados y la lista de lotes del formulario |
| 4 | Sin conexión "Desactivar" seguía activo | "Desactivar" se deshabilita sin conexión, como "Eliminar", y el diálogo muestra "Sin conexión. Conéctate para desactivarlo." con el botón de confirmar deshabilitado (en clientes: igual) |
| 5 | Al volver de un formulario aparecía el esqueleto de carga | La lista se recarga sin ocultarse |
| 6 | No decía cuántos productos había | Contador "N productos" o "X de N productos", anunciado a lectores de pantalla |
| 7 | No se podía ordenar | Selector "Ordenar por": nombre, precio (los dos sentidos), cantidad y vencimiento más próximo. Se eligió un selector en vez de encabezados clicables porque funciona igual en tabla y tarjetas |
| 8 | La búsqueda solo miraba el nombre | Busca en nombre, marca y categoría |
| 9 | Los filtros se perdían al recargar y no se podían compartir | Viven en la dirección (`q`, `marca`, `categoria`, `estado`, `orden`), sin llenar el historial; los formularios vuelven a la última búsqueda |
| 10 | La página no llevaba a Desactivados | Enlace "Ver desactivados" junto a "Añadir producto" |
| 11 | Mostraba todos los productos de una vez | Se muestran 50 y "Mostrar más (quedan N)" suma 50 y lleva el foco a la primera fila nueva. Sin virtualización |
| 12 | "No encontrado" y "sin sesión" mostraban el mensaje genérico | Mensajes propios en desactivar, eliminar, reactivar y "Desactivar producto" |
| 13 | Estado admitía un solo valor | Botones que se marcan y desmarcan; basta con cumplir uno de los marcados |
| 14 | Rediseño: mucho ruido visual y acciones peligrosas a un clic | Tarjetas de estado con su cantidad en lugar de los botones de Estado ("Con stock" se quitó), resumen "N productos activos · M necesitan atención", búsqueda, filtros, contador, tabla y "Mostrar más" en una sola tarjeta, "Quitar filtros" en vez de "Limpiar", tabla sin columna # ni números (marca y categoría bajo el nombre; columnas Stock, Vencimiento, Precio), "Editar" visible y Desactivar/Eliminar en el menú "Más acciones", y en el celular botones "Marca y categoría" y "Ordenar" que abren un panel. Desactivados usa la misma tabla con "Reactivar" y el menú con Eliminar |

## Mejoras propuestas

Prioridad: **Alta** confunde o puede llevar a error hoy, **Media** ahorra tiempo en el uso diario, **Baja** prepara para cuando el catálogo crezca.

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Media | Los enlaces del menú a "Lista de productos" llevan a la lista limpia, aunque se viniera de una búsqueda | Que el menú y el buscador rápido usen la última búsqueda recordada, con "Quitar filtros" para empezar de cero |
| 2 | Baja | Un enlace compartido con una marca o categoría que ya no existe filtra sin resultados y el selector muestra "Todas" | Ignorar la marca o categoría desconocida, o avisar que ya no existe |
| 3 | Baja | "Sin sesión" solo avisa; la persona tiene que salir por su cuenta | Llevar a la pantalla de inicio de sesión después del aviso |

## Archivos

| Parte | Archivo |
|-------|---------|
| Ruta y título | `src/lib/routes.ts`, `src/router.tsx` |
| Página y dirección | `src/pages/ProductListPage.tsx` |
| Estados, contador, "Quitar filtros", orden, "Mostrar más" y acciones | `src/components/ProductList.tsx`, `src/components/ListPaging.tsx`, `src/hooks/useShowMore.ts` |
| Tarjetas de estado | `src/components/ProductStatusCards.tsx` |
| Tabla y tarjetas | `src/components/ProductTable.tsx`, `inCardTable.ts`, `ExpiryInfo.tsx`, `RowAction.tsx`, `EmptyList.tsx` |
| Menú "Más acciones" | `src/components/RowActionsMenu.tsx`, `src/components/ui/dropdown-menu.tsx` |
| Filtros y orden | `src/components/ProductFiltersBar.tsx`, `src/lib/productFilters.ts`, `src/lib/productStatus.ts`, `src/lib/search.ts`, `src/lib/urlParams.ts` |
| Fechas y precios | `src/lib/date.ts`, `src/lib/currency.ts` |
| Diálogos | `src/components/DeactivateDialog.tsx`, `src/components/deactivation.ts`, `src/components/DeleteDialog.tsx`, `src/components/saveFeedback.ts` |
| Datos | `src/services/products.ts`, `src/services/saveResult.ts`, `src/hooks/useLoad.ts`, `src/pages/AppLayout.tsx`, `src/hooks/useLayoutData.ts` |
| Volver de un formulario | `src/hooks/useCloseForm.ts`, `src/pages/ProductEditorPages.tsx` |
| Base de datos | `supabase/migrations/*_add_stock_batches.sql`, `*_add_delete_product.sql`, `*_add_min_stock.sql` |
