# NEXUS v1.2 — PHP Shared Hosting Edition

Κοινή βιβλιοθήκη replays με πρόσβαση μέσω HTTPS. Κάθε επισκέπτης μπορεί να δει, να ανεβάσει και να διαγράψει replays. Η εγκατάσταση δεν απαιτεί Python, Composer, Node.js, SSH, cron ή MySQL.

## Εγκατάσταση με cPanel / File Manager

1. Κάνε extract το ZIP στον υπολογιστή σου. Περιέχει δύο φακέλους: `public_html` και `nexus-private`.
2. Ανέβασε **ολόκληρο** τον φάκελο `nexus-private` δίπλα στο `public_html` του hosting σου, π.χ. `/home/ACCOUNT/nexus-private`. Πρέπει να είναι εκτός ΟΛΩΝ των δημόσιων document roots, όχι απλώς εκτός του φακέλου του NEXUS. Ο φάκελος πρέπει να είναι εγγράψιμος από την PHP του λογαριασμού σου. Μην χρησιμοποιείς permissions 777. Σε τυπικό cPanel με PHP που εκτελείται ως ο χρήστης, προτείνεται 700 στον ιδιωτικό φάκελο, 600 στο config και στη βάση.
3. Αντίγραψε το `nexus-private/config.example.php` σε `nexus-private/config.php` στον server. Άφησε `allow_local_http` σε `false`. Το πραγματικό `config.php` αγνοείται από το Git.
4. Ανέβασε **τα περιεχόμενα** του παρεχόμενου `public_html` στο document root του domain/subdomain σου, ή στον υποφάκελο που θέλεις (π.χ. `/home/ACCOUNT/public_html/nexus/`). Μην αντικαταστήσεις υπάρχον `.htaccess` ή `index.php` άλλης εφαρμογής. Προτίμησε ξεχωριστό subdomain ή κενό φάκελο. Το `.htaccess` περιέχει μόνο `DirectoryIndex index.php`. Αν το hosting δεν επιτρέπει αυτή την οδηγία, μπορείς να το παραλείψεις και να ανοίξεις απευθείας το `index.php`.
5. Από MultiPHP Manager ή Select PHP Version επίλεξε PHP 8.3/8.4 (ελάχιστο 8.1, 64-bit). Ενεργοποίησε `pdo_sqlite`, `bz2`, `zlib`, `session` (και προαιρετικά `mbstring`, `openssl`).
6. Άνοιξε `https://your-domain.example/nexus/` ή το HTTPS του subdomain. Αν δεν αναγνωριστεί ο ιδιωτικός φάκελος, βάλε το πραγματικό absolute filesystem path στη μεταβλητή `$privateOverride` στο δημόσιο `index.php`. Το `open_basedir` του hosting πρέπει να επιτρέπει πρόσβαση στον ιδιωτικό φάκελο και στα PHP temporary/session directories.
7. Πρόσθεσε ένα `.StormReplay` και επιβεβαίωσε την ανάλυση. Αν λείπουν extensions, εμφανίζεται μήνυμα ρύθμισης. Η εφαρμογή δημιουργεί αυτόματα SQLite όταν εισάγεις ή φορτώνεις βιβλιοθήκη.

## Προτεινόμενες ρυθμίσεις PHP (MultiPHP INI Editor)

- `memory_limit = 512M` (τουλάχιστον 256M, ανάλογα με το replay)
- `max_execution_time = 120`
- `post_max_size = 32M`
- `upload_max_filesize = 16M`
- `display_errors = Off`
- `log_errors = On`
- `allow_url_fopen = On` και OpenSSL για αυτόματες λήψεις εικόνων (προαιρετικά).

Το upload γίνεται με δυαδικό HTTP POST, όχι multipart. Το app επιβάλλει 16 MiB ανά replay εξ ορισμού (ρυθμίζεται έως 64 MiB στο ιδιωτικό config), αλλά οι περιορισμοί Apache, PHP, proxy ή του παρόχου μπορεί να είναι μικρότεροι. Τα πολλά replays εισάγονται διαδοχικά. Δεν εφαρμόζονται αυθαίρετα PHP directives στο `.htaccess` ώστε να αποφύγουμε HTTP 500 σε PHP-FPM.

## Μεταφορά υπάρχουσας βιβλιοθήκης

Κλείσε την παλιά εφαρμογή. Κράτησε backup της SQLite (αν υπάρχουν WAL/SHM sidecars, πάρε συνεπές backup μέσω SQLite ή ολοκλήρωσε checkpoint πριν αντιγράψεις). Ανέβασε το `library.sqlite3` στον ιδιωτικό φάκελο `nexus-private`, μαζί με τυχόν `maps/` και `portraits/`. Το schema παραμένει το ίδιο. Μην τα ανεβάζεις στο public_html. Τα αρχικά replay files δεν αποθηκεύονται: αποθηκεύεται η ανάλυσή τους στη βάση.

## Ασφάλεια και περιορισμοί

- Απαιτείται HTTPS. Τα session cookies χρησιμοποιούν Secure, HttpOnly και SameSite Strict. Οι αλλαγές περνούν έλεγχο CSRF. Για περιορισμό πρόσβασης από το hosting μπορείς να ενεργοποιήσεις cPanel Directory Privacy.
- Η βάση, τα caches, το dashboard, ο κώδικας decoder και οι ρυθμίσεις είναι εκτός δημόσιου document root. Ο private φάκελος έχει επίσης Apache deny rule ως δεύτερη γραμμή άμυνας. Μην βασιστείς αποκλειστικά σε αυτήν.
- Η εφαρμογή χρησιμοποιεί τον υπάρχοντα PHP replay decoder. Η συμβατότητα με όλα τα builds και η ανθεκτικότητα σε κακόβουλα αρχεία δεν έχουν ελεγχθεί εξαντλητικά.
- Οι χάρτες/portraits δεν είναι μέσα στο ZIP. Κατεβαίνουν on demand από σταθερές πηγές GitHub, αν επιτρέπει το hosting τις εξερχόμενες HTTPS συνδέσεις. Αν δεν επιτρέπει, ανέβασε το παλιό cache. Προαιρετικά υπάρχει `php preload.php` μέσα στο private folder για hosting με διαθέσιμο CLI, αλλά δεν είναι απαραίτητο.
- Η SQLite διατηρείται για απλή εγκατάσταση ενός χρήστη. Για ανεξάρτητους χρήστες χρειάζεται ξεχωριστή αρχιτεκτονική, authentication ανά account και authorization σε όλες τις εγγραφές.
- Έχουν επιβεβαιωθεί η φόρτωση του dashboard και η ανάγνωση της κενής βιβλιοθήκης σε cPanel. Για τα όρια της ανάλυσης και τους διαθέσιμους ελέγχους, δες `nexus-private/README.md`.

## v1.1 - Premium Player Profile
Για αναβάθμιση από την προηγούμενη Shared Hosting Edition: ανεβάστε τα `public_html/player-profile.js` και `nexus-private/dashboard.html` στις αντίστοιχες θέσεις. Κρατήστε το δικό σας `config.php`, τη βάση `library.sqlite3` και τους φακέλους εικόνων. Δεν απαιτείται migration. Για νέα εγκατάσταση χρησιμοποιήστε τα πλήρη αρχεία του ZIP και τις παραπάνω οδηγίες.
