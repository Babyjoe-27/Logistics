<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

require_auth();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    respond(405, false, null, 'Method not allowed.');
}

$trackingNumber = strtoupper(trim((string) ($_POST['trackingNumber'] ?? '')));
if ($trackingNumber === '') {
    respond(422, false, null, 'Tracking number is required.');
}

if (empty($_FILES['document']) || !is_uploaded_file($_FILES['document']['tmp_name'])) {
    respond(422, false, null, 'A document file is required.');
}

$file = $_FILES['document'];
$originalName = basename((string) $file['name']);
$safeName = preg_replace('/[^A-Za-z0-9._-]/', '-', $originalName) ?: 'document.bin';
$storedName = strtolower($trackingNumber) . '-' . time() . '-' . $safeName;
$targetPath = UPLOADS_DIR . '/' . $storedName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    respond(500, false, null, 'Failed to save uploaded file.');
}

$shipments = read_json_file(SHIPMENTS_FILE);
$documentRecord = [
    'name' => $originalName,
    'path' => 'uploads/' . $storedName,
    'uploadedAt' => date('M j, Y - g:i A'),
];

$updated = false;
foreach ($shipments as $index => $shipment) {
    if (strtoupper((string) ($shipment['trackingNumber'] ?? '')) === $trackingNumber) {
        $documents = is_array($shipment['documents'] ?? null) ? $shipment['documents'] : [];
        array_unshift($documents, $documentRecord);
        $shipments[$index]['documents'] = $documents;
        $updated = true;
        break;
    }
}

if (!$updated) {
    @unlink($targetPath);
    respond(404, false, null, 'Create the shipment before uploading documents.');
}

write_json_file(SHIPMENTS_FILE, $shipments);
respond(201, true, $documentRecord, 'Document uploaded successfully.');
