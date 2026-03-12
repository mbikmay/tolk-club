<?php
function saveBase64Image($base64, $folder) {
    if (empty($base64) || strpos($base64, 'data:image') === false) {
        return $base64; // Return as is if empty or not base64
    }

    $uploadDir = 'uploads/' . $folder . '/'; // Path from root where api.php is located
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // Extract extension and data
    if (preg_match('/^data:image\/(\w+);base64,/', $base64, $type)) {
        $data = substr($base64, strpos($base64, ',') + 1);
        $type = strtolower($type[1]); // jpg, png, gif
        
        if (!in_array($type, ['jpg', 'jpeg', 'gif', 'png', 'webp'])) {
            return null; // Invalid type
        }
        
        $data = base64_decode($data);
        if ($data === false) {
            return null; // Decode failed
        }
    } else {
        return null; // Not valid base64 image string
    }

    $filename = uniqid() . '.' . $type;
    $filepath = $uploadDir . $filename;

    if (file_put_contents($filepath, $data)) {
        // Return path relative to root, not api/
        return 'uploads/' . $folder . '/' . $filename;
    }

    return null;
}
