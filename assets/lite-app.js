(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const scene=window.snow||{shake(){},pause(){},wish(){},reset(){},sprinkle(){}};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const photos=[
    ['honor-of-kings','一起打过 244 场','截图那天，好友 85 天，死党 73 天。还想和你一起打很多很多场。'],
    ['fireworks','烟火里的心愿','你推荐的，真的很好看'],
    ['p4','这一场雪，送给你','把十二月的路灯点亮，你看，雪落下来也是金色的。'],
    ['u3','一起慢慢走','如果路再长一点，我们就能把这场雪看得久一点。'],
    ['u11','湖边的灯火','愿你每次晚归，都有一盏暖黄的灯在等你。'],
    ['p13','雪林来客','小鹿停下来听了一会儿，大概也听见了生日歌。'],
    ['p2','夜色刚刚好','在蓝色的森林里，悄悄藏了一颗会下雪的水晶球。'],
    ['u14','落在掌心','这一朵小小的雪花，让我想起第一次遇见你的巧合。'],
    ['p0','穿过冬天','走过这片雪林，阳光就落在你肩上。'],
    ['aurora-1','阿比斯库的绿','当地人说看到极光要许愿，我把三个愿望都留给你了。'],
    ['aurora-2','雪湖的两遍','光在天上亮一次，又在水里亮一次。愿好事总会发生两回。'],
    ['aurora-3','山脊上的帘幕','整片天空像被人轻轻掀开一角，露出后面更亮的地方。'],
    ['aurora-4','北纬极夜','一年里最长的那些夜里，光还是找到了路。'],
    ['aurora-5','星与光一起亮','星星没有让位，它们商量好了，一起亮。'],
    ['aurora-6','抬头就会有','有些东西不必追，抬头就在。就像你说过的那句「我在」。']
  ];
  let panel='',celebrating=false,index=0,toastTimer,focusBack,thumbnails;
  const film=document.querySelector('.film'),globe=$('globe'),veil=$('veil');
  function focus(node){if(node)node.focus({preventScroll:true})}
  function toast(message){
    clearTimeout(toastTimer);
    $('toast').textContent=message;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,3100);
  }
  function show(id){
    if(celebrating)endWish();
    if(panel===id)return;
    if(!panel)focusBack=document.activeElement;
    if(panel)closePanel(false);
    panel=id;
    if(id==='gallery')changePhoto(0);
    if(id==='handsPanel')window.hands.prepare();
    $('toast').hidden=true;
    $('stage').setAttribute('inert','');
    veil.hidden=false;$(id).hidden=false;
    ($(id).querySelector('.scroll')||$(id)).scrollTop=0;
    scene.reset();
    scene.pause(true);
    focus($(id).querySelector('.close'));
    if(id==='gallery')requestAnimationFrame(()=>centerThumb(false));
  }
  function closePanel(restore=true){
    if(!panel)return;
    if(panel==='handsPanel')window.hands.cancel();
    if(panel==='gallery')closeZoom();
    $(panel).hidden=true;panel='';
    veil.hidden=true;
    $('stage').removeAttribute('inert');
    scene.pause(false);
    if(restore)focus(focusBack);
  }
  veil.addEventListener('click',event=>{
    const action=event.target.closest('button');
    if(event.target===veil || action&&action.hasAttribute('data-close'))closePanel();
    else if(action&&action.dataset.open)show(action.dataset.open);
  });
  $('letterButton').onclick=()=>show('letter');
  $('galleryButton').onclick=()=>show('gallery');
  $('wishButton').onclick=()=>show('wishPanel');
  $('gesture').onclick=()=>show('handsPanel');

  // 相册按需加载。第一张始终直接引用用户的原始 JPEG。
  const pad=i=>String(i).padStart(2,'0');
  function centerThumb(moving){
    const t=thumbnails[index],left=t.getBoundingClientRect().left-film.getBoundingClientRect().left+film.scrollLeft-(film.clientWidth-t.clientWidth)/2;
    if(film.scrollTo)film.scrollTo({left,behavior:moving&&!motion.matches?'smooth':'auto'});
    else film.scrollLeft=left;
  }
  function changePhoto(i){
    if(!thumbnails){
      thumbnails=photos.map(([id,title],n)=>{
        const button=document.createElement('button'),img=new Image();
        button.setAttribute('aria-label','第 '+(n+1)+' 张，'+title);
        img.alt='';img.src=id==='honor-of-kings'?'photos/new/honor-of-kings.jpeg':'photos/snow/frame-'+id+'.webp';img.draggable=false;
        button.appendChild(img);film.appendChild(button);
        button.onclick=()=>changePhoto(n);
        return button;
      });
    }
    index=(i+photos.length)%photos.length;
    const [id,title,sub]=photos[index];
    $('gallery').classList.toggle('wide-photo',id!=='u11'&&id!=='aurora-6');
    $('photo').alt=index===0?'游戏关系图，好友 85 天，死党 73 天，并肩作战 244 场':title;
    $('photoCard').classList.add('pending');
    $('photo').src=(index===0?'photos/new/honor-of-kings.jpeg':id.startsWith('aurora')?'photos/new/'+id+'.jpg':'photos/snow/'+id+'.webp');
    if($('photo').complete&&$('photo').naturalWidth)$('photoCard').classList.remove('pending');
    $('counter').textContent=pad(index+1)+' / '+pad(photos.length);
    $('caption').textContent=title;
    $('subtitle').textContent=sub;
    thumbnails.forEach((b,j)=>b.setAttribute('aria-current',String(j===index)));
    if(!veil.hidden)requestAnimationFrame(()=>centerThumb(true));
  }
  $('photo').onload=()=>$('photoCard').classList.remove('pending');
  $('photo').onerror=()=>{
    $('photoCard').classList.remove('pending');
    if(panel==='gallery')toast('照片暂时没有加载成功，请切换回来重试');
  };
  $('prev').onclick=()=>changePhoto(index-1);
  $('next').onclick=()=>changePhoto(index+1);
  let swipe=null,blockClick=0;
  $('photoCard').addEventListener('pointerdown',e=>{swipe={x:e.clientX,y:e.clientY};if(e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId)});
  $('photoCard').addEventListener('pointerup',e=>{
    if(!swipe)return;
    const dx=e.clientX-swipe.x;
    if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(e.clientY-swipe.y)){
      changePhoto(index+(dx<0?1:-1));blockClick=performance.now()+360;
    }
    swipe=null;
  });
  $('photoCard').addEventListener('pointercancel',()=>swipe=null);
  let lastWheel=0;
  $('photoCard').addEventListener('wheel',e=>{
    e.preventDefault();
    if(performance.now()-lastWheel<400 || Math.abs(e.deltaY)<10)return;
    lastWheel=performance.now();changePhoto(index+Math.sign(e.deltaY));
  },{passive:false});
  // 原图支持双指缩放、拖动、滚轮和显式按钮。手指松开后保留当前位置。
  let scale=1,offX=0,offY=0,pointers=new Map(),initial=null,tap=null;
  const area=$('zoomPort'),large=$('large'),zoom=$('zoomView');
  const bound=(v,a,b)=>Math.max(a,Math.min(v,b));
  function paintZoom(){
    const fit=Math.min(area.clientWidth/(large.naturalWidth||1),area.clientHeight/(large.naturalHeight||1));
    let mx=Math.max(0,(large.naturalWidth*fit*scale-area.clientWidth)/2);
    let my=Math.max(0,(large.naturalHeight*fit*scale-area.clientHeight)/2);
    offX=bound(offX,-mx,mx);offY=bound(offY,-my,my);
    large.style.transform='translate3d('+offX+'px,'+offY+'px,0) scale('+scale+')';
    $('zoomRatio').textContent=Math.round(100*scale)+'%';
    $('minus').disabled=scale<=1;$('plus').disabled=scale>=6;
    area.style.cursor=scale>1?'grab':'zoom-in';
  }
  function magnify(k,x=0,y=0){
    const next=bound(k,1,6);
    offX=x-(x-offX)*next/scale;offY=y-(y-offY)*next/scale;
    scale=next;paintZoom();
  }
  function openZoom(){
    if(performance.now()<blockClick||!$('photo').complete||!$('photo').naturalWidth)return;
    large.src=$('photo').src;large.alt=$('photo').alt;
    zoom.hidden=false;veil.setAttribute('inert','');
    offX=offY=0;scale=1;paintZoom();focus($('zoomClose'));
  }
  function closeZoom(){
    if(zoom.hidden)return;
    zoom.hidden=true;veil.removeAttribute('inert');pointers.clear();initial=tap=null;
    large.removeAttribute('src');focus($('photoCard'));
  }
  large.onload=paintZoom;
  $('photoCard').onclick=openZoom;
  $('zoomClose').onclick=closeZoom;
  $('plus').onclick=()=>magnify(scale*1.5);
  $('minus').onclick=()=>magnify(scale/1.5);
  $('zoomRatio').onclick=()=>magnify(1);
  function position(e){return {x:e.clientX-area.clientWidth/2,y:e.clientY-area.clientHeight/2}}
  function setOrigin(){
    const [a,b]=Array.from(pointers.values());
    initial=a?{x:a.x-offX,y:a.y-offY}:null;
    if(b)initial={x:(a.x+b.x)/2-offX,y:(a.y+b.y)/2-offY,scale,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  area.addEventListener('pointerdown',e=>{
    area.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,position(e));tap=pointers.size===1?position(e):null;setOrigin();
  });
  area.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,position(e));
    const [a,b]=Array.from(pointers.values());
    if(tap&&Math.hypot(a.x-tap.x,a.y-tap.y)>7)tap=null;
    if(b){
      scale=bound(initial.scale*Math.hypot(a.x-b.x,a.y-b.y)/initial.d,1,6);
      offX=(a.x+b.x)/2-initial.x*scale/initial.scale;
      offY=(a.y+b.y)/2-initial.y*scale/initial.scale;
    }else{
      offX=a.x-initial.x;offY=a.y-initial.y;
    }
    paintZoom();
  });
  function drop(e){
    if(tap&&e.type==='pointerup')magnify(scale===1?2.45:1,tap.x,tap.y);
    pointers.delete(e.pointerId);tap=null;setOrigin();
  }
  area.addEventListener('pointerup',drop);area.addEventListener('pointercancel',drop);
  area.addEventListener('wheel',e=>{
    e.preventDefault();const p=position(e);magnify(scale*(e.deltaY<0?1.18:.85),p.x,p.y);
  },{passive:false});
  window.addEventListener('resize',()=>{if(!zoom.hidden)paintZoom();if(panel==='gallery')centerThumb(false)});

  // 水晶球与生日心愿
  let origin,swirlTimer,sprinkleTime=0;
  function snow(dir){
    if(celebrating||panel)return;
    if(motion.matches){toast('万言晦于心，生日快乐！');return}
    globe.classList.remove('shake');
    void globe.offsetWidth;
    globe.classList.add('shake');
    scene.shake(dir);
    clearTimeout(swirlTimer);swirlTimer=setTimeout(()=>globe.classList.remove('shake'),1000);
  }
  function reflect(x,y){
    globe.style.setProperty('--x',(26+x*20)+'%');
    globe.style.setProperty('--y',(22+y*13)+'%');
  }
  globe.addEventListener('pointerdown',e=>{
    globe.setPointerCapture(e.pointerId);origin=e.clientX;globe.classList.remove('shake');globe.classList.add('moving');
  });
  globe.addEventListener('pointermove',e=>{
    if(motion.matches)return;
    const r=globe.getBoundingClientRect();
    reflect((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);
    if(origin===undefined)return;
    globe.style.transform='rotate('+bound((e.clientX-origin)*.064,-8,8)+'deg)';
    if(performance.now()-sprinkleTime>55){scene.sprinkle(e.clientX,e.clientY);sprinkleTime=performance.now()}
  });
  function release(e){
    globe.classList.remove('moving');globe.style.transform='';
    if(e.type==='pointerup'&&origin!==undefined)snow(e.clientX<origin?-1:1);
    origin=undefined;
  }
  globe.addEventListener('pointerup',release);globe.addEventListener('pointercancel',release);
  globe.onclick=e=>{if(!e.detail||!window.PointerEvent)snow(1)};
  $('tip').onclick=()=>snow(1);
  const input=$('wishInput');
  function count(){$('length').textContent=input.value.length+' / 36'}
  input.oninput=count;
  document.querySelectorAll('[data-wish]').forEach(button=>button.onclick=()=>{
    input.value=button.dataset.wish;count();
  });
  function wish(){
    if(celebrating)return;
    const text=input.value.trim()||'万言晦于心，生日快乐';
    input.blur();closePanel(false);celebrating=true;
    $('celebration').hidden=false;document.body.classList.add('celebrating');
    $('blessingText').textContent=text;
    document.querySelector('.blessing').classList.toggle('long',text.length>14);
    $('rising').textContent='';
    if(!motion.matches){
      [12,86,32,68,6,95,21,80,40,59,15,88].forEach((x,i)=>{
        const fly=document.createElement('div'),lamp=document.createElement('i');
        fly.className='drift';lamp.className='lantern';
        fly.style.left=x+'%';fly.style.animationDelay=(i*.39)+'s';
        fly.style.animationDuration=(6+(i%4)*.85)+'s';
        lamp.style.transform='translate(-50%,-50%) scale('+(.34+(i%3)*.14)+') rotate('+(i%2?7:-9)+'deg)';
        fly.appendChild(lamp);$('rising').appendChild(fly);
      });
    }
    globe.disabled=true;scene.wish();focus($('relight'));
    input.value='';count();
  }
  function endWish(){
    celebrating=false;document.body.classList.remove('celebrating');
    globe.disabled=false;$('celebration').hidden=true;$('rising').textContent='';$('blessingText').textContent='';
    scene.reset();focus(globe);
  }
  $('wishForm').onsubmit=e=>{e.preventDefault();wish()};
  $('relight').onclick=endWish;
  function back(){
    if(!zoom.hidden)closeZoom();else if(panel)closePanel();else if(celebrating)endWish();
  }
  // 仅在用户点击音符后请求音频，关闭或切至后台时停播。
  let music,resumeMusic=false;
  function musicUI(state){
    $('audio').setAttribute('aria-pressed',String(state));
    $('audio').title=state?'暂停生日音乐':'播放生日音乐';
    $('audio').setAttribute('aria-label',$('audio').title);
  }
  function play(){
    const promise=music.play();
    if(promise)promise.catch(e=>{
      musicUI(false);
      if(e.name!=='AbortError')toast('音乐暂时无法播放，请再点一次音符');
    });
  }
  $('audio').onclick=()=>{
    if(!music){
      music=new Audio('winter/music.mp3');music.loop=true;music.volume=.68;
      music.setAttribute('playsinline','');
      music.onplay=()=>musicUI(true);music.onpause=()=>musicUI(false);
    }
    if(music.paused)play();else music.pause();
  };
  document.addEventListener('visibilitychange',()=>{
    if(!music)return;
    if(document.hidden){resumeMusic=!music.paused;music.pause()}
    else if(resumeMusic){resumeMusic=false;play()}
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){back();return}
    if(e.key==='Tab'&&(panel||!zoom.hidden)){
      const root=zoom.hidden?$(panel):zoom;
      const targets=Array.from(root.querySelectorAll('button:enabled,input')).filter(n=>n.getClientRects().length);
      const first=targets[0],last=targets[targets.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();focus(last)}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();focus(first)}
      return;
    }
    if(e.target===input||e.ctrlKey||e.altKey||e.metaKey)return;
    if(!zoom.hidden){
      if(e.key==='+'||e.key==='=')magnify(scale*1.5);
      if(e.key==='-')magnify(scale/1.5);
    }else if(panel==='gallery'){
      if(e.key==='ArrowRight')changePhoto(index+1);
      if(e.key==='ArrowLeft')changePhoto(index-1);
    }else if(!panel&&!celebrating){
      const ids={g:'galleryButton',w:'wishButton',b:'audio',l:'letterButton'};
      const id=ids[e.key.toLowerCase()];if(id)$(id).click();
    }
  });
  window.birthday={
    closePanel,toast,
    mode:()=>!zoom.hidden?'zoom':panel||(celebrating?'wishlit':'home'),
    hand(action){
      if(action==='back'){back();return}
      if(panel==='handsPanel'||celebrating||!zoom.hidden)return;
      if(panel==='gallery'){
        if(action==='left'||action==='right')changePhoto(index+(action==='left'?1:-1));
        if(action==='pinch')openZoom();
      }else if(panel==='wishPanel'&&action==='pinch')wish();
      else if(!panel){
        if(action==='palm')snow(1);
        if(action==='pinch')show('wishPanel');
        if(action==='v')show('gallery');
        if(action==='thumb')show('letter');
      }
    },
    reflect
  };
})();
