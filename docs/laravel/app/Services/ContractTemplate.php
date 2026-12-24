<?php

namespace App\Services;

/**
 * Plantilla del contrato de Checo REC (versión 5, formato del boceto del abogado).
 *
 * Es la misma lógica que `buildContract()` de app.js, en PHP puro (sin depender de Laravel),
 * para que el servidor arme EXACTAMENTE el mismo texto que la app web.
 *
 * Uso:
 *   $doc = ContractTemplate::build($contract->toArray(), $settings, '2026-12-24');
 *   // $doc = ['title','client','intro','clauses'=>[['h','p'],...],'dateText']
 *   $hash = ContractTemplate::hash($doc, $clientName, $clientCi, $checoName, $checoCi, $isoDate);
 *
 * Campos que lee de $c (contrato, snake_case como en la tabla `contracts`):
 *   client, legal_name, rep, rep_ci, ci, address, title, total, amount, deadline, start_date,
 *   terms => [advance_pct, grace_days, late_rate, suspend_days, revisions]
 * Campos que lee de $s (ajustes de Checo):
 *   full_name, name, ci, address, city, cur   (cur: 'Bs' o '$us')
 * Las fechas llegan como 'YYYY-MM-DD'.
 *
 * ¡OJO!  Si cambias un texto aquí, cámbialo también en app.js (buildContract), y al revés.
 * Los contratos ya firmados guardan su propia copia del texto y NO se regeneran.
 */
class ContractTemplate
{
    private const ORD = ['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA',
        'DÉCIMA PRIMERA', 'DÉCIMA SEGUNDA', 'DÉCIMA TERCERA', 'DÉCIMA CUARTA', 'DÉCIMA QUINTA', 'DÉCIMA SEXTA',
        'DÉCIMA SÉPTIMA', 'DÉCIMA OCTAVA', 'DÉCIMA NOVENA', 'VIGÉSIMA'];

    private const MONF = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

    private const W_U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece',
        'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés',
        'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
    private const W_T = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
    private const W_H = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

