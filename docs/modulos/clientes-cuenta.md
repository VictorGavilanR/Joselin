# Clientes › Cuenta y abonos

La sección "Cuenta" de la página de un cliente (`/clientes/:id`) muestra cuánto debe, cuándo hay que cobrarle y todas sus ventas y pagos. Desde aquí se registran los abonos: pagos que el cliente hace después de comprar, a cuenta de lo que debe. La deuda pasa de una venta a otra: un cliente puede pedir $10.000, abonar $5.000, al mes siguiente $4.000 y seguir comprando antes de terminar de pagar.

## Qué tiene

La sección va entre el formulario del cliente y "Desactivar", con el título "Cuenta" y debajo "Los abonos se guardan con su propio botón.". Todo va en una tarjeta.

### Resumen

| Dato | Cómo se muestra |
|------|-----------------|
| Debe | "Debe" y el monto en grande. Si no debe nada, "Al día". Si pagó de más, "Saldo a favor" y el monto |
| Próximo cobro | La fecha aproximada de cobro más cercana entre las ventas que todavía deben algo. Si ya pasó, la etiqueta "Atrasado". No aparece si no debe nada o ninguna venta tiene fecha |
| Registrar abono | Botón principal. Deshabilitado si no debe nada, sin conexión o mientras se guarda el formulario del cliente. Sin conexión se lee "Sin conexión. Conéctate para registrar un abono." |

### Registrar abono

Un diálogo con:

| Campo | Detalle |
|-------|---------|
| Monto | Pesos enteros. Debajo del nombre, "Debe $X". Al lado, "Pagar todo" escribe el monto que debe |
| ¿Cómo pagó? | Efectivo o Transferencia |
| Fecha | Parte en hoy. Puede ser una fecha pasada (desde 2020), nunca futura |
| Nota (opcional) | Hasta 500 caracteres |

Botones "Cancelar" y "Registrar abono". Sin conexión se lee "Sin conexión. Conéctate para guardar." y el botón se deshabilita.

### Movimientos

Lista de las ventas y los pagos del cliente, los más nuevos primero, con 50 filas y "Mostrar más (quedan N)" si hay más.

| Fila | Izquierda | Derecha |
|------|-----------|---------|
| Venta | "Venta", fecha y cantidad de productos (unidades) | Total y "Pagada" o "Falta $X" |
| Abono | "Abono", fecha, medio de pago y la nota | "−$X" |
| Pago al vender | "Pago al vender", fecha y medio de pago: lo que se pagó al registrar la venta (todo o una parte) | "−$X" |

Las ventas y pagos anulados (cuando exista anular) se ven atenuados con "Anulada" o "Anulado". Sin movimientos se lee "Todavía no tiene ventas ni abonos.".

### Estados

| Situación | Qué se ve |
|-----------|-----------|
| Cargando | "Cargando cuenta…" con bloques de esqueleto |
| Error al cargar | "No se pudo cargar la cuenta del cliente." con "Reintentar" |

## Cómo funciona

### Saldo

Lo que debe un cliente = total de sus ventas no anuladas − sus pagos no anulados + sus devoluciones no anuladas. Los pagos pertenecen al saldo del cliente, no a una venta.

### Qué venta cubre cada pago (solo para mostrar)

Para decir qué ventas están pagadas y cuánto falta en cada una, la app reparte los pagos así (`remainingBySale`):

1. Lo que se pagó al registrar una venta cubre primero esa venta.
2. Los abonos, menos las devoluciones, cubren las ventas del cliente de la más antigua a la más nueva.

Ejemplo: venta de $10.000 con $5.000 pagados al vender, abono de $4.000 y después otra venta de $8.000 sin pago. La primera venta muestra "Falta $1.000", la segunda "Falta $8.000" y el cliente debe $9.000.

Este reparto no se guarda: el servidor solo conoce el saldo.

### Al registrar un abono

