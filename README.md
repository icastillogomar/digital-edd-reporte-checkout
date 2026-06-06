# 🚀 Dashboard de Analítica Dinámica de Checkout

Este proyecto es una aplicación web **Full-Stack (Vite JS + React 18 + Node.js Express)** diseñada para procesar, diagnosticar y visualizar de forma dinámica y en tiempo real cualquier archivo de logs universales de transacciones de checkout del servicio de Liverpool Digital.

La aplicación permite a los ingenieros de software e infraestructura de Liverpool arrastrar o cargar manualmente archivos de logs JSON pesados, ejecutando un motor de análisis y agregación en milisegundos para actualizar todo el dashboard interactivo de manera dinámica.

---

## 📂 Estructura del Proyecto

El proyecto está estructurado como un monorepo de alto rendimiento:

```bash
/Users/developer/Downloads/reporte-checkout/
├── package.json               # Configuración global y scripts concurrentes
├── README.md                  # Documentación del proyecto (esta guía)
├── server/                    # API Backend (Node.js + Express)
│   ├── package.json           # Dependencias de Express, Multer y Cors
│   ├── index.js               # Servidor Express de la API
│   ├── parser.js              # Motor analítico y agregador en tiempo real
│   └── default_metrics.json   # Base de datos caché estática de inicio rápido
└── client/                    # Frontend SPA (Vite + React + Tailwind)
    ├── package.json           # Dependencias de React, Chart.js, Lucide
    ├── vite.config.js         # Configuración del bundler y proxies inversos
    ├── index.html             # Punto de entrada HTML
    ├── tailwind.config.js     # Configuración visual de Tailwind CSS
    └── src/
        ├── main.jsx           # Inicialización de React
        ├── index.css          # Estilos globales y Google Fonts
        └── App.jsx            # Código unificado del Dashboard y React State
```

---

## 🛠️ Requisitos Previos

Asegúrate de tener instalados los siguientes componentes en tu máquina de desarrollo:
*   **Node.js:** Versión 18.0.0 o superior (probado con v26.0.0).
*   **npm:** Versión 9.0.0 o superior (probado con v11.12.1).

---

## 🚀 Guía de Inicio Rápido (Un Solo Comando)

He configurado el paquete `concurrently` en la raíz del proyecto para que puedas levantar tanto el servidor de la API como el cliente de desarrollo React con **un solo comando unificado y ordenado**:

### Paso Único: Levantar Todo el Entorno
Abre una terminal en el directorio raíz de la aplicación (`/Users/developer/Downloads/reporte-checkout/`) y ejecuta:
```bash
npm run dev
```

Esto ejecutará de forma simultánea y en paralelo:
1.  **API Backend** en el puerto **`4000`** (con salida en consola etiquetada como `[API]` en color verde).
2.  **SPA Client** en el puerto **`3000`** (con salida en consola etiquetada como `[SPA]` en color cian).

---

## 🕹️ Cómo usar la Aplicación

1.  Abre tu navegador en **`http://localhost:3000`**.
2.  **Visualización Predeterminada:** El dashboard se cargará al instante mostrando los datos del log de muestra inicial (10,000 registros procesados en GKE Producción con 95.02% de éxito).
3.  **Subida de Log Manual:** Haz clic en el botón superior **"Subir Reporte Manual"**, selecciona un archivo de logs JSON universal de checkout y haz clic en aceptar.
4.  **Procesamiento y Renderizado Dinámico:** Verás un loader en pantalla. Express procesará el archivo en milisegundos utilizando el motor `parser.js` y enviará las nuevas métricas al frontend, actualizando al instante todas las gráficas de Chart.js, las matrices de alertas lógicas y el Request Debugger de transacciones.
5.  **Pestaña de Detalle Analítico de Alertas:** Explora el análisis detallado de colisiones lógicas, correlación matemática 1:1, y los Playgrounds interactivos de código con soluciones de desarrollo listas para producción en Frontend, Backend y UI/UX.

---

## ⚙️ Características Técnicas Avanzadas

### Motor de Análisis de Memoria (`server/parser.js`)
El parser del backend procesa colecciones masivas de logs agrupando eventos mediante estructuras `Set` y `Map` de alta velocidad de acceso, realizando agregaciones de:
*   Tasas de éxito del flujo de checkout general.
*   Concurrencia temporal agrupada por minutos para INFO, WARNING, y ERROR.
*   Cargas de transacciones y error de Kubernetes GKE balanceado por Pod.
*   Identificación matemática de SKUs duplicados en los carritos y el impacto en rechazo de ofertas (`offerIdForbidden`).
*   Trazas y líneas de tiempo individuales por ID de solicitud (`requestId`) para el depurador visual interactivo.

### Dashboard de React (`client/src/App.jsx`)
*   **Modo Oscuro / Claro:** Un toggle dinámico integrado en la barra de navegación que actualiza los estilos globales y las paletas de Chart.js con un clic.
*   **Métricas Dinámicas:** Gráficas reactivas de líneas, barras apiladas e interacciones hover.
*   **Request Debugger:** Depurador interactivo de Request ID con línea de tiempo y círculo temporal verde/ámbar para guiar las trazas operativas paso a paso.
