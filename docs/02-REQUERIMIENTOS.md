# Joselin --- Requerimientos del MVP

> **Versión:** Inicial\
> **Estado:** Borrador sujeto a validación\
> Este documento define lo que se construirá primero y lo que queda
> preparado para una etapa posterior.

## 1. Objetivo

Definir las funcionalidades mínimas de Joselin, comenzando por la
administración de productos e inventario y avanzando luego al registro
de ventas.

## 2. Usuarios

-   **Joselin:** usuaria principal que administra productos, stock y
    ventas.
-   La existencia de usuarios adicionales queda pendiente de confirmar.

No implementar roles complejos en esta etapa.

## 3. Primera entrega: productos

### RF-01. Registrar productos

El sistema debe permitir registrar un producto con:

-   Nombre.
-   Marca (por ejemplo, Ésika o Avon).
-   Categoría (opcional inicialmente).
-   Precio de compra o costo de referencia.
-   Precio de venta.
-   Cantidad disponible.
-   Tipo de gestión: producto con stock o producto por pedido.
-   Código o descripción adicional (opcional).

Los campos obligatorios definitivos se revisarán al diseñar el
formulario.

### RF-02. Consultar productos

-   Mostrar un listado de productos.
-   Buscar por nombre.
-   Filtrar por marca.
-   Mostrar precio de venta y cantidad disponible.
-   Diferenciar productos con stock y productos gestionados por pedido.

### RF-03. Editar productos

-   Permitir actualizar los datos del producto.
-   Permitir actualizar precios.
-   Permitir corregir existencias mediante una acción explícita.
-   Mantener una estructura que permita incorporar historial de
    movimientos de stock.

### RF-04. Desactivar productos

-   Permitir dejar de mostrar productos que ya no se venden.
-   Permitir eliminar definitivamente un producto (y su stock) solo
    cuando ningún otro registro depende de él, por ejemplo ventas o
    movimientos históricos. Si algo depende de él, la eliminación se
    rechaza y solo se puede desactivar.

## 4. Segunda entrega: inventario

### RF-05. Control de existencias

-   Mostrar la cantidad disponible.
-   Registrar entradas de productos cuando se recibe reposición.
-   Registrar ajustes de stock.
-   Mostrar alertas visuales de stock bajo, si se configura un mínimo.

### RF-06. Productos por pedido

El sistema debe contemplar que algunos productos se venden por encargo y
no necesariamente están disponibles en inventario.

Reglas que se deben confirmar antes de implementar completamente:

-   Si se registra el producto cuando el cliente lo solicita o cuando
    Joselin realiza la compra.
-   Si el pedido reserva unidades.
-   Cómo se registra la recepción del producto.
-   Cuándo se considera entregado o completado.

No descontar stock de un producto por pedido si no existe stock
disponible. El flujo de pedido debe distinguirse del flujo de venta de
un producto en existencia.

## 5. Tercera entrega: ventas y pagos

### RF-07. Registrar ventas

-   Crear una venta con uno o más productos.
-   Indicar cantidades.
-   Calcular subtotales y total.
-   Registrar fecha.
-   Permitir asociar un cliente si se decide que es necesario.
-   Guardar el precio aplicado al momento de la venta.

### RF-08. Modalidades de pago

El sistema debe contemplar:

-   Venta pagada inmediatamente.
-   Venta con pago pendiente.
-   Venta con pago parcial o abonos.

Para una venta con pagos pendientes, debe poder consultarse el monto
total, lo pagado y el saldo por pagar.

No se debe asumir que todas las ventas son a crédito ni que todas se
pagan al momento.

### RF-09. Historial de ventas

-   Mostrar ventas anteriores.
-   Consultar el detalle de cada venta.
-   Mostrar su estado de pago.
-   Permitir filtrar por fecha, cuando se implemente esa vista.

## 6. Reglas de negocio iniciales

-   RN-01: los precios y montos no pueden ser negativos.
-   RN-02: las cantidades de productos deben ser números enteros iguales
    o mayores que cero.
-   RN-03: el precio aplicado en una venta debe conservarse aunque luego
    cambie el precio del producto.
-   RN-04: una venta de productos en stock debe descontar las unidades
    correspondientes al confirmarse.
-   RN-05: no permitir stock negativo por defecto.
-   RN-06: los productos por pedido deben distinguirse de los productos
    disponibles en stock.
-   RN-07: los pagos parciales deben conservarse como registros
    individuales.
-   RN-08: el saldo pendiente corresponde al total de la venta menos los
    pagos registrados.
-   RN-09: una operación de venta y su descuento de stock deben
    realizarse de forma consistente; no actualizar una parte si falla la
    otra.
-   RN-10: conservar registros históricos relevantes en lugar de borrar
    operaciones.

## 7. Requerimientos no funcionales

-   La interfaz debe priorizar el uso desde celular.
-   Debe adaptarse a computador.
-   Debe utilizar lenguaje sencillo.
-   Debe mostrar mensajes claros al guardar o cuando ocurre un error.
-   Debe proteger el acceso a los datos.
-   No debe exponer credenciales privadas en el frontend.
-   Debe mostrar claramente cuando no hay conexión.
-   No debe informar que una venta fue guardada si el servidor no
    confirmó la operación.

## 8. Fuera del MVP inicial

-   Reportes avanzados y análisis de rentabilidad.
-   Integración con proveedores o catálogos oficiales.
-   Escaneo de códigos de barras.
-   Notificaciones push.
-   Sincronización de ventas offline.
-   Integraciones bancarias o de pago.
-   Gestión de múltiples negocios.

## 9. Criterios de aceptación de la primera entrega

La primera entrega de productos estará lista cuando:

1.  Se pueda crear un producto.
2.  Se pueda visualizar en el listado.
3.  Se pueda buscar por nombre.
4.  Se pueda editar.
5.  Se pueda desactivar.
6.  Se pueda consultar su precio y cantidad disponible.
7.  La interfaz funcione correctamente en un teléfono y en un
    computador.
8.  Los datos permanezcan guardados al cerrar y volver a abrir la
    aplicación.

## 10. Preguntas pendientes

-   ¿Se necesita guardar foto del producto?
-   ¿Se registra costo real de compra o solo precio de venta?
-   ¿El costo cambia según campaña o reposición?
-   ¿Se controla cantidad de productos por pedido?
-   ¿Se necesita guardar el nombre del cliente desde el primer registro
    de pedido?
-   ¿Cómo se manejarán descuentos?
-   ¿Se permiten cambios y devoluciones?
-   ¿Habrá más de una persona usando la aplicación?
