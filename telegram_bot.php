<?php
// telegram_bot.php - Логика работы с Telegram Bot API

require_once 'config.php';

class TelegramBot {
    const API_ENDPOINT = 'https://api.telegram.org/bot';

    public static function sendMessage($userId, $message, $keyboard = null) {
        $url = self::API_ENDPOINT . TG_BOT_TOKEN . '/sendMessage';
        
        $params = [
            'chat_id' => $userId,
            'text' => $message
        ];

        if ($keyboard) {
            $params['reply_markup'] = json_encode($keyboard, JSON_UNESCAPED_UNICODE);
        }

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($params));
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        $result = json_decode($response, true);
        
        // Return both result and http code for error handling
        return [
            'ok' => $result['ok'] ?? false,
            'result' => $result['result'] ?? null,
            'error_code' => $result['error_code'] ?? null,
            'description' => $result['description'] ?? null,
            'http_code' => $httpCode
        ];
    }

    public static function createInlineKeyboard($buttons) {
        // $buttons format: [['text' => 'Button', 'url' => 'https://...']]
        return [
            'inline_keyboard' => [$buttons]
        ];
    }

    public static function createDeepLink($startParam = '') {
        $botName = TG_BOT_NAME;
        if ($startParam) {
            return "https://t.me/{$botName}?start={$startParam}";
        }
        return "https://t.me/{$botName}";
    }
}
