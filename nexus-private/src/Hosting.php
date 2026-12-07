<?php
declare(strict_types=1);
function respond(int $status,mixed $body,string $type='application/json; charset=utf-8'):never {
    http_response_code($status);header('Content-Type: '.$type);echo str_starts_with($type,'application/json')?encodeJson($body):$body;exit;
}
function hostingRequirements(string $private):array {
    $missing=[];
    if(PHP_VERSION_ID<80100||PHP_INT_SIZE<8)$missing[]='PHP 8.1+ 64-bit required';
    if(!class_exists('PDO')||!in_array('sqlite',PDO::getAvailableDrivers(),true))$missing[]='enable pdo_sqlite';
    if(!function_exists('bzopen'))$missing[]='enable bz2';
    if(!function_exists('zlib_decode'))$missing[]='enable zlib';
    if(!is_writable($private))$missing[]='private folder must be writable by PHP';
    return $missing;
}
// Rate limit per actual remote address; bounded state and atomic lock. Never trust
// a client-supplied forwarding header. Use a strong random password as well.
function loginAttempt(string $private,string $ip,mixed $supplied,string $password,?int $now=null):string {
    $now??=time();$f=fopen($private.'/login-attempts.json','c+');
    if(!$f)throw new RuntimeException('Login state unavailable');
    try {
        if(!flock($f,LOCK_EX))throw new RuntimeException('Login lock unavailable');
        $raw=stream_get_contents($f);$state=json_decode($raw?:'{}',true);
        if(!is_array($state))$state=[];
        $state=array_filter($state,fn($r)=>is_array($r)&&isset($r['start'],$r['count'])&&$r['start']>$now-900);
        $key=hash('sha256',$ip);$r=$state[$key]??['start'=>$now,'count'=>0];
        if($r['count']>=8||(!isset($state[$key])&&count($state)>=1000))return 'limited';
        $ok=is_string($supplied)&&strlen($supplied)<=512&&hash_equals($password,$supplied);
        if($ok)unset($state[$key]);else {$r['count']++;$state[$key]=$r;}
        $encoded=json_encode($state,JSON_THROW_ON_ERROR);rewind($f);if(!ftruncate($f,0)||fwrite($f,$encoded)!==strlen($encoded)||!fflush($f))throw new RuntimeException('Login state write failed');
        return $ok?'ok':'wrong';
    }finally{flock($f,LOCK_UN);fclose($f);}
}
