/* ZISAI · real-time walk, controls, light and synthesized ambient sounds */
'use strict';
const keys=new Set(),joy={x:0,y:0,id:null},pad=$('#joystick'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let look=null,ready=false,dirty=true,atRest=true,lastDraw=0,lastTime=0,lastMotion=0,motionQuality=.51;
let floorY=ground+.045,clock=0,stride=0,moved=0;
function resetInput(){keys.clear();look=null;joy.id=null;joy.x=joy.y=0;pad.firstChild.style.transform=''}
function jump(s){
 resetInput();cam.x=s.x;cam.z=s.z;cam.yaw=s.yaw;cam.pitch=s.pitch;floorY=floorAt(cam.x,cam.z);cam.y=floorY+1.825;stride=0;
 dirty=true;lastMotion=0;
 if(!reduced)$('#flash').animate([{opacity:.32},{opacity:0}],{duration:510})
}
function position(dx,dz){
 // Small substeps keep railings and stone podiums solid, even on a slow device.
 const n=ceil(hypot(dx,dz)/.097);if(!n)return;
 let x=cam.x,z=cam.z;dx/=n;dz/=n;
 for(let j=0;j<n;j++){
  let X=x+dx,Z=z+dz;
  if(passable(X,Z,floorY)){x=X;z=Z}
  else if(passable(X,z,floorY))x=X;
  else if(passable(x,Z,floorY))z=Z;
  floorY=floorAt(x,z,floorY)
 }
 let dist=hypot(x-cam.x,z-cam.z);if(!dist)return;
 cam.x=x;cam.z=z;moved+=dist;stride+=dist*3.67;
 if(moved>.87){stepSound();moved=0}
 dirty=true;lastMotion=performance.now()
}
function control(dt){
 const key=x=>keys.has(x)?1:0;
 let turn=key('ArrowRight')-key('ArrowLeft'),u=key('KeyD')-key('KeyA')+joy.x,v=max(key('KeyW'),key('ArrowUp'))-max(key('KeyS'),key('ArrowDown'))-joy.y;
 if(turn){cam.yaw+=turn*dt*1.74;dirty=true;lastMotion=performance.now()}
 if(u||v){
   let amount=(key('ShiftLeft')||key('ShiftRight')?6.55:joy.id!==null?4.03:3.15)*dt/max(hypot(u,v),1);
   position((v*sin(cam.yaw)+u*cos(cam.yaw))*amount,(u*sin(cam.yaw)-v*cos(cam.yaw))*amount)
 }
 const target=floorY+1.825;
 let diff=target-cam.y;
 if(abs(diff)>.002){cam.y+=diff*clamp(dt*16,.1,1);dirty=true}
 else cam.y=target
}
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 let code=e.code;
 if(sheet.open){
   if(!e.repeat&&((code==='KeyM'&&sheet.classList.contains('map'))||(code==='KeyH'&&sheet.classList.contains('help'))||(code==='KeyI'&&sheet.classList.contains('story'))))sheet.close();
   return
 }
 if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(code)){
  e.preventDefault();hoursOpen(false);keys.add(code);return
 }
 if(e.repeat)return;
 if(code==='Escape'){hoursOpen(false);resetInput()}
 if(code==='KeyM')mapPanel();
 if(code==='KeyH')helpPanel();
 if(code==='KeyI')spotPanel();
 if(code==='KeyP')$('#photo').click();
 if(code==='KeyF')$('#full').click();
 if(code==='Home'){e.preventDefault();jump(stops[0])}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',resetInput);
addEventListener('resize',()=>{dirty=true;lastMotion=0});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(look||e.button!==0||sheet.open)return;
 canvas.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY};
 canvas.focus({preventScroll:true})
};
canvas.onpointermove=e=>{
 if(!look||e.pointerId!==look.id)return;
 const k=e.pointerType==='touch'?3.3/max(480,canvas.clientWidth):2.52/max(700,canvas.clientWidth*.66);
 cam.yaw+=(e.clientX-look.x)*k;cam.pitch=clamp(cam.pitch-(e.clientY-look.y)*k,-1.14,1.2);
 look.x=e.clientX;look.y=e.clientY;
 dirty=true;lastMotion=performance.now();$('#hud').classList.add('played')
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(look&&look.id===e.pointerId)look=null};
function tilt(e){
 if(e.pointerId!==joy.id)return;
 const r=pad.getBoundingClientRect(),range=r.width*.31,x=(e.clientX-r.left-r.width/2)/range,y=(e.clientY-r.top-r.height/2)/range;
 let m=max(1,hypot(x,y));joy.x=x/m;joy.y=y/m;
 if(hypot(joy.x,joy.y)<.09)joy.x=joy.y=0;
 pad.firstChild.style.transform='translate('+joy.x*range+'px,'+joy.y*range+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joy.id=e.pointerId;tilt(e);$('#hud').classList.add('played')};
