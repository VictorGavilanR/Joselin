# Ventas › Nueva venta

"Nueva venta" (`/ventas/nueva`) registra una venta de uno o más productos a un cliente: qué se vendió, de qué lotes sale el stock, el descuento y cuánto se pagó. Se llega con el botón "Nueva venta" del menú (la acción principal), desde el submenú Ventas y desde el buscador rápido. Al guardar, la venta, el descuento del stock y el pago quedan registrados juntos, o no se guarda nada.

## Qué tiene

### Encabezado

- "Volver" (botón con flecha, arriba del título). Pasa por el aviso de cambios sin guardar y se deshabilita mientras guarda.
- Título "Nueva venta" y debajo "Elige el cliente, agrega los productos y anota cómo pagó.".
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios.".

### Pasos

Todo va en una sola tarjeta con cuatro pasos numerados, separados por una línea. Cada título lleva su número en un círculo: coral cuando el paso está disponible, gris cuando espera al cliente.

| Paso | Qué tiene |
|------|-----------|
| 1 Cliente | "¿A quién le vendes?": buscador de clientes activos por nombre y el enlace "Nuevo cliente" |
| 2 Productos | "Agregar producto" (buscador por nombre o marca) y la lista de productos de la venta |
| 3 Descuento | Sin descuento, monto en pesos o porcentaje, y el resumen Subtotal, Descuento y Total |
| 4 Pago | "¿Cómo pagó?", los datos de cada opción y "Nota (opcional)" |

Al final, separado por una línea, está "Guardar venta". Sin conexión se lee arriba del botón "Sin conexión. Conéctate para guardar.".

### Primero el cliente

Mientras no se elige un cliente, los pasos 2, 3 y 4 y el botón "Guardar venta" se ven atenuados y no se pueden usar (ni con el teclado). Bajo el buscador se lee "Elige un cliente para continuar."; si todavía no hay clientes, "Todavía no hay clientes. Crea uno con "Nuevo cliente" para continuar.". Si se quita el cliente, los pasos vuelven a bloquearse sin perder lo escrito.

### Cada producto de la venta

| Dato | Cómo se muestra |
|------|-----------------|
| Nombre | Numerado, con la marca y "Disponible: N" o "Sin stock" debajo; botón "Quitar" (X) |
| ¿Cómo se vende? | "De stock" o "Por pedido". Un producto sin stock se agrega como "Por pedido" |
| Cantidad | Solo números enteros |
| Precio de venta por unidad | Parte con el precio del producto; se puede cambiar |
| Precio de compra por unidad (opcional) | Solo "Por pedido" |
| Lotes | Solo "De stock"; ver abajo |
| Total de este producto | Cantidad × precio |

Si se pide más de lo que hay en stock, aparece un aviso: "Pides N y solo hay M en stock. Baja la cantidad o véndelo por pedido.".

### Lotes de un producto de stock

- **Un lote**: una línea "Lote: Vence el 15-01-2027 · 8 disponibles" (o "Sin vencimiento"), sin nada que escribir.
- **Dos o más lotes**: "¿De qué lotes salen?" con una fila por lote (fecha de vencimiento o "Sin vencimiento" y las unidades disponibles) y un campo de cantidad en cada una. Debajo dice "Se sacan primero de los que vencen antes. Puedes cambiarlo.".
- Los campos se llenan solos: las unidades salen primero del lote que vence antes y al final de los que no vencen. Si cambia la cantidad, se vuelven a repartir.
- Cuando la persona escribe en un lote, el reparto queda como lo dejó (ya no se recalcula) y aparece "Repartir automáticamente" para volver al reparto automático. El texto de ayuda cambia a "Repartiste las unidades a mano.".
- Errores bajo los lotes: "Los lotes suman N y la cantidad es M." o "El lote que vence el 15-01-2027 tiene N disponibles.".

### Pago

"¿Cómo pagó?" tiene tres opciones:

| Opción | Qué pide | Qué muestra |
|--------|----------|-------------|
| Pagó todo | Medio de pago (Efectivo o Transferencia), obligatorio si el total es mayor que $0 | — |
| Abonó una parte | "¿Cuánto abonó?" (pesos enteros), medio de pago y "Fecha aproximada para cobrar el resto" | "Abonó" y "Queda por cobrar" |
| No pagó | "Fecha aproximada de cobro" | "Queda por cobrar" (el total) |

## Cómo funciona

### Reglas

- Toda venta nueva tiene cliente. Las ventas antiguas sin cliente se mantienen.
- Hay que agregar al menos un producto y como máximo 100.
- El total es el subtotal menos el descuento, nunca menos de $0. El porcentaje se redondea a pesos enteros.
- El abono debe ser mayor que $0 y menor que el total. Si es igual al total, se pide elegir "Pagó todo".
- La fecha aproximada de cobro es obligatoria al abonar o no pagar, y debe ser hoy o una fecha futura.
- Los lotes de cada producto de stock deben sumar la cantidad y ningún lote puede dar más de lo que tiene. Si el mismo producto está dos veces en la venta, cada línea ve lo que deja la otra.
- Los productos "Por pedido" no tocan el stock.

### Al guardar