    /** Arma el contrato. $when = fecha del contrato 'YYYY-MM-DD' (por defecto, hoy). */
    public static function build(array $c, array $s, ?string $when = null): array
    {
        $t = $c['terms'];
        $blank = '________';
        $amt = (float) ($c['amount'] ?? 0);
        $pct = (float) $t['advance_pct'];
        $n = max(1, (int) ($c['total'] ?? 1));
        $me = self::filled($s['full_name'] ?? '') ?: (self::filled($s['name'] ?? '') ?: $blank);
        $meCi = self::filled($s['ci'] ?? '') ?: $blank;
        $city = self::filled($s['city'] ?? '') ?: 'La Paz';
        $today = $when ?: date('Y-m-d');
        $party = self::filled($c['legal_name'] ?? '') ?: $c['client'];
        $vid = $n === 1 ? 'video' : 'videos';
        $title = self::filled($c['title'] ?? '') ? ': ' . $c['title'] : '';
        $cur = $s['cur'] ?? 'Bs';

        $cl = [];
        $no = function () use (&$cl) { return count($cl) + 1; };
        $add = function (string $h, string ...$lines) use (&$cl) {
            $cl[] = [$h, implode("\n", array_filter($lines, fn ($x) => $x !== ''))];
        };

        $sc = implode('; ', array_map(function ($i) use ($cur) {
            return $i['label'] . ': ' . self::money($i['amount'], $cur)
                . ($i['due'] ? ', a más tardar el ' . self::dmy($i['due']) : ', al momento de la entrega');
        }, self::schedule($c, $pct)));

        $meTxt = "$me, mayor de edad, hábil por derecho, con C.I. $meCi, con domicilio en " . (self::filled($s['address'] ?? '') ?: $blank) . ', quien actúa en ejercicio libre e independiente de su actividad';
        $addr = self::filled($c['address'] ?? '') ?: $blank;
        if (self::filled($c['rep'] ?? '')) {
            $clTxt = $party . (self::filled($c['ci'] ?? '') ? ', con NIT/C.I. ' . $c['ci'] : '')
                . ', representada en este acto por ' . $c['rep'] . ', mayor de edad, hábil por derecho, con C.I. ' . (self::filled($c['rep_ci'] ?? '') ?: $blank)
                . ", acreditando su personería mediante $blank, con domicilio en $addr";
        } else {
            $clTxt = "$party, mayor de edad, hábil por derecho, con C.I./NIT " . (self::filled($c['ci'] ?? '') ?: $blank) . ", con domicilio en $addr";
        }

        $add('DE LAS PARTES INTERVINIENTES', 'Intervienen en la celebración de este contrato:',
            "1. Por una parte, y en calidad de EL PRESTADOR, $meTxt.",
            "2. Por otra parte, y en calidad de EL CLIENTE, $clTxt.");
        $add('ANTECEDENTES', '2.1. EL PRESTADOR se dedica a la producción de videos y contenido audiovisual para marketing.',
            "2.2. EL CLIENTE requiere contratar la producción de $n $vid$title.");
        $add('OBJETO DEL CONTRATO', "Por el presente contrato, EL CLIENTE contrata los servicios independientes de EL PRESTADOR para que produzca $n $vid de marketing$title, sin subordinación ni dependencia laboral.");
        $add('ALCANCE DE LOS SERVICIOS', "El precio pactado cubre exclusivamente la producción (grabación, edición y entrega) de $n $vid, con las rondas de cambios de la cláusula de REVISIONES.",
            '4.1. Trabajos adicionales: cualquier requerimiento fuera de este alcance (videos o grabaciones extra, cambios de guion después de aprobado, nuevos formatos) se acordará antes y por escrito, con su alcance, plazo y precio.',
            '4.2. Gastos externos: los gastos acordados por escrito (locación, viáticos, publicidad pagada, licencias) corren por cuenta de EL CLIENTE.');
        $k = $no();
        $add('PLAZOS Y CRONOGRAMA',
            $pct > 0 ? "$k.1. Anticipo y agenda: el anticipo del " . self::num($pct) . '% debe pagarse antes de la primera grabación. Sin anticipo no se reserva fecha de grabación.' : '',
            "$k." . ($pct > 0 ? 2 : 1) . '. Entrega: ' . (self::filled($c['deadline'] ?? '') ? 'la fecha de entrega prevista es el ' . self::dmy($c['deadline']) : 'la fecha de entrega se fijará por escrito entre las partes') . '.',
            "$k." . ($pct > 0 ? 3 : 2) . '. Corrimiento de plazos: si EL CLIENTE entrega tarde el material, los accesos, las aprobaciones o el anticipo, los plazos de EL PRESTADOR se corren automáticamente por la misma cantidad de días de retraso.');
        $add('PLAZO DE VIGENCIA', 'Este contrato rige desde ' . (self::filled($c['start_date'] ?? '') ? 'el ' . self::dmy($c['start_date']) : 'su firma') . ' hasta la entrega de los videos finales y el pago total del precio. Cualquier ampliación o nueva producción se acuerda por escrito entre ambas partes.');
        $k = $no();
        $add('PRECIO Y FORMA DE PAGO',
            $amt > 0
                ? "$k.1. Monto: por la producción íntegra de los servicios de este contrato, EL CLIENTE pagará a EL PRESTADOR un precio total de " . self::money($amt, $cur) . ' (' . preg_replace('/^Son: /', '', self::amountWords($amt, $cur)) . ').'
                : "$k.1. Monto: el precio total es de $blank.",
            $amt > 0
                ? "$k.2. Modalidad y oportunidad de pago: $sc. Los pagos pueden hacerse en efectivo, transferencia o QR, y EL PRESTADOR entregará un recibo por cada pago."
                : "$k.2. Modalidad y oportunidad de pago: se pagará en las fechas que las partes acuerden por escrito. EL PRESTADOR entregará un recibo por cada pago.");
        $add('ENTREGA DE LOS VIDEOS Y PROPIEDAD DEL MATERIAL', 'Mientras exista saldo pendiente, EL PRESTADOR entregará solo vistas previas (con marca de agua o en baja calidad). Los videos finales y la autorización para usarlos se entregan al pagar el 100% del precio, y recién entonces quedan en propiedad y libre disponibilidad de EL CLIENTE. EL PRESTADOR conserva el material original hasta el pago total.');
        if ($t['late_rate'] > 0) {
            $g = (int) $t['grace_days'];
            $add('MORA E INTERESES', "Si EL CLIENTE no paga en la fecha acordada, tiene $g " . ($g === 1 ? 'día' : 'días') . ' de gracia. Pasado ese plazo, el saldo vencido genera un interés por mora del ' . self::num($t['late_rate']) . '% mensual (interés simple, calculado por día) hasta el pago efectivo.');
        }
        if ($t['suspend_days'] > 0) {
            $add('SUSPENSIÓN DEL TRABAJO', 'Si el atraso supera ' . (int) $t['suspend_days'] . ' días desde el vencimiento, EL PRESTADOR puede pausar el trabajo y no entregar material hasta que se regularice el pago. Los plazos de entrega se extienden por el mismo tiempo.');
        }
        $r = (int) $t['revisions'];
        $add('REVISIONES', "El precio incluye $r " . ($r === 1 ? 'ronda' : 'rondas') . ' de cambios por video. Las rondas adicionales se cotizan aparte.');
        $add('OBLIGACIONES DE LAS PARTES', 'Para la adecuada ejecución del servicio:',
            'EL PRESTADOR se obliga a producir los videos con calidad profesional y a entregarlos en los plazos pactados.',
            'EL CLIENTE se obliga a:',
            'a) Entregar a tiempo los textos, guiones, logos, accesos y demás información necesaria para producir los videos.',
            'b) Facilitar la locación, los permisos y las personas que deban participar en las grabaciones.',
            'c) Designar un contacto único para coordinar y aprobar los avances.',
            'd) Responder las aprobaciones y pagar los montos en la forma y plazos establecidos.',
            'e) Responder por los derechos de los logos, marcas, música e imágenes de terceros que entregue para los videos.');
        $add('NATURALEZA CIVIL Y COMERCIAL (AUSENCIA DE RELACIÓN LABORAL)', 'Las partes dejan expresa constancia de que este contrato es de naturaleza estrictamente civil y comercial (prestación de servicios independientes de producción audiovisual), por lo que no existe ni existirá relación laboral, subordinación jurídica, dependencia económica ni sujeción a horario fijo bajo la Ley General del Trabajo.',
            'En consecuencia, EL CLIENTE queda exento del pago de sueldos, aguinaldos, indemnizaciones, vacaciones y aportes a la seguridad social respecto de EL PRESTADOR.');
        $add('NO EXCLUSIVIDAD', 'EL PRESTADOR conserva plena libertad para prestar servicios a terceros, siempre que no genere un conflicto de intereses directo con EL CLIENTE ni comprometa el cumplimiento de los plazos pactados.');
        $add('CONFIDENCIALIDAD', 'Cada parte guardará reserva sobre la información comercial de la otra a la que acceda por este contrato (precios, estrategias, clientes, material sin publicar). Esta obligación rige durante el contrato y por dos (2) años después de su terminación, cualquiera sea la causa.');
        $k = $no();
        $add('CANCELACIÓN, TERMINACIÓN Y RESOLUCIÓN',
            "$k.1. Cancelación por EL CLIENTE: si EL CLIENTE cancela el contrato, lo notificará por escrito; el anticipo no se devuelve, el trabajo ya grabado o editado a esa fecha se cobra según el avance, y EL PRESTADOR puede retener el material hasta recibir ese pago.",
            "$k.2. Resolución por incumplimiento: el incumplimiento grave y reiterado de las obligaciones esenciales por cualquiera de las partes faculta a la parte cumplidora a exigir la resolución del contrato, previa intimación escrita de subsanación en un plazo de diez (10) días hábiles.");
        $add('SOLUCIÓN DE CONTROVERSIAS Y DOMICILIO', "Toda controversia derivada de la interpretación, ejecución o terminación de este contrato se resolverá primero por trato directo y conciliación entre las partes, dentro de los quince (15) días siguientes a la notificación de la controversia. Si no hay acuerdo, las partes se someten a los Juzgados Públicos en materia Civil y Comercial de la ciudad de $city, y señalan como domicilios legales los indicados en la cláusula PRIMERA.");
        $add('FIRMA ELECTRÓNICA', 'Las partes aceptan firmar este contrato de forma electrónica, con su firma dibujada en pantalla, y reconocen como prueba la fecha y hora registradas y el código de integridad del documento. Si lo desean, podrán además certificar sus firmas ante autoridad competente.');
        $add('CONFORMIDAD Y ACEPTACIÓN', 'En señal de plena conformidad con todas y cada una de las cláusulas que anteceden, las partes suscriben este contrato sin que medie presión alguna, bajo un mismo tenor y para un solo efecto.');

        $clauses = [];
        foreach ($cl as $i => $k2) {
            $clauses[] = ['h' => self::ORD[$i] . ': ' . $k2[0], 'p' => $k2[1]];
        }

        // Orden de claves = el mismo de app.js (lo usa el hash). No lo cambies.
        return [
            'title' => 'CONTRATO PRIVADO DE PRESTACIÓN DE SERVICIOS DE PRODUCCIÓN AUDIOVISUAL',
            'client' => $party,
            'intro' => "Conste por el presente documento privado de PRESTACIÓN DE SERVICIOS DE PRODUCCIÓN AUDIOVISUAL DE NATURALEZA CIVIL Y COMERCIAL, celebrado en $city, a " . self::longDate($today) . ', que conforme a los Arts. 450, 519, 732 y siguientes del Código Civil Boliviano y disposiciones conexas del Código de Comercio tiene fuerza de ley entre las partes, suscrito al tenor de las siguientes cláusulas:',
            'clauses' => $clauses,
            'dateText' => "$city, " . self::longDate($today),
        ];
    }