1. Se revisan los campos: monto mayor que $0 y no mayor que lo que debe, medio de pago, fecha (hoy o pasada, desde 2020). El foco va al primer campo con error.
2. Sin conexión no se intenta: "No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.".
3. Mientras guarda, el diálogo no se puede cerrar, el botón dice "Guardando…" y salir de la página queda bloqueado.
4. Si el servidor confirma: aviso "Abono registrado", se cierra el diálogo y se recarga la cuenta.
5. Si no se puede confirmar: se cierra el diálogo, un aviso que queda hasta cerrarlo pide revisar la cuenta antes de intentarlo de nuevo, y se recarga la cuenta.

### Rechazos del servidor

| Motivo | Mensaje |
|--------|---------|
| El monto supera lo que debe ahora | "El monto no puede ser mayor que lo que debe ($X)." bajo Monto, o "El cliente ya no debe nada. Actualizamos la cuenta."; la cuenta se recarga |
| Monto inválido | "Escribe un monto mayor que $0." |
| Falta el medio de pago | "Indica cómo pagó." |
| Fecha inválida | "Elige hoy o una fecha pasada, desde 2020." |
| Nota muy larga | "Usa 500 caracteres o menos." |
| El cliente ya no existe | "Este cliente ya no existe. Actualizamos la lista." y se cierra la página |
| La sesión terminó | "Tu sesión terminó. Vuelve a iniciar sesión." |
| Otro | "No se pudo registrar el abono. Revisa los datos e inténtalo de nuevo." |

### Salir sin guardar

Con algo escrito en "Registrar abono", salir de la página pregunta "¿Salir sin guardar?", igual que con cambios en el formulario. Desactivar el cliente se niega mientras se guarda un abono.

## Datos

| Tema | Detalle |
|------|---------|
| Cuenta | `sales` del cliente (con la cantidad de cada producto) y `payments` del cliente, incluidos los anulados; se cargan al abrir la página y después de cada abono (`getCustomerAccount`) |
| Saldo en la lista de clientes | Vista `customer_balances` (`security_invoker`, solo lectura para `authenticated`), con `sales_total`, `paid_total` y `balance` por cliente |
| Abono | Función `record_payment(p_customer_id, p_amount, p_method, p_paid_on, p_note)`, que devuelve el id del pago. La app no puede escribir en `payments` |
| Reglas del servidor | El cliente debe existir (puede estar desactivado: la deuda se puede cobrar). Monto entero mayor que 0 y no mayor que el saldo; bloquea al cliente antes de calcularlo, así dos abonos al mismo tiempo no pasan los dos. Fecha desde 2020-01-01 hasta hoy (tolera un día más por la zona horaria). Nota de hasta 500 caracteres |
| Fecha guardada | Un abono de hoy guarda el momento actual; uno de una fecha pasada se guarda a las 12:00 de ese día en Chile |
| Errores de `record_payment` | `not_authenticated` (42501); `invalid_amount`, `payment_method_required`, `invalid_paid_on`, `invalid_note` (22023); `customer_not_found` (P0002); `amount_above_balance` (P0001, `hint` con el saldo) |

## Mejoras propuestas

| Prioridad | Problema | Propuesta |
|-----------|----------|-----------|
| Alta | Un abono anotado por error no se puede corregir | Anular abonos (`payments.voided_at`) desde "Movimientos" |
| Media | Los cobros atrasados solo se ven entrando al cliente | Mostrar "Cobros atrasados" en las notificaciones y en Inicio |
| Media | Las ventas de "Movimientos" no se pueden abrir | Enlazar cada venta a su detalle cuando exista |
| Baja | Un cliente desactivado con deuda no muestra su cuenta | Mostrar la cuenta (solo lectura y abonos) en los clientes desactivados |

## Archivos

- `src/components/CustomerAccount.tsx`: la sección, el resumen y "Movimientos".
- `src/components/PaymentDialog.tsx`: "Registrar abono" y sus mensajes.
- `src/lib/customerAccount.ts`: saldo, reparto de pagos por venta y próximo cobro.
- `src/lib/paymentSchema.ts`: validación del abono.
- `src/services/payments.ts`: saldos, cuenta del cliente, pagos para la lista de ventas y `record_payment`.
- `src/pages/CustomerFormPage.tsx`: une la sección con el aviso de salir sin guardar.
- `supabase/migrations/20261130000014_add_customer_payments.sql`: `customer_balances` y `record_payment`.
