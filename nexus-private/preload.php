<?php
require __DIR__.'/src/Assets.php';
if(PHP_SAPI!=='cli')exit(1);
$failed=0;foreach(['maps'=>array_keys(catalog()['maps']),'portraits'=>catalog()['heroes']] as $kind=>$keys)foreach($keys as $key){try{getAsset($kind,$key);echo "OK $kind/$key\n";}catch(Throwable $e){echo "Unavailable $kind/$key\n";$failed++;}}exit($failed?1:0);