1. Se revisan los campos. El foco va al primer campo con error, en el orden de la pantalla.
2. Si falta stock o un reparto de lotes no cuadra, el foco va a la cantidad o al primer lote del producto.
3. Sin conexión no se intenta: aparece "No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.".
4. Mientras guarda, el formulario se deshabilita y el botón dice "Guardando…". Salir de la página queda bloqueado.
5. Si el servidor confirma: aviso "Venta guardada" y vuelve a la lista de ventas.
6. Si no se puede confirmar (por ejemplo, se cortó la conexión): un aviso que queda hasta cerrarlo pide revisar la lista de ventas antes de intentarlo de nuevo.

### Rechazos del servidor

| Motivo | Mensaje |
|--------|---------|
| Falta stock | "No hay stock suficiente de X: quedan N. Revisa la cantidad." |
| Un lote ya no tiene esas unidades | "Un lote de X ya no tiene esas unidades: quedan N. Revisa los lotes." |
| Un lote ya no existe | "Un lote de X ya no existe. Revisa los lotes." |
| Reparto de lotes inválido | "Revisa los lotes de X: deben sumar la cantidad vendida." |
| Producto desactivado | "X está desactivado. Quítalo de la venta o reactívalo." |
| Producto eliminado | "Uno de los productos ya no existe. Quítalo de la venta." |
| Falta el cliente | "Elige un cliente para registrar la venta." |
| Cliente desactivado o eliminado | "El cliente elegido está desactivado. Elige otro o reactívalo." |
| Falta el medio de pago | "Indica el medio de pago." |
| Abono inválido | "Revisa el abono: debe ser mayor que $0 y menor que el total." |
| Fecha de cobro faltante o pasada | "Revisa la fecha aproximada de cobro. Elige hoy o una fecha futura." |

Cuando el rechazo es por stock, lotes o productos, la app recarga los productos para mostrar lo que hay ahora.

### Salir sin guardar

Con cambios, cualquier salida ("Volver", enlaces, "Nuevo cliente", el menú, atrás del navegador, cerrar sesión) pregunta "¿Salir sin guardar?". Recargar o cerrar la página muestra el aviso del navegador.

## Datos

- Productos (con sus lotes: id, unidades, vencimiento y fecha de creación) y clientes activos vienen de `AppLayout`. Si se recargan mientras el formulario está abierto, el formulario sigue con lo que ya tenía y usa los lotes nuevos.
- Al salir del formulario se recargan los productos del layout.
- La venta se guarda con la función `create_sale` (`supabase/migrations/20261130000013_sale_batches_partial_payment.sql`). La app no puede escribir en `sales`, `sale_items`, `sale_item_batches` ni `payments`.
- `create_sale(p_customer_id, p_discount_type, p_discount_value, p_payment_status, p_paid_amount, p_payment_method, p_due_date, p_note, p_items)`:
  - `p_payment_status`: `paid` (un pago por el total), `partial` (un pago por `p_paid_amount`, con `p_due_date`) o `unpaid` (sin pago, con `p_due_date`).
  - Cada producto de stock en `p_items` lleva `batches: [{ batch_id, quantity }]`. El servidor bloquea los productos y después los lotes, revisa que los lotes sean del producto, que no se repitan, que sumen la cantidad y que alcancen. Si no llega `batches`, descuenta primero de los que vencen antes.
  - Recalcula los totales; la app nunca los manda.
  - Guarda `sales.due_date` cuando no se pagó todo. `paid_at_once` es verdadero solo con `paid`.
- La lista de ventas muestra "Pagada" cuando los pagos del cliente cubren la venta; si no, "Pendiente · Falta $X" y "Cobrar: dd-mm" cuando hay fecha. Lo pagado al vender cubre primero esa venta; los abonos posteriores cubren las ventas del cliente de la más antigua a la más nueva (ver [clientes-cuenta.md](clientes-cuenta.md)).

## Mejoras propuestas

| Prioridad | Problema | Propuesta |
|-----------|----------|-----------|
| Media | La fecha de cobro no avisa cuando llega | Mostrar las ventas por cobrar en las notificaciones y en Inicio (la cuenta del cliente ya marca "Atrasado") |
| Media | Los lotes se cargan con la lista de productos y pueden estar desactualizados si otro dispositivo vende al mismo tiempo | El servidor ya lo rechaza; se podría recargar los lotes al abrir el reparto |
| Baja | Las tres opciones de pago quedan en dos líneas en pantallas de 360px | Probar opciones apiladas en pantallas angostas |

## Archivos

- `src/pages/NewSalePage.tsx`: carga productos y clientes y abre el formulario.
- `src/pages/SaleFormPage.tsx`: el formulario, los pasos y el guardado.
- `src/components/SaleItemFields.tsx`: cada producto de la venta y sus lotes.
- `src/lib/saleBatches.ts`: reparto automático de lotes y sus errores.
- `src/lib/saleSchema.ts`: validación con zod y lo que se manda a `create_sale`.
- `src/lib/saleTotals.ts`: subtotal, descuento y total.
- `src/services/sales.ts`: lista de ventas, `create_sale` y los motivos de rechazo.
- `src/components/SaleTable.tsx`: estado de pago en la lista.
- `src/lib/customerAccount.ts`: cuánto falta de cada venta.
- `supabase/migrations/20261130000013_sale_batches_partial_payment.sql`: `sales.due_date`, cliente obligatorio y la nueva `create_sale`.
