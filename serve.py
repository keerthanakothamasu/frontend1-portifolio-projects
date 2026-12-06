from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import unquote, urlsplit

work = Path(__file__).resolve().parent
projects = work
dist = projects / 'dist'

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path == '/':
            file = dist / 'index.html'
        elif path == '/api/products':
            file = projects / 'products.json'
        elif path.rstrip('/') in {'/storefront', '/job-tracker', '/campus-events',
                                   '/campus-events/design', '/campus-events/community', '/campus-events/music'}:
            file = dist / 'index.html'
        elif path.startswith(('/assets/', '/images/')):
            file = (dist / path.lstrip('/')).resolve()
            if not file.is_relative_to(dist):
                self.send_error(404)
                return
        else:
            self.send_error(404)
            return
        if not file.is_file():
            self.send_error(404)
            return
        data = file.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', guess_type(file.name)[0] or 'application/octet-stream')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'private, no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', 3000), Handler).serve_forever()
