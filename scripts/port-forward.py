#!/usr/bin/env python3
"""
port-forward.py — Forward 0.0.0.0:<port> → localhost:10003

Usage:
    python3 scripts/port-forward.py           # forwards 0.0.0.0:8080 → localhost:10003
    python3 scripts/port-forward.py 9090      # forwards 0.0.0.0:9090 → localhost:10003

This is needed because Local by Flywheel binds nginx to 127.0.0.1 only.
The forwarder opens the port on all interfaces so Android emulators
(via 10.0.2.2) and real phones (via LAN IP) can access the WordPress site.

Press Ctrl+C to stop.
"""

import sys
import socket
import threading
import signal

LOCAL_HOST = '127.0.0.1'
LOCAL_PORT = 10003
LISTEN_HOST = '0.0.0.0'
LISTEN_PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

def forward(src, dst, label):
    try:
        while True:
            data = src.recv(4096)
            if not data:
                break
            dst.sendall(data)
    except:
        pass
    finally:
        src.close()
        dst.close()

def handle_client(client_sock):
    try:
        server_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        server_sock.connect((LOCAL_HOST, LOCAL_PORT))
        t1 = threading.Thread(target=forward, args=(client_sock, server_sock, '→'), daemon=True)
        t2 = threading.Thread(target=forward, args=(server_sock, client_sock, '←'), daemon=True)
        t1.start()
        t2.start()
    except ConnectionRefusedError:
        print(f'  ✗ Cannot connect to localhost:{LOCAL_PORT} — is your Local site running?')
        client_sock.close()

def main():
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind((LISTEN_HOST, LISTEN_PORT))
    server.listen(5)

    print()
    print('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    print('  Port Forwarder — Anura Optical Dev')
    print('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    print()
    print(f'  Forwarding:  0.0.0.0:{LISTEN_PORT}  →  localhost:{LOCAL_PORT}')
    print()
    print(f'  Android emulator: http://10.0.2.2:{LISTEN_PORT}')
    print(f'  Real phone (LAN): http://192.168.1.102:{LISTEN_PORT}')
    print(f'  Mac browser:      http://localhost:{LISTEN_PORT}')
    print()
    print('  Press Ctrl+C to stop.')
    print()

    def shutdown(sig, frame):
        print('\n  Stopping port forwarder...')
        server.close()
        sys.exit(0)
    signal.signal(signal.SIGINT, shutdown)

    while True:
        try:
            client, addr = server.accept()
            threading.Thread(target=handle_client, args=(client,), daemon=True).start()
        except OSError:
            break

if __name__ == '__main__':
    main()
