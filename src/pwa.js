const installInfo=document.getElementById('installInfo');
const installNow=document.getElementById('installNow');
const offlineStatus=document.getElementById('offlineStatus');
const standalone=matchMedia('(display-mode: standalone)');
const hosted=location.protocol.startsWith('http')&&window.isSecureContext&&'serviceWorker' in navigator&&Object.keys(MUSIC).length>0;
let installed=!!navigator.standalone||standalone.matches,installPrompt=null;

function showInstall(){
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  document.getElementById('installSteps').textContent=installPrompt?
    '安装后，可以从桌面或主屏幕直接打开游戏。':ios?
    '在 Safari 点「分享」→「添加到主屏幕」，打开「作为 Web App 打开」并点「添加」。':
    '在浏览器菜单中选择「安装应用」或「添加到主屏幕」。电脑也可以点地址栏右侧的安装图标。';
  installNow.hidden=!installPrompt;
  installInfo.showModal();
}
if(hosted){
  document.getElementById('closeInfo').onclick=()=>installInfo.close();
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    installPrompt=event;
    installNow.hidden=false;
  });
  installNow.onclick=async()=>{
    const event=installPrompt;
    if(!event)return;
    installPrompt=null;
    installNow.hidden=true;
    try{
      await event.prompt();
      await event.userChoice;
      installInfo.close();
    }catch{showInstall()}
  };
  window.addEventListener('appinstalled',()=>{
    installed=true;
    installPrompt=null;
    installInfo.close();
    if(ready&&game.state==='title')rebuild();
  });
  offlineStatus.textContent='游戏可以直接玩，正在准备离线启动。';
}

// Registration and optional audio transfers are independent of the game loop.
function prepareOffline(){
  if(!hosted)return;
  const unavailable=()=>{offlineStatus.textContent='可以在线玩。离线缓存未完成，请检查网络和可用空间。'};
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
    const worker=reg.installing;
    worker?.addEventListener('statechange',()=>{
      if(worker.state==='redundant'&&!reg.active)unavailable();
    });
    return navigator.serviceWorker.ready;
  }).then(()=>{
    return musicDownloads.start((count,total,paused)=>{
      offlineStatus.textContent=count===total?'游戏与配乐已缓存，可以离线游玩。':
        '游戏已可离线玩。配乐已缓存 '+count+' / '+total+' 首，'+
        (paused?'剩余曲目将在联网后继续加载。':'其余曲目正在后台加载。');
    });
  }).catch(unavailable);
}
