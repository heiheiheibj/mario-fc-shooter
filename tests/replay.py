"""Generate a temporary offline visual regression page using the release renderer."""
from pathlib import Path
from base64 import b64encode
import json
root=Path(__file__).resolve().parent.parent
src=root/'src'
import sys
sys.path.insert(0,str(root/'tools'))
from guests import include_guests
scripts='\n'.join((src/f'{i}.js').read_text(encoding='utf8') for i in ('chars','game','arcade','ground','flightwing','maze','fights','mix','voices','music','sound','render','scenes','fightart','mixart','interface','pwa','main'))
pilot='\n'.join((root/'tests'/name).read_text(encoding='utf8') for name in ['pilot.js','runner.js'])
start='requestAnimationFrame(loop);\n  if(hosted)requestAnimationFrame(()=>setTimeout(prepareOffline,0));\n}).catch'
assert scripts.count(start)==1, 'Check the game bootstrap before building the replay'
scripts=scripts.replace(start,'runPreview();\n}).catch')
assets={p.stem:b64encode(p.read_bytes()).decode('utf8') for p in (root/'art').glob('*.png')}
guests=include_guests(assets)
preview="""
function runPreview(){
  game.best=0;
  game.record=game.store=()=>{};game.book={};
  game.sound=()=>{};
  const [players,stage,frame,input]=location.search.slice(1).split(',');
  const [count,target,when]=[players,stage,frame].map(Number);
  const idle=new Set();
  T=140;
  if(count===0){
    if(target===1)game.state='help';
  }else if(input==='chapter'){
    game.start(count,'practice',target);
    for(let i=0;i<when&&game.state==='play';i++){
      game.update(game.mode==='vertical'?drive(game):game.mode==='maze'?navigate(game):runner(game));T++;
    }
  }else{
    game.start(count);
    let i=0;
    while(i++<15000&&game.state==='play'){
      if(game.stage===target&&((when<0&&game.tick>=-when)||(when>=0&&game.boss&&game.boss.t>=when)))break;
      game.update(input==='idle'?idle:drive(game));T++;
    }
    if(input==='pause')game.pause();
  }
  relayout();render();
  // Resizing clears the canvas. The release draws the next frame automatically.
  window.addEventListener('resize',render);
  document.addEventListener('fullscreenchange',render);
  document.title='马里奥大战FC · '+(game.paused?'paused':game.state)+' '+game.stage+' / '+(game.tick||0)+' / '+(game.boss?.t||0);
}
"""
html=(src/'template.html').read_text(encoding='utf8').replace('ICON_BASE64',assets['pilot0']).replace('ASSET_FILES',json.dumps(assets)).replace('GUEST_NAMES',json.dumps(guests,ensure_ascii=False)).replace('MUSIC_FILES','{}').replace('JS_SOURCE',scripts+'\n'+pilot+'\n'+preview)
html='\n'.join(line for line in html.splitlines() if not line.startswith(('<link rel="manifest"', '<link rel="apple-touch-icon"')))
(root/'preview').mkdir(exist_ok=True)
(root/'preview'/'replay.html').write_text(html,encoding='utf8')
