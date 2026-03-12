<?php
// api/events.php

function handleEvents($action, $method, $pdo, $input) {
    switch ($action) {
        case 'getEvents':
            $showHidden = isset($_GET['showHidden']) && $_GET['showHidden'] === 'true';
            
            if ($showHidden) {
                $stmt = $pdo->query("SELECT * FROM events ORDER BY sort_order ASC, id DESC");
            } else {
                $stmt = $pdo->query("SELECT * FROM events WHERE hidden = 0 ORDER BY sort_order ASC, id DESC");
            }
            
            $events = $stmt->fetchAll();
            
            foreach ($events as &$event) {
                $event['vkLink'] = $event['vk_link'];
                $event['vkMessage'] = $event['vk_message'];
                $event['vkBtnText'] = $event['vk_btn_text']; 
                $event['vkMsg2'] = $event['vk_msg_2'];       
                $event['hideSpots'] = (bool)$event['hide_spots'];

                $stmt = $pdo->prepare("SELECT * FROM participants WHERE event_id = ? ORDER BY created_at DESC");
                $stmt->execute([$event['id']]);
                $event['participants'] = $stmt->fetchAll();
                
                $event['id'] = (int)$event['id'];
                $event['hidden'] = (bool)$event['hidden'];
                $event['spots'] = (int)$event['spots'];
                $event['spotsLeft'] = (int)$event['spots_left'];
                $event['priceNote'] = $event['price_note'];
                $event['categoryLabel'] = $event['category_label'];
                $event['registrationLink'] = $event['registration_link'];
            }
            
            echo json_encode($events);
            break;
            
        case 'getEvent':
            $id = $_GET['id'] ?? 0;
            $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$id]);
            $event = $stmt->fetch();
            
            if ($event) {
                $event['vkLink'] = $event['vk_link'];
                $event['vkMessage'] = $event['vk_message'];
                $event['vkBtnText'] = $event['vk_btn_text'];
                $event['vkMsg2'] = $event['vk_msg_2'];
                $event['hideSpots'] = (bool)$event['hide_spots'];

                $stmt = $pdo->prepare("SELECT * FROM participants WHERE event_id = ?");
                $stmt->execute([$id]);
                $event['participants'] = $stmt->fetchAll();
                
                $event['id'] = (int)$event['id'];
                $event['hidden'] = (bool)$event['hidden'];
                $event['spots'] = (int)$event['spots'];
                $event['spotsLeft'] = (int)$event['spots_left'];
                $event['priceNote'] = $event['price_note'];
                $event['categoryLabel'] = $event['category_label'];
                $event['registrationLink'] = $event['registration_link'];
            }
            
            echo json_encode($event ?: null);
            break;
            
        case 'saveEvent':
            if ($method !== 'POST') {
                echo json_encode(['error' => 'Method not allowed']);
                break;
            }
            
            $id = $input['id'] ?? null;
            if ($id && $id > 1000000000000) $id = null;
            
            $data = [
                'title' => $input['title'] ?? '',
                'description' => $input['description'] ?? '',
                'date' => $input['date'] ?? '',
                'time' => $input['time'] ?? '',
                'location' => $input['location'] ?? '',
                'address' => $input['address'] ?? '',
                'price' => $input['price'] ?? '',
                'price_note' => $input['priceNote'] ?? '',
                'category' => $input['category'] ?? 'poetry',
                'category_label' => $input['categoryLabel'] ?? 'Поэзия',
                'emoji' => $input['emoji'] ?? '🎤',
                'image' => saveBase64Image($input['image'] ?? null, 'events'),
                'registration_link' => $input['registrationLink'] ?? '',
                'vk_link' => $input['vkLink'] ?? '',
                'vk_message' => $input['vkMessage'] ?? '',
                'vk_btn_text' => $input['vkBtnText'] ?? '',
                'vk_msg_2' => $input['vkMsg2'] ?? '',
                'hide_spots' => !empty($input['hideSpots']) ? 1 : 0,
                'spots' => (int)($input['spots'] ?? 30),
                'spots_left' => (int)($input['spotsLeft'] ?? 30),
                'hidden' => !empty($input['hidden']) ? 1 : 0
            ];
            
            try {
                if ($id) {
                    $stmt = $pdo->prepare("UPDATE events SET 
                        title=?, description=?, date=?, time=?, location=?, address=?, 
                        price=?, price_note=?, category=?, category_label=?, emoji=?, 
                        image=?, registration_link=?, vk_link=?, vk_message=?, vk_btn_text=?, vk_msg_2=?,
                        hide_spots=?, spots=?, spots_left=?, hidden=?
                        WHERE id=?");
                    $stmt->execute([
                        $data['title'], $data['description'], $data['date'], $data['time'],
                        $data['location'], $data['address'], $data['price'], $data['price_note'],
                        $data['category'], $data['category_label'], $data['emoji'], $data['image'],
                        $data['registration_link'], $data['vk_link'], $data['vk_message'], 
                        $data['vk_btn_text'], $data['vk_msg_2'],
                        $data['hide_spots'], $data['spots'], $data['spots_left'], $data['hidden'], $id
                    ]);
                    echo json_encode(['success' => true, 'id' => (int)$id]);
                } else {
                    $stmt = $pdo->prepare("INSERT INTO events 
                        (title, description, date, time, location, address, price, price_note, 
                        category, category_label, emoji, image, registration_link, vk_link, vk_message, vk_btn_text, vk_msg_2,
                        hide_spots, spots, spots_left, hidden)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                    $stmt->execute([
                        $data['title'], $data['description'], $data['date'], $data['time'],
                        $data['location'], $data['address'], $data['price'], $data['price_note'],
                        $data['category'], $data['category_label'], $data['emoji'], $data['image'],
                        $data['registration_link'], $data['vk_link'], $data['vk_message'], 
                        $data['vk_btn_text'], $data['vk_msg_2'],
                        $data['hide_spots'], $data['spots'], $data['spots_left'], $data['hidden']
                    ]);
                    echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
                }
            } catch (PDOException $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;
            
        case 'deleteEvent':
            if ($method !== 'POST') break;
            $id = $input['id'] ?? 0;
            
            $stmt = $pdo->prepare("SELECT image FROM events WHERE id = ?");
            $stmt->execute([$id]);
            $img = $stmt->fetchColumn();
            if ($img && file_exists('../' . $img) && strpos($img, 'uploads/') === 0) {
                unlink('../' . $img);
            }
    
            $stmt = $pdo->prepare("DELETE FROM events WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true]);
            break;
            
        case 'toggleEventVisibility':
            if ($method !== 'POST') break;
            $id = $input['id'] ?? 0;
            $stmt = $pdo->prepare("UPDATE events SET hidden = NOT hidden WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true]);
            break;
    
        case 'reorderEvents':
            if ($method !== 'POST') break;
            $orders = $input['orders'] ?? [];
            try {
                $pdo->beginTransaction();
                $stmt = $pdo->prepare("UPDATE events SET sort_order = ? WHERE id = ?");
                foreach ($orders as $item) {
                    $stmt->execute([$item['order'], $item['id']]);
                }
                $pdo->commit();
                echo json_encode(['success' => true]);
            } catch (Exception $e) {
                $pdo->rollBack();
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;

        case 'sendVkNotification':
            if ($method !== 'POST') break;
            
            $vkUserId = $input['vkUserId'] ?? 0;
            $eventId = $input['eventId'] ?? 0;
            
            if (!$vkUserId || !$eventId) {
                echo json_encode(['error' => 'No user or event']);
                break;
            }
    
            $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch();
            
            if (!$event) {
                echo json_encode(['error' => 'Event not found']);
                break;
            }
    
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
            
            $keyboard = null;
            if (!empty($event['vk_btn_text']) && class_exists('VkBot')) {
                $keyboard = VkBot::createKeyboard($event['vk_btn_text'], $event['id']);
            }
    
            try {
                $result = null;
                if (class_exists('VkBot')) {
                    $result = VkBot::sendMessage($vkUserId, $message, $keyboard);
                    
                    if (defined('VK_ADMIN_ID')) {
                        $userInfo = json_decode(@file_get_contents("https://api.vk.com/method/users.get?user_ids={$vkUserId}&access_token=".VK_COMMUNITY_TOKEN."&v=5.131"), true);
                        
                        $userName = "ID {$vkUserId}";
                        if (isset($userInfo['response'][0])) {
                            $u = $userInfo['response'][0];
                            $userName = "{$u['first_name']} {$u['last_name']}";
                        }
    
                        $dialogLink = "https://vk.com/gim" . VK_GROUP_ID . "?sel={$vkUserId}";
    
                        $adminMsg = "⚡️ Новая заявка на {$event['title']}\n\n" .
                                    "👤 Имя: {$userName}\n" .
                                    "👤 Профиль: https://vk.com/id{$vkUserId}\n" .
                                    "💬 Открыть диалог: {$dialogLink}";
                        
                        VkBot::sendMessage(VK_ADMIN_ID, $adminMsg);
                    }
                }
                echo json_encode(['response' => $result]);
            } catch (Exception $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;
    }
}
