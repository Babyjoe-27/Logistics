<?php

declare(strict_types=1);

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['SERVER_PORT'] ?? null) === '443')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
]);

session_start();

const STORAGE_DIR = __DIR__ . '/../storage';
const UPLOADS_DIR = __DIR__ . '/../uploads';
const SHIPMENTS_FILE = STORAGE_DIR . '/shipments.json';
const QUOTES_FILE = STORAGE_DIR . '/quotes.json';
const MESSAGES_FILE = STORAGE_DIR . '/messages.json';

$configFile = __DIR__ . '/config.php';
if (!file_exists($configFile)) {
    $configFile = __DIR__ . '/config.example.php';
}

$appConfig = require $configFile;
const ADMIN_USERNAME_FALLBACK = 'admin';
const ADMIN_PASSWORD_FALLBACK = 'ChangeThisPassword123!';

function ensure_storage(): void
{
    if (!is_dir(STORAGE_DIR)) {
        mkdir(STORAGE_DIR, 0775, true);
    }

    if (!is_dir(UPLOADS_DIR)) {
        mkdir(UPLOADS_DIR, 0775, true);
    }

    $defaults = [
        SHIPMENTS_FILE => [
            [
                'trackingNumber' => 'NYC230145',
                'status' => 'In Transit',
                'badgeClass' => 'status-in-transit',
                'service' => 'Road Freight',
                'origin' => 'New York, NY',
                'destination' => 'Philadelphia, PA',
                'eta' => 'Apr 25, 2026 - 3:30 PM',
                'lastUpdate' => 'Departed Newark cross-dock and is moving toward final-mile handoff.',
                'lastLocation' => 'Newark, NJ',
                'pieces' => '4 pallets',
                'weight' => '1,240 lbs',
                'reference' => 'PO-48392',
                'timeline' => [
                    ['label' => 'Booking Confirmed', 'date' => 'Apr 22, 2026 - 08:10 AM', 'complete' => true],
                    ['label' => 'Picked Up', 'date' => 'Apr 22, 2026 - 02:45 PM', 'complete' => true],
                    ['label' => 'In Transit', 'date' => 'Apr 23, 2026 - 11:20 AM', 'complete' => true],
                    ['label' => 'Out for Delivery', 'date' => 'Scheduled next', 'complete' => false],
                    ['label' => 'Delivered', 'date' => 'Pending', 'complete' => false],
                ],
            ],
            [
                'trackingNumber' => 'ATL908221',
                'status' => 'Out for Delivery',
                'badgeClass' => 'status-out-delivery',
                'service' => 'Express Logistics',
                'origin' => 'Atlanta, GA',
                'destination' => 'New York, NY',
                'eta' => 'Apr 23, 2026 - 6:00 PM',
                'lastUpdate' => 'Driver assigned and final delivery stop sequence is underway.',
                'lastLocation' => 'Queens, NY',
                'pieces' => '12 cartons',
                'weight' => '310 lbs',
                'reference' => 'SO-19027',
                'timeline' => [
                    ['label' => 'Booking Confirmed', 'date' => 'Apr 21, 2026 - 09:35 AM', 'complete' => true],
                    ['label' => 'Picked Up', 'date' => 'Apr 21, 2026 - 12:05 PM', 'complete' => true],
                    ['label' => 'Arrived At Hub', 'date' => 'Apr 22, 2026 - 10:40 PM', 'complete' => true],
                    ['label' => 'Out for Delivery', 'date' => 'Apr 23, 2026 - 08:15 AM', 'complete' => true],
                    ['label' => 'Delivered', 'date' => 'Pending recipient signature', 'complete' => false],
                ],
            ],
            [
                'trackingNumber' => 'SEA550784',
                'status' => 'Delivered',
                'badgeClass' => 'status-delivered',
                'service' => 'Ocean Freight',
                'origin' => 'Seattle, WA',
                'destination' => 'Brooklyn, NY',
                'eta' => 'Delivered Apr 22, 2026 - 1:12 PM',
                'lastUpdate' => 'Shipment delivered and signed by receiving dock supervisor.',
                'lastLocation' => 'Brooklyn, NY',
                'pieces' => '1 container',
                'weight' => '18,600 lbs',
                'reference' => 'CNTR-550784',
                'timeline' => [
                    ['label' => 'Booking Confirmed', 'date' => 'Apr 09, 2026 - 07:25 AM', 'complete' => true],
                    ['label' => 'Port Released', 'date' => 'Apr 15, 2026 - 04:10 PM', 'complete' => true],
                    ['label' => 'Rail Transfer Complete', 'date' => 'Apr 19, 2026 - 03:30 PM', 'complete' => true],
                    ['label' => 'Out for Delivery', 'date' => 'Apr 22, 2026 - 07:40 AM', 'complete' => true],
                    ['label' => 'Delivered', 'date' => 'Apr 22, 2026 - 01:12 PM', 'complete' => true],
                ],
            ],
        ],
        QUOTES_FILE => [],
        MESSAGES_FILE => [],
    ];

    foreach ($defaults as $file => $data) {
        if (!file_exists($file)) {
            file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        }
    }
}

function json_input(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function read_json_file(string $file): array
{
    ensure_storage();
    $raw = file_get_contents($file);
    $decoded = json_decode($raw ?: '[]', true);

    return is_array($decoded) ? $decoded : [];
}

function write_json_file(string $file, array $data): void
{
    ensure_storage();
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
}

function badge_class_for_status(string $status): string
{
    return match (strtolower(trim($status))) {
        'delivered' => 'status-delivered',
        'out for delivery' => 'status-out-delivery',
        default => 'status-in-transit',
    };
}

function respond(int $statusCode, bool $success, $data = null, ?string $message = null): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message,
    ]);
    exit;
}

function require_auth(): void
{
    if (empty($_SESSION['authenticated'])) {
        respond(401, false, null, 'Authentication required.');
    }
}

function validate_required(array $payload, array $fields): void
{
    foreach ($fields as $field) {
        if (!isset($payload[$field]) || trim((string) $payload[$field]) === '') {
            respond(422, false, null, sprintf('Field "%s" is required.', $field));
        }
    }
}

ensure_storage();

function app_config(string $key, ?string $fallback = null): string
{
    global $appConfig;

    $value = $appConfig[$key] ?? $fallback ?? '';
    return is_string($value) ? $value : ($fallback ?? '');
}
