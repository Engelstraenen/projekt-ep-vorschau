#!/usr/bin/env python3
"""Einfacher Fake-SMTP-Server für lokale Tests (kein TLS, beliebige Anmeldung). Speichert jede Mail als Datei."""
import socket, threading, sys, os, time
HOST, PORT = '127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 2526
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/ws14/tests/mails'
os.makedirs(OUT, exist_ok=True)

def handle(c):
    f = c.makefile('rb')
    def send(s): c.sendall((s + '\r\n').encode())
    send('220 fake.local ESMTP')
    data_mode = False; buf = []
    while True:
        line = f.readline()
        if not line: break
        if data_mode:
            if line in (b'.\r\n', b'.\n'):
                data_mode = False
                name = os.path.join(OUT, f'mail-{time.time_ns()}.eml')
                open(name, 'wb').write(b''.join(buf)); buf = []
                send('250 OK queued')
            else:
                buf.append(line)
            continue
        cmd = line.decode('utf-8', 'replace').strip()
        up = cmd.upper()
        if up.startswith('EHLO') or up.startswith('HELO'):
            c.sendall(b'250-fake.local\r\n250 AUTH LOGIN PLAIN\r\n')
        elif up.startswith('AUTH LOGIN'):
            send('334 VXNlcm5hbWU6'); f.readline(); send('334 UGFzc3dvcmQ6'); f.readline(); send('235 Authentication successful')
        elif up.startswith('MAIL FROM') or up.startswith('RCPT TO'):
            send('250 OK')
        elif up == 'DATA':
            data_mode = True; send('354 End data with <CR><LF>.<CR><LF>')
        elif up == 'QUIT':
            send('221 Bye'); break
        else:
            send('250 OK')
    c.close()

s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind((HOST, PORT)); s.listen(20)
print('fake smtp on', PORT, flush=True)
while True:
    c, _ = s.accept()
    threading.Thread(target=handle, args=(c,), daemon=True).start()
