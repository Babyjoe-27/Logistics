<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$messages = read_json_file(MESSAGES_FILE);

if ($method === 'GET') {
    require_auth();
    respond(200, true, $messages);
}

if ($method === 'POST') {
    $payload = json_input();
    validate_required($payload, ['name', 'email', 'subject', 'message']);

    $record = [
        'id' => 'M-' . strtoupper(substr(uniqid('', true), -8)),
        'createdAt' => date('M j, Y - g:i A'),
        'name' => trim((string) $payload['name']),
        'email' => trim((string) $payload['email']),
        'subject' => trim((string) $payload['subject']),
        'message' => trim((string) $payload['message']),
    ];

    array_unshift($messages, $record);
    write_json_file(MESSAGES_FILE, $messages);

    respond(201, true, $record, 'Message saved successfully.');
}

if ($method === 'DELETE') {
    require_auth();

    $id = trim((string) ($_GET['id'] ?? ''));
    if ($id === '') {
        respond(422, false, null, 'Message id is required.');
    }

    $remaining = [];
    $deleted = false;

    foreach ($messages as $message) {
        if (($message['id'] ?? '') === $id) {
            $deleted = true;
            continue;
        }
        $remaining[] = $message;
    }

    if (!$deleted) {
        respond(404, false, null, 'Message not found.');
    }

    write_json_file(MESSAGES_FILE, $remaining);
    respond(200, true, ['id' => $id], 'Message deleted successfully.');
}

respond(405, false, null, 'Method not allowed.');
