<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$shipments = read_json_file(SHIPMENTS_FILE);

if ($method === 'GET') {
    $tracking = strtoupper(trim((string) ($_GET['tracking'] ?? '')));

    if ($tracking !== '') {
        foreach ($shipments as $shipment) {
            if (strtoupper((string) ($shipment['trackingNumber'] ?? '')) === $tracking) {
                respond(200, true, $shipment);
            }
        }

        respond(404, false, null, 'Tracking number not found.');
    }

    respond(200, true, $shipments);
}

if ($method === 'POST') {
    require_auth();

    $payload = json_input();
    validate_required($payload, [
        'trackingNumber', 'status', 'service', 'origin', 'destination',
        'eta', 'lastLocation', 'lastUpdate', 'pieces', 'weight', 'reference'
    ]);

    $trackingNumber = strtoupper(trim((string) $payload['trackingNumber']));
    $existingDocuments = [];
    foreach ($shipments as $shipment) {
        if (strtoupper((string) ($shipment['trackingNumber'] ?? '')) === $trackingNumber) {
            $existingDocuments = is_array($shipment['documents'] ?? null) ? $shipment['documents'] : [];
            break;
        }
    }

    $record = [
        'trackingNumber' => $trackingNumber,
        'status' => trim((string) $payload['status']),
        'badgeClass' => badge_class_for_status((string) $payload['status']),
        'service' => trim((string) $payload['service']),
        'origin' => trim((string) $payload['origin']),
        'destination' => trim((string) $payload['destination']),
        'eta' => trim((string) $payload['eta']),
        'lastUpdate' => trim((string) $payload['lastUpdate']),
        'lastLocation' => trim((string) $payload['lastLocation']),
        'pieces' => trim((string) $payload['pieces']),
        'weight' => trim((string) $payload['weight']),
        'reference' => trim((string) $payload['reference']),
        'timeline' => array_values(array_map(
            static function (array $item): array {
                return [
                    'label' => trim((string) ($item['label'] ?? 'Update')),
                    'date' => trim((string) ($item['date'] ?? '')),
                    'complete' => !empty($item['complete']),
                ];
            },
            is_array($payload['timeline'] ?? null) ? $payload['timeline'] : []
        )),
        'documents' => $existingDocuments,
    ];

    $updated = false;
    foreach ($shipments as $index => $shipment) {
        if (strtoupper((string) ($shipment['trackingNumber'] ?? '')) === $trackingNumber) {
            $shipments[$index] = $record;
            $updated = true;
            break;
        }
    }

    if (!$updated) {
        array_unshift($shipments, $record);
    }

    write_json_file(SHIPMENTS_FILE, $shipments);
    respond(200, true, $record, 'Shipment saved successfully.');
}

if ($method === 'DELETE') {
    require_auth();

    $tracking = strtoupper(trim((string) ($_GET['tracking'] ?? '')));
    if ($tracking === '') {
        respond(422, false, null, 'Tracking number is required.');
    }

    $remaining = [];
    $deleted = null;

    foreach ($shipments as $shipment) {
        if (strtoupper((string) ($shipment['trackingNumber'] ?? '')) === $tracking) {
            $deleted = $shipment;
            continue;
        }
        $remaining[] = $shipment;
    }

    if ($deleted === null) {
        respond(404, false, null, 'Shipment not found.');
    }

    if (!empty($deleted['documents']) && is_array($deleted['documents'])) {
        foreach ($deleted['documents'] as $document) {
            $filePath = __DIR__ . '/../' . ltrim((string) ($document['path'] ?? ''), '/');
            if ($filePath !== __DIR__ . '/../' && file_exists($filePath)) {
                @unlink($filePath);
            }
        }
    }

    write_json_file(SHIPMENTS_FILE, $remaining);
    respond(200, true, ['trackingNumber' => $tracking], 'Shipment deleted successfully.');
}

respond(405, false, null, 'Method not allowed.');
