# Several installations on one machine (ADR-0032 §12), generic, sourced by install-common.sh and uninstall.sh: whether
# there is room for one more, and what makes production the first one served when they compete. Nothing here changes
# another installation: production gets its own share, the others stay as they are.
#   - Processor: production's user weighs PRODUCTION_CPU_WEIGHT, ten times what systemd gives every other.
#   - Memory: each container has its own cap (app.conf); if the whole machine runs out, production goes last.
#   - Disk: next to another installation, production's home is a disk of its own, a file of PRODUCTION_DISK_GB taken whole
#     when it is installed: whoever fills the machine's disk does not take it, nor does production fill the others'.
# shellcheck shell=bash

SYSTEMD=/etc/systemd/system
DISKS=/var/lib
PRODUCTION_CPU_WEIGHT=1000
PRODUCTION_DISK_GB=15
# What an installation without a disk of its own may come to take: two images, the database with its copies, the photos.
INSTALLATION_DISK_GB=5
# What the machine keeps free once the new one is in: at least this, and the tenth the copies ask for (ADR-0048 §8).
LEFT_DISK_GB=5
LEFT_DISK_PERCENT=10
# For the system and Caddy, besides every installation's cap.
LEFT_MEMORY_MB=512
GB=1000000000

# Root's folders of the other installations made with these scripts, whatever their app.
other_installations() {
  local folder
  for folder in "$(dirname "$DEPLOY_HOME")"/*-deploy; do
    [[ $folder == "$DEPLOY_HOME" || ! -f $folder/app.conf ]] || echo "$folder"
  done
}

# 768m, 2g… in MB.
memory_mb() {
  local number=${1%[kmg]}
  case $1 in
    *k) echo $((number / 1024)) ;;
    *g) echo $((number * 1024)) ;;
    *) echo "$number" ;;
  esac
}

# Apart, so that the tests say what the machine has.
available_memory_mb() { awk '$1 == "MemAvailable:" { print int($2 / 1024) }' /proc/meminfo; }
disk_bytes() { df -B1 --output="$1" -- "$DISKS" | tail -1 | tr -d ' '; }

app_disk() { echo "$DISKS/$APP_NAME-disk.img"; }

# Production next to another installation. On a machine of its own it has the whole disk.
wants_own_disk() {
  [[ ${ENVIRONMENT:-} == produccion && -n $(other_installations) ]]
}

# Before the first install changes anything: the other installations may each come to use their whole cap.
check_room() {
  local folder conf disk_gb=$INSTALLATION_DISK_GB needed available free total left
  # What an install cut halfway already took counts as taken.
  if installation_exists || [[ -f $(app_disk) ]]; then return 0; fi
  needed=$(($(memory_mb "$APP_MEMORY") + LEFT_MEMORY_MB))
  while IFS= read -r folder; do
    [[ -n $folder ]] || continue
    conf=$(sed -n 's/^APP_MEMORY=\([0-9]*[kmg]\)$/\1/p' "$folder/app.conf")
    needed=$((needed + $(memory_mb "${conf:-$APP_MEMORY}")))
  done < <(other_installations)
  available=$(available_memory_mb)
  ((available >= needed)) ||
    fail "No alcanza la memoria para $APP_NAME: hay $available MB libres y hacen falta $needed (lo que pueden llegar a usar esta y las otras instalaciones, más $LEFT_MEMORY_MB MB para el sistema). No cambió nada."
  ! wants_own_disk || disk_gb=$PRODUCTION_DISK_GB
  free=$(disk_bytes avail) total=$(disk_bytes size)
  left=$((total * LEFT_DISK_PERCENT / 100))
  ((left >= LEFT_DISK_GB * GB)) || left=$((LEFT_DISK_GB * GB))
  ((free >= disk_gb * GB + left)) ||
    fail "No alcanza el disco para $APP_NAME: hay $((free / GB)) GB libres y hacen falta $((disk_gb + (left + GB - 1) / GB)) ($disk_gb para esta y el resto para que la máquina no se llene). No cambió nada."
  echo "Lugar: bien (memoria: hay $available MB libres y hacen falta $needed; disco: $disk_gb GB para esta y quedan $((free / GB - disk_gb)))."
}

# Whether every byte of that disk is really taken, after taking again what is not: making its file system, or an
# «fstrim -a», gives blocks back to the machine and leaves the file with holes that anyone could fill.
hold_disk() {
  local size blocks
  size=$(stat -c %s "$1")
  fallocate -l "$size" "$1" 2>/dev/null || return 1
  blocks=$(stat -c %b "$1")
  ((blocks * 512 >= size))
}

mount_unit() { systemd-escape --path --suffix=mount "$APP_HOME"; }

# Production's own disk: a file with every block taken, mounted as its home on each boot. Before its user exists, so its
# home never changes place afterwards. Run again, it takes back what was given up and mounts it; one cut halfway leaves a .new that starts over.
own_disk() {
  local disk unit
  disk=$(app_disk)
  if [[ ! -f $disk ]]; then
    if id "$APP_USER" &>/dev/null || ! wants_own_disk; then return 0; fi
    rm -f -- "${disk:?}.new"
    (umask 077 && fallocate -l "${PRODUCTION_DISK_GB}GB" "$disk.new")
    mkfs.ext4 -q -F -m 0 -E nodiscard "$disk.new"
    hold_disk "$disk.new" ||
      fail "El disco de $APP_NAME no quedó reservado entero ($disk.new): otra instalación podría ocupar su lugar. No instalé nada; mirá el disco de la máquina (df -h $DISKS)."
    mv -f -- "$disk.new" "$disk"
  elif ! hold_disk "$disk"; then
    echo "AVISO: el disco de $APP_NAME ($disk) no está reservado entero y no hay lugar para completarlo: liberá espacio en la máquina y volvé a correr el instalador."
  fi
  unit=$(mount_unit)
  printf '# %s (deploy/install-room.sh): its own disk, which no other installation can fill (ADR-0032 §12).\n[Mount]\nWhat=%s\nWhere=%s\nType=ext4\nOptions=loop\n\n[Install]\nWantedBy=multi-user.target\n' \
    "$APP_NAME" "$disk" "$APP_HOME" >"$SYSTEMD/$unit"
  systemctl daemon-reload
  systemctl enable --quiet "$unit"
  mountpoint -q "$APP_HOME" || systemctl start "$unit"
  echo "Disco propio de $APP_NAME: $disk, que ninguna otra instalación puede ocupar."
}

# The lines of production's user manager, besides the ones every installation has (create_user): without its disk it does
# not start over an empty home, and when the machine's memory runs out the others go first.
production_unit_lines() {
  [[ ${ENVIRONMENT:-} == produccion ]] || return 0
  echo "OOMScoreAdjust=-500"
  [[ ! -f $(app_disk) ]] || printf '[Unit]\nRequiresMountsFor=%s\n' "$APP_HOME"
}

# Production's weight against the other users of the machine when the processor is not enough for all.
processor_priority() {
  local folder
  [[ ${ENVIRONMENT:-} == produccion ]] || return 0
  folder=$SYSTEMD/user-$(app_uid).slice.d
  [[ ! -f $folder/$APP_NAME.conf ]] || return 0
  install -d -m 755 "$folder"
  printf '# %s (ADR-0032 §12): first when the processor is not enough.\n[Slice]\nCPUWeight=%s\n' \
    "$APP_NAME" "$PRODUCTION_CPU_WEIGHT" >"$folder/$APP_NAME.conf"
  systemctl daemon-reload
}
