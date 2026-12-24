<?php

use App\Services\ContractTemplate;

// Pruebas (Pest) de la plantilla del contrato. Copia este archivo a tests/Unit/ de tu proyecto Laravel.

function contratoBase(array $over = []): array
{
    return array_replace_recursive([
        'client' => 'Dental Sonrisa', 'legal_name' => '', 'rep' => '', 'rep_ci' => '', 'ci' => '', 'address' => '',
        'title' => 'Testimonios de pacientes', 'total' => 5, 'amount' => 1500, 'deadline' => '2027-01-23', 'start_date' => '2026-12-15',
        'terms' => ['advance_pct' => 50, 'grace_days' => 5, 'late_rate' => 2, 'suspend_days' => 15, 'revisions' => 2],
    ], $over);
}

function ajustesBase(array $over = []): array
{
    return array_merge(['full_name' => 'Checo', 'name' => 'Checo', 'ci' => '', 'address' => '', 'city' => 'La Paz', 'cur' => 'Bs'], $over);
}

it('abre con las partes y cierra con la conformidad', function () {
    $d = ContractTemplate::build(contratoBase(), ajustesBase(), '2026-12-24');
    expect($d['clauses'][0]['h'])->toBe('PRIMERA: DE LAS PARTES INTERVINIENTES')
        ->and(end($d['clauses'])['h'])->toEndWith('CONFORMIDAD Y ACEPTACIÓN')
        ->and($d['dateText'])->toBe('La Paz, 24 de diciembre de 2026');
});

it('escribe el precio en número y en letras', function () {
    $d = ContractTemplate::build(contratoBase(), ajustesBase(), '2026-12-24');
    $texto = implode("\n", array_column($d['clauses'], 'p'));
    expect($texto)->toContain('Bs 1.500 (Mil quinientos 00/100 bolivianos)')
        ->and($texto)->toContain('Anticipo (50%): Bs 750, a más tardar el 15/12/2026');
});

it('no incluye mora ni suspensión si están en cero, y los ordinales siguen seguidos', function () {
    $d = ContractTemplate::build(contratoBase(['terms' => ['late_rate' => 0, 'suspend_days' => 0]]), ajustesBase(), '2026-12-24');
    $heads = implode('|', array_column($d['clauses'], 'h'));
    expect($heads)->not->toContain('MORA E INTERESES')->not->toContain('SUSPENSIÓN DEL TRABAJO');
    foreach ($d['clauses'] as $i => $k) {
        expect(explode(':', $k['h'])[0])->toBe(['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA', 'DÉCIMA PRIMERA', 'DÉCIMA SEGUNDA', 'DÉCIMA TERCERA', 'DÉCIMA CUARTA', 'DÉCIMA QUINTA', 'DÉCIMA SEXTA', 'DÉCIMA SÉPTIMA', 'DÉCIMA OCTAVA', 'DÉCIMA NOVENA', 'VIGÉSIMA'][$i]);
    }
});

it('con representante, pide la personería y no repite C.I. en blanco', function () {
    $d = ContractTemplate::build(contratoBase(['rep' => 'Juan Pérez', 'rep_ci' => '9998887', 'legal_name' => 'Tienda Andina S.R.L.', 'address' => 'Av. 6 de Marzo 123, El Alto']), ajustesBase(), '2026-12-24');
    expect($d['clauses'][0]['p'])->toContain('Tienda Andina S.R.L., representada en este acto por Juan Pérez')
        ->toContain('con C.I. 9998887, acreditando su personería mediante ________')
        ->toContain('con domicilio en Av. 6 de Marzo 123, El Alto');
});

it('no copia nada de la cláusula de no facturar del boceto', function () {
    $d = ContractTemplate::build(contratoBase(), ajustesBase(), '2026-12-24');
    expect(mb_strtolower(implode("\n", array_column($d['clauses'], 'p'))))->not->toContain('factura');
});

it('el código de integridad es estable para el mismo contenido', function () {
    $d = ContractTemplate::build(contratoBase(), ajustesBase(), '2026-12-24');
    $a = ContractTemplate::hash($d, 'Cliente', '123', 'Checo', '456', '2026-12-24T10:00:00.000Z');
    expect($a)->toMatch('/^[0-9a-f]{64}$/')
        ->and(ContractTemplate::hash($d, 'Cliente', '123', 'Checo', '456', '2026-12-24T10:00:00.000Z'))->toBe($a)
        ->and(ContractTemplate::hash($d, 'Otro', '123', 'Checo', '456', '2026-12-24T10:00:00.000Z'))->not->toBe($a);
});
