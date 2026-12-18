# Tests of the deploy webhook's verifier (ADR-0032 §4), over a real socket pair as systemd hands it over:
#   python3 -I -B -m unittest discover -s deploy/webhook -p '*_test.py'
import contextlib
import io
import socket
import tempfile
import threading
import time
import unittest
from pathlib import Path

import verify

SECRET = "ab" * 32


def request(home: Path, deploy: list[str], raw: bytes) -> int:
    server, client = socket.socketpair()
    thread = threading.Thread(target=verify.serve, args=(server, home, deploy))
    with contextlib.redirect_stderr(io.StringIO()):
        thread.start()
        client.sendall(raw)
        answer = client.makefile("rb").readline()
        thread.join()
    client.close()
    server.close()
    return int(answer.split()[1])


def signed(timestamp: int, secret: str = SECRET, extra: str = "", method: str = "POST", path: str = "/_deploy") -> bytes:
    lines = [
        f"{method} {path} HTTP/1.1",
        "Host: localhost",
        f"X-Deploy-Timestamp: {timestamp}",
        f"X-Deploy-Signature: {verify.sign(secret, str(timestamp))}",
        "Content-Length: 0",
    ]
    return ("\r\n".join(lines) + extra + "\r\n\r\n").encode()


class VerifyTest(unittest.TestCase):
    def setUp(self) -> None:
        self.dir = tempfile.TemporaryDirectory()
        self.home = Path(self.dir.name)
        (self.home / "env").write_text(f"GOOGLE_CLIENT_ID=\nDEPLOY_WEBHOOK_SECRET={SECRET}\n")
        self.started = self.home / "started"
        self.deploy = ["touch", str(self.started)]

    def tearDown(self) -> None:
        self.dir.cleanup()

    def send(self, raw: bytes, deploy: list[str] | None = None) -> int:
        return request(self.home, deploy or self.deploy, raw)

    def test_a_signed_empty_post_starts_the_deploy(self) -> None:
        self.assertEqual(self.send(signed(int(time.time()))), 202)
        self.assertTrue(self.started.exists())

    def test_a_wrong_signature_is_refused(self) -> None:
        self.assertEqual(self.send(signed(int(time.time()), secret="cd" * 32)), 401)
        raw = signed(int(time.time())).replace(b"X-Deploy-Signature: sha256=", b"X-Deploy-Signature: sha256=0")
        self.assertEqual(self.send(raw), 401)
        self.assertFalse(self.started.exists())

    def test_a_missing_or_malformed_timestamp_is_refused(self) -> None:
        now = int(time.time())
        self.assertEqual(self.send(signed(now).replace(b"X-Deploy-Timestamp", b"X-Other")), 401)
        raw = f"POST /_deploy HTTP/1.1\r\nX-Deploy-Timestamp: 1e9\r\nX-Deploy-Signature: {verify.sign(SECRET, '1e9')}\r\n\r\n"
        self.assertEqual(self.send(raw.encode()), 401)
        self.assertFalse(self.started.exists())

    def test_a_timestamp_more_than_five_minutes_off_is_refused(self) -> None:
        now = int(time.time())
        self.assertEqual(self.send(signed(now - 301)), 401)
        self.assertEqual(self.send(signed(now + 301)), 401)
        self.assertFalse(self.started.exists())

    def test_a_replayed_or_older_request_is_refused(self) -> None:
        now = int(time.time())
        self.assertEqual(self.send(signed(now)), 202)
        self.assertEqual(self.send(signed(now)), 409)
        self.assertEqual(self.send(signed(now - 10)), 409)
        self.assertEqual(self.send(signed(now + 1)), 202)

    def test_only_post_to_deploy_is_accepted(self) -> None:
        now = int(time.time())
        self.assertEqual(self.send(signed(now, method="GET")), 405)
        self.assertEqual(self.send(signed(now, method="PUT")), 405)
        self.assertEqual(self.send(signed(now, path="/_deploy/x")), 404)
        self.assertEqual(self.send(signed(now, path="/_deploy?commit=abc")), 404)
        self.assertFalse(self.started.exists())

    def test_a_body_is_refused_without_reading_it(self) -> None:
        now = int(time.time())
        self.assertEqual(self.send(signed(now).replace(b"Content-Length: 0", b"Content-Length: 5")), 400)
        self.assertEqual(self.send(signed(now, extra="\r\nTransfer-Encoding: chunked")), 400)
        self.assertFalse(self.started.exists())

    def test_without_a_secret_nothing_is_accepted(self) -> None:
        (self.home / "env").write_text("DEPLOY_WEBHOOK_SECRET=\n")
        self.assertEqual(self.send(signed(int(time.time()), secret="")), 503)
        (self.home / "env").unlink()
        self.assertEqual(self.send(signed(int(time.time()), secret="")), 503)
        self.assertFalse(self.started.exists())

    def test_a_deploy_that_cannot_start_answers_500(self) -> None:
        self.assertEqual(self.send(signed(int(time.time())), deploy=["false"]), 500)


if __name__ == "__main__":
    unittest.main()
