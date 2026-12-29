# Plantilla del contrato (v5) y traspaso a Laravel

Contrato de Checo con el **formato del boceto del abogado** (partes, antecedentes, objeto, alcance, plazos, honorarios, obligaciones, naturaleza civil, confidencialidad, terminación, controversias y conformidad) más las cláusulas de cobro que ya tenía la app (anticipo, entrega protegida, mora, suspensión, revisiones, cancelación).

El boceto del abogado es de **asesoría financiera** para otra empresa. Se usó solo como modelo de estructura y estilo. No se copió ningún nombre, C.I. ni dato suyo, ni la cláusula 7.3 (no emisión de factura). Qué debe revisar el abogado está en `docs/revision-abogado.md`.

## Archivos
| Archivo | Para qué |
|---|---|
| `app.js` → `buildContract()` | La plantilla en la app web |
| `docs/laravel/app/Services/ContractTemplate.php` | La **misma plantilla en PHP**, sin depender de Laravel. Verificada contra la web con 22 variantes (precio, anticipo, mora, representante, moneda, ciudad…): texto idéntico y mismo SHA-256 |
| `docs/laravel/tests/Unit/ContractTemplateTest.php` | Pruebas Pest de la plantilla |

Si cambias un texto, **cámbialo en los dos lados** (app.js y el PHP). Los contratos ya firmados guardan su propia copia y no se regeneran.

## Cómo ponerlo en tu proyecto Laravel (PowerShell)
Después de hacer el **Paso 0** de `docs/servidor-laravel.md`:
```powershell
cd C:\Users\TU_USUARIO\Herd\checo-rec-server
git checkout -b feat/plantilla-contrato
New-Item -ItemType Directory -Force app\Services | Out-Null
Copy-Item RUTA_DEL_REPO\docs\laravel\app\Services\ContractTemplate.php app\Services\
Copy-Item RUTA_DEL_REPO\docs\laravel\tests\Unit\ContractTemplateTest.php tests\Unit\
php artisan test --filter=ContractTemplate
git add . ; git commit -m "feat(contratos): plantilla del contrato con el formato del abogado"
```
(Si tu proyecto no usa Pest, instala con `composer require pestphp/pest --dev` o dime y la paso a PHPUnit.)

## Uso en el servidor
```php
use App\Services\ContractTemplate;

$settings = $user->settings->data;            // full_name, name, ci, address, city, cur
$doc = ContractTemplate::build($contract->toArray() + ['terms' => $contract->terms], $settings);
// $doc = title, client, intro, clauses[ {h, p} ], dateText
```
- En `p`, cada renglón es un párrafo: sepáralos con `\n` al mostrarlos (`<p>` por renglón).
- Si el contrato tiene `doc_html` (Checo lo editó a mano), ese texto manda; se limpia con una lista de etiquetas permitidas.
- **Datos de Checo automáticos (v5.2):** en el texto editado, su nombre, C.I., domicilio y ciudad van como `<span data-me="name|ci|address|city">…</span>`. El servidor debe permitir ese `span` con ese único atributo y, al mostrar o firmar, reemplazarlo por el texto actual de los ajustes (en la firma, como texto plano, sin el `span`). Así, si Checo cambia sus datos en Ajustes, los contratos sin firmar se actualizan solos y los firmados no cambian.

### Al firmar
1. Armar el `doc` (o usar el `doc_html` limpio) **en el servidor**, nunca confiar en el que manda el navegador.
2. Guardar en `signatures.doc` el **JSON exacto como texto** (columna `text`, no `jsonb`: PostgreSQL reordena las claves y el código de integridad dejaría de coincidir).
3. `ContractTemplate::hash($doc, $clienteNombre, $clienteCi, $checoNombre, $checoCi, $fechaIso)` da el SHA-256. El orden de claves del `doc` es `title, client, intro, clauses, dateText` (y `html` al final si hay texto editado).
4. Un contrato firmado ya no se modifica.

