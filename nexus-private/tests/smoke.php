<?php
declare(strict_types=1);
require __DIR__.'/../src/Replay.php';require __DIR__.'/../src/Analytics.php';require __DIR__.'/../src/Library.php';require __DIR__.'/../src/Assets.php';
function check(bool $value,string $message):void{if(!$value)throw new RuntimeException($message);echo "PASS: $message\n";}
check(count(catalog()['maps'])===14,'Map catalog');check(count(catalog()['heroes'])===90,'Portrait catalog');
try{new ReplayArchive('invalid');throw new LogicException('Invalid archive accepted');}catch(RuntimeException){echo "PASS: invalid archive rejected\n";}
$p=['id'=>1,'name'=>'same','nickname'=>'same','hero'=>'Nova','team'=>1,'result'=>1,'toon_handle'=>'a','score'=>['HeroDamage'=>600]];$q=$p;$q['toon_handle']='b';$r=$p;$r['hero']='Genji';$d=['map'=>'Infernal Shrines','file'=>'a','game_seconds'=>60,'players'=>[$p,$q,$r]];$h=aggregateHistory([['a',$d]]);check(count($h['player_heroes'])===3,'Separate accounts and heroes');check($h['player_heroes'][0]['metrics']['SiegeDamage']['average']===null,'Missing metric remains null');check(count(aggregateHistory([['a',$d]],'Other')['player_heroes'])===0,'Map filter');check(count(aggregateHistory([['a',$d]],null,2)['player_heroes'])===0,'Team filter');
if(!isset($argv[1])){echo "SKIP: pass a StormReplay path for decoder and database checks\n";exit;}
if(!function_exists('bzopen')){echo "SKIP: PHP bz2 missing\n";exit;}
$file=$argv[1];$b=file_get_contents($file);$d=analyzeReplay($b,basename($file));check(count($d['players'])>0,'Replay parsed');$pos=extractPositions($d);echo $d['map'].' / '.$d['build'].' / '.count($d['players']).' players / '.count($d['deaths']).' deaths / '.count($pos['samples'])." positions\n";
if(!in_array('sqlite',PDO::getAvailableDrivers(),true)){echo "SKIP: PDO SQLite missing\n";exit;}
$tmp=tempnam(sys_get_temp_dir(),'nexus-db');putenv('NEXUS_LIBRARY='.$tmp);try{$a=saveReplay($b,basename($file));$c=saveReplay($b,basename($file));check(!$a['duplicate']&&$c['duplicate'],'Duplicate handling');check(count(libraryEntries())===1,'Library entry');check(replayRow($a['entry']['id'])['map']===$d['map'],'Stored replay');check(count(aggregateHistory(libraryMatches())['player_heroes'])===count($d['players']),'Stored history');}finally{unlink($tmp);}
