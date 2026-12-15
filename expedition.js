/* 并肩星图，使用当前场景的相机和渲染循环。 */
window.createExpedition=function(api){
  'use strict';
  const {P,Lt,nt,Gn,ct,it,O}=api.math;
  const {Hero,Flights,Camera,Magic}=api;
  const $=id=>document.getElementById(id),body=document.body;
  const route=[
    ['panorama','生日广场','初遇','第一次匹配的时候，谁能想到，后来我们会打这么多场。',0,0,5.9,'memory-01','new/honor-of-kings.jpeg'],
    ['gazebo','许愿亭','默契','你一说「我在」，这个冬天就暖了一点。',-7.6,6.4,4,'snow-u3','snow/frame-u3.webp'],
    ['carousel','旋转木马','死党','木马转了一圈又一圈。下个赛季，双排的位置还给你留着。',-15,-8.5,5.5,'snow-p13','snow/frame-p13.webp'],
    ['ferris','摩天轮','心愿','等到最高处，替我许个愿吧。愿你的每个冬天都有人陪。',17.2,-15.2,6.4,'snow-p4','snow/frame-p4.webp']
  ];
  const collected=new Set(),chip=$('constellation'),map=$('sky-chart'),card=$('stamp'),views=$('view-chapters');
  let veil=null,scheduled=null,current=0,clock=0,ending=-1,particles=null,priorWalk=false,closeAt=0;
  const tiles=route.map((r,i)=>{
    const b=document.createElement('button');
    b.innerHTML='<i>0'+(i+1)+'</i><span>'+r[1]+'</span><small>'+r[2]+'</small><b>↗</b>';
    b.onclick=()=>travel(i);
    $('stops').appendChild(b);return b;
  });
  const bind=(id,fn)=>$(id).addEventListener('click',fn);
  const next=()=>route.findIndex((r,i)=>!collected.has(i));
  function toggleViews(on){
    body.classList.toggle('views-open',on);views.hidden=!on;$('view-chooser').setAttribute('aria-expanded',String(on));
  }
  function toggleMap(on){
    map.hidden=!on;chip.setAttribute('aria-expanded',String(on));
    if(on){toggleViews(false);card.hidden=true;api.panel(false);api.magic(false)}
  }
  function reset(){
    api.stopTour();
    const m=api.getMode();
    if(m.walk)api.walk(false);
    if(m.flight)api.fly(false);
    if(m.show)api.stopShow();
    api.cinema(false);api.panel(false);api.magic(false);api.wish(false);
    toggleMap(false);toggleViews(false);card.hidden=true;scheduled=null;
  }
  function travel(i){
    reset();api.move(route[i][0]);body.classList.add('memory-route');
    scheduled={i,at:clock+1.55};
    api.sound.play('whoosh');
  }
  function collect(i,onFoot){
    const r=route[i];current=i;scheduled=null;collected.add(i);
    tiles[i].classList.add('lit');tiles[i].querySelector('b').textContent='✦';
    chip.querySelector('b').textContent=collected.size+' / 4';
    const done=next()===-1;
    $('replay-stars').hidden=!done;
    api.sound.play('bells');
    api.FX.burstAt(api.getMode().time,new P(r[4],i===3?12:7,r[5]),0xffc787,.68);
    card.querySelector('small').textContent='雪印 '+collected.size+' / 4  ·  '+r[1];
    card.querySelector('strong').textContent=r[2];
    card.querySelector('p').textContent=r[3];
    $('stamp-pic').firstChild.src='photos/'+r[8];
    $('stamp-next').textContent=done?'点亮星空':'下一站 ›';
    card.hidden=false;closeAt=onFoot&&!done?clock+7:0;
  }
  function createCloud(){
    const c=document.createElement('canvas');c.width=420;c.height=160;
    const ctx=c.getContext('2d');ctx.font='bold 158px Georgia, serif';ctx.textAlign='center';
    ctx.fillText('244',210,132);
    const pixels=ctx.getImageData(0,0,420,160).data,coords=[];
    for(let y=0;y<160;y+=3)for(let x=0;x<420;x+=3)if(pixels[(420*y+x)*4+3]>100)
      coords.push((x-210+Math.random()*2)/230,(80-y+Math.random()*2)/230,Math.random());
    for(let i=0;i<740;i++){
      const a=i/740*Math.PI*2;
      coords.push(.061*Math.pow(Math.sin(a),3)*16,
        .043*(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4))+.005,
        Math.random()+1);
    }
    const geometry=new Lt();geometry.setAttribute('position',new nt(new Float32Array(coords),3));
    const mat=new ct({
      uniforms:{age:{value:0},pixel:{value:1},scale:{value:1},motion:{value:1}},
      transparent:true,blending:it,depthWrite:false,depthTest:false,
      vertexShader:`
        uniform float age,pixel,scale,motion;
        varying vec3 tint;
        varying float light;
        void main(){
          float heart=step(1.,position.z);
          float seed=fract(position.z);
          float phase=seed*40.;
          float v=smoothstep(.15,2.4,age-seed*.6-heart*.5);
          vec3 p=vec3(position.xy,(seed-.5)*.11);
          p+=vec3(cos(phase)*.012,sin(phase)*.012,0.);
          p=mix(p,vec3(cos(phase),sin(phase),sin(phase*3.))*1.6,(1.-v)*motion);
          p.z+=.035*sin(age*1.7+phase)*motion;
          p*=scale;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=(2.3+seed*2.8)*pixel;
          tint=mix(vec3(1.,.75,.28),vec3(1.,.20,.31),heart);
          light=smoothstep(.05,.7,v)*(1.-smoothstep(10.,12.,age))*(1.15+.35*sin(age*4.+phase));
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying float light;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(tint*1.5,light*(1.-smoothstep(.15,1.,r)));
        }`
    });
    const stars=new Gn(geometry,mat);stars.frustumCulled=false;stars.renderOrder=999;
    const panel=new Lt();
    panel.setAttribute('position',new nt(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    veil=new O(panel,new ct({
      uniforms:mat.uniforms,transparent:true,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}',
      fragmentShader:'uniform float age;varying vec2 v;void main(){float night=smoothstep(0.,1.7,age)*(1.-smoothstep(9.,12.,age));float a=1.-smoothstep(.2,1.1,length(vec2(v.x*.72,v.y-.38)));gl_FragColor=vec4(.003,.007,.034,night*(.54+.444*a));}'
    }));
    veil.renderOrder=998;veil.frustumCulled=false;
    api.Scene.add(veil,stars);return stars;
  }
  function finale(){
    reset();api.move('panorama');
    if(!particles)particles=createCloud();
    veil.visible=particles.visible=true;ending=clock;
    body.classList.add('memory-route','stars-on');$('sky-ending').hidden=false;
    const t=api.getMode().time;
    for(let i=0;i<8;i++){
      const x=(i%2===0?1:-1)*(8+i*.95);
      api.FX.burstAt(t+i*1.12,new P(x,9+i*.65,-2),i%2?0xff94aa:0xffdd94,.48);
    }
    api.sound.play('firework');
  }
  function end(){
    if(particles)veil.visible=particles.visible=false;
    ending=-1;$('sky-ending').hidden=true;body.classList.remove('memory-route','stars-on');
  }
  function update(t,dt){
    clock+=dt;
    const m=api.getMode();
    if(scheduled){
      if(m.walk||m.flight||m.show||m.camera!==route[scheduled.i][0]){
        scheduled=null;body.classList.remove('memory-route');
      }else if(clock>=scheduled.at)collect(scheduled.i,false);
    }
    if(m.walk!==priorWalk){priorWalk=m.walk;card.hidden=true;toggleViews(false);toggleMap(false)}
    if(m.walk&&collected.size<4&&map.hidden&&!Hero.isWeaponWheelOpen()&&$('gallery').hidden){
      let pos=Hero.hero.position;
      const i=route.findIndex((r,i)=>!collected.has(i)&&Math.hypot(pos.x-r[4],pos.z-r[5])<r[6]);
      if(i>=0)collect(i,true);
    }
    if(!card.hidden&&closeAt&&clock>closeAt)card.hidden=true;
    if(ending>=0){
      const age=clock-ending;
      if(age>=12||m.walk||m.flight||m.show||m.camera!=='panorama'){end();return}
      const u=particles.material.uniforms;
      u.age.value=age;u.pixel.value=Math.max(.85,api.Renderer.getPixelRatio()*(innerWidth<600?.76:1.28));
      u.motion.value=Magic.motionScale;
      const h=4*Math.tan(Camera.fov*Math.PI/360);
      u.scale.value=h*Math.min(.67,Camera.aspect*.85);
      particles.position.set(0,h*.326,-4).applyQuaternion(Camera.quaternion).add(Camera.position);
      particles.quaternion.copy(Camera.quaternion);
    }
  }
  bind('view-chooser',()=>toggleViews(views.hidden));
  bind('constellation',()=>toggleMap(map.hidden));bind('chart-close',()=>toggleMap(false));
  bind('stamp-next',()=>next()===-1?finale():travel(next()));
  bind('stamp-close',()=>{card.hidden=true;body.classList.remove('memory-route')});
  bind('stamp-pic',()=>api.Photos.openPhotoById(route[current][7]));
  bind('replay-stars',finale);bind('end-stars',end);
  bind('flight-launch',()=>{reset();Flights.setRoute('tour');api.fly(true)});
  bind('land',()=>api.fly(false));
  bind('route-next',()=>{
    const list=Flights.routes;
    Flights.setRoute(list[(list.indexOf(Flights.getRoute())+1)%list.length].name);
    api.sound.play('bells')
  });
  bind('fly-view',()=>{$('sleigh-view').textContent=['近景','座位视角','远景','高空'][Flights.cycleView()]});
  bind('deliver',()=>{if(Flights.dropGift())api.sound.play('star')});
  $('boost').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);Flights.setBoost(true)};
  $('boost').onlostpointercapture=()=>Flights.setBoost(false);
  bind('walk-jump',()=>Hero.jump());
  bind('walk-act',()=>{if(!api.interact())api.notify('再靠近一点','走近亮灯的地标，再点互动。',1900)});
  const stick=$('joystick');
  let touch=null;
  function steer(e){
    if(touch!==e.pointerId)return;
    const box=stick.getBoundingClientRect(),R=box.width*.36,x=(e.clientX-box.left-box.width*.5)/R,y=(e.clientY-box.top-box.height*.5)/R;
    const len=Math.max(1,Math.hypot(x,y));
    stick.firstChild.style.transform='translate('+x/len*R+'px,'+y/len*R+'px)';
    Hero.setKey('a',x/len<-.36);Hero.setKey('d',x/len>.36);
    Hero.setKey('w',y/len<-.36);Hero.setKey('s',y/len>.36);
    Hero.setKey('shift',Math.hypot(x,y)>.91);
  }
  function release(){touch=null;stick.firstChild.style.transform='';Hero.clearKeys()}
  stick.onpointerdown=e=>{touch=e.pointerId;stick.setPointerCapture(touch);steer(e)};
  stick.onpointermove=steer;stick.onlostpointercapture=release;
  window.addEventListener('blur',release);
  document.addEventListener('click',e=>{
    if(!e.target.closest('#view-chooser'))toggleViews(false);
    if(!e.target.closest('#constellation,#sky-chart'))toggleMap(false);
    if(e.target.closest('.cinema-dock,.top-controls,#sleigh-toggle,[data-sleigh-route]')){
      card.hidden=true;scheduled=null;end();
    }
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){toggleViews(false);toggleMap(false);card.hidden=true;end()}
  });
  bind('stop-tracking',()=>$('camera-close').click());
  function syncCamera(){
    const active=$('camera-panel').classList.contains('active')||$('camera-panel').classList.contains('loading');
    const compact=['sleigh-mode','cinema-mode','explore-mode','grand-show-active','magic-dock-open','views-open','spell-active','letter-open'].some(x=>body.classList.contains(x))||!$('gallery').hidden;
    $('stop-tracking').hidden=!active||!compact;
  }
  const sensor=new MutationObserver(syncCamera);
  [body,$('gallery'),$('camera-panel')].forEach(el=>sensor.observe(el,{attributes:true,attributeFilter:['class','hidden']}));
  const full=$('photo-full'),frame=full.parentElement;
  function fit(){
    if(full.naturalWidth)frame.style.setProperty('--ratio',full.naturalWidth/full.naturalHeight);
  }
  full.addEventListener('load',fit);
  full.addEventListener('click',()=>{
    frame.classList.toggle('zoomed');frame.scrollTo((frame.scrollWidth-frame.clientWidth)/2,(frame.scrollHeight-frame.clientHeight)/2);
  });
  return {update};
};
