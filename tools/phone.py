"""Show a local QR code and serve only the bundled game until the window closes."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import ip_address, ip_network
from pathlib import Path
from secrets import token_urlsafe
import socket
from threading import Thread

ROOT = Path(__file__).resolve().parent.parent
LAN = tuple(map(ip_network, ('192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12')))


def addresses():
    hosts = socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET, socket.SOCK_STREAM)
    ips = sorted({ip_address(host[4][0]) for host in hosts})
    return [str(ip) for net in LAN for ip in ips if ip in net]


class GamePage(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != self.server.route:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(self.server.game)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(self.server.game)

    def log_message(self, *args):
        pass


def serve(host, port=0):
    game = (ROOT / 'index.html').read_bytes()
    server = ThreadingHTTPServer((host, port), GamePage)
    server.game = game
    server.route = '/' + token_urlsafe(9)
    Thread(target=server.serve_forever, kwargs={'poll_interval': .1}, daemon=True).start()
    return server, f'http://{host}:{server.server_port}{server.route}'


def qr_matrix(url):
    try:
        from qrcode import QRCode
    except ImportError:
        return None
    qr = QRCode(border=4)
    qr.add_data(url)
    return qr.get_matrix()


def main():
    import tkinter as tk
    from tkinter import messagebox, ttk

    root = tk.Tk()
    root.title('马里奥大战FC · 17 关扫码玩')
    root.configure(bg='#10173e', padx=26, pady=22)
    root.resizable(False, False)
    hosts = addresses()
    if not hosts:
        messagebox.showinfo('马里奥大战FC', '没有找到局域网地址，请将电脑和手机连接到同一个路由器后再试。')
        root.destroy()
        return
    server = None

    def stop():
        nonlocal server
        if server:
            server.shutdown()
            server.server_close()
            server = None

    def connect(event=None):
        nonlocal server
        stop()
        code.delete('all')
        link.set('')
        try:
            # Keep the same browser origin for local high scores when possible.
            try:
                server, url = serve(host.get(), 18764)
            except OSError:
                server, url = serve(host.get())
        except OSError as exc:
            messagebox.showerror('无法启动游戏页面', str(exc))
            return
        link.set(url)
        matrix = qr_matrix(url)
        if matrix is None:
            code.create_text(130, 130, text='请在手机浏览器中\n输入下方地址', justify='center',
                             fill='#10173e', font=('Microsoft YaHei', 15, 'bold'))
            return
        size = 260 // len(matrix)
        offset = (260 - size * len(matrix)) // 2
        for y, row in enumerate(matrix):
            for x, dark in enumerate(row):
                if dark:
                    a, b = offset+x*size, offset+y*size
                    code.create_rectangle(a, b, a+size, b+size, fill='#10173e', outline='')

    def label(text, color='#fffdec', size=11):
        tk.Label(root, text=text, bg='#10173e', fg=color,
                 font=('Microsoft YaHei', size, 'bold')).pack(pady=4)

    label('马里奥大战FC', '#ffdf29', 21)
    label('手机连接同一局域网，扫码打开游戏')
    code = tk.Canvas(root, width=260, height=260, bg='white', highlightthickness=0)
    code.pack(pady=12)
    link = tk.StringVar()
    ttk.Entry(root, textvariable=link, state='readonly', width=46, justify='center').pack()
    host = tk.StringVar(value=hosts[0])
    if len(hosts) > 1:
        label('扫码打不开时，切换电脑的局域网地址再试', '#69f7ff', 10)
        options = ttk.Combobox(root, values=hosts, textvariable=host, state='readonly')
        options.pack(pady=3)
        options.bind('<<ComboboxSelected>>', connect)
    label('经典主线 · 按住拖动，自动连射和投弹')
    label('复古挑战 · 左手方向，右手跳跃和射击')
    ttk.Button(root, text='停止共享并退出', command=root.destroy).pack(pady=8)
    try:
        connect()
        root.mainloop()
    finally:
        stop()


if __name__ == '__main__':
    main()
