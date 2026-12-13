from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os
os.chdir(Path(__file__).parent)
print("http://127.0.0.1:8953/",flush=True)
ThreadingHTTPServer(("127.0.0.1",8953),SimpleHTTPRequestHandler).serve_forever()
