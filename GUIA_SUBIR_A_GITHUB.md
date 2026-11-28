# 🌐 Guía Completa: Sistema Online 24/7 y Respaldo Continuo en la Nube

Esta guía te muestra paso a paso cómo dejar el sistema de **Almacén Los Romero** en internet funcionando **las 24 horas del día, los 7 días de la semana, 100% gratis**, y cómo activar el **respaldo continuo en la nube de Google (Firebase)** para que nunca se pierda ninguna venta ni dato del negocio.

---

## ⚡ ¿Por qué GitHub Pages es ideal para estar 24/7 en línea?
* **Nunca se "duerme" ni se apaga:** A diferencia de servidores gratuitos de backend (como Render o Glitch) que se suspenden a los 15 minutos de inactividad, **GitHub Pages nunca se apaga**.
* **Sin necesidad de bots ni scripts de reinicio:** Funciona en la red mundial (CDN) de GitHub con 99.99% de disponibilidad garantizada. Tu cliente puede ingresar a las 8 de la mañana o a las 3 de la madrugada y la página cargará al instante.
* **100% Gratis de por vida:** Incluye certificado de seguridad SSL (`https://`).

---

## 🚀 PASO 1: Subir el Sistema a GitHub (En 2 Minutos)

1. Ingresá a tu cuenta en [GitHub.com](https://github.com/).
2. Hacé clic en el botón verde **"New"** (Nuevo repositorio) arriba a la izquierda.
3. Completá:
   * **Repository name:** `almacen-los-romero` (o el nombre que prefieras).
   * **Visibilidad:** Seleccioná **Public** (Público, requisito para que GitHub Pages sea gratis).
   * *No tildes ninguna otra casilla.*
4. Hacé clic en **"Create repository"**.
5. En la pantalla siguiente, hacé clic en el enlace azul: **"uploading an existing file"** (subir archivos existentes).
6. Arrastrá todos los archivos de esta carpeta:
   * `index.html`
   * `manifest.json`
   * Carpeta `js/` (con todos sus archivos)
   * Carpeta `css/`
   * Carpeta `assets/`
7. Hacé clic en el botón verde **"Commit changes"**.

---

## 🌐 PASO 2: Activar la Página Web (GitHub Pages)

1. En tu repositorio recién creado, hacé clic en la pestaña **"Settings"** (arriba a la derecha).
2. En el menú de la izquierda, hacé clic en **"Pages"**.
3. En la sección **"Build and deployment"**:
   * **Source:** Dejá seleccionado `Deploy from a branch`.
   * **Branch:** Seleccioná `main` y en la carpeta elegí `/ (root)`.
   * Presioná el botón **"Save"** (Guardar).
4. Esperá 1 minuto y recargá la página. En la parte superior verás un recuadro verde con tu enlace listo:
   👉 **`https://TU-USUARIO.github.io/almacen-los-romero/`**

¡Listo! Ya tenés tu sistema online las 24 horas del día.

---

## ☁️ PASO 3: Activar el Respaldo Continuo en la Nube (Google Firebase)

Para que todos los datos (ventas, stock, empleados, turnos y gastos) se respalden automáticamente en tiempo real en la nube de Google sin pagar nada:

1. Ingresá a [Firebase Console](https://console.firebase.google.com/) con tu cuenta de Google.
2. Hacé clic en **"Crear un proyecto"** y nombralo `Almacen Los Romero`. *(Podés desactivar Google Analytics para crearlo en 1 segundo)*.
3. Una vez creado el proyecto, en el menú lateral izquierdo andá a **"Compilación" (Build) ➔ "Realtime Database"**.
4. Hacé clic en **"Crear base de datos"** (elegí la ubicación por defecto) y en la pestaña de seguridad seleccioná **"Iniciar en modo de prueba"** (o permití lectura y escritura).
5. En la parte superior de la base de datos verás tu URL que termina en `firebaseio.com`, por ejemplo:
   👉 `https://almacen-los-romero-default-rtdb.firebaseio.com/`
6. Copiá esa URL.
7. Abrí tu sistema web, iniciá sesión como **Dueño** (PIN: `1234`), andá a la pestaña **"Empleados y Usuarios"**:
   * En el recuadro **"☁️ Respaldo Continuo en la Nube"**, pegá la URL.
   * Hacé clic en **"☁️ Respaldar Ahora"**.
   * Verás el indicador en verde: **🟢 Conectado y Sincronizado**.
   * Hacé clic en **"Guardar Perfil de Dueño"**.

### 🎉 ¿Cómo funciona el respaldo automático a partir de ahora?
* Cada vez que un empleado o el dueño registre una venta, anote un gasto, modifique un artículo o haga un cierre de caja, el sistema **envía automáticamente una copia a la base de datos de Google en segundo plano**.
* Si la computadora del local se rompe, se formatea o se abre el sistema desde un celular nuevo, solo vas a **"Restaurar de la Nube"** y en 1 segundo se recupera absolutamente toda la información histórica.

---

## 📱 PASO 4: Instalar en la Computadora o Celular como App (PWA)

* **En la Computadora del local (Chrome o Edge):** En la barra de direcciones verás un icono de pantalla con una flecha que dice **"Instalar aplicación"**. Al hacer clic, el sistema se abre en su propia ventana sin barras de navegador, con el logo del local en el escritorio.
* **En Celulares o Tablets:** Tocá el menú de opciones (tres puntos) y seleccioná **"Agregar a la pantalla principal"** o **"Instalar app"**.
