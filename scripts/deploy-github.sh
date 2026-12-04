#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $EUID != 0 ]]; then
  echo "Jalankan skrip ini sebagai root." >&2
  exit 1
fi

app=/opt/ruang-acara
user=ruang_acara
service=ruang-acara.service
asset=ruang-acara-linux.tar.gz
release_url=https://github.com/Whyaziz/ruang-acara/releases/latest/download
health=http://127.0.0.1:5000/login

exec 9>/run/lock/ruang-acara-release.lock
flock -n 9 || { echo "Deploy Ruang Acara sedang berjalan."; exit 1; }
test -f "$app/.env"
systemctl is-active --quiet "$service"
install -d -m 0751 "$app/releases"
install -d -m 0700 "$app/backups"
work=$(mktemp -d "$app/releases/.incoming.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
chown "$user:$user" "$work"

if [[ -n ${1:-} ]]; then
  [[ $1 =~ ^/root/\.ruang-acara-releases/[a-f0-9]{32}$ ]]
  install -m 0644 "$1/$asset" "$work/$asset"
  install -m 0644 "$1/$asset.sha256" "$work/$asset.sha256"
else
  curl --fail --silent --show-error --location --retry 2 --max-time 150 \
    "$release_url/$asset" --output "$work/$asset"
  curl --fail --silent --show-error --location --retry 2 --max-time 30 \
    "$release_url/$asset.sha256" --output "$work/$asset.sha256"
fi
read -r checksum _ < "$work/$asset.sha256"
[[ $checksum =~ ^[a-f0-9]{64}$ ]]
printf '%s  %s\n' "$checksum" "$work/$asset" | sha256sum --check --status

mkdir "$work/runtime"
chown "$user:$user" "$work/runtime"
runuser -u "$user" -- tar -xzf "$work/$asset" -C "$work/runtime" --no-same-owner --no-same-permissions
read -r revision < "$work/runtime/REVISION"
[[ $revision =~ ^[a-f0-9]{40}$ ]]
test -f "$work/runtime/server.js"
test -f "$work/runtime/scripts/setup.mjs"

if [[ $(cat "$app/current/REVISION" 2>/dev/null || true) == "$revision" ]]; then
  echo "Ruang Acara sudah menggunakan $revision."
  exit 0
fi

candidate="$app/releases/$revision"
if [[ ! -e $candidate ]]; then
  mv "$work/runtime" "$candidate"
fi

# Simpan backup sebelum menjalankan migrasi yang dibawa oleh rilis.
backup="$app/backups/ruang_acara-$(date -u +%Y%m%dT%H%M%SZ)-${revision:0:12}.dump"
(umask 077; runuser -u "$user" -- pg_dump --format=custom --no-owner --no-acl ruang_acara > "$backup")
test -s "$backup"
runuser -u "$user" -- env NODE_ENV=production /usr/bin/node --env-file="$app/.env" "$candidate/scripts/setup.mjs"

previous=$(readlink -f "$app/current" 2>/dev/null || true)
if [[ ! -d $previous ]]; then
  previous="$app/runtime"
fi
test -f "$previous/server.js"

switch_release() {
  ln -s "$1" "$work/current"
  mv -Tf "$work/current" "$app/current"
}

ready() {
  for _ in {1..20}; do
    if curl --fail --silent --max-time 3 "$health" -o /dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

install -d -m 0755 /etc/systemd/system/ruang-acara.service.d
cat >/etc/systemd/system/ruang-acara.service.d/github-release.conf <<'SYSTEMD'
[Service]
WorkingDirectory=/opt/ruang-acara/current
ExecStart=
ExecStart=/usr/bin/node /opt/ruang-acara/current/server.js
SYSTEMD
switch_release "$candidate"
systemctl daemon-reload
if systemctl restart "$service" && ready; then
  echo "Ruang Acara berjalan dengan rilis $revision."
else
  switch_release "$previous"
  systemctl restart "$service"
  ready || echo "Periksa layanan dan backup $backup." >&2
  echo "Rilis gagal diuji. Build sebelumnya dipasang kembali." >&2
  exit 1
fi
