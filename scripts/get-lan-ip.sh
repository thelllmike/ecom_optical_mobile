#!/usr/bin/env bash
# =============================================================================
# get-lan-ip.sh — Detect Mac LAN IP and print phone-testing instructions
#
# Usage: bash scripts/get-lan-ip.sh
# =============================================================================

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

echo ""
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BOLD}  Mac LAN IP Detector — Anura Optical Dev Setup     ${NC}"
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

DETECTED_IP=""

# Try common interface names: en0 (Wi-Fi), en1, en2
for IFACE in en0 en1 en2 en3; do
  if ifconfig "$IFACE" &>/dev/null; then
    IP=$(ifconfig "$IFACE" 2>/dev/null | grep 'inet ' | grep -v '127.0.0.1' | awk '{print $2}' | head -1)
    if [[ -n "$IP" ]]; then
      DETECTED_IP="$IP"
      IFACE_USED="$IFACE"
      break
    fi
  fi
done

if [[ -z "$DETECTED_IP" ]]; then
  echo -e "${YELLOW}⚠️  Could not detect a LAN IP automatically.${NC}"
  echo ""
  echo "Manual steps:"
  echo "  1. Open System Settings → Network → Wi-Fi → Details"
  echo "  2. Copy the IP address shown under 'IP address'"
  echo "  3. Use that IP in your Capacitor config"
  exit 1
fi

echo -e "  Interface : ${CYAN}${IFACE_USED}${NC}"
echo -e "  LAN IP    : ${GREEN}${BOLD}${DETECTED_IP}${NC}"
echo ""
echo -e "${BOLD}Step 1 — Verify from phone browser first:${NC}"
echo -e "  Open this URL on your phone (same Wi-Fi):"
echo -e "  ${GREEN}http://${DETECTED_IP}/${NC}"
echo ""
echo -e "  If WordPress loads → your Local site is accessible."
echo -e "  If it doesn't → check Local's 'Site Host' setting (below)."
echo ""
echo -e "${BOLD}Step 2 — Set Capacitor to use this IP:${NC}"
echo -e "  ${CYAN}node scripts/set-dev-url.js lan${NC}"
echo -e "  This auto-detects ${DETECTED_IP} and updates capacitor.config.ts"
echo ""
echo -e "${BOLD}Step 3 — Sync and run:${NC}"
echo -e "  ${CYAN}npx cap sync${NC}"
echo -e "  ${CYAN}npx cap open android${NC}  (or ios)"
echo ""
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}IMPORTANT — Local by Flywheel site binding:${NC}"
echo ""
echo "  By default, Local binds to 'localhost' only."
echo "  To access from your phone, you need to:"
echo ""
echo "  Option A (easiest — Local '✓ Enable site-wide SSL'):"
echo "    1. Open Local app → your site → SSL tab"
echo "    2. Click 'Trust' then enable site-wide SSL"
echo "    3. Use ngrok instead (see GUIDE.md Option B)"
echo ""
echo "  Option B (bind to 0.0.0.0 manually):"
echo "    1. Stop your site in Local"
echo "    2. Edit: ~/Library/Application Support/Local/sites/<id>/conf/nginx/site.conf"
echo "    3. Change:  listen 127.0.0.1:10000;"
echo "       To:      listen 0.0.0.0:10000;"  
echo "    4. Restart site"
echo "    5. Use: http://${DETECTED_IP}:10000 in your Capacitor config"
echo ""
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