    /**
     * Código de integridad (SHA-256) del contrato firmado. Mismo cálculo que la app web:
     * sha256( JSON([doc, nombreCliente, ciCliente, nombreChe, ciChe, fechaIso]) ).
     * $doc debe traer las claves en este orden: title, client, intro, clauses, dateText, [html].
     */
    public static function hash(array $doc, string $clientName, string $clientCi, string $checoName, string $checoCi, string $isoAt): string
    {
        $json = json_encode([$doc, $clientName, $clientCi, $checoName, $checoCi, $isoAt],
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR);

        return hash('sha256', $json);
    }

    /* ---------- cobros (copia de scheduleOf, solo lo que el texto necesita) ---------- */

    private static function schedule(array $c, float $pct): array
    {
        $amt = (float) ($c['amount'] ?? 0);
        if ($amt <= 0) {
            return [];
        }
        if ($pct >= 100) {
            return [['label' => 'Pago único', 'amount' => $amt, 'due' => $c['start_date'] ?? '']];
        }
        if ($pct <= 0) {
            return [['label' => 'Pago contra entrega', 'amount' => $amt, 'due' => $c['deadline'] ?? '']];
        }
        $adv = self::jsRound($amt * $pct) / 100;

        return [
            ['label' => 'Anticipo (' . self::num($pct) . '%)', 'amount' => $adv, 'due' => $c['start_date'] ?? ''],
            ['label' => 'Saldo contra entrega', 'amount' => self::r2($amt - $adv), 'due' => $c['deadline'] ?? ''],
        ];
    }

