#!/usr/bin/env python3
"""Solana Token Checker - tiny local server. Keyless: CoinGecko onchain data via the public
GeckoTerminal API, plus read-only Solana mainnet RPC. Built 8-9 Dec 2026 for the Long Tail hackathon."""
import json, time, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
GT = "https://api.geckoterminal.com/api/v2"
RPC = "https://api.mainnet-beta.solana.com"
RPC_OK = {"getAccountInfo", "getTokenSupply", "getTokenLargestAccounts"}
CACHE = {}
def fetch(url, body=None):
    k = url + (body or "")
    if k in CACHE and time.time() - CACHE[k][0] < 60: return CACHE[k][1]
    req = urllib.request.Request(url, data=body.encode() if body else None,
        headers={"accept": "application/json", "content-type": "application/json", "user-agent": "sol-token-checker/0.1"})
    for i in range(2):
        try:
            with urllib.request.urlopen(req, timeout=20) as r: res = (r.status, r.read())
        except urllib.error.HTTPError as e: res = (e.code, e.read())
        except Exception as e: res = (599, json.dumps({"error": str(e)}).encode())
        if res[0] != 429: break
        time.sleep(2)
    if res[0] == 200: CACHE[k] = (time.time(), res)
    return res
class H(SimpleHTTPRequestHandler):
    def send_json(self, code, data):
        self.send_response(200); self.send_header("content-type", "application/json")
        self.send_header("x-upstream-status", str(code)); self.end_headers(); self.wfile.write(data)
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/gt":
            p = parse_qs(u.query).get("path", [""])[0]
            if not p.startswith(("/networks/solana/", "/simple/networks/solana/")):
                return self.send_json(400, b'{"error":"path not allowed"}')
            return self.send_json(*fetch(GT + p))
        return super().do_GET()
    def do_POST(self):
        if self.path != "/api/rpc": return self.send_error(404)
        body = self.rfile.read(int(self.headers.get("content-length", 0))).decode()
        if json.loads(body).get("method") not in RPC_OK: return self.send_json(400, b'{"error":"method not allowed"}')
        return self.send_json(*fetch(RPC, body))
    def log_message(self, *a): pass
if __name__ == "__main__":
    import os, sys; os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
    print(f"http://127.0.0.1:{port}"); ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
