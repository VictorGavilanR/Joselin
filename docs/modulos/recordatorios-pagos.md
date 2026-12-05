# Recordatorios › Pagos

La página de pagos (`/recordatorios/pagos`) recuerda los pagos que la dueña debe hacer a la marca (Natura o Ésika) por los pedidos que hizo. Muestra primero los pendientes, ordenados por fecha de pago, y debajo los pagados. Desde aquí se crea un pago (`/recordatorios/pagos/nuevo`), se edita (`/recordatorios/pagos/:id`), se marca como pagado o pendiente y se elimina. Se llega desde el menú (Recordatorios), el buscador rápido, las notificaciones y las tarjetas de pagos del inicio. No tiene relación con los pagos de las ventas (`payments`).

## Qué tiene

### Encabezado

- Título "Pagos" y debajo "N pagos pendientes a las marcas por tus pedidos".
- Botón "Nuevo pago". En el celular ocupa todo el ancho.
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios.".

### Secciones

| Sección | Qué muestra | Orden |
|---------|-------------|-------|
| Pendientes (N) | Pagos sin marcar como pagados | Por fecha de pago, la más cercana primero |
| Pagados (N) | Pagos marcados como pagados. Solo aparece si hay alguno | El pagado más recientemente primero; 50 a la vez con "Mostrar más (quedan N)" |

### Cada pago

Tabla desde 56rem de ancho (columnas Pago y Acciones) y tarjetas más angosto.

| Dato | Cómo se muestra |
|------|-----------------|
| Marca y total | "Natura" o "Ésika" en negrita, y el total en pesos a la derecha |
| Fecha de pago | "Fecha de pago: martes 9 de diciembre" |
| Marcador (solo pendientes) | "Atrasado" (rojo) si la fecha de pago ya pasó; "Vence pronto" (amarillo) si vence hoy o en los próximos 7 días |
| Pagado | "Pagado el 05-12-2026" en los pagados |
| Nota | En gris, hasta dos líneas (por ejemplo el número de pedido) |

La acción visible es "Marcar como pagado" en los pendientes y "Marcar como pendiente" en los pagados (para deshacer). "Editar" y "Eliminar" están en el menú "Más acciones". Sin conexión, marcar y eliminar están deshabilitados.

### Estados de la página

| Situación | Qué se ve |
|-----------|-----------|
| Cargando | "Cargando pagos…" con esqueleto |
| Error al cargar | "No se pudieron cargar los pagos." con "Reintentar" |
| Sin pagos | "Todavía no hay pagos. Agrega el primero." |
| Todo pagado | "No tienes pagos pendientes." y debajo la sección Pagados |

### Formulario

Título "Nuevo pago" o "Editar pago", con la línea "Un pago que debes hacer a la marca por un pedido.", y un botón "Volver" abajo.

| Campo | Regla |
|-------|-------|
| Marca | Obligatoria: Natura o Ésika ("Elige la marca."). Es una lista fija, no la tabla de marcas del inventario |
| Total | Obligatorio, pesos enteros de 0 o más ("Escribe el total."), con el formato `$120.000` |
| Fecha de pago | Obligatoria ("Elige la fecha de pago."); una fecha a medio escribir dice "La fecha está incompleta. Complétala." |
| Nota (opcional) | Hasta 1000 caracteres |

El formulario no cambia si el pago está pagado: eso se hace desde la lista.

## Cómo funciona

### Atrasado y vence pronto

La fecha de pago es una fecha de calendario y se compara como texto con el día local del dispositivo (Chile), sin pasar por UTC: antes de hoy es "Atrasado"; de hoy a 7 días más es "Vence pronto".

### Marcar como pagado o pendiente

Guarda `paid_at` con el momento actual, o lo borra para deshacer. Mientras guarda, el botón dice "Guardando…" y se marca un pago a la vez. Si se guardó, avisa "Pago marcado como pagado" o "Pago marcado como pendiente", mueve la fila a la otra sección y recarga los pagos. "Este pago ya no existe. Actualizamos la lista." si se eliminó en otro lado; si el servidor no confirma, el aviso queda hasta cerrarlo y la lista se recarga.

### Eliminar

Igual que en reuniones: "¿Eliminar este pago?", "«Pago Natura de $120.000» se borrará para siempre. No se puede deshacer.", deshabilitado sin conexión y "Pago eliminado" al confirmar.

### Notificaciones e inicio

- Notificaciones: los pagos pendientes atrasados (primero) y los que vencen en 7 días o menos (al final), con su marcador.
- Inicio: tarjetas "Pagos atrasados" y "Pagos que vencen pronto" con su cantidad; llevan a esta página.

## Datos

| Tema | Detalle |
|------|---------|
| Tabla | `payment_reminders`: `brand` (`natura` o `esika`), `total` (entero ≥ 0), `due_date` (date), `note`, `paid_at` (timestamptz, nulo si está pendiente), `created_at`, `updated_at` |
| Consulta | Todos los pagos por fecha de pago; la app los separa en pendientes y pagados |
| Dónde se carga | En `AppLayout`, compartida con el inicio y las notificaciones |
| Recarga | Al entrar a la app, con "Reintentar", después de marcar o eliminar y al salir del formulario (sin esqueleto) |
| Permisos | RLS activo; `authenticated` puede leer, crear, editar y eliminar; `anon` nada |
| Migración | `supabase/migrations/20261130000012_add_reminders.sql`, que se despliega junto con la app |

## Mejoras propuestas

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Media | El total no se relaciona con los productos pedidos | Unirlo al flujo de pedidos cuando exista |
| 2 | Media | Solo dos marcas | Pasar la lista a la configuración si se agregan otras (por ejemplo Avon) |
| 3 | Baja | Los pagados se acumulan | Filtro por mes o archivo de pagados antiguos |
| 4 | Baja | Marcar como pagado no pide confirmación | Agregar "Deshacer" en el aviso de éxito |

## Archivos

| Parte | Archivo |
|-------|---------|
| Rutas y títulos | `src/lib/routes.ts`, `src/router.tsx` |
| Lista | `src/pages/PaymentListPage.tsx`, `src/components/ReminderSection.tsx`, `src/components/ReminderTable.tsx` |
| Formulario | `src/pages/PaymentFormPage.tsx`, `src/pages/ReminderEditorPages.tsx`, `src/lib/reminderSchema.ts`, `src/components/PriceInput.tsx` |
| Estados y fechas | `src/lib/reminderStatus.ts`, `src/lib/date.ts` |
| Eliminar | `src/components/DeleteRecordDialog.tsx`, `src/components/deletion.ts` |
| Datos | `src/services/reminders.ts`, `src/types/reminder.ts`, `src/pages/AppLayout.tsx` |
| Notificaciones e inicio | `src/lib/notifications.ts`, `src/components/NotificationsMenu.tsx`, `src/pages/HomePage.tsx` |
| Base de datos | `supabase/migrations/20261130000012_add_reminders.sql` |
