(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  async function unpack(url,signal){
    const res=await fetch(url,{signal});
    if(!res.ok)throw Error('手势引擎下载失败，请稍后重试');
    if(window.DecompressionStream&&res.body){
      const stream=res.body.pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const {gunzipSync}=await import('./hands/inflate.js');
    return gunzipSync(new Uint8Array(await res.arrayBuffer()));
  }
  window.createWinterTracker=async signal=>{
    const base=new URL('./hands/',document.baseURI).href;
    const [{FilesetResolver,HandLandmarker},wasm,modelAssetBuffer]=await Promise.all([
      import('./hands/vision.js'),unpack(base+'engine.bin',signal),unpack(base+'hand.bin',signal)
    ]);
    if(signal.aborted)throw new Error('已取消');
    const files=await FilesetResolver.forVisionTasks(base.slice(0,-1));
    files.wasmBinaryPath=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));
    try{
      return await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numHands:2,
        minHandDetectionConfidence:.5,minHandPresenceConfidence:.48,minTrackingConfidence:.46
      });
    }finally{URL.revokeObjectURL(files.wasmBinaryPath)}
  };
  let queued='',ready=false,failed=false;
  const notice=$('warming');
  const slow=setTimeout(()=>{if(!ready){
    notice.textContent='奇境还在加载，网络较慢时也可以打开轻量版';
    $('alt-world').hidden=false;
  }},18000);
  function fallback(){
    if(ready||failed)return;
    failed=true;
    clearTimeout(slow);
    notice.textContent='当前设备未能启动 3D，正在打开雪夜贺卡';
    $('alt-world').hidden=false;
    setTimeout(()=>location.replace('./snow.html'),1100);
  }
  function waitForWorld(ev,action){
    if(ready){if(action==='skip')$('letter-enter').click();return}
    ev.preventDefault();ev.stopImmediatePropagation();
    queued=action;
    if(!failed){notice.textContent='正在点亮奇境…';notice.classList.add('working')}
  }
  $('orb').onclick=$('skip-to-world').onclick=e=>waitForWorld(e,'skip');
  $('cover-open').addEventListener('click',e=>waitForWorld(e,'letter'),true);
  window.addEventListener('worldloaded',()=>{
    clearTimeout(slow);ready=true;
    notice.textContent='';notice.classList.remove('working');
    $('alt-world').hidden=true;
    if(queued)requestAnimationFrame(()=>$(queued==='skip'?'letter-enter':'cover-open').click());
  },{once:true});
  window.winterReady=()=>document.body.classList.add('inside');
  window.addEventListener('worldfailed',fallback);
  function load(src){
    return new Promise((ok,fail)=>{
      const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;
      document.head.append(s);
    })
  }
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
    try{
      if(!window.WebGL2RenderingContext)return fallback();
      if(location.protocol==='file:')await load('./assets/offline.js');
      await load('./assets/star-world.js');
      if(!window.__SCENE_READY__)fallback();
    }catch(error){console.warn(error);fallback()}
  }));
})();
