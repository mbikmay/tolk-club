<?php
// api/participants.php

function handleParticipants($action, $method, $pdo, $input) {
    switch ($action) {
        case 'getParticipants':
            $eventId = $_GET['eventId'] ?? 0;
            $stmt = $pdo->prepare("SELECT * FROM participants WHERE event_id = ? ORDER BY created_at DESC");
            $stmt->execute([$eventId]);
            $participants = $stmt->fetchAll();
            
            foreach ($participants as &$p) {
                $p['id'] = (int)$p['id'];
                $p['event_id'] = (int)$p['event_id'];
                $p['ticketPrice'] = $p['ticket_price'];
                $p['paymentStatus'] = $p['payment_status'];
            }
            
            echo json_encode($participants);
            break;
        
        case 'saveParticipant':
            if ($method !== 'POST') break;
            
            $id = $input['id'] ?? null;
            $eventId = $input['eventId'] ?? 0;
            
            $data = [
                'name' => $input['name'] ?? '',
                'contact' => $input['contact'] ?? '',
                'ticket_price' => $input['ticketPrice'] ?? '',
                'payment_status' => $input['paymentStatus'] ?? 'pending',
                'note' => $input['note'] ?? ''
            ];
            
            try {
                if ($id) {
                    // Обновление
                    $stmt = $pdo->prepare("UPDATE participants SET name=?, contact=?, ticket_price=?, payment_status=?, note=? WHERE id=?");
                    $stmt->execute([$data['name'], $data['contact'], $data['ticket_price'], $data['payment_status'], $data['note'], $id]);
                    echo json_encode(['success' => true, 'id' => (int)$id]);
                } else {
                    // Создание
                    $stmt = $pdo->prepare("INSERT INTO participants (event_id, name, contact, ticket_price, payment_status, note) VALUES (?, ?, ?, ?, ?, ?)");
                    $stmt->execute([$eventId, $data['name'], $data['contact'], $data['ticket_price'], $data['payment_status'], $data['note']]);
                    
                    // === УВЕДОМЛЕНИЕ АДМИНУ О ЗАЯВКЕ С САЙТА ===
                    if (defined('VK_ADMIN_ID') && class_exists('VkBot')) {
                        $evtStmt = $pdo->prepare("SELECT title FROM events WHERE id = ?");
                        $evtStmt->execute([$eventId]);
                        $evtTitle = $evtStmt->fetchColumn() ?: 'Событие';
    
                        $adminMsg = "📝 Новая заявка (Сайт)!\n\n" .
                                    "👤 Имя: {$data['name']}\n" .
                                    "📞 Контакт: {$data['contact']}\n" .
                                    "📅 Событие: {$evtTitle}\n" .
                                    "💬 Прим: {$data['note']}";
                        
                        VkBot::sendMessage(VK_ADMIN_ID, $adminMsg);
                    }
    
                    echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
                }
            } catch (PDOException $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;
            
        case 'deleteParticipant':
            if ($method !== 'POST') break;
            $id = $input['id'] ?? 0;
            $stmt = $pdo->prepare("DELETE FROM participants WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true]);
            break;
            
        case 'sendTgNotification':
            if ($method !== 'POST') break;
            
            $tgUserId = $input['tgUserId'] ?? 0;
            $eventId = $input['eventId'] ?? 0;
            
            if (!$tgUserId || !$eventId) {
                echo json_encode(['error' => 'Missing user or event ID']);
                break;
            }
            
            // Get event details
            $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch();
            
            if (!$event) {
                echo json_encode(['error' => 'Event not found']);
                break;
            }
            
            // Use template from admin panel (same as VK bot)
            $template = !empty($event['vk_message']) ? $event['vk_message'] : 
                "Вы успешно записались на мероприятие:\n✨ {название}\n📅 {дата} в {время}\n📍 {место}\n\nЖдём вас!";
    
            $replacements = [
                '{название}' => $event['title'],
                '{дата}' => $event['date'],
                '{время}' => $event['time'],
                '{место}' => $event['location'],
                '{цена}' => $event['price']
            ];
            
            $message = str_replace(array_keys($replacements), array_values($replacements), $template);

            
            try {
                if (!class_exists('TelegramBot')) {
                    require_once '../telegram_bot.php';
                }
                
                // Debug: Log the attempt
                error_log("Attempting to send TG notification to user $tgUserId for event $eventId");
                error_log("Message: " . $message);
                
                $result = TelegramBot::sendMessage($tgUserId, $message);
                
                // Debug: Log the result
                error_log("TG API Response: " . json_encode($result));
                
                if ($result['ok']) {
                    echo json_encode(['success' => true]);
                } else {
                    // Check if it's a "chat not found" or "bot blocked" error
                    $errorCode = $result['error_code'];
                    $description = $result['description'] ?? '';
                    
                    error_log("TG API Error - Code: $errorCode, Description: $description");
                    
                    if ($errorCode == 403 || stripos($description, 'bot was blocked') !== false || stripos($description, 'user is deactivated') !== false) {
                        echo json_encode([
                            'success' => false,
                            'error' => 'bot_blocked',
                            'message' => 'User needs to start conversation with bot'
                        ]);
                    } elseif ($errorCode == 400 && stripos($description, 'chat not found') !== false) {
                        echo json_encode([
                            'success' => false,
                            'error' => 'chat_not_found',
                            'message' => 'User needs to start conversation with bot'
                        ]);
                    } else {
                        echo json_encode([
                            'success' => false,
                            'error' => 'send_failed',
                            'message' => $description
                        ]);
                    }
                }
            } catch (Exception $e) {
                error_log("TG Notification Exception: " . $e->getMessage());
                echo json_encode(['success' => false, 'error' => $e->getMessage()]);
            }
            break;
    }
}
