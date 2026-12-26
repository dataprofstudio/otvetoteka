<?php
// Отзывы о статьях: лайки и сообщения о неточностях. Хранятся в SQLite рядом с папкой сайта, снаружи их не открыть.
// IP, cookie и сведения о браузере не сохраняем.
// Работает на PHP 5.6 и новее: на Beget по умолчанию старая версия.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function otvet($kod) { http_response_code($kod); echo json_encode(['ok' => $kod === 200]); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') otvet(405);
$otkuda = parse_url(isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '', PHP_URL_HOST);
$host = explode(':', isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '')[0];
if ($otkuda && $otkuda !== $host) otvet(403);
$d = json_decode((string) file_get_contents('php://input', false, null, 0, 40000), true);
if (!is_array($d)) otvet(400);
if (!empty($d['sayt'])) otvet(200); // скрытое поле заполняют только роботы

$tip = isset($d['tip']) ? $d['tip'] : '';
$stranica = isset($d['stranica']) ? $d['stranica'] : '';
$tekst = isset($d['tekst']) ? $d['tekst'] : '';
if (!in_array($tip, ['polezno', 'netochnost'], true) || !is_string($stranica) || !is_string($tekst)) otvet(400);
if (!preg_match('~^/[a-z0-9/-]{1,200}/$~', $stranica) || !is_file($_SERVER['DOCUMENT_ROOT'] . $stranica . 'index.html')) otvet(400);
$tekst = $tip === 'netochnost' ? trim($tekst) : '';
if ($tip === 'netochnost' && ($tekst === '' || !preg_match('/^.{1,5000}$/su', $tekst))) otvet(400);

if (!in_array('sqlite', class_exists('PDO') ? PDO::getAvailableDrivers() : [], true)) otvet(501); // на хостинге нет модуля базы
try {
    $papka = dirname($_SERVER['DOCUMENT_ROOT']) . '/otvetoteka-data';
    if (!is_dir($papka) && !@mkdir($papka, 0700, true)) otvet(507); // хостинг не дал создать папку рядом с сайтом
    $db = new PDO('sqlite:' . $papka . '/otzyvy.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5]);
    $db->exec("CREATE TABLE IF NOT EXISTS otzyvy (id INTEGER PRIMARY KEY, vremya TEXT NOT NULL DEFAULT (datetime('now')), tip TEXT NOT NULL, stranica TEXT NOT NULL, tekst TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'novoe')");
    // срок хранения из политики: сообщения старше года удаляем
    $db->exec("DELETE FROM otzyvy WHERE tip = 'netochnost' AND vremya < datetime('now', '-1 year')");
    // защита от потока мусора: не больше 200 сообщений и 5000 лайков в час на весь сайт
    $q = $db->prepare("SELECT count(*) FROM otzyvy WHERE tip = ? AND vremya > datetime('now', '-1 hour')");
    $q->execute([$tip]);
    if ($q->fetchColumn() >= ($tip === 'netochnost' ? 200 : 5000)) otvet(429);
    $db->prepare('INSERT INTO otzyvy (tip, stranica, tekst) VALUES (?, ?, ?)')->execute([$tip, $stranica, $tekst]);
    // копия в ящик сайта для ежедневной сводки (Сергей, 26.12.2026); тему не менять, по ней сводка отличает форму от писем
    if ($tip === 'netochnost') @mail('info@otvetoteka.com', '=?UTF-8?B?' . base64_encode('Неточность: ' . $stranica) . '?=', chunk_split(base64_encode($tekst)), "From: info@otvetoteka.com\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64");
} catch (Exception $e) {
    error_log('otzyv: ' . $e->getMessage());
    otvet(500);
}
otvet(200);
