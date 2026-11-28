# 🏪 Sistema de Control de Ventas, Stock y Caja - Almacén Los Romero

Sistema comercial profesional, ágil y moderno diseñado especialmente para **Almacén Los Romero**. Permite la administración integral de ventas, control de inventario con lector de códigos de barras, registro de gastos y arqueo de caja por turnos.

---

## 🚀 Cómo Iniciar el Sistema

Para abrir el sistema en cualquier computadora:
* Haga doble clic en el archivo **`Iniciar-Almacen-Los-Romero.bat`** (o en **`Iniciar-Quiosco.bat`** / **`index.html`** con Google Chrome o Microsoft Edge).
* El sistema iniciará al instante, listo para operar sin requerir conexión a internet.

---

## 🔑 Credenciales de Acceso

| Perfil | Rol | Usuario | Clave / PIN | Permisos |
| :--- | :--- | :--- | :--- | :--- |
| **Dueño (Administrador)** | **Dueño** | `admin` | **`1234`** | **Acceso Total**: Control de inventario y stock, creación y gestión de claves de empleados, balances comerciales (diario, semanal, mensual), auditoría de turnos y configuración. |
| **Carlos (Turno Mañana)** | **Empleado** | `carlos` | **`1111`** | **Caja y Turno**: Punto de Venta (POS), registro de salidas de dinero/gastos y cierre de su turno de caja. |
| **Sofía (Turno Tarde)** | **Empleado** | `sofia` | **`2222`** | **Caja y Turno**: Punto de Venta (POS), registro de salidas de dinero/gastos y cierre de su turno de caja. |

*(Las contraseñas y datos del negocio son 100% editables desde la sección **"⚙️ Empleados y Perfil Dueño"**).*

---

## ✨ Funcionalidades Principales

### 1. 🛒 Punto de Venta (POS) y Lector Láser Automático
* **Lector Láser 100% Automático**: Dispare el escáner sobre cualquier producto desde cualquier lugar de la pantalla. El sistema detecta el código al instante, añade el producto al carrito, emite el sonido de confirmación y muestra una alerta en verde sin necesidad de hacer clic ni mover el cursor.
* **Buscador Manual y Categorías**: Búsqueda por nombre o filtro por categorías (Bebidas, Fiambres y Lácteos, Almacén, Panadería, Golosinas, etc.).
* **Medios de Pago Diferenciados**:
  * **Efectivo**: Calculadora táctil con billetes rápidos ($1.000, $2.000, $5.000, $10.000, $20.000, Exacto) y cálculo automático del vuelto en pantalla grande.
  * **Mercado Pago**: Visualización del importe a cobrar por QR/transferencia con campo para referencia.
* **Comprobantes Imprimibles**: Emisión de tickets térmicos para clientes con el membrete oficial de **Almacén Los Romero**.
* **Atajos de Teclado**:
  * `F2`: Buscar producto o escanear código.
  * `F4`: Cobrar en Efectivo.
  * `F8`: Cobrar con Mercado Pago.
  * `Enter`: Confirmar venta.
  * `Esc`: Cancelar / Cerrar ventana.

### 2. 💸 Gastos de Salida de Caja
* Registro de dinero que se retira del cajón durante el turno (proveedores, panadería, hielo, retiros personales, insumos).
* Deducción automática en tiempo real del efectivo físico esperado en caja.

### 3. 🔒 Cierre de Caja por Turno (Arqueo)
* **Apertura de Turno**: Cada empleado registra el fondo inicial de cambio al comenzar.
* **Arqueo Automático**:
  $$\text{Efectivo Teórico en Caja} = \text{Fondo Inicial} + \text{Ventas en Efectivo} - \text{Gastos de Salida}$$
* **Conteo Físico**: El cajero ingresa el dinero contado y el sistema calcula la diferencia al instante (Exacto, Sobrante o Faltante).
* **Separación de Mercado Pago**: Las ventas digitales se reportan por separado para no mezclar dinero en cuenta con dinero en mano.
* **Acta de Cierre**: Ticket de cierre listo para imprimir y firmar.

### 4. 📊 Balances Comerciales (Perfil de Dueño)
* Balances seleccionables en 1 clic: **Diario**, **Semanal** (últimos 7 días) y **Mensual**.
* Desglose exacto de **Facturación Bruta**, **Total Efectivo**, **Total Mercado Pago**, **Gastos de Salida** y **Ganancia Neta Estimada**.
* Gráficos estadísticos interactivos.
* Exportación a **Excel** e impresión de informes comerciales.

### 5. 📦 Control de Inventario y Stock
* Catálogo de artículos con precio de costo, precio de venta, margen de ganancia % y alertas de stock bajo.
* Botones de ajuste rápido (+1, -1, +10) directamente desde la tabla.
* Generador de códigos de barras internos para productos fraccionados o caseros.
* Exportación completa del inventario a Excel.

### 6. 🛡️ Protección de Datos y Respaldos Automáticos
* **Respaldos Diarios Automáticos**: El sistema guarda copias de seguridad automáticas de los últimos 14 días en el equipo, con opción de restaurar cualquier fecha en 1 solo clic.
* **Descarga Automática al Cerrar Caja**: Opción para guardar automáticamente un archivo de respaldo `.json` al finalizar cada turno.
* **Copias de Seguridad Manuales**: Botones para descargar y restaurar copias de seguridad en pendrives o discos externos.
