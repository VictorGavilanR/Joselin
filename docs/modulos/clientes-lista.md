# Clientes › Lista y desactivados

La lista de clientes (`/clientes`) muestra todos los clientes activos con su teléfono y su dirección. Desde aquí se busca, se ordena y se abre cada cliente para editarlo o desactivarlo. Los clientes desactivados están en `/clientes/desactivados`, donde se pueden reactivar. Se llega desde el menú (Clientes), el buscador rápido y los enlaces entre las dos páginas. Los clientes nunca se borran.

## Qué tiene

### Encabezado

- Título "Lista de clientes" y debajo "N clientes activos" ("1 cliente activo" si hay uno).
- Botón "Añadir cliente", que abre `/clientes/nuevo`, y al lado el enlace "Ver desactivados", que abre `/clientes/desactivados`. En el celular ocupan todo el ancho y "Añadir cliente" va primero.
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios." y la lista ya cargada sigue visible.

No hay tarjetas de estado: el único estado es "Con deuda", que va como botón junto a la búsqueda.

### Búsqueda y orden

Todo va dentro de una sola tarjeta, igual que en la lista de productos: arriba la búsqueda y el orden, después una barra con el contador, la tabla y al final "Mostrar más".

| Control | Opciones |
|---------|----------|
| Buscar (placeholder "Buscar por nombre, teléfono o dirección"; en el celular "Nombre, teléfono o dirección") | Texto libre |
| Con deuda | Botón que se activa y desactiva (`aria-pressed`), con un punto amarillo y la cantidad de clientes que deben. Activo, muestra solo a quienes deben más de $0 |
| Ordenar | Nombre (A–Z), Más recientes |
| Quitar filtros | Aparece en la barra del contador cuando hay búsqueda o "Con deuda". Los quita, deja el orden y lleva el foco a la búsqueda |

En pantallas anchas la búsqueda, "Con deuda" y "Ordenar" van en una fila; en el celular van uno debajo del otro. Con un solo selector no hace falta un panel como en productos.

### Contador y "Mostrar más"

- En la barra sobre la tabla se lee "60 clientes", o "3 de 60 clientes" cuando hay búsqueda o "Con deuda". Los lectores de pantalla lo anuncian cuando cambia.
- Se muestran las primeras 50 filas. Si hay más, al final aparece "Mostrar más (quedan N)", que suma 50 y lleva el foco a la primera fila nueva.

### Tabla o tarjetas

El diseño depende del ancho del espacio de la lista, no de la pantalla:

- **Desde 56rem: tabla** con las columnas Cliente, Teléfono, Dirección y Acciones. Encabezados en mayúsculas pequeñas; filas separadas por una línea, sin números de fila. Una celda sin teléfono o sin dirección muestra "—".
- **Más angosto: tarjetas** separadas por una línea, con el nombre, el teléfono y la dirección, y abajo las acciones.

| Dato | Cómo se muestra |
|------|-----------------|
| Nombre | En negrita |
| Teléfono | En la tabla, su columna; en las tarjetas, debajo del nombre y se omite si no tiene. En gris con un ícono de teléfono (`+569 12345678`). Al tocarlo abre un menú: "Llamar", "Escribir por WhatsApp" (en una pestaña nueva) y "Copiar teléfono" (avisa "Teléfono copiado"). Llamar y WhatsApp usan el número con el código de Chile (56) |
| Dirección | En la tabla, su columna; en las tarjetas, debajo del teléfono y se omite si no tiene. En gris con un ícono de ubicación. Al tocarla abre un menú: "Abrir en Google Maps", "Abrir en Waze" (en una pestaña nueva; en el celular abren la app si está instalada) y "Copiar dirección" (avisa "Dirección copiada"). Ambos menús están en `src/components/ContactMenu.tsx` |
| Deuda | Etiqueta amarilla "Debe $X" debajo, solo si debe más de $0 |

La nota del cliente no se muestra en la lista.

### Acciones de cada cliente

"Editar" se ve siempre (ícono y texto; en las tarjetas ocupa el ancho). "Desactivar" está en el menú "Más acciones" (botón de tres puntos, "Más acciones para «nombre»"). Sin conexión aparece deshabilitado y el menú dice "Sin conexión". El diálogo se abre cuando el menú ya se cerró, así el foco entra al diálogo; al cancelar vuelve al botón del menú y al confirmar queda en la lista.

### Estados de la página

