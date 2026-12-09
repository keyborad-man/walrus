#!/usr/bin/env bash
# Walrus Linux host memory optimizer for Don't Starve Together servers.
# Enables Kernel Samepage Merging (KSM) to deduplicate identical Master/Caves pages
# and configures ZSTD zram compressed swap (higher priority than slow disk swap).
#
# Usage:
#   sudo bash docker/optimize-host.sh            # Apply & persist across reboots
#   sudo bash docker/optimize-host.sh --status   # Show current KSM & zram status
#   sudo bash docker/optimize-host.sh --revert   # Disable & remove persistent configs
set -euo pipefail

KSM_DIR="/sys/kernel/mm/ksm"
KSM_TMPFILES="/etc/tmpfiles.d/walrus-ksm.conf"
SYSCTL_FILE="/etc/sysctl.d/99-walrus-memopt.conf"
ZRAM_HELPER="/usr/local/sbin/walrus-zram-setup.sh"
ZRAM_SERVICE="/etc/systemd/system/walrus-zram.service"

show_status() {
  echo "=== Memory & Swap ==="
  free -h
  echo ""
  swapon --show || true
  echo ""
  echo "=== KSM ==="
  if [ -d "${KSM_DIR}" ]; then
    local run sharing shared pagesize sharing_mb
    run="$(cat "${KSM_DIR}/run")"
    sharing="$(cat "${KSM_DIR}/pages_sharing")"
    shared="$(cat "${KSM_DIR}/pages_shared")"
    pagesize="$(getconf PAGESIZE || echo 4096)"
    sharing_mb="$(( sharing * pagesize / 1024 / 1024 ))"
    echo "run=${run} pages_shared=${shared} pages_sharing=${sharing} (saved ~${sharing_mb} MB)"
  else
    echo "KSM not supported by this kernel."
  fi
  if [ -f /sys/block/zram0/mm_stat ]; then
    echo ""
    echo "=== zram0 mm_stat ==="
    awk '{ printf "orig=%.1fMB compr=%.1fMB mem_used=%.1fMB\n", $1/1048576, $2/1048576, $3/1048576 }' /sys/block/zram0/mm_stat
  fi
}

require_root() {
  if [ "${EUID:-$(id -u)}" -ne 0 ]; then
    echo "Please run as root (e.g. sudo bash $0 $*)" >&2
    exit 1
  fi
}

revert_all() {
  require_root
  echo "[walrus] Reverting host KSM & zram configuration..."
  if [ -f "${KSM_DIR}/run" ]; then
    echo 0 > "${KSM_DIR}/run"
  fi
  rm -f "${KSM_TMPFILES}" "${SYSCTL_FILE}"
  if command -v systemctl >/dev/null 2>&1; then
    systemctl disable --now walrus-zram.service 2>/dev/null || true
    rm -f "${ZRAM_SERVICE}"
    systemctl daemon-reload 2>/dev/null || true
  fi
  rm -f "${ZRAM_HELPER}"
  if swapon --show=NAME --noheadings | grep -qx "/dev/zram0"; then
    swapoff /dev/zram0 || true
  fi
  if [ -f /sys/block/zram0/reset ]; then
    echo 1 > /sys/block/zram0/reset || true
  fi
  sysctl --system >/dev/null 2>&1 || true
  echo "[walrus] Reverted."
  show_status
}

compute_zram_bytes() {
  local mem_kb size_mb
  if [ -n "${ZRAM_SIZE_MB:-}" ]; then
    size_mb="${ZRAM_SIZE_MB}"
  else
    mem_kb="$(awk '/^MemTotal:/ { print $2 }' /proc/meminfo)"
    size_mb="$(( mem_kb / 1024 / 2 ))"
    if [ "${size_mb}" -lt 512 ]; then size_mb=512; fi
    if [ "${size_mb}" -gt 8192 ]; then size_mb=8192; fi
  fi
  echo "$(( size_mb * 1024 * 1024 ))"
}

