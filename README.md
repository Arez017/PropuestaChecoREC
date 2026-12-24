# Checo REC

Agenda de contratos y grabaciones de video para marketing. HTML, CSS y JavaScript puros, sin dependencias ni paso de compilación.

- **Hoy:** grabaciones del día, próximos 7 días y alertas (choques de horario, grabaciones sin marcar, entregas cerca, videos sin fecha).
- **Calendario:** vista mes y semana. Se arrastra una grabación a otro día (en celular, mantener presionado y arrastrar). Bandeja "Por programar".
- **Contratos:** cliente, cantidad de videos, monto, cobros y entrega. Al crear un contrato se generan sus videos.
- **Cobros y recibos:** cada contrato tiene su calendario de pagos (anticipo + saldo). Cada cobro genera un recibo numerado (REC-0001…) con el monto en letras, listo para imprimir, guardar como PDF o mandar por WhatsApp.
- **Mora e interés:** si un pago se pasa de la fecha y de los días de gracia, se marca como atrasado y se calcula el interés (simple, por día). Sale en Hoy como alerta y hay un mensaje de cobro listo para WhatsApp. El interés solo se reclama si el contrato está firmado.
- **Partes del contrato:** cada contrato puede llevar el nombre legal del cliente (persona o razón social), su representante con C.I., y el domicilio de ambas partes (el tuyo va en Ajustes). Si faltan datos, el contrato muestra rayas para llenar a mano.
- **Editor del contrato:** botón «Editar texto». Escribes directo sobre el contrato con negrita, cursiva, subrayado, títulos, listas y alineación. «Volver a la plantilla» lo restaura. El texto se limpia al guardar (sin scripts, imágenes ni enlaces). Al firmar, queda guardado el texto exacto y ya no se puede editar.
- **Contrato y firma:** plantilla de 19 cláusulas con el formato del boceto del abogado (partes, antecedentes, objeto, alcance, plazos, honorarios, obligaciones, naturaleza civil, confidencialidad, terminación, controversias, conformidad) más las de cobro (anticipo, entrega contra pago, mora, suspensión, revisiones, cancelación). Ver `docs/plantilla-contrato.md`. Se firma dibujando en pantalla; queda guardada una copia exacta con fecha, hora y código de integridad (SHA-256), y el botón «Verificar integridad» comprueba que nada cambió. Se imprime o se guarda como PDF desde el navegador.
- **Recordatorios de cobro:** en Contratos, botón «Recordatorios de cobro». Lista a los clientes atrasados y prepara un mensaje de WhatsApp cuyo tono sube solo según los días de atraso (amable hasta 7, firme hasta 15, formal después). Anota cada aviso enviado para no repetirte.
- **Entrega protegida:** cada video se marca como sin enviar, vista previa o final entregado. Con saldo pendiente la app te avisa y no deja marcar el final sin una excepción expresa. Tablero y alertas muestran qué está retenido.
- **Cotizador:** botón «Cotizar» en Contratos. Eliges videos y precios (se guardan para la próxima), costos extra, descuento y anticipo; copia la cotización para WhatsApp o crea el contrato con sus videos. Los precios que trae son de ejemplo.
- **Reporte del mes:** botón en Gastos. Cobrado, gastos y ganancia real del mes, por contrato y por categoría; se imprime o se guarda como PDF.
- **Videos:** tablero Guion → Por grabar → En edición → Publicado.
- **Gastos:** se anotan por contrato o como generales, con categoría. Muestra el resumen del mes, el gasto por categoría y la **ganancia real** (cobrado − gastos), también por contrato.
- **Ajustes:** nombre, tema (automático, claro u oscuro; también hay un botón rápido ☀/☾ en la barra), color de acento, tus datos y firma para contratos y recibos, condiciones por defecto (anticipo, días de gracia, interés, revisiones), nombres de las etapas, respaldo en archivo o texto.
- **Paleta de Checo:** negro azulado `#0E1A26`, acero `#2C4A66`, metal `#5F88B0`, plomo `#7D8590`, claro `#B9C0C8` y blanco `#F4F6F8`. El acento «Acero» es el de fábrica (acero en modo claro, metal en oscuro); los otros colores siguen en Ajustes. Franja metálica arriba y punto rojo REC.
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
| `docs/plantilla-contrato.md` | Cláusulas del contrato, mapa de campos y traspaso a Laravel |
| `docs/revision-abogado.md` | Qué cláusulas agregamos y qué preguntas llevar al abogado |
| `docs/laravel/` | `ContractTemplate.php` (la misma plantilla en PHP) y sus pruebas Pest |
| `docs/servidor-laravel.md` | Plan de la versión con servidor |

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

Cuando cambies `index.html`, `styles.css` o `app.js`, sube el número de `CACHE` en `sw.js` (por ejemplo `checorec-v9`; hoy es `checorec-v9`) para que los celulares ya instalados reciban la actualización.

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

## Siguiente paso grande

Versión con servidor (Laravel + PostgreSQL): ver `docs/servidor-laravel.md`.