| Situación | Qué se ve |
|-----------|-----------|
| Cargando (solo la primera vez) | "Cargando clientes…" con el ícono girando y bloques de esqueleto, dentro de la tarjeta |
| Error al cargar | "No se pudieron cargar los clientes." con botón "Reintentar" |
| Sin clientes | "Todavía no hay clientes. Agrega el primero." |
| Nada coincide | "No hay clientes con esa búsqueda." y el contador dice "0 de N clientes". Con solo "Con deuda": "Ningún cliente debe dinero." |
| Cargando las deudas con "Con deuda" activo | El mismo esqueleto de carga |
| Error al cargar las deudas | "No se pudieron cargar las deudas." con "Reintentar" sobre la lista (sin las etiquetas "Debe"); con "Con deuda" activo, solo ese aviso |

### Clientes desactivados

- Título "Clientes desactivados" y debajo "No aparecen en la lista de clientes.".
- La misma tabla dentro de una tarjeta, con "Reactivar" visible (ícono y texto) en cada fila. No hay menú: los clientes no se pueden eliminar.
- Sin clientes desactivados se lee "No hay clientes desactivados.".

## Cómo funciona

### Búsqueda

- Busca en el **nombre**, el **teléfono** y la **dirección**: "ñuñoa" muestra a los clientes con esa dirección.
- Ignora mayúsculas, acentos y espacios al inicio y al final: "nunoa" encuentra "Ñuñoa".
- Un teléfono escrito sin espacios también se encuentra: "+56912345678" o "912345678" encuentran "+569 12345678".
- Encuentra el texto en cualquier parte y filtra mientras se escribe.

### Orden

Se ordena en la app, con las reglas del español. "Más recientes" pone primero a los clientes creados hace menos tiempo; los empates van por nombre. Cambiar el orden no cuenta como filtro: no cambia el contador ni lo borra "Quitar filtros".

### Búsqueda en la dirección

La búsqueda y el orden viven en la dirección de la página, por ejemplo `/clientes?q=ana&orden=recientes`:

| Parámetro | Valor |
|-----------|-------|
| `q` | Texto buscado |
| `estado` | `deuda` para "Con deuda"; otros valores se ignoran |
| `orden` | `recientes`; sin parámetro, por nombre. Los valores desconocidos se ignoran |

- Una lista sin búsqueda y por nombre tiene la dirección `/clientes`.
- Escribir reemplaza la dirección actual en vez de agregar una entrada al historial.
- Por eso la búsqueda **se mantiene** al recargar, se puede compartir y vuelve al regresar de un formulario: abierto desde la lista, "Volver" y Atrás regresan a la misma dirección; abierto de otra forma (buscador rápido), el formulario vuelve a la última búsqueda que mostró la lista, que la app recuerda mientras está abierta.
- Al **guardar un cliente nuevo** se vuelve a la lista limpia, para que la búsqueda no lo esconda.

### Mostrar más

Las filas se cuentan sobre el resultado ya buscado y ordenado. Al cambiar la búsqueda o el orden se vuelve a 50.

### Volver de un formulario

Al salir del formulario de un cliente (nuevo o editar) la lista se recarga en segundo plano: la que ya estaba se sigue viendo, sin esqueleto, y se actualiza cuando llega la respuesta.

### Desactivar

1. Pide confirmación: "¿Desactivar este cliente?". El foco empieza en "Cancelar".
2. Sin conexión la opción del menú está deshabilitada. Si la conexión se corta con el diálogo abierto, aparece "Sin conexión. Conéctate para desactivarlo." y el botón de confirmar se deshabilita.
3. Mientras guarda, el botón dice "Desactivando…" y el diálogo no se puede cerrar.
4. Si se guardó, avisa "Cliente desactivado", quita la fila de inmediato y recarga los clientes activos (también los de la nueva venta).
5. Si el servidor no confirma, muestra un aviso que queda hasta que se cierra y recarga la lista.

La página de edición tiene la misma acción ("Desactivar cliente"), que se niega mientras hay cambios sin guardar.

### Reactivar

"Reactivar" muestra "Reactivando…" mientras guarda y se reactiva un cliente a la vez. Si se guardó, avisa "Cliente reactivado", quita la fila, deja el foco en la lista y recarga los clientes activos.

### Mensajes de error propios

Desactivar, reactivar y guardar la edición reconocen dos respuestas del servidor:

