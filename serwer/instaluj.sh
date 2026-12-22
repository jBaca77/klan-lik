#!/bin/bash
# Stawia stronę klanu z zapisem podpisów na serwerze z Ubuntu 24.04 (AWS Lightsail, serwer domowy).
#   sudo bash instaluj.sh podpisy.example.pl    – z automatycznym HTTPS
#   sudo bash instaluj.sh :80                   – bez HTTPS (sieć domowa albo tunel Cloudflare)
# Można uruchomić ponownie: odświeża stronę, a zebranych podpisów nie rusza.
set -euo pipefail
ADRES="${1:?Podaj adres, np.: sudo bash instaluj.sh podpisy.example.pl}"
KAT=/var/www/klan-lik
ZAPIS=$KAT/docs/narzedzia/podpisy-zapis
[ "$(id -u)" = 0 ] || { echo "Uruchom przez sudo"; exit 1; }

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q git caddy php-fpm

if [ -d $KAT/.git ]; then git -C $KAT pull --ff-only; else git clone --depth 1 https://github.com/jBaca77/klan-lik.git $KAT; fi
install -d -o www-data -g www-data -m 750 $ZAPIS

usermod -aG www-data caddy
GNIAZDO=$(ls /run/php/php8*-fpm.sock 2>/dev/null | head -1 || true)
cat > /etc/caddy/Caddyfile <<C
$ADRES {
	root * $KAT/docs
	encode gzip
	@dane path /narzedzia/podpisy-zapis/*
	respond @dane 404
	php_fastcgi unix/${GNIAZDO:-/run/php/php-fpm.sock}
	file_server
}
C

# codzienna kopia podpisów, trzymana 60 dni
cat > /etc/cron.daily/podpisy-kopia <<C
#!/bin/sh
mkdir -p /var/backups/podpisy
[ -f $ZAPIS/zmiany.php ] && cp $ZAPIS/zmiany.php /var/backups/podpisy/zmiany-\$(date +%F).php
find /var/backups/podpisy -name 'zmiany-*' -mtime +60 -delete
C
chmod 755 /etc/cron.daily/podpisy-kopia

systemctl enable caddy
systemctl restart caddy
echo
case "$ADRES" in :*) A="http://ADRES-SERWERA$ADRES";; *) A="https://$ADRES";; esac
echo "Gotowe. Strona do podpisywania: $A/narzedzia/podpisy.html"
