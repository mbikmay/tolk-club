<?php
// api/auth.php

function handleAuth($action, $method, $pdo, $input) {
    switch ($action) {
        case 'login':
            if ($method !== 'POST') break;
            $password = $input['password'] ?? '';
            
            $stmt = $pdo->prepare("SELECT value FROM site_content WHERE key_name = 'adminPassword'");
            $stmt->execute();
            $row = $stmt->fetch();
            $storedPassword = $row ? $row['value'] : ADMIN_PASSWORD;
            
            if ($password === $storedPassword) {
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['success' => false, 'error' => 'Неверный пароль']);
            }
            break;
            
        case 'changePassword':
            if ($method !== 'POST') break;
            $currentPassword = $input['currentPassword'] ?? '';
            $newPassword = $input['newPassword'] ?? '';
            
            $stmt = $pdo->prepare("SELECT value FROM site_content WHERE key_name = 'adminPassword'");
            $stmt->execute();
            $row = $stmt->fetch();
            $storedPassword = $row ? $row['value'] : ADMIN_PASSWORD;
            
            if ($currentPassword !== $storedPassword) {
                echo json_encode(['success' => false, 'error' => 'Неверный текущий пароль']);
                break;
            }
            
            $stmt = $pdo->prepare("INSERT INTO site_content (key_name, value) VALUES ('adminPassword', ?) 
                ON DUPLICATE KEY UPDATE value = ?");
            $stmt->execute([$newPassword, $newPassword]);
            
            echo json_encode(['success' => true]);
            break;
    }
}