| Respuesta | Mensaje | Qué más pasa |
|-----------|---------|--------------|
| El cliente ya no existe | "Este cliente ya no existe. Actualizamos la lista." | Recarga la lista; en la edición, cierra el formulario |
| La sesión terminó | "Tu sesión terminó. Vuelve a iniciar sesión." | Nada se guardó |

Las demás negativas muestran el mensaje general ("No se pudo desactivar al cliente. Inténtalo de nuevo.", y sus equivalentes).

## Datos

| Tema | Detalle |
|------|---------|
| Consulta | `customers` activos, ordenados por nombre en el servidor; sin límite |
| Dónde se carga | En `AppLayout`, una sola vez, compartida por la lista y la nueva venta |
| Deudas | Vista `customer_balances` (`listCustomerBalances`), cargada cada vez que se abre la lista, así un abono registrado en un cliente se ve al volver. Ver [clientes-cuenta.md](clientes-cuenta.md) |
| Desactivados | `customers` inactivos; se cargan al abrir la página |
| Edición | El cliente se lee aparte por su id (`getActiveCustomer`) al abrir el formulario |
| Búsqueda y orden | En la app, sobre la lista completa en memoria; se leen de la dirección y se escriben en ella (`customerFiltersFromParams`, `customerFiltersToSearch`) |
| Última búsqueda | `AppLayout` recuerda la dirección de la lista (`customerListSearch`) para que los formularios vuelvan a ella |
| Recarga | Al entrar a la app, con "Reintentar", después de desactivar o reactivar, y al salir de un formulario de cliente (sin esqueleto). No se actualiza sola ni al reconectarse |
| Desactivar y reactivar | `update` de `is_active`, con 15 s de espera máxima. Si no actualiza ninguna fila responde PGRST116 ("ya no existe") |
| Sesión vencida | Estado 401 o los códigos PGRST301–303 del token; se traducen en `toRecordError` (`saveResult.ts`), igual que en productos |

## Mejoras propuestas

Prioridad: **Alta** confunde o puede llevar a error hoy, **Media** ahorra tiempo en el uso diario, **Baja** prepara para cuando la lista crezca.

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Media | No se puede ordenar por deuda | Opción "Mayor deuda" en "Ordenar" |
| 2 | Media | Para escribirle a un cliente hay que copiar el teléfono | Acción "Llamar" o "WhatsApp" en el menú "Más acciones" (`tel:` o `https://wa.me/`), sin volver la fila un enlace |
| 3 | Baja | Los desactivados no muestran si deben | Mostrar "Debe $X" también en los clientes desactivados |
| 4 | Baja | "Sin sesión" solo avisa | Llevar a la pantalla de inicio de sesión después del aviso, como se propone en productos |
| 5 | Baja | Los desactivados no tienen búsqueda | Agregar la misma búsqueda si la lista de desactivados crece |

## Archivos

| Parte | Archivo |
|-------|---------|
| Ruta y título | `src/lib/routes.ts`, `src/router.tsx` |
| Página y dirección | `src/pages/CustomerListPage.tsx` |
| Estados, contador, "Quitar filtros", orden, "Mostrar más" y acciones | `src/components/CustomerList.tsx`, `src/components/ListPaging.tsx`, `src/hooks/useShowMore.ts` |
| Búsqueda, "Con deuda" y orden | `src/components/CustomerFiltersBar.tsx`, `src/lib/customerFilters.ts`, `src/lib/search.ts`, `src/lib/urlParams.ts` |
| Deudas | `src/services/payments.ts`, `supabase/migrations/20261130000014_add_customer_payments.sql` |
| Tabla y tarjetas | `src/components/CustomerTable.tsx`, `src/components/inCardTable.ts`, `RowAction.tsx`, `RowActionsMenu.tsx`, `EmptyList.tsx` |
| Desactivados | `src/pages/DeactivatedCustomersPage.tsx` |
| Diálogo y edición | `src/components/DeactivateDialog.tsx`, `deactivation.ts`, `DeactivateSection.tsx`, `saveFeedback.ts`, `src/pages/CustomerFormPage.tsx` |
| Datos | `src/services/customers.ts`, `src/services/saveResult.ts`, `src/pages/AppLayout.tsx`, `src/hooks/useLayoutData.ts` |
| Volver de un formulario | `src/hooks/useCloseForm.ts`, `src/pages/CustomerEditorPages.tsx` |
| Base de datos | `supabase/migrations/*_add_customers.sql` |
