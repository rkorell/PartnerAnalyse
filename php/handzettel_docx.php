<?php
/*
  DATEI: php/handzettel_docx.php
  Zweck: Nimmt das Handzettel-JSON der Analysemaske an, uebergibt es dem
         Python-Generator und streamt die fertige DOCX als Download zurueck.
         Kein Datenbankzugriff: Zahlen, Listen und Grafiken kommen aus der
         Anwendung, die sie beim Analysieren schon geladen hat.
  (c) - Dr. Ralf Korell, 2025/26

  # Created: 2026-10-20 18:35 - Endpunkt Handzettel (Durchreiche an handzettel_docx.py, Streaming ohne Zwischendatei)
  # Modified: 2026-12-09 10:51 - Security: Login-Pflicht (protect.php), startete ohne Anmeldung Python-Prozesse
*/

require_once __DIR__ . '/protect.php';

const GENERATOR = __DIR__ . '/handzettel_docx.py';
const PYTHON    = '/usr/bin/python3';
const DATEINAME = 'CPQI_Handzettel.docx';

function fehler($code, $text) {
    http_response_code($code);
    header('Content-Type: application/json');
    echo json_encode(["error" => $text]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fehler(405, "Nur POST.");
}

$payload = file_get_contents('php://input');
if ($payload === false || $payload === '') {
    fehler(400, "Keine Daten empfangen.");
}

$daten = json_decode($payload, true);
if (!is_array($daten) || empty($daten['partner']) || !is_array($daten['partner'])) {
    fehler(400, "Ungueltiges Datenpaket (kein Partner enthalten).");
}

if (!is_file(GENERATOR)) {
    fehler(500, "Generator nicht gefunden.");
}

// Je Partner ein Blatt mit Bild — bei vielen Partnern reichen 30 Sekunden nicht.
set_time_limit(120);

$deskriptoren = [
    0 => ['pipe', 'r'],
    1 => ['pipe', 'w'],
    2 => ['pipe', 'w'],
];

$prozess = proc_open(
    [PYTHON, GENERATOR],
    $deskriptoren,
    $pipes,
    __DIR__,
    ['HOME' => '/tmp', 'LANG' => 'C.UTF-8', 'PYTHONIOENCODING' => 'utf-8']
);

if (!is_resource($prozess)) {
    fehler(500, "Generator konnte nicht gestartet werden.");
}

fwrite($pipes[0], $payload);
fclose($pipes[0]);

$docx   = stream_get_contents($pipes[1]);
$stderr = stream_get_contents($pipes[2]);
fclose($pipes[1]);
fclose($pipes[2]);

$status = proc_close($prozess);

if ($status !== 0 || $docx === false || $docx === '') {
    error_log("handzettel_docx.php: Generator-Status $status, stderr: " . trim($stderr));
    fehler(500, "Das Dokument konnte nicht erzeugt werden.");
}

if ($stderr !== '') {
    error_log("handzettel_docx.php: Generator-Hinweis: " . trim($stderr));
}

header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
header('Content-Disposition: attachment; filename="' . DATEINAME . '"');
header('Content-Length: ' . strlen($docx));
header('Cache-Control: no-store');
echo $docx;
