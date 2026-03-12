<?php
// api/content.php

function handleContent($action, $method, $pdo, $input) {
    switch ($action) {
        case 'getContent':
            $stmt = $pdo->query("SELECT key_name, value FROM site_content");
            $rows = $stmt->fetchAll();
            $content = [];
            foreach ($rows as $row) {
                $content[$row['key_name']] = $row['value'];
            }
            echo json_encode($content);
            break;
            
        case 'saveContent':
            if ($method !== 'POST') break;
            try {
                foreach ($input as $key => $value) {
                    $stmt = $pdo->prepare("INSERT INTO site_content (key_name, value) VALUES (?, ?) 
                        ON DUPLICATE KEY UPDATE value = ?");
                    $stmt->execute([$key, $value, $value]);
                }
                echo json_encode(['success' => true]);
            } catch (PDOException $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;
    }
}
