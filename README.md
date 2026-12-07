# NEXUS

PHP analyzer for Heroes of the Storm `.StormReplay` files. It provides a shared replay library, player and hero statistics, match timelines, and map visualizations.

## Εγκατάσταση σε cPanel

**Απαιτήσεις** — HTTPS και PHP 8.1+ (64-bit), με `pdo_sqlite`, `bz2`, `zlib` και `session`. Το NEXUS χρησιμοποιεί SQLite, οπότε δεν χρειάζεται να δημιουργήσεις βάση MySQL.

1. Κατέβασε το repository από **Code → Download ZIP** και αποσυμπίεσέ το.
2. Στο **cPanel → File Manager**, ανέβασε τον φάκελο `nexus-private/` δίπλα στο `public_html/`. Κράτησέ τον έξω από όλους τους δημόσιους καταλόγους του hosting και βεβαιώσου ότι η PHP μπορεί να γράψει εκεί.
3. Μέσα στον ιδιωτικό φάκελο, αντίγραψε το `config.example.php` σε `config.php`. Άφησε το `allow_local_http` σε `false`. Σε υπάρχουσα εγκατάσταση, κράτησε το δικό σου `config.php` και τη βάση `library.sqlite3`.
4. Δημιούργησε τον φάκελο `public_html/nexus/` και ανέβασε εκεί **τα περιεχόμενα** του `public_html/` από το ZIP, μαζί με το `.htaccess`. Το `index.php` πρέπει να βρίσκεται στο `public_html/nexus/index.php`.
5. Στο **MultiPHP Manager** ή **Select PHP Version**, έλεγξε την έκδοση της PHP και τα απαιτούμενα extensions.
6. Άνοιξε `https://your-domain.example/nexus/` και ανέβασε ένα `.StormReplay`. Η SQLite δημιουργείται αυτόματα όταν η εφαρμογή χρειαστεί τη βιβλιοθήκη.

Αν το NEXUS δεν βρίσκει τον ιδιωτικό φάκελο, βάλε το πραγματικό απόλυτο path του στη μεταβλητή `$privateOverride` στο `public_html/nexus/index.php`.

Η βιβλιοθήκη είναι κοινή. Με την προεπιλεγμένη εγκατάσταση κάθε επισκέπτης μπορεί να βλέπει, να ανεβάζει και να διαγράφει replays.

- [Αναλυτικές ρυθμίσεις PHP και μεταφορά υπάρχουσας βιβλιοθήκης](README-INSTALL-GR.md)
- [Architecture, limitations, and tests](nexus-private/README.md)
