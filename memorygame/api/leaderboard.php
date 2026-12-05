<?php
/**
 * Shared leaderboard for the memory game.
 *
 * GET  leaderboard.php             -> { "entries": [ { id, playerName, completionTimeMs, createdAt }, ... ] }
 * GET  leaderboard.php?health=1    -> { "ok": true, "writable": true }
 * POST leaderboard.php  { "playerName": "ნინო", "completionTimeMs": 34250 }
 *                                  -> 201 { "entry": { id, playerName, completionTimeMs, createdAt } }
 *
 * Entries are stored in data/leaderboard.json (blocked from direct web access by data/.htaccess).
 * Writes are serialized with an exclusive lock and replaced atomically via a temp file + rename.
 */
declare(strict_types=1);
const DATA_DIR = __DIR__ . '/data';
const DATA_FILE = DATA_DIR . '/leaderboard.json';
const LOCK_FILE = DATA_DIR . '/leaderboard.lock';
const NAME_MAX = 24;
const TIME_MIN_MS = 1000;
const TIME_MAX_MS = 60000;
const MAX_ENTRIES = 10000;
const MAX_BODY_BYTES = 2048;
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');
function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}
function ensureDataDir(): void
{
    if (!is_dir(DATA_DIR) && !mkdir(DATA_DIR, 0755, true) && !is_dir(DATA_DIR)) {
        respond(500, ['error' => 'storage_unavailable']);
    }
    $htaccess = DATA_DIR . '/.htaccess';
    if (!is_file($htaccess)) {
        @file_put_contents($htaccess, "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n    Deny from all\n</IfModule>\n");
    }
}
/** @return resource */
function lockStore(int $mode)
{
    ensureDataDir();
    $lock = fopen(LOCK_FILE, 'c');
    if ($lock === false || !flock($lock, $mode)) {
        respond(500, ['error' => 'storage_unavailable']);
    }
    return $lock;
}
function unlockStore($lock): void
{
    flock($lock, LOCK_UN);
    fclose($lock);
}
function isValidEntry($entry): bool
{
    return is_array($entry)
        && isset($entry['id'], $entry['playerName'], $entry['completionTimeMs'], $entry['createdAt'])
        && is_string($entry['id'])
        && is_string($entry['playerName'])
        && is_int($entry['completionTimeMs'])
        && is_int($entry['createdAt']);
}
function readEntries(): array
{
    if (!is_file(DATA_FILE)) {
        return [];
    }
    $raw = file_get_contents(DATA_FILE);
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        return [];
    }
    return array_values(array_filter($data, 'isValidEntry'));
}
function writeEntries(array $entries): void
{
    $json = json_encode(array_values($entries), JSON_UNESCAPED_UNICODE);
    $tmp = DATA_FILE . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if ($json === false || file_put_contents($tmp, $json) === false || !rename($tmp, DATA_FILE)) {
        @unlink($tmp);
        respond(500, ['error' => 'storage_unavailable']);
    }
}
function cleanName($value): ?string
{
    if (!is_string($value)) {
        return null;
    }
    $name = preg_replace('/[\p{Cc}\p{Cf}]+/u', '', $value);
    if ($name === null) {
        return null;
    }
    $name = trim(preg_replace('/\s+/u', ' ', $name) ?? '');
    $length = mb_strlen($name, 'UTF-8');
    return ($length >= 1 && $length <= NAME_MAX) ? $name : null;
}
function compareEntries(array $a, array $b): int
{
    return [$a['completionTimeMs'], $a['createdAt'], $a['id']] <=> [$b['completionTimeMs'], $b['createdAt'], $b['id']];
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    if (isset($_GET['health'])) {
        ensureDataDir();
        respond(200, ['ok' => true, 'writable' => is_writable(DATA_DIR)]);
    }
    $lock = lockStore(LOCK_SH);
    $entries = readEntries();
    unlockStore($lock);
    usort($entries, 'compareEntries');
    respond(200, ['entries' => $entries]);
}
if ($method === 'POST') {
    $body = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if ($body === false || strlen($body) > MAX_BODY_BYTES) {
        respond(413, ['error' => 'payload_too_large']);
    }
    $input = json_decode($body, true);
    if (!is_array($input)) {
        respond(400, ['error' => 'invalid_json']);
    }
    $name = cleanName($input['playerName'] ?? null);
    if ($name === null) {
        respond(422, ['error' => 'invalid_player_name']);
    }
    $time = $input['completionTimeMs'] ?? null;
    if (!is_int($time) && !(is_float($time) && floor($time) === $time)) {
        respond(422, ['error' => 'invalid_completion_time']);
    }
    $time = (int) $time;
    if ($time < TIME_MIN_MS || $time > TIME_MAX_MS) {
        respond(422, ['error' => 'invalid_completion_time']);
    }
    $entry = [
        'id' => bin2hex(random_bytes(16)),
        'playerName' => $name,
        'completionTimeMs' => $time,
        'createdAt' => (int) round(microtime(true) * 1000),
    ];
    $lock = lockStore(LOCK_EX);
    $entries = readEntries();
    $entries[] = $entry;
    if (count($entries) > MAX_ENTRIES) {
        usort($entries, 'compareEntries');
        $entries = array_slice($entries, 0, MAX_ENTRIES);
    }
    writeEntries($entries);
    unlockStore($lock);
    respond(201, ['entry' => $entry]);
}
header('Allow: GET, POST');
respond(405, ['error' => 'method_not_allowed']);