    /* ---------- utilidades (copias de app.js) ---------- */

    private static function filled($v): string
    {
        return $v === null ? '' : (string) $v;
    }

    private static function jsRound(float $x): float
    {
        return floor($x + 0.5);   // Math.round de JavaScript
    }

    private static function r2(float $n): float
    {
        return self::jsRound($n * 100) / 100;
    }

    /** 1500 → "1.500", 1234.5 → "1.234,50" (igual que num() de app.js). */
    public static function num($n): string
    {
        $n = self::r2((float) $n);
        $neg = $n < 0;
        $n = abs($n);
        [$i, $d] = explode('.', number_format($n, 2, '.', ''));
        $i = preg_replace('/\B(?=(\d{3})+(?!\d))/', '.', $i);

        return ($neg ? '-' : '') . $i . ($d === '00' ? '' : ',' . $d);
    }

    private static function money($n, string $cur): string
    {
        return $cur . ' ' . self::num($n);
    }

    private static function dmy(string $s): string
    {
        if ($s === '') {
            return '—';
        }
        [$y, $m, $d] = explode('-', $s);

        return "$d/$m/$y";
    }

    private static function longDate(string $s): string
    {
        [$y, $m, $d] = array_map('intval', explode('-', $s));

        return "$d de " . self::MONF[$m - 1] . " de $y";
    }

    private static function w999(int $n): string
    {
        if ($n === 100) {
            return 'cien';
        }
        $h = intdiv($n, 100);
        $r = $n % 100;
        $t = self::W_H[$h];
        if ($r) {
            if ($t !== '') {
                $t .= ' ';
            }
            if ($r < 30) {
                $t .= self::W_U[$r];
            } else {
                $t .= self::W_T[intdiv($r, 10)];
                if ($r % 10) {
                    $t .= ' y ' . self::W_U[$r % 10];
                }
            }
        }

        return $t;
    }

    private static function apo(string $t): string
    {
        return preg_replace(['/veintiuno$/u', '/uno$/u'], ['veintiún', 'un'], $t);
    }

    private static function words(int $n): string
    {
        if ($n === 0) {
            return 'cero';
        }
        $m = intdiv($n, 1000000);
        $k = intdiv($n % 1000000, 1000);
        $r = $n % 1000;
        $p = [];
        if ($m) {
            $p[] = $m === 1 ? 'un millón' : self::apo(self::w999($m)) . ' millones';
        }
        if ($k) {
            $p[] = $k === 1 ? 'mil' : self::apo(self::w999($k)) . ' mil';
        }
        if ($r) {
            $p[] = self::w999($r);
        }

        return implode(' ', $p);
    }

    /** 1500 → "Son: Mil quinientos 00/100 bolivianos" */
    private static function amountWords(float $n, string $cur): string
    {
        $n = self::r2($n);
        $e = (int) floor($n);
        $c = (int) self::jsRound(($n - $e) * 100);
        $w = self::words($e);

        return 'Son: ' . mb_strtoupper(mb_substr($w, 0, 1)) . mb_substr($w, 1) . ' ' . str_pad((string) $c, 2, '0', STR_PAD_LEFT) . '/100 '
            . ($cur === '$us' ? 'dólares estadounidenses' : 'bolivianos');
    }
}
