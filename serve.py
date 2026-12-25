from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent/'dist')
class Site(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        file=super().translate_path(path)
        if not os.path.exists(file) and os.path.isfile(file+'.html'):return file+'.html'
        return file
ThreadingHTTPServer(('127.0.0.1',5111),Site).serve_forever()
