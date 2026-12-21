#!/bin/sh
# Outbound firewall for Verse Compass on a shared server (deploy/compose.shared-proxy.yml).
# Run it as root, from the project folder:
#
#     sudo sh deploy/firewall.sh            apply now
#     sudo sh deploy/firewall.sh --install  apply now and again every time Docker starts
#     sudo sh deploy/firewall.sh --remove   take every rule out
#
# The site itself has no route out: its networks are internal. Only the API gateway sits on
# versecompass-egress, and from there it can only:
#   - answer what came to it, and ask DNS;
#   - open HTTPS (port 443) to public addresses, which is all the Claude API needs.
# None of the three networks can open connections to the server itself (SSH included), and
# from the network shared with the proxy, the site cannot open connections to the proxy: it
# only answers the proxy's requests.
set -eu

CHAIN=VERSECOMPASS-EGRESS
EGRESS=172.31.254.0/24      # versecompass-egress: the API gateway only
INTERNAL=172.31.255.0/24    # versecompass-internal: the site and the API gateway
GUESTS=172.31.253.128/25    # where Docker places guest sites on proxy-convidados
PROXY_IP=172.31.253.2       # the proxy's fixed address on proxy-convidados
PRIVATE="0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 192.0.0.0/24 192.168.0.0/16 198.18.0.0/15 224.0.0.0/3"

if [ "$(id -u)" -ne 0 ]; then
	echo "Run as root: sudo sh $0 $*" >&2
	exit 1
fi

# Adds a rule at the top of a chain unless it is already there.
ensure() {
	chain=$1
	shift
	iptables -w -C "$chain" "$@" 2>/dev/null || iptables -w -I "$chain" "$@"
}

# Deletes every copy of a rule.
drop() {
	chain=$1
	shift
	while iptables -w -D "$chain" "$@" 2>/dev/null; do :; done
}

# Builds the rules in a new chain and only then swaps it in, so traffic is never let through
# by a half-built or empty chain.
apply() {
	new="$CHAIN-NEW"
	iptables -w -N "$new" 2>/dev/null || iptables -w -F "$new"
	iptables -w -A "$new" -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
	iptables -w -A "$new" -p udp --dport 53 -j RETURN
	iptables -w -A "$new" -p tcp --dport 53 -j RETURN
	for net in $PRIVATE; do
		iptables -w -A "$new" -d "$net" -j REJECT
	done
	iptables -w -A "$new" -p tcp --dport 443 -j RETURN
	iptables -w -A "$new" -j REJECT

	iptables -w -N DOCKER-USER 2>/dev/null || true
	ensure DOCKER-USER -s "$EGRESS" -j "$new"
	drop DOCKER-USER -s "$EGRESS" -j "$CHAIN"
	if iptables -w -F "$CHAIN" 2>/dev/null; then
		iptables -w -X "$CHAIN"
	fi
	iptables -w -E "$new" "$CHAIN"

	ensure DOCKER-USER -s "$GUESTS" -d "$PROXY_IP" -m conntrack --ctstate NEW -j REJECT
	for net in "$EGRESS" "$INTERNAL" "$GUESTS"; do
		ensure INPUT -s "$net" -m conntrack --ctstate NEW -j REJECT
	done
	echo "Verse Compass firewall on."
}

remove() {
	drop DOCKER-USER -s "$EGRESS" -j "$CHAIN"
	drop DOCKER-USER -s "$EGRESS" -j "$CHAIN-NEW"
	drop DOCKER-USER -s "$GUESTS" -d "$PROXY_IP" -m conntrack --ctstate NEW -j REJECT
	for net in "$EGRESS" "$INTERNAL" "$GUESTS"; do
		drop INPUT -s "$net" -m conntrack --ctstate NEW -j REJECT
	done
	for chain in "$CHAIN" "$CHAIN-NEW"; do
		if iptables -w -F "$chain" 2>/dev/null; then
			iptables -w -X "$chain"
		fi
	done
	systemctl disable versecompass-firewall.service 2>/dev/null || true
	rm -f /etc/systemd/system/versecompass-firewall.service /usr/local/sbin/versecompass-firewall
	systemctl daemon-reload 2>/dev/null || true
	echo "Verse Compass firewall off."
}

install_service() {
	install -m 0755 "$0" /usr/local/sbin/versecompass-firewall
	cat > /etc/systemd/system/versecompass-firewall.service <<'UNIT'
[Unit]
Description=Verse Compass: outbound firewall for its containers
After=docker.service ufw.service
Requires=docker.service
PartOf=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/versecompass-firewall
RemainAfterExit=yes

[Install]
WantedBy=docker.service
UNIT
	systemctl daemon-reload
	systemctl enable versecompass-firewall.service
	apply
}

case "${1:-}" in
	"") apply ;;
	--install) install_service ;;
	--remove) remove ;;
	*) echo "Use: $0 [--install | --remove]" >&2; exit 2 ;;
esac
