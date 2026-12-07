<?php
require __DIR__.'/../src/Hosting.php';
function check(bool $c,string $m){if(!$c)throw new RuntimeException($m);echo "PASS: $m\n";}
$dir=sys_get_temp_dir().'/nexus-test-'.bin2hex(random_bytes(6));mkdir($dir,0700);
try{$p='a-long-test-password';$t=1000000;for($i=0;$i<8;$i++)check(loginAttempt($dir,'127.0.0.1','wrong',$p,$t)==='wrong','wrong password rejected');check(loginAttempt($dir,'127.0.0.1',$p,$p,$t)==='limited','rate limit');check(loginAttempt($dir,'127.0.0.2',$p,$p,$t)==='ok','independent IP');check(loginAttempt($dir,'127.0.0.1',$p,$p,$t+901)==='ok','rate limit expiry');check(loginAttempt($dir,'127.0.0.1',[],$p,$t+902)==='wrong','invalid password type');}finally{unlink($dir.'/login-attempts.json');rmdir($dir);}
