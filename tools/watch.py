"""Build a file://-friendly chapter player from completed MP4 capture logs."""
import json
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / 'recordings'
movies = []
for key, label in [('adventure-1P', '单人 17 关'), ('adventure-2P', '双人 17 关'), ('classic-1P', '经典三关')]:
    if not (folder / (key + '.mp4')).exists():
        continue
    data = json.loads((folder / (key + '.json')).read_text(encoding='utf8'))
    assert data['state'] == 'won' and not data['cheat']
    movies.append(dict(file=key+'.mp4', label=label, score=data['score'], fps=data['fps'],
                       chapters=data['chapters'], duration=data['frames']/data['fps']))
assert movies, 'Run tests/capture.js first'
page = """<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>马里奥大战FC · 通关录像</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1231;color:#fffdf1;font:16px/1.45 system-ui,'Microsoft YaHei',sans-serif}
main{max-width:1560px;margin:0 auto;padding:4vh 4vw}header,nav,.bar,.row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,.bar,.row{justify-content:space-between}header{border-bottom:3px solid #3a559b;padding-bottom:18px}
h1{margin:0;font-size:clamp(21px,2.3vw,34px);letter-spacing:1px}h1 b{color:#ffdc47}
header img{width:44px;height:44px;object-fit:contain;image-rendering:pixelated}
button,a{font:inherit;color:inherit;cursor:pointer;text-decoration:none}
button{background:#1a2a5e;border:2px solid transparent;padding:8px 14px;border-radius:5px}
button:hover,button:focus-visible{border-color:#65e6ff}button[aria-pressed=true]{color:#10173e;background:#ffdf29;font-weight:800}
section{display:grid;grid-template-columns:minmax(0,1fr) 266px;gap:24px;margin-top:24px}
video{display:block;width:100%;aspect-ratio:16/9;background:#070b20;outline:2px solid #3a559b;border-radius:4px}
.bar{padding:18px 0;color:#afc2ed}.bar b{color:#ffde42;font:bold 19px monospace;letter-spacing:1px}
a{color:#77f4ff}a:hover{text-decoration:underline}
aside{min-height:0;display:flex;flex-direction:column;background:#131e47;border-radius:6px;overflow:hidden}
.row{padding:14px 16px}.row strong{font-size:18px}.row span{color:#adc2f0;font:15px monospace}
#chapters{height:0;flex:1;overflow-y:auto;scrollbar-color:#45629d #152353;padding:0 8px 8px}
#chapters button{display:flex;gap:12px;width:100%;margin-top:3px;padding:9px;font-size:15px;align-items:center;justify-content:space-between;text-align:left}
#chapters time{font:14px monospace;color:#acc7fc}#chapters button[aria-current=true]{color:#6ff4ff;border-left:4px solid #6ff4ff;background:#224281}
#chapters button[aria-current=true] time{color:#6ff4ff}
@media(max-width:860px){main{padding:18px 3vw}section{grid-template-columns:1fr;gap:2px;margin-top:16px}
#chapters{height:auto;max-height:44vh}nav{gap:6px}nav button{padding:7px 9px;font-size:14px}.bar{font-size:14px}}
</style>
<main>
<header><nav><img src="../art/pilot0.png" alt=""><h1><b>马里奥大战FC</b> · 通关录像</h1></nav><nav id="tabs" aria-label="选择录像"></nav></header>
<section>
<div><video controls playsinline preload="metadata" aria-label="通关实录"></video>
<div class="bar"><b id="score"></b><span>720p · 60 帧 / 秒</span><a id="movie">打开 MP4 ↗</a><a href="../index.html">开始游戏 ↗</a></div></div>
<aside><div class="row"><strong>关卡跳转</strong><span id="duration"></span></div><div id="chapters"></div></aside>
</section>
</main>
<script>
const runs=__MOVIES__;
const byId=id=>document.getElementById(id),video=document.querySelector('video');
const stamp=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
let current,active=-1;
function mark(){
  const idx=current.chapters.findLastIndex(ch=>ch.start<=video.currentTime*current.fps+.005);
  if(idx===active)return;
  active=idx;
  const list=byId('chapters');
  Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===idx)));
  const item=list.children[idx];
  if(item&&!list.matches(':hover')){
    const a=item.getBoundingClientRect(),b=list.getBoundingClientRect();
    if(a.bottom>b.bottom||a.top<b.top)list.scrollTop+=a.top-b.top-list.clientHeight*.34;
  }
}
function select(run){
  current=run;active=-1;
  Array.from(byId('tabs').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(runs[i]===run)));
  video.src=run.file;byId('movie').href=run.file;byId('duration').textContent=stamp(run.duration);
  byId('score').textContent='SCORE '+run.score.toLocaleString('en-US');
  const list=byId('chapters');list.replaceChildren();
  run.chapters.forEach(ch=>{
    const btn=document.createElement('button'),time=document.createElement('time');
    time.textContent=stamp(ch.start/run.fps);btn.append(ch.title,time);
    btn.onclick=()=>{video.currentTime=(ch.start+.01)/run.fps;video.play().catch(()=>{});mark()};
    list.append(btn);
  });
  list.scrollTop=0;mark();
}
for(const run of runs){
  const btn=document.createElement('button');btn.textContent=run.label;btn.onclick=()=>select(run);byId('tabs').append(btn);
}
video.ontimeupdate=mark;video.onseeked=mark;select(runs[0]);
</script>
</html>"""
(folder/'index.html').write_text(page.replace('__MOVIES__',json.dumps(movies,ensure_ascii=False)),encoding='utf8')
print(len(movies),'videos',sum(len(m['chapters']) for m in movies),'chapter links')

