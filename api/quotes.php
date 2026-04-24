<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$quotes = read_json_file(QUOTES_FILE);

if ($method === 'GET') {
    require_auth();
    respond(200, true, $quotes);
}

if ($method === 'POST') {
    $payload = json_input();
    validate_required($payload, ['name', 'email', 'phone', 'freightType', 'origin', 'destination', 'weight', 'details']);

    $record = [
        'id' => 'Q-' . strtoupper(substr(uniqid('', true), -8)),
        'createdAt' => date('M j, Y - g:i A'),
        'name' => trim((string) $payload['name']),
        'email' => trim((string) $payload['email']),
        'phone' => trim((string) $payload['phone']),
        'freightType' => trim((string) $payload['freightType']),
        'origin' => trim((string) $payload['origin']),
        'destination' => trim((string) $payload['destination']),
        'weight' => trim((string) $payload['weight']),
        'details' => trim((string) $payload['details']),
    ];

    array_unshift($quotes, $record);
    write_json_file(QUOTES_FILE, $quotes);

    respond(201, true, $record, 'Quote request saved successfully.');
}

if ($method === 'DELETE') {
    require_auth();

    $id = trim((string) ($_GET['id'] ?? ''));
    if ($id === '') {
        respond(422, false, null, 'Quote id is required.');
    }

    $remaining = [];
    $deleted = false;

    foreach ($quotes as $quote) {
        if (($quote['id'] ?? '') === $id) {
            $deleted = true;
            continue;
        }
        $remaining[] = $quote;
    }

    if (!$deleted) {
        respond(404, false, null, 'Quote request not found.');
    }

    write_json_file(QUOTES_FILE, $remaining);
    respond(200, true, ['id' => $id], 'Quote request deleted successfully.');
}

respond(405, false, null, 'Method not allowed.');
