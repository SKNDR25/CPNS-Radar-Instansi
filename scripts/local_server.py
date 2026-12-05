import http.server
import json
import os
import socket
import socketserver
import ssl
import urllib.request

PORT = 4175
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EVENT_ID = "01a1f6d0-b9de-7098-8ffc-ea929f5ad285"
BKN_API_URL = f"https://api-rekrutmen.bkn.go.id/portal/api/spf/{EVENT_ID}"


class RadarRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/bkn":
            self.handle_bkn_proxy()
            return
        super().do_GET()

    def handle_bkn_proxy(self):
        try:
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            req = urllib.request.Request(
                BKN_API_URL,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Origin": "https://sscasn.bkn.go.id",
                    "Referer": "https://sscasn.bkn.go.id/",
                },
            )
            with urllib.request.urlopen(req, context=ctx, timeout=60) as resp:
                body = resp.read()
                self.send_response(resp.status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(body)
        except Exception as exc:
            err_body = json.dumps({"error": True, "message": str(exc)}).encode("utf-8")
            self.send_response(500)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(err_body)

    def log_message(self, format, *args):
        pass


def is_port_in_use(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    if is_port_in_use(PORT):
        raise SystemExit(0)
    with ReusableTCPServer(("127.0.0.1", PORT), RadarRequestHandler) as httpd:
        httpd.serve_forever()
