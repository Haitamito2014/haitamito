#!/bin/sh
# Sauvegarde quotidienne de la base et des fichiers, gardée 14 jours.
# Cette durée est annoncée dans la page Confidentialité : la modifier aux deux endroits.
set -u
umask 077
while true; do
  stamp=$(date +%Y%m%d-%H%M%S)
  if pg_dump -Fc -f "/backups/base-$stamp.partiel" && tar -czf "/backups/fichiers-$stamp.partiel" -C /uploads .; then
    mv "/backups/base-$stamp.partiel" "/backups/base-$stamp.dump"
    mv "/backups/fichiers-$stamp.partiel" "/backups/fichiers-$stamp.tar.gz"
    echo "Sauvegarde $stamp terminée"
  else
    echo "ÉCHEC de la sauvegarde $stamp" >&2
  fi
  rm -f /backups/*.partiel
  find /backups -maxdepth 1 -type f \( -name 'base-*.dump' -o -name 'fichiers-*.tar.gz' \) -mtime +13 -delete
  sleep 86400
done
