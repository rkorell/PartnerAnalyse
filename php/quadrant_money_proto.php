<?php
/*
  DATEI: php/quadrant_money_proto.php
  Zweck: Prototyp-Endpoint für CPQI × Umsatz/Wachstum-Quadrant.
         Joint calculate_partner_bilanz() mit partner_metrics (AP 47b).
  (c) - Dr. Ralf Korell, 2025/26

  # Modified: 2026-05-11 - Initial: Survey 3 hardcoded, Min 5 Bewerter, gibt CPQI + Umsatz + Wachstum pro Partner
*/

header('Content-Type: application/json');
require_once __DIR__ . '/common.php';
require_once __DIR__ . '/protect.php';

if (!file_exists(DB_CONFIG_PATH)) {
    http_response_code(500);
    echo json_encode(["error" => "Konfiguration nicht gefunden."]);
    exit;
}
require_once DB_CONFIG_PATH;

try {
    $SURVEY_ID    = 3;
    $MIN_ANSWERS  = 5;

    $depts = $pdo->query("SELECT id FROM departments ORDER BY id")->fetchAll(PDO::FETCH_COLUMN);
    $survey_arr = '{' . $SURVEY_ID . '}';
    $dept_arr   = '{' . implode(',', array_map('intval', $depts)) . '}';

    // calculate_partner_bilanz liefert Score und Assessor-Counts pro Partner.
    // Joinen mit partner_metrics (aktuell gültige Zeilen, valid_to IS NULL) und
    // mit partners (für name/short_name/logo_file).
    $sql = "
        SELECT b.partner_id,
               b.partner_name,
               p.short_name,
               p.logo_file,
               b.score::numeric                                          AS cpqi_score,
               (b.num_assessors_mgr + b.num_assessors_team)::int          AS n_assessors,
               MAX(CASE WHEN m.key = 'revenue_qtd'
                        THEN (pm.value->>'v')::numeric END)              AS revenue_usd,
               MAX(CASE WHEN m.key = 'revenue_qtd_growth_yoy'
                        THEN (pm.value->>'v')::numeric END)              AS growth_pct,
               MIN(pm.fiscal_year)                                       AS fiscal_year
        FROM calculate_partner_bilanz(?::int[], ?::int[], ?, ?, ?::int[]) b
        JOIN partners p ON p.id = b.partner_id
        LEFT JOIN partner_metrics pm
               ON pm.partner_id = b.partner_id AND pm.valid_to IS NULL
        LEFT JOIN metric_definitions m
               ON m.id = pm.metric_id
        WHERE (b.num_assessors_mgr + b.num_assessors_team) >= ?
        GROUP BY b.partner_id, b.partner_name, p.short_name, p.logo_file,
                 b.score, b.num_assessors_mgr, b.num_assessors_team
        ORDER BY b.partner_name";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$survey_arr, $dept_arr, 'alle', 1, '{}', $MIN_ANSWERS]);

    $out = [];
    foreach ($stmt as $row) {
        $short = $row['short_name'];
        $label = ($short !== null && $short !== '') ? $short : $row['partner_name'];
        $out[] = [
            'id'          => (int)$row['partner_id'],
            'name'        => $row['partner_name'],
            'label'       => $label,
            'logo_file'   => $row['logo_file'],
            'cpqi'        => $row['cpqi_score'] !== null ? (float)$row['cpqi_score'] : null,
            'umsatz_m'    => $row['revenue_usd'] !== null ? (float)$row['revenue_usd'] / 1000000 : null,
            'wachstum'    => $row['growth_pct'] !== null ? (float)$row['growth_pct'] : null,
            'n'           => (int)$row['n_assessors'],
            'fiscal_year' => $row['fiscal_year'],
        ];
    }

    echo json_encode([
        'survey_id'   => $SURVEY_ID,
        'min_answers' => $MIN_ANSWERS,
        'partners'    => $out,
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    error_log('quadrant_money_proto error: ' . $e->getMessage());
    echo json_encode(['error' => 'Interner Fehler.']);
}
