<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
function failSetup(string $message, int $status=503): never {
    http_response_code($status); header('Content-Type: text/plain; charset=utf-8'); echo $message; exit;
}
// Normally auto-detected at /home/ACCOUNT/nexus-private. For an unusual layout,
// set this to its absolute filesystem path (NOT a URL).
$privateOverride = '';
$documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if (!$documentRoot) failSetup('NEXUS: document root unavailable.');
$outside = static fn(string $p): bool => $p !== $documentRoot && !str_starts_with($p, rtrim($documentRoot, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR);
$private = false;
if ($privateOverride !== '') {
    $candidate = realpath($privateOverride);
    if ($candidate && $outside($candidate) && is_file($candidate.'/config.php')) $private = $candidate;
} else {
    for ($dir=dirname(__DIR__); ; $dir=dirname($dir)) {
        $candidate=realpath($dir.'/nexus-private');
        if ($candidate && $outside($candidate) && is_file($candidate.'/config.php')) {$private=$candidate;break;}
        if ($dir===dirname($dir)) break;
    }
}
if (!$private) failSetup('NEXUS: install nexus-private outside the public document root.');
try {
    $config = require $private.'/config.php';
    if (!is_array($config)) failSetup('NEXUS: invalid private configuration.');
    $secure = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS'])!=='off' && $_SERVER['HTTPS']!=='0') || (string)($_SERVER['SERVER_PORT']??'')==='443';
    $local = in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
    if (!$secure && !($local && ($config['allow_local_http']??false)===true)) failSetup('NEXUS: HTTPS required. Open the HTTPS address.',403);
    // Prevent cookies being shared between independent NEXUS installations.
    $cookiePath = rtrim(str_replace('\\','/',dirname($_SERVER['SCRIPT_NAME']??'/index.php')),'/').'/';
    if (!preg_match('~^/[a-zA-Z0-9._/-]*$~D',$cookiePath)) $cookiePath='/';
    ini_set('session.use_strict_mode','1'); ini_set('session.use_only_cookies','1');
    session_name('NEXUS'.substr(hash('sha256',$private.'|'.$cookiePath),0,12));
    session_set_cookie_params(['lifetime'=>0,'path'=>$cookiePath,'secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);
    if (!session_start()) failSetup('NEXUS: PHP session storage unavailable.');
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    $csrf = $_SESSION['csrf'];
    $method = $_SERVER['REQUEST_METHOD']??'GET';
    $route = $_GET['route']??'';
    if (!is_string($route)) failSetup('Invalid route',400);
    session_write_close();
    require_once $private.'/src/Replay.php';require_once $private.'/src/Analytics.php';require_once $private.'/src/Library.php';require_once $private.'/src/Assets.php';
    require_once $private.'/src/Hosting.php';
    if (!in_array($method,['GET','POST','DELETE'],true)) respond(405,['error'=>'Method not allowed']);
    if ($method!=='GET' && (!is_string($_SERVER['HTTP_X_NEXUS_CSRF']??null)||!hash_equals($csrf,$_SERVER['HTTP_X_NEXUS_CSRF']))) respond(403,['error'=>'Invalid request token; reload the page']);
    $maxUpload = max(1,min(64,(int)($config['max_upload_mb']??16)))*1048576;
    if ($method==='GET' && $route==='') {
        $missing=hostingRequirements($private);
        if ($missing) failSetup('NEXUS hosting setup: '.implode('; ',$missing));
        $html=file_get_contents($private.'/dashboard.html');
        if ($html===false) failSetup('NEXUS: dashboard missing.');
        $html=str_replace(['%%NEXUS_CSRF%%','%%NEXUS_MAX_UPLOAD%%'],[htmlspecialchars($csrf,ENT_QUOTES,'UTF-8'),(string)$maxUpload],$html);
        respond(200,$html,'text/html; charset=utf-8');
    }
    if ($method==='GET') {
        if ($route==='/library') respond(200,libraryEntries());
        if ($route==='/history') {
            $map=$_GET['map']??null;$team=$_GET['team']??null;
            if (($map!==null&&!is_string($map))||($team!==null&&!in_array($team,['1','2'],true))) respond(400,['error'=>'Invalid filter']);
            respond(200,aggregateHistory(libraryMatches(),$map,$team===null?null:(int)$team));
        }
        if ($route==='/map-catalog') respond(200,mapManifest());
        if (preg_match('~^/(maps|portraits)/([a-z0-9-]+)\.(jpg|png)$~D',$route,$m)) {
            if (($m[1]==='maps'&&$m[3]!=='jpg')||($m[1]==='portraits'&&$m[3]!=='png')) respond(404,['error'=>'Not found']);
            try{respond(200,getAsset($m[1],$m[2]),$m[1]==='maps'?'image/jpeg':'image/png');}catch(Throwable){respond(503,['error'=>'Asset unavailable']);}
        }
        if (preg_match('~^/replays/([0-9a-f]{64})$~D',$route,$m)) {$d=replayRow($m[1]);if($d!==null){$d['position_heatmap']=extractPositions($d);respond(200,$d);}}
    } elseif ($method==='POST' && $route==='/analyze') {
        if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/octet-stream') respond(415,['error'=>'Expected binary replay']);
        $n=(int)($_SERVER['CONTENT_LENGTH']??0);
        if ($n<=0) respond(400,['error'=>'Missing upload; check hosting request limits']);
        if ($n>$maxUpload) respond(413,['error'=>'Replay exceeds configured upload limit']);
        $b=file_get_contents('php://input',false,null,0,$maxUpload+1);
        if (!is_string($b)||strlen($b)!==$n) respond(400,['error'=>'Incomplete upload']);
        $name=cleanText(substr(basename(str_replace('\\','/',rawurldecode($_SERVER['HTTP_X_REPLAY_NAME']??'replay.StormReplay'))),0,255));
        if (!preg_match('/\.StormReplay$/iD',$name)||!str_starts_with($b,"MPQ\x1b")) respond(400,['error'=>'Not a supported StormReplay file']);
        if (!function_exists('bzopen')||!function_exists('zlib_decode')) respond(503,['error'=>'Enable PHP bz2 and zlib']);
        try{respond(200,saveReplay($b,$name));}catch(PDOException $e){throw $e;}catch(RuntimeException $e){error_log('NEXUS replay rejected: '.$e->getMessage());respond(400,['error'=>'Replay could not be decoded or is unsupported']);}
    } elseif ($method==='DELETE' && preg_match('~^/replays/([0-9a-f]{64})$~D',$route,$m)) {
        $q=db()->prepare('DELETE FROM replays WHERE id=?');$q->execute([$m[1]]);respond(200,['ok'=>true]);
    }
    respond(404,['error'=>'Not found']);
} catch(Throwable $e) {
    error_log('NEXUS: '.$e->getMessage());
    failSetup('NEXUS: internal error. See the hosting PHP error log.',500);
}
