#!/usr/bin/env python3
# The deploy webhook's verifier (ADR-0032 §4, ADR-0043 §1). systemd starts one per connection
# (ferrebress-webhook.socket, Accept=yes, only on 127.0.0.1 behind Caddy) with the connection as stdin and
# stdout, and it ends with the answer: nothing resident. It accepts only an empty POST to /_deploy whose
# X-Deploy-Signature is "sha256=" + the HMAC-SHA256 of its X-Deploy-Timestamp (Unix seconds) with
# DEPLOY_WEBHOOK_SECRET of ~/env, at most 5 minutes off and newer than the last one accepted. Then it starts
# ferrebress-deploy.service, which runs switch.sh with no arguments: a request never chooses what is deployed.
# Python's standard library only.
import fcntl
import hashlib
import hmac
import http.server
import re
import socket
import subprocess
import sys
import time
from pathlib import Path

SECRET_NAME = "DEPLOY_WEBHOOK_SECRET"
MAX_SKEW = 300
LAST_ACCEPTED = ".local/state/ferrebress-webhook/last"
DEPLOY = ["systemctl", "--user", "start", "--no-block", "ferrebress-deploy.service"]


def sign(secret: str, timestamp: str) -> str:
    return "sha256=" + hmac.new(secret.encode(), timestamp.encode(), hashlib.sha256).hexdigest()


# Only its own line of env: the rest of the app's secrets never reach this process.
def read_secret(home: Path) -> str:
    env = home / "env"
    for line in env.read_text().splitlines() if env.is_file() else []:
        if line.startswith(SECRET_NAME + "="):
            return line[len(SECRET_NAME) + 1 :].strip()
    return ""


# Replay protection: the timestamp must be newer than the last accepted, checked and saved under a lock.
def claim(home: Path, timestamp: int) -> bool:
    path = home / LAST_ACCEPTED
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with open(path, "a+") as file:
        fcntl.flock(file, fcntl.LOCK_EX)
        file.seek(0)
        last = file.read().strip()
        if last.isdigit() and timestamp <= int(last):
            return False
        file.truncate(0)
        file.write(str(timestamp))
        return True


def is_signed(headers, secret: str, now: float) -> bool:
    timestamp = headers.get("X-Deploy-Timestamp", "")
    given = headers.get("X-Deploy-Signature", "").encode("latin-1")
    if not re.fullmatch(r"[0-9]{1,12}", timestamp):
        return False
    # Constant time: the comparison does not reveal how much of a forged signature was right.
    return hmac.compare_digest(given, sign(secret, timestamp).encode()) and abs(now - int(timestamp)) <= MAX_SKEW


# The HTTP status for a request; 202 only when it is accepted (and claimed).
def verdict(method: str, path: str, headers, home: Path, now: float) -> int:
    if path != "/_deploy":
        return 404
    if method != "POST":
        return 405
    if headers.get("Transfer-Encoding") or headers.get("Content-Length", "0") != "0":
        return 400
    secret = read_secret(home)
    if len(secret) < 32:
        return 503
    if not is_signed(headers, secret, now):
        return 401
    return 202 if claim(home, int(headers["X-Deploy-Timestamp"])) else 409


def serve(connection: socket.socket, home: Path, deploy: list[str]) -> None:
    class Handler(http.server.BaseHTTPRequestHandler):
        timeout = 10

        def answer(self) -> None:
            status = verdict(self.command, self.path, self.headers, home, time.time())
            if status == 202:
                done = subprocess.run(deploy, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, check=False)
                status = 202 if done.returncode == 0 else 500
            self.send_response(status)
            self.send_header("Content-Length", "0")
            self.end_headers()

        do_GET = do_HEAD = do_POST = do_PUT = do_PATCH = do_DELETE = do_OPTIONS = answer

    Handler(connection, ("127.0.0.1", 0), None)


if __name__ == "__main__":
    serve(socket.socket(fileno=sys.stdin.fileno()), Path.home(), DEPLOY)