## Mapa de campos (web → base de datos)
| Web (app.js) | Columna / ajuste | Dónde sale en el contrato |
|---|---|---|
| `c.client` / `c.legalName` | `client` / `legal_name` | Parte EL CLIENTE (el nombre legal manda) |
| `c.rep`, `c.repCI` | `rep`, `rep_ci` | Representante; si existe se pide la personería |
| `c.ci`, `c.address` | `ci`, `address` | C.I./NIT y domicilio del cliente |
| `c.title`, `c.total` | `title`, `total` | Antecedentes, objeto, alcance |
| `c.amount` | `amount` | Precio en número y en letras |
| `c.startDate`, `c.deadline` | `start_date`, `deadline` | Vencimiento del anticipo, vigencia, entrega |
| `c.terms.advancePct` | `terms.advance_pct` | Anticipo (0 = sin anticipo, 100 = pago único) |
| `c.terms.graceDays`, `lateRate` | `grace_days`, `late_rate` | Mora (si `late_rate` es 0, la cláusula no aparece) |
| `c.terms.suspendDays` | `suspend_days` | Suspensión (si es 0, no aparece) |
| `c.terms.revisions` | `revisions` | Rondas de cambios |
| `settings.fullName / name`, `ci`, `address` | `full_name`, `ci`, `address` | Parte EL PRESTADOR (Checo) |
| `settings.city`, `settings.cur` | `city`, `cur` | Ciudad, fecha, juzgados y moneda (`Bs` o `$us`) |

## Cláusulas (en orden)
«Abogado» = viene del boceto (adaptada a videos). «Propia» = la agregamos nosotros y el abogado debe revisarla.

| # | Cláusula | Origen | Aparece |
|---|---|---|---|
| 1 | De las partes intervinientes | Abogado | Siempre |
| 2 | Antecedentes | Abogado | Siempre |
| 3 | Objeto del contrato | Abogado | Siempre |
| 4 | Alcance de los servicios (4.1 trabajos adicionales, 4.2 gastos externos) | Abogado + propia (4.2) | Siempre |
| 5 | Plazos y cronograma (anticipo y agenda, entrega, corrimiento de plazos) | Abogado (corrimiento) + propia (anticipo) | Siempre; sin anticipo se omite ese punto |
| 6 | Plazo de vigencia | Abogado | Siempre |
| 7 | Precio y forma de pago (monto, modalidad y oportunidad) | Abogado | Siempre |
| 8 | Entrega de los videos y propiedad del material | Propia + abogado (propiedad) | Siempre |
| 9 | Mora e intereses | Propia | Si `late_rate` > 0 |
| 10 | Suspensión del trabajo | Propia | Si `suspend_days` > 0 |
| 11 | Revisiones | Propia | Siempre |
| 12 | Obligaciones de las partes | Abogado (ampliada a Checo) | Siempre |
| 13 | Naturaleza civil y comercial (sin relación laboral) | Abogado | Siempre |
| 14 | No exclusividad | Abogado | Siempre |
| 15 | Confidencialidad (2 años, para ambas partes) | Abogado (hecha mutua) | Siempre |
| 16 | Cancelación, terminación y resolución | Propia (cancelación) + abogado (resolución, 10 días hábiles) | Siempre |
| 17 | Solución de controversias y domicilio | Abogado | Siempre |
| 18 | Firma electrónica | Propia | Siempre |
| 19 | Conformidad y aceptación | Abogado | Siempre |

Los ordinales (PRIMERA, SEGUNDA…) se asignan por posición: si falta una cláusula condicional, los siguientes se corren y no quedan saltos.

## Reglas que el servidor debe repetir (sin cambios desde v3)
- Calendario de pagos: anticipo al inicio, saldo a la entrega; pagos aplicados en orden; interés simple por día después de los días de gracia: `pendiente × tasa/100 × díasDeMora/30`.
- El interés solo se reclama si el contrato está firmado.
- Un contrato firmado no se puede cambiar (monto, condiciones ni texto).
- Mensajes de cobro sin firma nunca mencionan «interés».

## Qué falta para escribir el resto del código Laravel
Ejecuta el **Paso 0** de `docs/servidor-laravel.md` y pásame `composer.json`, `routes/api.php` y `.env.example` (sin claves). Con eso armo migraciones, modelos, `GET/PUT /api/state`, importación y la firma por link sobre tus archivos reales.

## Qué se probó y qué no
- Probado: texto y código SHA-256 idénticos entre la web y `ContractTemplate.php` (22 variantes, 3 hashes); las 6 pruebas del archivo Pest, con un simulador mínimo de `expect()`.
- **No probado:** dentro de un proyecto Laravel real (no se pudo instalar Laravel donde se armó esto) ni con Pest instalado.
