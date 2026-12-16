"""Two-player home LAN server for a trusted, private Wi-Fi. No relay accounts."""
import json
import secrets
import socket
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUBLIC = Path(__file__).resolve().parents[1] / 'dist'


class Rooms:
    def __init__(self):
        self.rooms = {}
        self.lock = threading.Lock()

    def update(self, data):
        if not isinstance(data, dict):
            raise ValueError()
        with self.lock:
            return self._exchange(data, time.monotonic())

    def _exchange(self, data, now):
        for code, room in list(self.rooms.items()):
            if now-room['born'] > (7200 if len(room['players']) == 2 else 180):
                del self.rooms[code]
            elif any(now-p['seen'] > 25 for p in room['players']):
                del self.rooms[code]
        if 'token' in data:
            for code, room in self.rooms.items():
                ps = room['players']
                for idx, p in enumerate(ps):
                    if p['token'] != data['token']:
                        continue
                    if data.get('leave'):
                        del self.rooms[code]
                        return {'closed': True}
                    pose = data.get('pose')
                    if pose is not None:
                        limits = (3150, 2350, 6284, 15, 65535, 4)
                        if not isinstance(pose, list) or len(pose) != 6:
                            raise ValueError()
                        for i, (value, limit) in enumerate(zip(pose, limits)):
                            if type(value) is not int or abs(value)>limit or (i>=3 and value<0):
                                raise ValueError()
                        p['pose'] = pose
                    p['seen'] = now
                    return {'ready': len(ps)==2, 'pose': ps[1-idx]['pose'] if len(ps)==2 else None}
            return {'closed': True}
        role, code = data.get('role'), data.get('join')
        if type(role) is not int or role not in (0, 1) or not isinstance(code,str):
            raise ValueError()
        if not code:
            if len(self.rooms)>=12:
                raise ValueError()
            while True:
                code = f'{secrets.randbelow(10**10):010d}'
                if code not in self.rooms:
                    break
            self.rooms[code] = {'born':now,'players':[]}
        if code not in self.rooms:
            raise ValueError()
        players = self.rooms[code]['players']
        if len(players)>=2 or any(p['role']==role for p in players):
            raise ValueError()
        token = secrets.token_urlsafe(26)
        players.append({'role':role, 'token':token, 'pose':None, 'seen':now})
        return {'token':token,'code':code}


class Game(SimpleHTTPRequestHandler):
    rooms = Rooms()
    allowed = set()

    def __init__(self,*args,**kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def log_message(self,*args):
        pass

    def list_directory(self,path):
        self.send_error(404)

    def do_POST(self):
        if self.path!='/__family' or self.headers.get_content_type()!='application/json':
            self.send_error(404)
            return
        if self.headers.get('Origin') not in self.allowed:
            self.send_error(403)
            return
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0<size<=512:
                raise ValueError()
            data = self.rooms.update(json.loads(self.rfile.read(size)))
        except (ValueError,TypeError):
            self.send_error(400)
            return
        output = json.dumps(data).encode()
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(output)))
        self.end_headers()
        self.wfile.write(output)


def start():
    # Query local routing only. No packets are sent by a UDP connect().
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(('192.0.2.1',80))
        host = s.getsockname()[0]
    import ipaddress
    if not ipaddress.ip_address(host).is_private:
        raise SystemExit('请先连接家庭 Wi-Fi。')
    with ThreadingHTTPServer((host,8765),Game) as server:
        address = 'http://'+host+':'+str(server.server_port)
        Game.allowed = {address}
        print('请在同一家庭 Wi-Fi 下的两台设备打开以下地址')
        print(address+'/?home')
        print('分别选择伊泽和麦琪，进入自由探索，点击双人同行。')
        print('此模式使用局域网明文 HTTP，仅限可信家庭网络。按 Control+C 关闭。')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    start()
