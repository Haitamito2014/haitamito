#!/usr/bin/env bash
# Met le site en ligne sur un serveur Oracle Cloud « Always Free ».
# À lancer dans le Cloud Shell d'Oracle. Rejouable : reprend là où il s'était arrêté.
set -euo pipefail

NAME=invitations
DOMAIN=${DOMAIN:-invitations.navexistech.com}
REPO=${REPO:-https://github.com/Haitamito2014/haitamito.git}
BRANCH=${BRANCH:-claude/epic-edison-21ws4d}
SHAPE=VM.Standard.A1.Flex
# Sous la limite gratuite (2 processeurs, 12 Go), et proche du besoin réel : Oracle peut reprendre
# un serveur gratuit qui utilise moins de 20 % de son processeur, de son réseau et de sa mémoire.
OCPUS=1
MEMORY_GB=3
KEY="$HOME/.ssh/$NAME"
STATE="$HOME/.$NAME-oracle.log"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
die() { printf '\n\033[31mARRÊT : %s\033[0m\n' "$*" >&2; exit 1; }
# L'outil d'Oracle écrit « null » ou rien quand il ne trouve pas.
q() {
  local out
  out=$(oci "$@" --raw-output 2>"$STATE") || { cat "$STATE" >&2; return 1; }
  [ "$out" = null ] || printf '%s' "$out"
}

command -v oci >/dev/null || die "à lancer dans le Cloud Shell d'Oracle, pas ailleurs."
C=${OCI_TENANCY:?variable OCI_TENANCY absente : lance ce script dans le Cloud Shell d\'Oracle}

say "1/5  Vérification du compte"
HOME_REGION=$(q iam region-subscription list --query 'data[?"is-home-region"]."region-name" | [0]')
[ -n "$HOME_REGION" ] || die "région du compte introuvable."
export OCI_CLI_REGION="$HOME_REGION"
echo "Région : $HOME_REGION"

IID=$(q compute instance list -c "$C" --display-name "$NAME" --all \
  --query "data[?\"lifecycle-state\"!='TERMINATED' && \"lifecycle-state\"!='TERMINATING'].id | [0]")

if [ -z "$IID" ]; then
  # Refuse de démarrer si d'autres serveurs du même type entament déjà la part gratuite.
  OTHERS=$(q compute instance list -c "$C" --all \
    --query "data[?shape=='$SHAPE' && \"lifecycle-state\"!='TERMINATED' && \"lifecycle-state\"!='TERMINATING'].id | [0]")
  [ -z "$OTHERS" ] || die "un autre serveur $SHAPE existe déjà. Montre-moi ce message avant de continuer, pour rester gratuit."
  echo
  echo "Ce script va créer dans ton compte Oracle :"
  echo "  - 1 réseau et ses règles (ports 22, 80 et 443 ouverts)"
  echo "  - 1 serveur $SHAPE : $OCPUS processeur, $MEMORY_GB Go de mémoire, 50 Go de disque"
  echo "Ces quantités sont sous les limites « Always Free » publiées par Oracle."
  read -r -p "Écris oui pour continuer : " OK
  [ "$OK" = oui ] || die "rien n'a été créé."
fi

say "2/5  Réseau"
VCN=$(q network vcn list -c "$C" --display-name "$NAME" --lifecycle-state AVAILABLE --query 'data[0].id')
[ -n "$VCN" ] || VCN=$(q network vcn create -c "$C" --display-name "$NAME" --cidr-block 10.0.0.0/16 \
  --wait-for-state AVAILABLE --query 'data.id')
IGW=$(q network internet-gateway list -c "$C" --vcn-id "$VCN" --query 'data[0].id')
[ -n "$IGW" ] || IGW=$(q network internet-gateway create -c "$C" --vcn-id "$VCN" --is-enabled true \
  --display-name "$NAME" --wait-for-state AVAILABLE --query 'data.id')
RT=$(q network vcn get --vcn-id "$VCN" --query 'data."default-route-table-id"')
SL=$(q network vcn get --vcn-id "$VCN" --query 'data."default-security-list-id"')
oci network route-table update --rt-id "$RT" --force --route-rules \
  "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$IGW\"}]" >/dev/null
tcp() { printf '{"protocol":"6","source":"0.0.0.0/0","tcpOptions":{"destinationPortRange":{"min":%s,"max":%s}}}' "$1" "$1"; }
oci network security-list update --security-list-id "$SL" --force \
  --ingress-security-rules "[$(tcp 22),$(tcp 80),$(tcp 443),{\"protocol\":\"17\",\"source\":\"0.0.0.0/0\",\"udpOptions\":{\"destinationPortRange\":{\"min\":443,\"max\":443}}},{\"protocol\":\"1\",\"source\":\"0.0.0.0/0\",\"icmpOptions\":{\"type\":3,\"code\":4}}]" \
  --egress-security-rules '[{"protocol":"all","destination":"0.0.0.0/0"}]' >/dev/null
SUBNET=$(q network subnet list -c "$C" --vcn-id "$VCN" --query 'data[0].id')
[ -n "$SUBNET" ] || SUBNET=$(q network subnet create -c "$C" --vcn-id "$VCN" --cidr-block 10.0.0.0/24 \
  --display-name "$NAME" --wait-for-state AVAILABLE --query 'data.id')
echo "Réseau prêt."

say "3/5  Serveur gratuit"
mkdir -p "$HOME/.ssh"; chmod 700 "$HOME/.ssh"
# RSA : le Cloud Shell est en mode FIPS, qui peut refuser ed25519.
[ -f "$KEY" ] || ssh-keygen -q -t rsa -b 3072 -N '' -C "$NAME" -f "$KEY"
if [ -z "$IID" ]; then
  IMAGE=$(q compute image list -c "$C" --operating-system "Canonical Ubuntu" --operating-system-version 24.04 \
    --shape "$SHAPE" --sort-by TIMECREATED --sort-order DESC --query 'data[0].id')
  [ -n "$IMAGE" ] || die "image Ubuntu 24.04 introuvable dans cette région."
  # shellcheck disable=SC2016
  for AD in $(oci iam availability-domain list -c "$C" --query 'join(`" "`, data[].name)' --raw-output); do
    echo "Essai dans $AD…"
    if IID=$(oci --no-retry compute instance launch -c "$C" --availability-domain "$AD" --display-name "$NAME" \
        --shape "$SHAPE" --shape-config "{\"ocpus\":$OCPUS,\"memoryInGBs\":$MEMORY_GB}" \
        --image-id "$IMAGE" --subnet-id "$SUBNET" --assign-public-ip true \
        --ssh-authorized-keys-file "$KEY.pub" --wait-for-state RUNNING \
        --query 'data.id' --raw-output 2>"$STATE"); then break; fi
    IID=
    grep -qi 'out of host capacity\|OutOfCapacity' "$STATE" || { cat "$STATE" >&2; die "Oracle a refusé la création. Envoie-moi ce message."; }
  done
  [ -n "$IID" ] || die "plus de place gratuite pour l'instant (« out of host capacity »). Rien n'est perdu : relance le même script plus tard."
fi
IP=$(q compute instance list-vnics --instance-id "$IID" --query 'data[0]."public-ip"')
[ -n "$IP" ] || die "le serveur n'a pas d'adresse publique."

say "ADRESSE DU SERVEUR : $IP"
cat <<TXT
Dans GoDaddy, page DNS de ton domaine, AJOUTE cette ligne (ne supprime rien) :
    Type : A      Nom : ${DOMAIN%%.*}      Valeur : $IP
Tu peux le faire pendant que l'installation continue ici.
TXT

say "4/5  Installation (10 à 20 minutes, laisse cette page ouverte)"
SSH=(ssh -i "$KEY" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=8 -o ServerAliveInterval=20 "ubuntu@$IP")
for i in $(seq 1 40); do "${SSH[@]}" true </dev/null 2>/dev/null && break; [ "$i" -lt 40 ] || die "connexion au serveur impossible. Vérifie que le réseau du Cloud Shell est sur « Public Network »."; sleep 6; done
EMAIL=
if ! "${SSH[@]}" test -f /opt/haitamito/invitations/.env </dev/null; then
  while [[ ! "$EMAIL" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]]; do
    read -r -p "Ton e-mail d'administrateur : " EMAIL
  done
fi
"${SSH[@]}" "sudo DOMAIN='$DOMAIN' REPO='$REPO' BRANCH='$BRANCH' EMAIL='$EMAIL' IP='$IP' bash -s" <<'REMOTE'
set -euo pipefail
# Dans une fonction : une commande qui lit l'entrée ne peut pas avaler la suite du script.
main() {
export DEBIAN_FRONTEND=noninteractive
cloud-init status --wait >/dev/null 2>&1 || true
if ! docker compose version >/dev/null 2>&1; then
  apt-get -o DPkg::Lock::Timeout=300 update -qq
  apt-get -o DPkg::Lock::Timeout=300 install -y -qq docker.io docker-compose-v2 docker-buildx git openssl >/dev/null
  systemctl enable --now docker >/dev/null 2>&1
fi
# De quoi absorber le pic de mémoire de la construction.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
if [ -d /opt/haitamito/.git ]; then git -C /opt/haitamito pull -q --ff-only
else git clone -q --depth 1 -b "$BRANCH" "$REPO" /opt/haitamito; fi
cd /opt/haitamito/invitations
if [ ! -f .env ]; then
  umask 077
  cp .env.example .env.new
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|
s|^APP_SECRET=.*|APP_SECRET=$(openssl rand -hex 32)|
s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$(openssl rand -hex 12)|
s|^ADMIN_EMAIL=.*|ADMIN_EMAIL=$EMAIL|
s|^APP_DOMAIN=.*|APP_DOMAIN=$DOMAIN|
s|^APP_URL=.*|APP_URL=https://$DOMAIN|" .env.new
  mv .env.new .env
fi
echo "Construction du site…"
docker compose --profile caddy build -q
docker compose up -d >/dev/null 2>&1 || { docker compose ps -a; docker compose logs --tail 30; exit 1; }
echo "Site construit et démarré."
}
main </dev/null
REMOTE

say "5/5  Adresse internet"
echo "J'attends que $DOMAIN pointe vers $IP (ajoute la ligne dans GoDaddy)."
READY=
for _ in $(seq 1 120); do
  SEEN=$("${SSH[@]}" "getent ahostsv4 $DOMAIN" </dev/null 2>/dev/null || true)
  if [[ "$SEEN" == "$IP "* ]]; then READY=1; break; fi
  printf .; sleep 15
done
echo
[ -n "$READY" ] || die "$DOMAIN ne pointe pas encore vers $IP. Ajoute la ligne DNS, puis relance le même script."
# Caddy seulement maintenant : il échouerait à obtenir le certificat avant.
"${SSH[@]}" "cd /opt/haitamito/invitations && sudo docker compose --profile caddy up -d" </dev/null >/dev/null 2>&1
for _ in $(seq 1 30); do
  HEALTH=$(curl -fsS -m 8 "https://$DOMAIN/api/health" 2>/dev/null || true)
  if [[ "$HEALTH" == *'"ok":true'* ]]; then
    say "EN LIGNE : https://$DOMAIN"
    echo "Admin : https://$DOMAIN/admin"
    "${SSH[@]}" "sudo grep -E '^ADMIN_(EMAIL|PASSWORD)=' /opt/haitamito/invitations/.env" </dev/null
    echo "Note ce mot de passe en lieu sûr. Ne l'envoie à personne, et coupe-le de tes captures."
    exit 0
  fi
  sleep 6
done
"${SSH[@]}" "cd /opt/haitamito/invitations && sudo docker compose --profile caddy logs --tail 20 caddy" </dev/null || true
die "le site ne répond pas encore en HTTPS. Envoie-moi les lignes ci-dessus."
