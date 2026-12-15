/* 一个透明画布，静态雪林和 3D 预渲染图不参与逐帧重绘。 */
(function () {
  'use strict';
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d', {alpha:true});
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const globe = document.querySelector('.display');
  const tau = 2 * Math.PI;
  const rand = (min,max) => min + Math.random()*(max-min);
  let width, height, cx, cy, radius, flakes, stars, sparks=[], raf=0, last=0;
  let compact, slow=0, hz=30, paused=false, gust=0, direction=1, meteorTime=0;
  let celebration=0,step=0,heart=0;
  const hearts=Array.from({length:138},(_,i)=>{
    const t=tau*i/138;
    return {
      x:Math.pow(Math.sin(t),3),
      y:-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2)/17,
      offset:rand(-.031,.031),phase:rand(0,tau),size:rand(1.3,4.5)
    };
  });
  // 一圈金色星光从水晶球周围聚拢成心形，随后散入雪里。
  function starlight(now){
    const age=(now-heart)/1000;
    if(age>4.4){heart=0;return}
    if(age<0)return;
    const r=Math.min(radius*1.37,width*.464);
    const fade=Math.min(1,age*1.2,(4.4-age)*.86);
    const expansion=1+.42*Math.pow(Math.max(0,1-age),2)+Math.max(0,age-2.7)*.25;
    for(const p of hearts){
      const shimmer=.5+.5*Math.sin(p.phase+age*4.8);
      const drift=p.offset+Math.max(0,age-2.7)*Math.sin(p.phase)*.14;
      const x=cx+r*(p.x+drift)*expansion,y=cy+r*(p.y+drift)*.97*expansion;
      light(x,y,p.size*(1+shimmer*.68),fade*(.56+.42*shimmer),p.size<2.4?3:1);
    }
  }
  const colors=['#fff2bb','#fff','#ffd1b3','#ffc4d8','#c0e8ff'];
  // 模糊只在创建纹理时计算一次。
  const sprites = ['#e7f2ff','#ffdb95','#fff5dc','#ffbeda','#a4deff'].map((color,index)=>{
    const image=document.createElement('canvas');
    image.width=image.height=64;
    const c=image.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#ffffff');
    g.addColorStop(index===0?.34:.11,color);
    g.addColorStop(.58,color+'57');
    g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
    return image;
  });
  function light(x,y,size,opacity,n) {
    ctx.globalAlpha=Math.min(1,Math.max(0,opacity));
    ctx.drawImage(sprites[n], x-size,y-size,size*2,size*2);
  }
  function resize(){
    width=Math.round(canvas.clientWidth);height=Math.round(canvas.clientHeight);
    compact=width<700 || height<520;
    const scale=Math.min(devicePixelRatio||1,compact?2:1.55,Math.sqrt(2950000/(width*height)));
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const box=globe.getBoundingClientRect();
    cx=box.left+box.width*.5;cy=box.top+box.height*.477;radius=box.width*.457;
    const count=Math.max(65,Math.min(190,Math.round(width*height/7100)));
    flakes=Array.from({length:count},()=>{
      const depth=Math.random()**2;
      return {x:rand(-10,width+10),y:rand(-10,height+10),k:rand(0,tau),speed:15+depth*47,
        size:(.85+depth*3)*(compact?.82:1),alpha:rand(.35,.91)};
    });
    stars=Array.from({length:compact?19:45},()=>({x:rand(0,width),y:rand(0,height*.77),k:rand(0,tau),r:rand(1.7,4.2)}));
    last=0;run();
  }
  function burst(x,y,n,power,kind){
    if(motion.matches)return;
    for(let i=0;i<n;i++){
      const a=i*tau/n+rand(-.031,.031),speed=power*(kind&&i%4?rand(.84,1.14):rand(.39,1.09)),life=rand(.86,1.7);
      sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-power*.14,life,max:life,
        k:rand(0,tau),size:rand(1.5,4.2),kind,idx:kind===0?(i%4?0:1):kind});
    }
    if(sparks.length>420)sparks.splice(0,sparks.length-420);
  }
  function shake(dir){
    direction=dir||1;
    gust=performance.now();
    heart=gust+300;
    burst(cx,cy,compact?64:98,radius*1.35,0);
    run();
  }
  function comet(time){
    if(time>meteorTime+1.5)meteorTime=time+rand(4,11);
    const t=time-meteorTime;
    if(t<0||t>1.5)return;
    const x=(.89-.29*t)*width,y=(.025+.21*t)*height;
    const dx=Math.min(190,width*.155),dy=-dx*.45;
    const line=ctx.createLinearGradient(x,y,x+dx,y+dy);
    line.addColorStop(0,'#fff8d5');line.addColorStop(1,'#ffeecc00');
    ctx.globalAlpha=.74*Math.sin(t/1.5*Math.PI);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke();
    light(x,y,5,ctx.globalAlpha,2);
  }
  function frame(now){
    raf=0;
    if(document.hidden||paused)return;
    if(!motion.matches)raf=requestAnimationFrame(frame);
    const delta=now-last;
    if(last && delta<1000/hz-1.6)return;
    if(delta>70 && delta<300 && ++slow>17){
      hz=20;flakes.length=Math.min(70,flakes.length);slow=0;
    }
    const dt=Math.min(.056,delta/1000),time=now/1000;
    last=now;ctx.clearRect(0,0,width,height);
    if(motion.matches)return;
    const wind=gust?Math.max(0,1-(now-gust)/3300):0;
    const shift=direction*wind*wind;
    const drift=Math.sin(time*.7)*8;
    for(const f of flakes){
      f.y+=dt*f.speed*(1+wind*1.5);
      f.x+=dt*(Math.sin(time+f.k)*f.speed*.29+drift+shift*f.speed*3);
      if(f.y>height+5){f.y=-5;f.x=rand(0,width)}
      if(f.x>width+5)f.x=-4;else if(f.x< -5)f.x=width+4;
      const front=(f.x-cx)**2+(f.y-cy)**2<radius*radius;
      light(f.x,f.y,f.size,f.alpha*(front?.46:.9)*(.84+.16*Math.sin(time+f.k)),0);
    }
    for(const s of stars)light(s.x,s.y,s.r,.48+.43*Math.sin(time*1.9+s.k),1);
    if(wind){
      for(let i=0;i<(compact?80:150);i++){
        const a=i*8+(1-wind)*7*direction;
        let r=radius*(.21+((i*97)%109)/109*.82);
        let y=cy+radius*((((1-wind)*1.5+i*.171)%1)*1.5-.84);
        let x=cx+Math.cos(a)*r*(1.12-.49*((y-cy)/radius)**2);
        light(x,y,i%3+1.5,Math.min(wind*2,1)*(.64+.3*Math.sin(a)),i%3?0:1);
      }
    }
    if(heart)starlight(now);
    if(celebration){
      const elapsed=now-celebration,seq=[450,1050,1560,2320,2880,3540,4300,4950,5530];
      if(elapsed>seq[step]){
        const x=step%2?.8:.2;
        burst((x+rand(-.045,.045))*width,rand(.225,.435)*height,compact?46:80,
          Math.min(width*.32,height*.32),[1,3,2,4][step%4]);
        if(++step>=seq.length)celebration=0;
      }
    }else comet(time);
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];
      p.life-=dt;
      if(p.life<=0){sparks.splice(i,1);continue}
      const fade=p.life/p.max;
      const prevX=p.x,prevY=p.y;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      p.vx*=1-.96*dt;p.vy=p.vy*(1-.96*dt)+(p.kind?73:55)*dt;
      if(p.kind){
        ctx.strokeStyle=colors[p.idx];ctx.lineWidth=fade*1.75;ctx.globalAlpha=fade*.9;
        const tail=Math.min(.175,(p.max-p.life)*.6);
        ctx.beginPath();ctx.moveTo(prevX-p.vx*tail,prevY-p.vy*tail+35*tail*tail);
        ctx.quadraticCurveTo(prevX,prevY,p.x,p.y);ctx.stroke();
      }
      light(p.x,p.y,p.size*(.6+fade),Math.min(1,fade*2)*(.73+.27*Math.sin(time*15+p.k)),p.idx);
    }
    ctx.globalAlpha=1;
  }
  function run(){
    if(!raf&&!paused&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function pause(state){
    paused=state;cancelAnimationFrame(raf);raf=0;last=0;
    if(paused)ctx.clearRect(0,0,width,height);else run();
  }
  window.snow={
    shake,pause,
    wish(){celebration=performance.now();step=0;heart=celebration+3500;run()},
    reset(){celebration=0;gust=0;heart=0;sparks.length=0;run()},
    sprinkle(x,y){burst(x,y,8,45,1);run()}
  };
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',run);
  if(motion.addEventListener)motion.addEventListener('change',()=>{last=0;run()});
  resize();
})();
