<?php
// api.php - Main Router

require_once 'config.php';

// Разрешить открытие в iframe (нужно для VK Mini Apps)
header('X-Frame-Options: ALLOWALL');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: ' . ALLOWED_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once 'db.php'; // Centralized DB connection
require_once 'api/utils.php'; // Helper functions

// Подключаем бота сразу, чтобы использовать его в любом месте (для уведомлений админу)
if (file_exists('bot.php')) { require_once 'bot.php'; }
if (file_exists('telegram_bot.php')) { require_once 'telegram_bot.php'; }


// Получаем действие
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Получаем данные из тела запроса
$input = json_decode(file_get_contents('php://input'), true) ?? [];

// Router Logic
switch ($action) {
    // Events
    case 'getEvents':
    case 'getEvent':
    case 'saveEvent':
    case 'deleteEvent':
    case 'toggleEventVisibility':
    case 'reorderEvents':
    case 'sendVkNotification':
        require_once 'api/events.php';
        handleEvents($action, $method, $pdo, $input);
        break;

    // Participants
    case 'getParticipants':
    case 'saveParticipant':
    case 'deleteParticipant':
    case 'sendTgNotification':
        require_once 'api/participants.php';
        handleParticipants($action, $method, $pdo, $input);
        break;

    // Gallery
    case 'getGallery':
    case 'addGalleryImage':
    case 'deleteGalleryImage':
        require_once 'api/gallery.php';
        handleGallery($action, $method, $pdo, $input);
        break;

    // Content
    case 'getContent':
    case 'saveContent':
        require_once 'api/content.php';
        handleContent($action, $method, $pdo, $input);
        break;

    // Auth
    case 'login':
    case 'changePassword':
        require_once 'api/auth.php';
        handleAuth($action, $method, $pdo, $input);
        break;

    // Migration
    case 'migrateImages':
        require_once 'api/migration.php';
        handleMigration($action, $method, $pdo, $input);
        break;

    default:
        echo json_encode(['error' => 'Unknown action: ' . $action]);
}