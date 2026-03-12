<?php
// api/migration.php

function handleMigration($action, $method, $pdo, $input) {
    if ($action === 'migrateImages') {
        $count = 0;
        $errors = 0;
        
        // 1. Events
        $stmt = $pdo->query("SELECT id, image FROM events WHERE image LIKE 'data:image%'");
        while ($row = $stmt->fetch()) {
            $newPath = saveBase64Image($row['image'], 'events');
            if ($newPath) {
                $upd = $pdo->prepare("UPDATE events SET image = ? WHERE id = ?");
                $upd->execute([$newPath, $row['id']]);
                $count++;
            } else {
                $errors++;
            }
        }
        
        // 2. Gallery
        $stmt = $pdo->query("SELECT id, image FROM gallery WHERE image LIKE 'data:image%'");
        while ($row = $stmt->fetch()) {
            $newPath = saveBase64Image($row['image'], 'gallery');
            if ($newPath) {
                $upd = $pdo->prepare("UPDATE gallery SET image = ? WHERE id = ?");
                $upd->execute([$newPath, $row['id']]);
                $count++;
            } else {
                $errors++;
            }
        }
        
        echo json_encode(['success' => true, 'migrated' => $count, 'errors' => $errors]);
    }
}