pad.onpointermove=tilt;
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
 if(joy.id!==e.pointerId)return;joy.id=null;joy.x=joy.y=0;pad.firstChild.style.transform=''
};
let ac,master,enabled=false,songTimer;
function toneNote(hz,to,duration,vol,delay=0,type='sine'){
 let t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();o.type=type;
 o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(to,t+duration);
 v.gain.setValueAtTime(.00001,t);v.gain.exponentialRampToValueAtTime(vol,t+.012);v.gain.exponentialRampToValueAtTime(.00001,t+duration);
 o.connect(v).connect(master);o.start(t);o.stop(t+duration+.05)
}
function breeze(){
 let b=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=b.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=random()*2-1;
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),v=ac.createGain(),lfo=ac.createOscillator(),amt=ac.createGain();
 src.buffer=b;src.loop=true;filter.type='lowpass';filter.frequency.value=510;v.gain.value=.22;lfo.frequency.value=.096;amt.gain.value=180;
 lfo.connect(amt).connect(filter.frequency);src.connect(filter).connect(v).connect(master);
 src.start();lfo.start()
}
function song(){
 if(!enabled)return;
 if(random()<.63&&timeMode!==2){
   let k=1+random()*.28;toneNote(1690*k,2430*k,.26,.054);toneNote(2220*k,1730*k,.22,.046,.16);toneNote(1970*k,2670*k,.21,.038,.42)
 }else{
   let f=pick([523.25,587.33,659.25,783.99,880]);
   for(let a of [1,2.005,3.006])toneNote(f*a,f*a,3.8/a,.058/a)
 }
 songTimer=setTimeout(song,3200+random()*5600)
}
function stepSound(){if(enabled)toneNote(142,60,.125,.068)}
$('#audio').onclick=async()=>{
 try{
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);breeze()}
  if(ac.state==='suspended')await ac.resume();
  enabled=!enabled;clearTimeout(songTimer);master.gain.setTargetAtTime(enabled?.63:0,ac.currentTime,.17);if(enabled)song();
  icon($('#audio i'),enabled?'sound':'muted');$('#audio').setAttribute('aria-pressed',String(enabled));$('#audio').title=enabled?'关闭环境音':'开启环境音';$('#audio').setAttribute('aria-label',$('#audio').title);message(enabled?'已开启环境音':'已关闭环境音')
 }catch{message('当前浏览器无法播放环境音')}
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){resetInput();if(ac)ac.suspend()}
 else{if(ac&&enabled)ac.resume();dirty=true}
});
function ornament(t){
 const g=ctx;g.save();
 // Warm pools of light on the lanterns as daylight fades.
 if(timeMode){
  g.globalCompositeOperation='lighter';
  for(let [x,y,z,k] of lights){
    const p=projectPoint(x,y,z);if(!p)continue;let [u,v,d]=p;
    if(u<0||u>=W||v<0||v>=H||depth[(v|0)*W+(u|0)]>1/(d-.32))continue;
    const r=min(H/3,F/d*k*1.44);
    let l=g.createRadialGradient(u,v,0,u,v,r);l.addColorStop(0,timeMode===1?'#ffad507d':'#ffb936de');l.addColorStop(.2,timeMode===1?'#f9571836':'#fe641763');l.addColorStop(1,'#e1470000');
    g.fillStyle=l;g.fillRect(u-r,v-r,r*2,r*2)
  }
  g.globalCompositeOperation='source-over'
 }
 // Distant swifts keep a loose formation over the water
 if(timeMode!==2)for(let i=0;i<7;i++){
   let a=.105+sin(t*.12)*.17+i*.046+(i>3?.73:0),h=.284+.04*sin(i*5.2)+.031*sin(t*.34+i);
   let p=projectPoint(cam.x+sin(a)*92,cam.y+h*92,cam.z-cos(a)*92);
   if(!p)continue;
   let [x,y]=p;if(x<0||x>=W||y<0||y>=H||depth[(y|0)*W+(x|0)])continue;
   let r=(.006+.004*abs(sin(i*31)))*F,yy=r*(.32+.43*sin(t*4.4+i*3.1));
   g.beginPath();g.moveTo(x-r,y-yy);g.quadraticCurveTo(x-r*.32,y-yy*.96,x,y);g.quadraticCurveTo(x+r*.27,y-yy,x+r,y-yy*1.18);
   g.quadraticCurveTo(x+r*.4,y-yy*.33,x,y+r*.28);g.quadraticCurveTo(x-r*.33,y-yy*.32,x-r,y-yy);g.fillStyle='#253a43da';g.fill()
 }
 // Wind-blown leaves around the southern maple
 for(let i=0;i<28;i++){
   let k=(t*.095+i*.618)%1,X=-10.8+sin(i*2.51)*5.8+3.6*k+sin(t+i)*.8,z=22+cos(i*5.22)*4.45+sin(.68*t+i),y=7-k*5.8;
   let p=projectPoint(X,y,z);if(!p)continue;
   let [u,v,d]=p;
   if(u<0||u>=W||v<0||v>=H||depth[(v|0)*W+(u|0)]>1/d)continue;
   let r=min(15,F*.046/d);g.globalAlpha=min(1,k*12,(1-k)*7);
   oval(g,u,v,r,r*(.14+abs(sin(t*2+i))*.4),timeMode===2?'#ffc454':['#e98226','#b84117','#fbac28'][i%3],sin(i*19+t*2)*1.5)
 }
 g.restore()
}
function drawStill(){
 size(1);compose();water(clock);ornament(clock);updateHUD();dirty=false;atRest=true
}
function tick(now){
 requestAnimationFrame(tick);
 let dt=min(.133,(now-lastTime)/1000);lastTime=now;
 if(document.hidden||sheet.open||!ready)return;
 control(dt);if(!reduced)clock+=dt;
 let moving=now-lastMotion<176;
 if(dirty||(!moving&&!atRest)){
   let start=performance.now();
   if(moving){
     size(motionQuality);let bob=reduced?0:sin(stride)*.023;cam.y+=bob;compose();water(clock);ornament(clock);cam.y-=bob;updateHUD();atRest=false;dirty=false
   }else drawStill();
   lastDraw=now
 }else if(!reduced&&now-lastDraw>55){water(clock);ornament(clock);lastDraw=now}
}
function init(){
 try{
  materials();maple();willow();makeGarden();bakeShadows();drawMap();sky(0);
  floorY=floorAt(cam.x,cam.z);cam.y=floorY+1.825;
  drawStill();ready=true;$('#load').hidden=true;
  requestAnimationFrame(tick)
 }catch(e){
  $('#loadtext').textContent='场景加载未完成，请刷新或用新版浏览器打开';console.error(e)
 }
}
init();

