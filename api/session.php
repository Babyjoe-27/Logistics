<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    respond(200, true, [
        'authenticated' => !empty($_SESSION['authenticated']),
        'username' => $_SESSION['username'] ?? null,
    ]);
}

if ($method === 'POST') {
    $payload = json_input();
    validate_required($payload, ['username', 'password']);

    $username = trim((string) $payload['username']);
    $password = (string) $payload['password'];
    $adminUsername = app_config('admin_username', ADMIN_USERNAME_FALLBACK);
    $adminPassword = app_config('admin_password', ADMIN_PASSWORD_FALLBACK);

    if ($username !== $adminUsername || !hash_equals($adminPassword, $password)) {
        respond(401, false, null, 'Invalid username or password.');
    }

    $_SESSION['authenticated'] = true;
    $_SESSION['username'] = $username;

    respond(200, true, [
        'authenticated' => true,
        'username' => $username,
    ], 'Login successful.');
}

if ($method === 'DELETE') {
    session_unset();
    session_destroy();
    respond(200, true, ['authenticated' => false], 'Logged out successfully.');
}

respond(405, false, null, 'Method not allowed.');
