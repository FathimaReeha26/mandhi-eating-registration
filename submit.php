<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'errors'  => ['general' => 'Method not allowed. Please submit via POST.'],
    ]);
    exit;
}

/**
 * Trim and strip HTML tags from a scalar string input.
 */
function sanitizeText(string $key): string
{
    $raw = $_POST[$key] ?? '';
    if (!is_string($raw)) {
        return '';
    }
    return trim(strip_tags($raw));
}

$allowedAgeGroups = ['18-25', '26-35', '36-45', '46+'];
$allowedCategories = [
    'Solo Speed Eater',
    'Casual Feast Lover',
    'Duo / Couple Table',
    'Squad Feast (4 Pax)',
];
$allowedMandhiTypes = [
    'Chicken Mandhi',
    'Mutton Mandhi',
    'Beef Mandhi',
    'Al-Faham Mandhi',
    'Peri-Peri Chicken Mandhi',
    'Veg / Paneer Mandhi',
];
$allowedPortions = [
    'Quarter',
    'Half',
    'Full',
    'Jumbo Challenge Platter',
];
$allowedSpiceLevels = ['Mild', 'Medium', 'Fiery Arabian'];
$allowedSlots = [
    'Lunch (12:30 PM - 2:00 PM)',
    'Evening (5:30 PM - 7:00 PM)',
    'Dinner Batch 1 (7:30 PM - 9:00 PM)',
    'Dinner Batch 2 (9:15 PM - 10:45 PM)',
];
$allowedAddons = [
    'Extra Garlic Mayo',
    'Spicy Red Chutney',
    'Smoked Kunafa',
    'Mint Lime Mojito',
    'Sulaimani Chai',
    'Extra Basmati Rice',
    'Grilled Pineapple',
];

$fullName     = sanitizeText('full_name');
$email        = sanitizeText('email');
$mobile       = sanitizeText('mobile');
$ageGroup     = sanitizeText('age_group');
$city         = sanitizeText('city');
$category     = sanitizeText('category');
$mandhiType   = sanitizeText('mandhi_type');
$portionSize  = sanitizeText('portion_size');
$spiceLevel   = sanitizeText('spice_level');
$diningSlot   = sanitizeText('dining_slot');
$dietaryNotes = sanitizeText('dietary_notes');
$rulesAgreed  = sanitizeText('rules_agreed') === '1';

$rawAddons = $_POST['addons'] ?? [];
$addons = [];
if (is_array($rawAddons)) {
    foreach ($rawAddons as $addon) {
        if (is_string($addon)) {
            $cleanAddon = trim(strip_tags($addon));
            if (in_array($cleanAddon, $allowedAddons, true) && !in_array($cleanAddon, $addons, true)) {
                $addons[] = $cleanAddon;
            }
        }
    }
}

$errors = [];

if (!preg_match('/^[A-Za-z\s]{2,60}$/', $fullName)) {
    $errors['full_name'] = 'Enter a valid full name (2 to 60 letters).';
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}

if (!preg_match('/^[6-9]\d{9}$/', $mobile)) {
    $errors['mobile'] = 'Mobile number must be 10 digits starting with 6, 7, 8, or 9.';
}

if (!in_array($ageGroup, $allowedAgeGroups, true)) {
    $errors['age_group'] = 'Please select a valid age group.';
}

if (mb_strlen($city) < 2 || mb_strlen($city) > 80) {
    $errors['city'] = 'Please enter your city or campus (2 to 80 characters).';
}

if (!in_array($category, $allowedCategories, true)) {
    $errors['category'] = 'Please select a participation category.';
}

if (!in_array($mandhiType, $allowedMandhiTypes, true)) {
    $errors['mandhi_type'] = 'Please choose a Mandhi variety.';
}

if (!in_array($portionSize, $allowedPortions, true)) {
    $errors['portion_size'] = 'Please select a portion size.';
}

if (!in_array($spiceLevel, $allowedSpiceLevels, true)) {
    $errors['spice_level'] = 'Please select your preferred spice level.';
}

if (!in_array($diningSlot, $allowedSlots, true)) {
    $errors['dining_slot'] = 'Please choose a dining slot.';
}

if (mb_strlen($dietaryNotes) > 250) {
    $errors['dietary_notes'] = 'Dietary notes must be 250 characters or fewer.';
}

if (!$rulesAgreed) {
    $errors['rules_agreed'] = 'You must agree to the Mandhi Eating Event rules to register.';
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'errors'  => $errors,
    ]);
    exit;
}

$reference = 'MND-' . strtoupper(bin2hex(random_bytes(4)));
$now = new DateTimeImmutable('now', new DateTimeZone('Asia/Kolkata'));
$submittedAt = $now->format('d M Y, h:i A T');

$sanitisedData = [
    'full_name'     => $fullName,
    'email'         => $email,
    'mobile'        => $mobile,
    'age_group'     => $ageGroup,
    'city'          => $city,
    'category'      => $category,
    'mandhi_type'   => $mandhiType,
    'portion_size'  => $portionSize,
    'spice_level'   => $spiceLevel,
    'dining_slot'   => $diningSlot,
    'addons'        => $addons,
    'dietary_notes' => $dietaryNotes,
];

$record = [
    'reference'   => $reference,
    'submittedAt' => $submittedAt,
    'data'        => $sanitisedData,
];

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}

$logDir = (is_dir($dataDir) && is_writable($dataDir)) ? $dataDir : sys_get_temp_dir();
$logFile = $logDir . '/mandhi-registrations.jsonl';
$jsonLine = json_encode($record, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . PHP_EOL;

if (file_put_contents($logFile, $jsonLine, FILE_APPEND | LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'errors'  => ['general' => 'Could not save registration. Please try again later.'],
    ]);
    exit;
}

echo json_encode([
    'success'     => true,
    'reference'   => $reference,
    'submittedAt' => $submittedAt,
    'data'        => $sanitisedData,
]);
