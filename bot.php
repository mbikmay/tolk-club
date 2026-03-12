<?php
// bot.php - Логика работы с API ВКонтакте

require_once 'config.php';

class VkBot {
    const API_VERSION = '5.131';
    const API_ENDPOINT = 'https://api.vk.com/method/';

    public static function sendMessage($userId, $message, $keyboard = null) {
        $params = [
            'user_id' => $userId,
            'message' => $message,
            'random_id' => rand(1, 2147483647),
            'access_token' => VK_COMMUNITY_TOKEN,
            'v' => self::API_VERSION
        ];

        if ($keyboard) {
            $params['keyboard'] = json_encode($keyboard, JSON_UNESCAPED_UNICODE);
        }

        return self::request('messages.send', $params);
    }

    public static function createKeyboard($btnText, $eventId) {
        if (empty($btnText)) return null;

        return [
            'inline' => true,
            'buttons' => [[
                [
                    'action' => [
                        'type' => 'text', // <--- БЫЛО callback, СТАЛО text
                        'label' => $btnText,
                        // Payload (скрытые данные) нужны, чтобы бот понял, на какую именно кнопку нажали,
                        // даже если тексты кнопок одинаковые (например "Подробнее")
                        'payload' => json_encode(['event_id' => $eventId, 'action' => 'get_second_msg']) 
                    ],
                    'color' => 'positive'
                ]
            ]]
        ];
    }

    private static function request($method, $params) {
        $ch = curl_init(self::API_ENDPOINT . $method);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $params);
        $response = curl_exec($ch);
        curl_close($ch);
        return json_decode($response, true);
    }
}