/* =========================================
   紫塞 · 避暑山庄
   原创背景音乐《水心晚照》
   纯 JavaScript 合成音乐
   ========================================= */

;(() => {

  const btn = document.getElementById('audio');
  if (!btn) return;

  const music = new Audio();

  music.loop = true;
  music.preload = 'none';
  music.setAttribute('playsinline', '');

  let wanted = false;
  let version = 0;

  // 生成背景音乐
  function createMusic() {

    // 五声音阶旋律
    const bars = [
      'F--AB-A-', 'E--DE---',
      'D-FAC--B', 'A----.FE',
      'F--ED-b-', 'a-DEF--A',
      'E--FE-a-', 'D-----..',

      'A--BC---', 'B-A-F--E',
      'D-EFA---', 'E----.D-',
      'b-D-F-A-', 'B--AF--.',
      'E--DE-F-', 'D-----..',

      'F--AB-C-', 'H--CB-A-',
      'C--BA-F-', 'E---.DE-',
      'F--ED-b-', 'a-DEF--.',
      'E--FE-a-', 'D-----..'
    ];

    const pitch = {
      a: 57,
      b: 59,
      D: 62,
      E: 64,
      F: 66,
      A: 69,
      B: 71,
      C: 74,
      H: 76
    };

    // 低音伴奏
    const bass = [
      50,45,47,42,43,50,45,50,
      47,42,43,45,47,43,45,50,
      50,45,47,45,43,50,45,50
    ];

    const rate = 16000;
    const N = 72 * rate;
    const x = new Float32Array(N);
    const s = Math.sin;

    // 合成乐器
    function note(at, n, len, v, flute = false) {

      const w = 2 * Math.PI * 440 *
        2 ** ((n - 69) / 12);

      for (let i = 0; i < len * rate; i++) {

        const t = i / rate;
        const p = w * t;

        const tail = Math.min(
          1, (len - t) * 12
        );

        let y;

        if (flute) {

          // 箫声，加入轻微颤音
          y = Math.min(1, t * 12) * (
            s(p + .16 * s(31 * t)) +
            .16 * s(2 * p)
          );

        } else {

          // 古筝拨弦，模拟自然衰减
          y = Math.min(1, t * 180) *
            Math.exp(-2 * t) * (
              s(p) +
              .36 * s(2.002 * p) +
              .17 * s(3.01 * p)
            );
        }

        x[(at * rate + i) % N] +=
          v * y * tail;
      }
    }

    // 编排整首曲子
    bars.forEach((bar, k) => {

      note(k * 3, bass[k], 2.9, .21);

      note(
        k * 3 + 1.5,
        bass[k] + 7,
        1.5,
        .12
      );

      for (let j = 0; j < 8; j++) {

        const n = pitch[bar[j]];

        if (!n) continue;

        let l = 1;

        while (bar[j + l] === '-') {
          l++;
        }

        const a = k * 3 + j * .375;

        // 前段古筝独奏
        if (k < 8 || k >= 16) {
          note(a, n, 2, .39);
        }

        // 中段箫声及后段合奏
        if (k >= 8 && k < 20) {
          note(
            a,
            n,
            l * .375,
            k < 16 ? .24 : .13,
            true
          );
        }
      }
    });

    // 在浏览器内存中生成 WAV 音频
    const buf = new ArrayBuffer(44 + 2 * N);
    const d = new DataView(buf);

    function str(i, t) {
      for (const c of t) {
        d.setUint8(i++, c.charCodeAt(0));
      }
    }

    str(0, 'RIFF');
    str(8, 'WAVEfmt ');
    str(36, 'data');

    for (const [i, v] of [
      [4, 36 + 2 * N],
      [16, 16],
      [24, rate],
      [28, 2 * rate],
      [40, 2 * N]
    ]) {
      d.setUint32(i, v, true);
    }

    for (const [i, v] of [
      [20, 1],
      [22, 1],
      [32, 2],
      [34, 16]
    ]) {
      d.setUint16(i, v, true);
    }

    for (let i = 0; i < N; i++) {
      d.setInt16(
        44 + 2 * i,
        30000 * Math.tanh(x[i]),
        true
      );
    }

    return URL.createObjectURL(
      new Blob([buf], {
        type: 'audio/wav'
      })
    );
  }

  // 更新声音按钮
  function updateButton(on) {

    enabled = on;

    icon(
      $('#audio i'),
      on ? 'sound' : 'muted'
    );

    btn.title = on
      ? '关闭音乐与环境音'
      : '开启音乐与环境音';

    btn.setAttribute(
      'aria-label',
      btn.title
    );

    btn.setAttribute(
      'aria-pressed',
      String(on)
    );
  }

  // 保留原有环境音、鸟鸣和脚步声
  function startAmbient() {

    try {

      if (!ac) {

        const AudioCtx =
          window.AudioContext ||
          window.webkitAudioContext;

        if (!AudioCtx) return;

        ac = new AudioCtx();

        master = ac.createGain();
        master.gain.value = 0;
        master.connect(ac.destination);

        breeze();
      }

      ac.resume().catch(() => {});

      master.gain.setTargetAtTime(
        .38,
        ac.currentTime,
        .3
      );

      clearTimeout(songTimer);

      song();

    } catch (e) {
      console.warn('环境音暂不可用', e);
    }
  }

  function stopMusic() {

    version++;

    music.pause();

    clearTimeout(songTimer);

    updateButton(false);

    if (ac && master) {

      master.gain.setTargetAtTime(
        0,
        ac.currentTime,
        .08
      );
    }
  }

  // 播放音乐
  function playMusic() {

    const current = ++version;

    try {

      if (!music.src) {
        music.src = createMusic();
      }

      // 直接由用户点击触发播放
      const result = music.play();

      // 同时尝试唤醒手机音频上下文
      try {

        const AudioCtx =
          window.AudioContext ||
          window.webkitAudioContext;

        if (!ac && AudioCtx) {

          ac = new AudioCtx();

          master = ac.createGain();
          master.gain.value = 0;
          master.connect(ac.destination);

          breeze();
        }

        if (ac) {
          ac.resume().catch(() => {});
        }

      } catch (e) {
        console.warn('音频上下文不可用', e);
      }

      if (result) {

        result.catch(e => {

          if (current !== version) return;

          wanted = false;

          stopMusic();

          message('请再次点击声音按钮');

          console.warn('音乐播放失败', e);
        });
      }

    } catch (e) {

      wanted = false;

      stopMusic();

      message('当前浏览器无法播放音乐');

      console.warn(e);
    }
  }

  // 确认真正开始播放
  music.onplaying = () => {

    if (!wanted || document.hidden) {

      music.pause();
      return;
    }

    if (!enabled) {

      updateButton(true);

      startAmbient();

      message('♫ 正在播放 · 水心晚照');
    }
  };

  // 接管原来的声音按钮
  btn.onclick = () => {

    wanted = !wanted;

    if (wanted) {

      playMusic();

    } else {

      stopMusic();

      message('已关闭音乐与环境音');
    }
  };

  // 切换到后台时暂停音乐
  document.addEventListener(
    'visibilitychange',
    () => {

      if (document.hidden) {

        stopMusic();

      } else if (wanted) {

        playMusic();
      }
    }
  );

  updateButton(false);

})();