# cu.sh out ; shots spread over 4 browsers
cd "$(dirname "$0")"; o=$1; shift; i=0; for a in "$@"; do w=${a%%,*}; case $w in bang|nubi) k=0;; band|chuk) k=1;; yeong|nugu) k=2;; *) k=3;; esac; Q[$k]="${Q[$k]} $a"; done
for k in 0 1 2 3; do [ -n "${Q[$k]}" ] && ( s=$SECONDS; timeout 100 node cu.mjs $o ${Q[$k]} > /tmp/cu$k.log 2>&1; echo "group $k exit $? $((SECONDS-s))s $(tail -c 300 /tmp/cu$k.log)" ) & done; wait
