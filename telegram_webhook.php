<?php
// telegram_webhook.php - Обработчик webhook от Telegram бота

require_once 'config.php';
require_once 'db.php';
require_once 'telegram_bot.php';

// Получаем входящее обновление от Telegram
$update = json_decode(file_get_contents('php://input'), true);

// Логируем для отладки
file_put_contents('telegram_webhook.log', date('Y-m-d H:i:s') . ' ' . json_encode($update) . "\n", FILE_APPEND);

if (!$update) {
    exit;
}

// Обрабатываем команду /start
if (isset($update['message'])) {
    $message = $update['message'];
    $chatId = $message['chat']['id'];
    $text = $message['text'] ?? '';
    
    // Проверяем команду /start с параметром
    if (strpos($text, '/start event_') === 0) {
        // Извлекаем ID мероприятия
        preg_match('/\/start event_(\d+)/', $text, $matches);
        
        if (isset($matches[1])) {
            $eventId = (int)$matches[1];
            
            // Получаем данные мероприятия из БД
            $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch();
            
            if ($event) {
                // Используем шаблон из админ-панели (как для VK)
                $template = !empty($event['vk_message']) ? $event['vk_message'] : 
                    "Вы успешно записались на мероприятие:\n✨ {название}\n📅 {дата} в {время}\n📍 {место}\n\nЖдём вас!";
        
                $replacements = [
                    '{название}' => $event['title'],
                    '{дата}' => $event['date'],
                    '{время}' => $event['time'],
                    '{место}' => $event['location'],
                    '{цена}' => $event['price']
                ];
                
                $messageText = str_replace(array_keys($replacements), array_values($replacements), $template);
                
                // Отправляем сообщение
                TelegramBot::sendMessage($chatId, $messageText);
            } else {
                // Мероприятие не найдено
                TelegramBot::sendMessage($chatId, "❌ Мероприятие не найдено. Возможно, оно было удалено.");
            }
        }
    } else if ($text === '/start' || strpos($text, '/start') === 0) {
        // Обычная команда /start без параметров
        $welcomeMessage = "👋 Привет! Я бот сообщества ТОЛК.\n\n";
        $welcomeMessage .= "Чтобы записаться на мероприятие, перейдите по ссылке с сайта или из афиши.";
        
        TelegramBot::sendMessage($chatId, $welcomeMessage);
    }
}

// Возвращаем успех
http_response_code(200);