apply_ksm() {
  if [ ! -d "${KSM_DIR}" ]; then
    echo "[walrus] Kernel KSM sysfs not found; skipping KSM."
    return
  fi
  echo "[walrus] Enabling Linux KSM (Kernel Samepage Merging)..."
  echo 2000 > "${KSM_DIR}/pages_to_scan"
  echo 20 > "${KSM_DIR}/sleep_millisecs"
  if [ -f "${KSM_DIR}/merge_across_nodes" ]; then
    echo 1 > "${KSM_DIR}/merge_across_nodes"
  fi
  echo 1 > "${KSM_DIR}/run"

  mkdir -p /etc/tmpfiles.d
  cat > "${KSM_TMPFILES}" << 'EOF'
w /sys/kernel/mm/ksm/pages_to_scan - - - - 2000
w /sys/kernel/mm/ksm/sleep_millisecs - - - - 20
w /sys/kernel/mm/ksm/run - - - - 1
EOF
}

apply_zram() {
  if ! modprobe zram 2>/dev/null; then
    echo "[walrus] zram kernel module unavailable; skipping zram."
    return
  fi
  local zram_bytes
  zram_bytes="$(compute_zram_bytes)"
  local zram_mb="$(( zram_bytes / 1024 / 1024 ))"

  mkdir -p /usr/local/sbin
  cat > "${ZRAM_HELPER}" << EOF
#!/usr/bin/env bash
set -euo pipefail
modprobe zram num_devices=1
if swapon --show=NAME --noheadings | grep -qx "/dev/zram0"; then
  exit 0
fi
if [ ! -b /dev/zram0 ] && [ -e /sys/class/zram-control/hot_add ]; then
  cat /sys/class/zram-control/hot_add >/dev/null
fi
echo 1 > /sys/block/zram0/reset
if grep -qw zstd /sys/block/zram0/comp_algorithm 2>/dev/null; then
  echo zstd > /sys/block/zram0/comp_algorithm
elif grep -qw lz4 /sys/block/zram0/comp_algorithm 2>/dev/null; then
  echo lz4 > /sys/block/zram0/comp_algorithm
fi
echo ${zram_bytes} > /sys/block/zram0/disksize
mkswap /dev/zram0 >/dev/null
swapon -p 100 /dev/zram0
EOF
  chmod +x "${ZRAM_HELPER}"

  if swapon --show=NAME --noheadings | grep -qx "/dev/zram0"; then
    echo "[walrus] /dev/zram0 is already active; skipping re-init."
  else
    echo "[walrus] Enabling ZSTD zram (${zram_mb} MB, priority 100)..."
    "${ZRAM_HELPER}"
  fi

  mkdir -p /etc/sysctl.d
  cat > "${SYSCTL_FILE}" << 'EOF'
# Walrus zram tuning: prefer fast in-RAM compressed swap without read-ahead waste.
vm.swappiness = 60
vm.page-cluster = 0
vm.watermark_boost_factor = 0
EOF
  sysctl -p "${SYSCTL_FILE}" >/dev/null 2>&1 || true

  if command -v systemctl >/dev/null 2>&1; then
    cat > "${ZRAM_SERVICE}" << EOF
[Unit]
Description=Walrus zram compressed swap
After=local-fs.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=${ZRAM_HELPER}
ExecStop=/sbin/swapoff /dev/zram0

[Install]
WantedBy=multi-user.target
EOF
    systemctl daemon-reload
    systemctl enable walrus-zram.service >/dev/null 2>&1 || true
  fi
}

case "${1:-}" in
  --status)
    show_status
    ;;
  --revert)
    revert_all
    ;;
  "")
    require_root
    apply_ksm
    apply_zram
    echo ""
    echo "[walrus] Host memory optimization applied and persisted."
    show_status
    ;;
  *)
    echo "Usage: $0 [--status | --revert]" >&2
    exit 1
    ;;
esac
