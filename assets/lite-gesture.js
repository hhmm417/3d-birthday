/* 摄像头仅在用户主动开启后请求，离开页面或取消时释放资源。 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),ui=window.birthday,video=$('camera');
  const enable=$('enable'),note=$('cameraNote'),badge=$('cameraStatus');
  const label=enable.querySelector('span'),status=badge.querySelector('span');
  let running=false,loading=false,token=0,stream=null,engine=null,frameId=0,timeout=0;
  let lastTime=0,previousFrame=-1,interval=90,trail=[],candidate='',since=0,held='',cooldown=0;
  let controller;
  async function unpack(url,signal){
    const res=await fetch(url,{signal});
    if(!res.ok)throw Error('手势资源加载失败');
    if(window.DecompressionStream&&res.body){
      const stream=res.body.pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const {gunzipSync}=await import('../hands/inflate.js');
    return gunzipSync(new Uint8Array(await res.arrayBuffer()));
  }
  const names={thumb:'竖起拇指',palm:'张开手掌',pinch:'捏合指尖',v:'剪刀手',back:'握拳',left:'向左挥手',right:'向右挥手'};
  const original=note.textContent;
  function available(){
    return location.protocol!=='file:'&&window.isSecureContext&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.WebAssembly;
  }
  function prepare(){
    enable.disabled=false;
    label.textContent=running?'关闭摄像头':'开启摄像头';
    note.textContent=running?'识别已开启，画面仅在本机处理。也可以点击顶部的手势状态关闭。':original;
    if(!available()){
      note.textContent=location.protocol==='file:'?'双击文件预览时可用触摸和鼠标。发布后请用 HTTPS 链接开启摄像头手势。':'当前浏览器无法开启手势，请使用触摸操作，或在系统浏览器中打开链接。';
      label.textContent='使用触摸或鼠标';
    }
  }
  function release(media){if(media)media.getTracks().forEach(track=>track.stop())}
  function stop(){
    token++;clearTimeout(timeout);cancelAnimationFrame(frameId);
    if(controller){controller.abort();controller=null}
    running=loading=false;badge.hidden=true;$('gesture').classList.remove('on');
    release(stream);stream=null;video.pause();video.srcObject=null;
    if(engine){try{engine.close()}catch(e){}engine=null}
    previousFrame=-1;lastTime=0;trail=[];candidate=held='';cooldown=0;
    prepare();
  }
  function fail(message){
    const visible=ui.mode()==='handsPanel';
    stop();
    if(visible){note.textContent=message;label.textContent='重新尝试'}
    else ui.toast(message);
  }
  function classify(points){
    const d=(a,b)=>Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y);
    const palm=Math.max(.001,d(0,9));
    const extended=[8,12,16,20].map(tip=>d(tip,0)>d(tip-2,0)*1.14 && d(tip,tip-3)>d(tip-2,tip-3)*1.44);
    const [index,middle,ring,pinky]=extended;
    if(d(4,8)<palm*.31&&(middle||ring||pinky))return 'pinch';
    if(index&&middle&&!ring&&!pinky)return 'v';
    if(extended.every(Boolean))return 'palm';
    if(!extended.some(Boolean)){
      if(points[4].y<points[5].y-palm*.24&&d(4,9)>palm*.69)return 'thumb';
      return 'back';
    }
    return '';
  }
  function handle(points,now){
    if(!points){
      if(candidate){candidate='';since=now}
      if(now-since>400)held='';
      trail=[];status.textContent='等待手势';return;
    }
    const gesture=classify(points),x=1-points[9].x,y=points[9].y;
    if(ui.mode()==='home')ui.reflect(x-.5,y-.5);
    if(ui.mode()==='gallery'&&gesture==='palm'){
      candidate='palm';held='';
      trail=trail.filter(item=>now-item.t<620);
      trail.push({x,y,t:now});
      const dx=x-trail[0].x;
      if(Math.abs(dx)>.19&&Math.abs(dx)>Math.abs(y-trail[0].y)*1.15&&now>cooldown){
        const dir=dx>0?'right':'left';
        ui.hand(dir);trail=[];status.textContent=names[dir];cooldown=now+740;
      }
      return;
    }
    trail=[];
    if(gesture!==candidate){candidate=gesture;since=now}
    if(gesture!==held&&now-since>220)held='';
    if(now<cooldown)return;
    status.textContent=names[gesture]||'已看到手';
    if(gesture&&gesture!==held&&now-since>(gesture==='pinch'?720:470)){
      held=gesture;cooldown=now+930;
      ui.hand(gesture);
    }
  }
  function tick(now){
    if(!running)return;
    if(now-lastTime>=interval&&video.readyState>=2&&video.currentTime!==previousFrame){
      lastTime=now;previousFrame=video.currentTime;
      try{
        const results=engine.detectForVideo(video,now);
        handle(results.landmarks[0],now);
        interval=Math.max(83,Math.min(220,(performance.now()-now)*3.2));
      }catch(e){fail('当前设备暂时无法识别手势，可以继续点击操作。');return}
    }
    frameId=requestAnimationFrame(tick);
  }
  async function start(){
    if(running){stop();ui.closePanel();return}
    if(!available()){ui.closePanel();return}
    if(loading)return;
    const id=++token;
    loading=true;enable.disabled=true;label.textContent='等待授权…';
    note.textContent='请允许使用前置摄像头。点击右上角关闭可取消。';
    timeout=setTimeout(()=>{if(token===id)fail('未能及时开启摄像头。请检查权限，或继续用触摸操作。')},45000);
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:16,max:24}}});
      if(token!==id){release(media);return}
      stream=media;
      media.getVideoTracks()[0].onended=()=>{if(token===id)fail('摄像头已断开，可以继续点击操作。')};
      video.srcObject=media;
      await video.play();
      if(token!==id)return;
      clearTimeout(timeout);
      timeout=setTimeout(()=>{if(token===id)fail('手势文件加载超时，可以继续点按，或在网络稳定后重试。')},90000);
      note.textContent='正在加载手势组件，首次约 10.5 MB。关闭此窗口可取消。';
      label.textContent='准备手势识别…';
      const base=new URL('./hands/',document.baseURI).href;
      controller=new AbortController();
      const [{FilesetResolver,HandLandmarker},wasm,modelAssetBuffer]=await Promise.all([
        import('../hands/vision.js'),unpack(base+'engine.bin',controller.signal),unpack(base+'hand.bin',controller.signal)
      ]);
      if(token!==id)return;
      label.textContent='正在初始化…';
      const files=await FilesetResolver.forVisionTasks(base.slice(0,-1));
      files.wasmBinaryPath=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));
      let model;
      try{
        model=await HandLandmarker.createFromOptions(files,{
          baseOptions:{modelAssetBuffer,delegate:'CPU'},
          runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.48,minTrackingConfidence:.46
        });
      }finally{URL.revokeObjectURL(files.wasmBinaryPath)}
      if(token!==id){model.close();return}
      clearTimeout(timeout);engine=model;running=true;loading=false;
      badge.hidden=false;status.textContent='等待手势';$('gesture').classList.add('on');
      ui.closePanel();ui.toast('手势已开启，试试张开手掌');
      frameId=requestAnimationFrame(tick);
    }catch(e){
      if(token!==id)return;
      const messages={NotAllowedError:'摄像头未授权，所有玩法仍可点击体验。可在浏览器设置里允许相机后重试。',NotFoundError:'没有找到摄像头，请使用触摸或鼠标。',NotReadableError:'摄像头正忙，可以关闭占用它的应用再试。'};
      fail(messages[e.name]||'手势组件未就绪，请使用触摸操作，或在系统浏览器中打开链接。');
    }
  }
  window.hands={prepare,cancel(){if(loading)stop()}};
  enable.onclick=start;badge.onclick=()=>{stop();ui.toast('已关闭摄像头')};
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||loading))stop()});
})();
