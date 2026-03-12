<?php
// api/gallery.php

function handleGallery($action, $method, $pdo, $input) {
    switch ($action) {
        case 'getGallery':
            $stmt = $pdo->query("SELECT * FROM gallery ORDER BY created_at DESC");
            $images = $stmt->fetchAll();
            echo json_encode(array_column($images, 'image'));
            break;
            
        case 'addGalleryImage':
            if ($method !== 'POST') break;
            $image = $input['image'] ?? '';
            $imagePath = saveBase64Image($image, 'gallery');
            
            if (!$imagePath) {
                echo json_encode(['error' => 'Ошибка сохранения изображения']);
                break;
            }
            
            try {
                $stmt = $pdo->prepare("INSERT INTO gallery (image) VALUES (?)");
                $stmt->execute([$imagePath]);
                echo json_encode(['success' => true, 'id' => (int)$pdo->lastInsertId()]);
            } catch (PDOException $e) {
                echo json_encode(['error' => $e->getMessage()]);
            }
            break;
            
        case 'deleteGalleryImage':
            if ($method !== 'POST') break;
            $image = $input['image'] ?? '';
            
            // Удаляем файл
            if ($image && file_exists('../' . $image) && strpos($image, 'uploads/') === 0) {
                unlink('../' . $image);
            }
    
            $stmt = $pdo->prepare("DELETE FROM gallery WHERE image = ? LIMIT 1");
            $stmt->execute([$image]);
            echo json_encode(['success' => true]);
            break;
    }
}
