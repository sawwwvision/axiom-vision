import json, socketserver, struct, threading, collections, math
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]  # リポジトリの最上位（index.html のある場所）
FILES={'/':'index.html','/index.html':'index.html','/vendor/axiom-link-receiver.js':'vendor/axiom-link-receiver.js'}
ALLOWED={'mix','pace','detail','intensity','coupling','scopelevel','novel','inherit','next','hold','like','rejectscene'}
queue=collections.deque(maxlen=512); lock=threading.Lock()
def string(data,i):
    j=data.index(b'\0',i); return data[i:j].decode('ascii'),(j+4)&~3
def decode(data):
    address,i=string(data,0); tag,i=string(data,i)
    if not address.startswith('/axiom/') or address[7:] not in ALLOWED or tag not in (',f',',i'):return []
    v=struct.unpack_from('>f' if tag==',f' else '>i',data,i)[0]
    return [{'address':address,'value':max(0,min(1,v))}] if math.isfinite(v) else []
class OSC(socketserver.BaseRequestHandler):
    def handle(self):
        try:
            events=decode(self.request[0]);
            with lock:queue.extend(events)
        except (ValueError,UnicodeError,struct.error,IndexError):pass
class HTTP(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host','').split(':')[0] not in ('localhost','127.0.0.1'):
            self.send_error(403);return
        if self.path=='/osc':
            with lock:data=json.dumps(list(queue)).encode();queue.clear()
            mime='application/json'
        elif self.path in FILES:
            f=FILES[self.path];data=(ROOT/f).read_bytes();mime='text/html; charset=utf-8' if f.endswith('.html') else 'text/javascript; charset=utf-8'
        else:self.send_error(404);return
        self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def log_message(self,*args):pass
if __name__=='__main__':
    with socketserver.UDPServer(('127.0.0.1',9000),OSC) as udp, ThreadingHTTPServer(('127.0.0.1',8765),HTTP) as http:
        threading.Thread(target=udp.serve_forever,daemon=True).start();print('AXIOM: http://127.0.0.1:8765 | OSC UDP 127.0.0.1:9000',flush=True)
        try:http.serve_forever()
        except KeyboardInterrupt:pass
        finally:udp.shutdown()
