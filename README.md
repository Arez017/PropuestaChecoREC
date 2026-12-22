# Checo REC

Agenda de contratos y grabaciones de video para marketing. HTML, CSS y JavaScript puros, sin dependencias ni paso de compilación.

- **Hoy:** grabaciones del día, próximos 7 días y alertas (choques de horario, grabaciones sin marcar, entregas cerca, videos sin fecha).
- **Calendario:** vista mes y semana. Se arrastra una grabación a otro día (en celular, mantener presionado y arrastrar). Bandeja "Por programar".
- **Contratos:** cliente, cantidad de videos, monto, cobros y entrega. Al crear un contrato se generan sus videos.
- **Cobros y recibos:** cada contrato tiene su calendario de pagos (anticipo + saldo). Cada cobro genera un recibo numerado (REC-0001…) con el monto en letras, listo para imprimir, guardar como PDF o mandar por WhatsApp.
- **Mora e interés:** si un pago se pasa de la fecha y de los días de gracia, se marca como atrasado y se calcula el interés (simple, por día). Sale en Hoy como alerta y hay un mensaje de cobro listo para WhatsApp. El interés solo se reclama si el contrato está firmado.
- **Contrato y firma:** plantilla de contrato con cláusulas (anticipo, entrega contra pago, mora, suspensión, revisiones, cancelación). Se firma dibujando en pantalla; queda guardada una copia exacta con fecha, hora y código de integridad (SHA-256). Se imprime o se guarda como PDF desde el navegador.
- **Videos:** tablero Guion → Por grabar → En edición → Publicado.
- **Gastos:** se anotan por contrato o como generales, con categoría. Muestra el resumen del mes, el gasto por categoría y la **ganancia real** (cobrado − gastos), también por contrato.
- **Ajustes:** nombre, color de acento, tus datos y firma para contratos y recibos, condiciones por defecto (anticipo, días de gracia, interés, revisiones), nombres de las etapas, respaldo en archivo o texto.
- Se instala como app en el celular (PWA) y funciona sin internet una vez abierta.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura y colores del tema claro y oscuro |
| `styles.css` | Estilos de todas las pantallas |
| `app.js` | Toda la lógica: datos, vistas, arrastrar y soltar, formularios |
| `sw.js` | Service worker: copia guardada para usarla sin internet |
| `manifest.webmanifest`, `icons/` | Ícono y datos para instalarla como app |
| `tests/e2e.py` | Pruebas automáticas en un navegador real |

## Correrlo en tu compu

Abre `index.html` con doble clic y ya funciona. Para probar la instalación como app (necesita `http`), desde PowerShell en la carpeta del proyecto:

```powershell
python -m http.server 8080
# abre http://localhost:8080
```

## Publicarlo para mostrarlo

**GitHub Pages** (el repositorio debe ser público; en cuentas gratuitas Pages no funciona con repositorios privados):

```powershell
gh api -X POST repos/TU_USUARIO/checo-rec/pages -f "source[branch]=main" -f "source[path]=/"
# queda en https://TU_USUARIO.github.io/checo-rec/
```

También sirve Netlify, Cloudflare Pages o un Static Site de Render: apuntan a este repositorio, sin comando de compilación y con la raíz como carpeta de publicación. Esas opciones funcionan con repositorios privados.

## Instalar en el celular

- **Android (Chrome):** menú ⋮ → *Instalar app*.
- **iPhone (Safari):** botón Compartir → *Agregar a pantalla de inicio*.

## Datos y respaldo

Todo se guarda en el navegador de cada persona (`localStorage`, clave `checorec.v1`). No hay servidor ni cuentas. Si se borran los datos del navegador, se pierden. Por eso en **Ajustes → Respaldo** se puede descargar un archivo `.json` y restaurarlo después.

La primera vez abre con datos de ejemplo marcados como tales. El botón **Empezar con mis contratos** los borra.

## Actualizar la versión

Cuando cambies `index.html`, `styles.css` o `app.js`, sube el número de `CACHE` en `sw.js` (por ejemplo `checorec-v4`) para que los celulares ya instalados reciban la actualización.

## Pruebas

```powershell
pip install playwright
playwright install chromium
python tests/e2e.py
```

Usa un navegador real (Chromium). Prueba contratos, cobros, recibos, mora, firma, impresión a PDF, gastos, arrastrar en calendario y tablero, choques de horario, respaldo y vista de celular. Para otra dirección: `$env:CHECO_URL="https://..."; python tests/e2e.py`.

## Sobre la validez legal de la firma

La firma dibujada en pantalla, con nombre, C.I., fecha y hora, sirve como **prueba**, pero no es una firma digital certificada. La plantilla del contrato es orientativa: antes de usarla con clientes reales, que un abogado o notario la revise, sobre todo el interés por mora (un interés excesivo puede no ser válido). Mientras todo viva en el navegador, la firma se hace con el cliente presente (o mandando el PDF y recibiéndolo firmado). Firmar a distancia con un enlace necesita la versión con servidor.

## Siguiente paso

Versión con servidor (Laravel + PostgreSQL): inicio de sesión de un solo usuario, datos en base de datos y respaldo automático.
