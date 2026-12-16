<?php
declare(strict_types=1);

// Keep the URLs of issued vouchers and InfinitePay links stable across the move.
function capimBridge(string $action): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if ($method !== 'POST' && !($action === 'webhook' && $method === 'GET')) {
        http_response_code(405);
        echo '{"error":"Método não permitido."}';
        return;
    }
    $raw = file_get_contents('php://input', false, null, 0, 20001);
    if ($raw === false || strlen($raw) > 20000) {
        http_response_code(413);
        echo '{"error":"Solicitação muito grande."}';
        return;
    }
    $headers = ['Content-Type: application/json'];
    if ($action === 'redeem' && !empty($_SERVER['HTTP_AUTHORIZATION'])) {
        if (!preg_match('/^Bearer [a-zA-Z0-9._-]+$/D', $_SERVER['HTTP_AUTHORIZATION'])) {
            http_response_code(401);
            echo '{"error":"Autenticação inválida."}';
            return;
        }
        $headers[] = 'Authorization: ' . $_SERVER['HTTP_AUTHORIZATION'];
    }
    $url = 'https://fohlocbpwsqxseiwnzvl.supabase.co/functions/v1/capim-store/' . $action;
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 24]);
    if ($method === 'POST') curl_setopt($ch, CURLOPT_POSTFIELDS, $raw);
    $body = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if (!is_string($body) || $code < 200 || $code >= 600 || !is_array(json_decode($body, true))) {
        http_response_code(503);
        echo '{"error":"Serviço temporariamente indisponível."}';
        return;
    }
    http_response_code($code);
    echo $body;
}
