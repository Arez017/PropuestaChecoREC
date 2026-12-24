# Checo REC con servidor (Laravel + PostgreSQL)

Plan para pasar de «los datos viven en cada navegador» a «los datos viven en un servidor». Estado: **diseño listo, código sin escribir**.
No se pudo crear el proyecto Laravel desde el entorno donde se armó la app, porque ahí no se pueden instalar paquetes (Composer bloqueado). Por eso este documento trae los comandos para crearlo en tu PC; con el proyecto creado se escriben los archivos completos y se prueban.

## Qué se gana
- Los datos ya no se pierden si Checo borra el navegador o cambia de celular.
- Un solo login para Checo (y nadie más ve nada).
- Copia automática de la base de datos.
- El cliente firma el contrato desde un **link**, sin instalar nada.
- Los recordatorios de cobro pueden salir solos (tarea programada).

## Paso 0: crear el proyecto (PowerShell)
```powershell
cd C:\Users\TU_USUARIO\Herd
composer create-project laravel/laravel checo-rec-server
cd checo-rec-server
composer require laravel/sanctum
php artisan install:api
git init
git checkout -b feat/api-base
```
Luego en `.env` pon la conexión a PostgreSQL (en local, la que ya usas con Herd). Nunca subas el `.env` al repositorio.

## Tablas (se corresponden con el JSON actual de la app)
| Tabla | Campos principales |
|---|---|
| `users` | el login único de Checo (nombre, correo, contraseña) |
| `settings` | `user_id`, `data` (jsonb: nombre, moneda, tema, tipos y precios, condiciones por defecto, datos legales, firma guardada) |
| `contracts` | cliente, trabajo, total de videos, estado, monto, fecha de inicio y entrega, teléfono, C.I., datos legales (`legal_name`, `rep`, `rep_ci`, `address`), `terms` (jsonb), `doc_html`, `color`, notas |
| `payments` | `contract_id`, fecha, monto, método, nota, `receipt_no` (único por usuario) |
| `videos` | `contract_id`, título, etapa, fecha, inicio, fin, lugar, notas, `delivery` (none, preview, final) |
| `expenses` | `contract_id` (puede ser nulo = general), concepto, monto, fecha, categoría, notas |
| `reminders` | `contract_id`, fecha y hora, nivel (1 amable, 2 firme, 3 formal) |
| `signatures` | `contract_id` (único), `doc` (**columna `text`** con el JSON exacto que se firmó; NO `jsonb`, porque PostgreSQL reordena las claves y el código de integridad ya no coincidiría), nombres y C.I. de ambas partes, imágenes de las firmas, fecha y hora, `hash` SHA-256, IP |
| `sign_links` | `contract_id`, `token` (aleatorio, largo), caduca en, usado en |

Reglas que el servidor debe repetir tal cual (hoy viven en `app.js`):
- **Calendario de pagos y mora:** anticipo al inicio, saldo a la entrega; pagos aplicados en orden; días de gracia; interés simple por día sobre lo vencido. Funciones `scheduleOf` y `lateInfo`.
- **El interés solo se reclama si el contrato está firmado.**
- **Código de integridad:** SHA-256 de `JSON.stringify([doc, clientName, clientCI, checoName, checoCI, at])`. En PHP: `hash('sha256', json_encode([...], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES))`, con las claves de `doc` en el mismo orden que hoy (`title, client, intro, clauses, dateText` y, si se editó a mano, `html`). Si el orden cambia, los contratos viejos dejan de verificarse.
- **Texto del contrato editado:** limpiar el HTML en el servidor con una lista de etiquetas permitidas (igual que `cleanHtml`), nunca confiar en el navegador.
- **Un contrato firmado no se puede cambiar** (monto, condiciones ni texto).

**Plantilla del contrato:** ya está lista en `docs/laravel/app/Services/ContractTemplate.php` (misma redacción que la web, verificada contra ella). Guía en `docs/plantilla-contrato.md`.

## API (todas con login, menos las de firma por link)
```
POST   /api/login            POST /api/logout
GET    /api/state            -> todo en un JSON (mismo formato que el respaldo actual)
POST   /api/import           -> sube el respaldo .json de hoy (migración de una vez)
CRUD   /api/contracts  /api/videos  /api/expenses
POST   /api/contracts/{id}/payments        DELETE /api/payments/{id}
POST   /api/contracts/{id}/sign            (Checo firma)
POST   /api/contracts/{id}/sign-link       (crea el link para el cliente)
GET    /firmar/{token}                     (página pública: el cliente ve el contrato)
POST   /firmar/{token}                     (el cliente firma; el token se invalida)
POST   /api/contracts/{id}/reminders       (anota un aviso enviado)
```
Primera versión recomendada: `GET /api/state` + `PUT /api/state`. La app actual ya trabaja con un único objeto, así que el cambio en el front es mínimo (leer y guardar ahí en vez de `localStorage`). Se separa en endpoints por recurso en una segunda vuelta.

## Firma por link (lo más delicado)
- Token de 40 caracteres o más, aleatorio, de un solo uso, que caduca (por ejemplo a los 7 días).
- La página pública solo muestra ese contrato, sin menús ni datos de otros clientes.
- Se guardan fecha, hora e IP del cliente junto con la firma.
- Límite de intentos por IP para frenar adivinanzas.
- Honestamente: una firma dibujada con un link es evidencia, no una firma digital certificada. Que el abogado confirme que esto le sirve a Checo.

## Seguridad mínima
- HTTPS siempre; contraseña con el hash que trae Laravel; límite de intentos en el login.
- Nada de llaves ni contraseñas en el código ni en los commits; todo en variables de entorno.
- Copias automáticas de la base de datos (las trae Neon) y una descarga del respaldo JSON a mano.

## Publicación (como LabCel: Render + Neon)
1. Base de datos PostgreSQL en Neon y su URL en las variables de Render.
2. Servicio web con Docker en Render; `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false` y la URL de la base en variables.
3. Ejecutar `php artisan migrate --force` al desplegar.
4. Dominio propio cuando Checo lo quiera.

## Fases
1. **A:** login, migraciones y `GET/PUT /api/state` + `POST /api/import`. Con pruebas (Pest).
2. **B:** la app estática lee y guarda en la API; sigue funcionando sin internet con lo último descargado.
3. **C:** firma por link.
4. **D:** recordatorios automáticos y reporte mensual enviado por correo.

## Qué necesito de ti para escribir el código
Ejecuta el **Paso 0** y pásame `composer.json`, `routes/api.php` y `.env.example` (sin claves). Así trabajo sobre tus archivos reales y te devuelvo cada archivo completo con su ruta.
