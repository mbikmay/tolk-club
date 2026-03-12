<?php
// bot_webhook.php

require_once 'config.php';
require_once 'bot.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo 'ok';
    exit;
}

// Используем токен из конфига
$confirmation_token = defined('VK_CONFIRMATION_TOKEN') ? VK_CONFIRMATION_TOKEN : 'b377ab42'; 

switch ($data['type']) {
    case 'confirmation':
        echo $confirmation_token;
        exit;

    // ТЕПЕРЬ ВСЯ ЛОГИКА ТУТ (Новое сообщение)
    case 'message_new':
        $message = $data['object']['message'];
        $userId = $message['from_id'];
        
        // Проверяем, есть ли Payload (скрытые данные в кнопке)
        if (isset($message['payload'])) {
            // ВК присылает payload как строку, декодируем её
            $payload = json_decode($message['payload'], true);

            // Если это наша кнопка "Второе сообщение"
            if (isset($payload['action']) && $payload['action'] === 'get_second_msg') {
                
                $eventId = $payload['event_id'];

                try {
                    // Подключаем БД через общий файл
                    require_once 'db.php'; 
                    // $pdo уже создан в db.php

                    $stmt = $pdo->prepare("SELECT vk_msg_2 FROM events WHERE id = ?");
                    $stmt->execute([$eventId]);
                    $event = $stmt->fetch(PDO::FETCH_ASSOC);

                    if ($event && !empty($event['vk_msg_2'])) {
                        // Просто отправляем ответ
                        VkBot::sendMessage($userId, $event['vk_msg_2']);
                    } else {
                        // Если текста нет, можно ничего не слать или написать "Информация скоро появится"
                        VkBot::sendMessage($userId, "Дополнительная информация пока не заполнена.");
                    }

                } catch (Exception $e) {
                    // Молчим при ошибке
                }
            }
        }
        
        echo 'ok';
        break;
}
?>