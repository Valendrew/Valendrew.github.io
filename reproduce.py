"""Re-run the CR7 linear-feature sweep locally, without extracting the archive."""
import hashlib, json, sys, zipfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

base = Path(__file__).parent
archive = Path(sys.argv[1])
if hashlib.md5(archive.read_bytes()).hexdigest() != '411d3cf20b9949cdc369b4f7124ea6d3':
    sys.exit('Expected the original CR7-DET v1 zip from Zenodo.')
z = zipfile.ZipFile(archive)
prefix = 'CR7-DET/CR7-DET/'
labels = {}
for i in range(1,601):
    lines = z.read(f'{prefix}label/linear{i}.txt').decode().splitlines()
    labels[i] = [list(map(float,r.split()[1:])) for r in lines if r.startswith('5 ')]
page = """<!doctype html><meta charset="utf-8"><title>Steel sweep</title>
<pre id="report"></pre><script src="models.js"></script><script src="study.js"></script>
<script>
(async()=>{
 const labels=await (await fetch('labels')).json()
 const rows=await study(labels,async id=>{
  report.textContent='Processing linear'+id+' of 600'
  const img=new Image();img.src=id+'.jpg';await img.decode();return img
 })
 const result={images:rows.length,boxes:rows.reduce((n,r)=>n+r.boxes,0),
 table:[0,1,2,3].map(i=>rows[0].runs[i].map((_,k)=>[0,1].map(j=>rows.reduce((n,r)=>n+r.runs[i][k][j],0))))}
 const saved=await (await fetch('steel-summary.json')).json()
 report.textContent=(JSON.stringify(result)===JSON.stringify(saved)?'Match':'Different')+'\\n'+JSON.stringify(result,null,2)
})().catch(err=>report.textContent=String(err))
</script>"""
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path[1:]
        if not path:
            mime, data = 'text/html', page.encode()
        elif path == 'labels':
            mime, data = 'application/json', json.dumps(labels).encode()
        elif path in ('models.js','study.js','steel-summary.json'):
            mime = 'text/javascript' if path.endswith('.js') else 'application/json'
            data = (base / path).read_bytes()
        elif path.endswith('.jpg') and path[:-4].isdigit() and int(path[:-4]) in labels:
            mime, data = 'image/jpeg', z.read(prefix+'image/linear'+path)
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.end_headers()
        self.wfile.write(data)
    def log_message(self,*args):
        pass
print('http://127.0.0.1:8951/',flush=True)
ThreadingHTTPServer(('127.0.0.1',8951),Handler).serve_forever()
