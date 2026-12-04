<?php
/**
 * CLI-Helfer zum Einrichten von Authentik OIDC für team.gametstudios.media
 *
 * Verwendung:
 *   php tools/setup-authentik.php \
 *     --issuer="https://auth.gametstudios.media/application/o/team-redirects/" \
 *     --client-id="..." \
 *     --client-secret="..." \
 *     --admin-group="Admins" \
 *     --editor-group="Team"
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

require_once dirname(__DIR__) . '/includes/db.php';

$opts = getopt('', [
    'issuer:',
    'client-id:',
    'client-secret:',
    'admin-group::',
    'editor-group::',
]);

$issuer = rtrim(trim((string) ($opts['issuer'] ?? '')), '/');
$clientId = trim((string) ($opts['client-id'] ?? ''));
$clientSecret = trim((string) ($opts['client-secret'] ?? ''));
$adminGroup = trim((string) ($opts['admin-group'] ?? ''));
$editorGroup = trim((string) ($opts['editor-group'] ?? ''));

if ($issuer === '' || $clientId === '' || $clientSecret === '') {
    fwrite(STDERR, "Verwendung:\n");
    fwrite(STDERR, "  php tools/setup-authentik.php --issuer=\"https://auth.example.com/application/o/slug/\" --client-id=\"...\" --client-secret=\"...\" [--admin-group=\"...\"] [--editor-group=\"...\"]\n");
    exit(1);
}

set_setting('oidc_enabled', '1');
set_setting('oidc_issuer', $issuer);
set_setting('oidc_client_id', $clientId);
set_setting('oidc_client_secret', $clientSecret);
set_setting('oidc_admin_group', $adminGroup);
set_setting('oidc_editor_group', $editorGroup);
set_setting('oidc_allow_local_fallback', '0');

echo "Authentik OIDC erfolgreich gespeichert.\n";
echo "  Issuer:       {$issuer}\n";
echo "  Client-ID:    {$clientId}\n";
echo "  Admin-Gruppe: " . ($adminGroup !== '' ? $adminGroup : '(alle authentifizierten Nutzer = Admin)') . "\n";
echo "  Redirect-URI: https://team.gametstudios.media/api/oidc.php?action=callback\n";
