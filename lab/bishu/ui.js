'use strict';
const symbols={
 sun:'<circle cx="12" cy="12" r="4.7"/><path d="M12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2M4.5 4.5l1.6 1.6M17.9 17.9l1.6 1.6M4.5 19.5l1.6-1.6M17.9 6.1l1.6-1.6"/>',
 moon:'<path d="M20.8 14A9.2 9.2 0 0 1 10 3.2 9.23 9.23 0 1 0 20.8 14Z"/><path d="M17 3v5m-2.5-2.5h5"/>',
 sunset:'<path d="M2 17h20M6 21h12M7 14a5 5 0 1 1 10 0M12 2v3M3 6l2 2M21 6l-2 2M1 13h2M21 13h2"/>',
 chev:'<path d="m5 9 7 7 7-7"/>',
 muted:'<path d="M11 4 5.8 8.5H2v7h3.8L11 20ZM16.5 9l5 6M21.5 9l-5 6"/>',
 sound:'<path d="M11 4 5.8 8.5H2v7h3.8L11 20ZM15.3 8a5.6 5.6 0 0 1 0 8M18.5 5a9.7 9.7 0 0 1 0 14"/>',
 camera:'<path d="M4 6.5h3L9 4h6l2 2.5h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 expand:'<path d="M8.6 3H3v5.6M15.4 3H21v5.6M3 15.4V21h5.6M21 15.4V21h-5.6"/>',
 shrink:'<path d="M3 8h5V3M21 8h-5V3M8 21v-5H3M16 21v-5h5"/>',
 mouse:'<rect x="5" y="1.7" width="14" height="20.6" rx="7"/><path d="M12 6v4"/>',
 map:'<path d="M2 5.5 9 3l6 2.5 7-2.5v15.5L15 21l-6-2.5L2 21ZM9 3v15.5M15 5.5V21"/>',
 pin:'<circle cx="12" cy="9.6" r="2.65"/><path d="M19.6 9.6c0 5.6-7.6 12.4-7.6 12.4S4.4 15.2 4.4 9.6a7.6 7.6 0 0 1 15.2 0Z"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m-.02-10h.04" stroke-width="2.25"/>',
 question:'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.8 2.8 0 1 1 4.5 2.3c-1.6 1.2-1.7 1.4-1.7 2.7m0 3h.01"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>'
};
function icon(i,id){i.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+symbols[id]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>icon(i,i.dataset.icon));
const stops=[
 {name:'水心榭',x:-6.85,z:29.58,yaw:.493,pitch:.055,mx:0,mz:4,
 detail:'三座亭榭隔水相连，南北各一座方亭，中间是水榭。沿着朱栏走到桥心，向两侧转身，看近处的柱子怎样把远处的山和水框进来。'},
 {name:'烟雨楼',x:-32,z:11.86,yaw:0,pitch:.218,mx:-32,mz:-3,
 detail:'烟雨楼坐落在青莲岛上，取意于嘉兴南湖烟雨楼。站在楼前石径上向南回望，木桥在水面折了几道弯，通向对岸的柳荫。'},
 {name:'金山',x:37,z:22.9,yaw:0,pitch:.258,mx:37,mz:4,
 detail:'岛上高处是上帝阁。过桥沿台阶上行，走到阁前再转过身，能从高处看见湖畔和桥的轮廓。沿着阁旁的石台绕到北面，还能从另一侧下山。'},
 {name:'南岸荷塘',x:14,z:27.36,yaw:-.91,pitch:-.045,mx:14,mz:29,
 detail:'这里是为漫游设计的临水木台。低头看脚下的荷叶，再抬眼看水心榭。试试切换到月夜，看看桥下的灯影。',art:true},
 {name:'北岸松径',x:.18,z:-30.74,yaw:Math.PI,pitch:.03,mx:0,mz:-23,
 detail:'这里是为漫游设计的湖区北岸。正对面是水心榭，向西可走到青莲岛，向东可经木桥去金山。走进桥头的方亭，南岸的风景便会一点点展开。',art:true}
];
const sheet=$('#sheet'),content=$('#content'),hours=$('#hours'),modes=['晴昼','夕照','月夜'],modeIcons=['sun','sunset','moon'];
let active=0,toastTimer,mapbase,dirTag='',moveTag='';
function message(a){let el=$('#message');el.textContent=a;el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),1950)}
function compass(){
 let g=$('#compass').getContext('2d'),deg=cam.yaw*180/PI;
 g.clearRect(0,0,640,100);g.textAlign='center';g.textBaseline='middle';g.shadowColor='#0c2831aa';g.shadowBlur=4;
 for(let j=ceil((deg-57)/5);j*5<deg+57;j++){
  let x=320+(j*5-deg)*6.1;
  const big=j%9===0;
  if(big){g.fillStyle='#fffef6';g.font='600 25px system-ui';g.fillText(['N','NE','E','SE','S','SW','W','NW'][((j/9%8)+8)%8],x,21)}
  const len=big?19:j%3===0?13:7;
  line(g,big?'#fffdf5':'#fffff9c0',big?3:2,[x,62-len],[x,62])
 }
 poly(g,'#ffdc95',[309,86],[320,68],[331,86],[320,82]);
}
function drawMap(){
 let g=cv(1120,960);g.scale(10,10);g.translate(56,48);let keep=seed;seed=672;
 g.fillStyle='#6eaa9f';g.fillRect(-56,-48,112,96);g.lineCap='round';
 for(let i=0;i<2400;i++){
  let x=rnd(-56,56),z=rnd(-48,48);line(g,pick(['#c1dacc48','#517f6e49']),rnd(.04,.15),[x,z],[x+rnd(.28,1.3),z])
 }
 // The shore follows the walkable footprints. Fine ink strokes soften the edge.
 for(let l of lanes.filter(a=>!a.len&&a.type==='grass')){
   let x=l.x-l.w/2,z=l.z-l.d/2;
   let polyline=[];
   for(let i=0;i<4;i++){
    let xx=i===0||i===3?x:x+l.w,zz=i<2?z:z+l.d;
    for(let j=0;j<(i%2?l.d:l.w);j+=.8){
     let a=sin(j*.68)*.5+rnd(-.33,.37);
     polyline.push([xx+[j,a,-j,a][i],zz+[a,j,a,-j][i]])
    }
   }
   poly(g,'#d7cf96',...polyline);g.lineWidth=.65;g.strokeStyle='#f7ebc8';g.stroke();
   for(let i=0;i<l.w*l.d*.36;i++)oval(g,x+rnd(l.w),z+rnd(l.d),rnd(.15,1.2),rnd(.2,.6),pick(['#79925344','#657c4644','#eaeaaf3f']))
 }
 for(let l of lanes)if(l.len)line(g,'#605948',l.width+.17,[l.x,l.z],[l.X,l.Z]);
 for(let l of lanes){
   if(l.len){
    line(g,l.type==='wood'?'#d89562':'#f6dfad',l.width-.54,[l.x,l.z],[l.X,l.Z])
   }else if(l.type!=='grass'){
    g.fillStyle=l.type==='wood'?'#dab072':'#f7e1b1';g.fillRect(l.x-l.w/2,l.z-l.d/2,l.w,l.d)
   }
 }
 for(let [x,z,h] of trees){
   for(let j=0;j<6;j++){
    const xx=x+rnd(-1,1),zz=z+rnd(-1,1),r=rnd(.44,1.49);
    oval(g,xx,zz,r,r,'#456845');oval(g,xx+.07,zz-.24,r*.89,r*.91,pick(['#7f9d5a','#708c45','#9ea951','#728648']))
   }
 }
 for(let [x,z,w,d] of halls){
   g.fillStyle='#60382b';g.fillRect(x-w/2-.8,z-d/2-.7,w+1.6,d+1.4);
   g.fillStyle='#b95d33';g.fillRect(x-w/2-.53,z-d/2-.81,w+1.06,d+1.27);
   line(g,'#f9d792',.4,[x-w/2-.4,z-d/2-.54],[x,z],[x+w/2+.4,z-d/2-.54]);
   line(g,'#854229',.4,[x-w/2-.4,z+d/2+.31],[x,z],[x+w/2+.4,z+d/2+.31])
 }
 grain(g,6);mapbase=g.canvas;seed=keep
}
function markPlayer(g,x,y,s){
 g.save();g.translate(x,y);g.scale(s,s);g.rotate(cam.yaw);
 let glow=g.createRadialGradient(0,0,1,0,0,65);glow.addColorStop(0,'#ffffeac9');glow.addColorStop(1,'#fffce100');
 poly(g,glow,[0,2],[-38,-66],[38,-66]);g.shadowColor='#442b17a0';g.shadowBlur=6;
 poly(g,'#fffef3',[0,-29],[-18,16],[0,10],[18,16]);
 poly(g,'#ba321b',[0,-21],[-12,11],[0,6],[12,11]);g.restore()
}
function minimap(){
 let g=$('#tiny').getContext('2d'),x=clamp(cam.x,-25,25),z=clamp(cam.z,-18,18);
 g.drawImage(mapbase,(x+56)*10-300,(z+48)*10-300,600,600,0,0,320,320);
 let m=320/60,px=cam.x-x,pz=cam.z-z,mul=min(1,22.8/(hypot(px,pz)||1));markPlayer(g,160+px*m*mul,160+pz*m*mul,1.13);
 let sh=g.createRadialGradient(160,160,85,160,160,165);sh.addColorStop(0,'#18262800');sh.addColorStop(1,'#10271972');g.fillStyle=sh;g.fillRect(0,0,320,320);
 g.fillStyle='#fff9d5';g.textAlign='center';g.font='bold 28px Georgia,serif';g.shadowBlur=5;g.shadowColor='#000';g.fillText('N',160,37);g.shadowBlur=0
}
function updateHUD(){
 let x=cam.x,z=cam.z;
 const newSpot=z< -26.95?4:x>23&&z<30.5?2:x< -19&&z<30.5?1:z>=24&&x>=4?3:0;
 if(active!==newSpot){active=newSpot;$('#where').textContent=stops[active].name}
 let dir=Math.round(cam.yaw*300),pos=[floor(x*7),floor(z*7),dir].join('/');
 if(dir!==dirTag){compass();dirTag=dir}
 if(moveTag!==pos){minimap();moveTag=pos}
}
function hoursOpen(open){hours.hidden=!open;$('#day').setAttribute('aria-expanded',String(open))}
function dialog(kind,over,title,html){
 resetInput();hoursOpen(false);sheet.className=kind;
 $('#kicker').textContent=over;$('#sheettitle').textContent=title;content.innerHTML=html;sheet.showModal();sheet.scrollTop=0
}
function mapPanel(){
 dialog('map','避暑山庄  ·  湖区','游览图','<div id="plan"><canvas id="atlas" width="1120" height="960"></canvas></div><small>点选景点前往。仅供漫游，不作实地导航。</small>');
 let g=$('#atlas').getContext('2d');g.drawImage(mapbase,0,0);markPlayer(g,(56+cam.x)*10,(48+cam.z)*10,1.44);
 for(let s of stops){
   let a=document.createElement('button');a.className='stop'+(s===stops[active]?' active':'');a.textContent=s.name;
   a.style.left=(s.mx+56)/112*100+'%';a.style.top=(s.mz+48)/96*100+'%';
   a.onclick=()=>{sheet.close();jump(s)};$('#plan').append(a)
 }
}
function spotPanel(){
 let a=stops[active];
 dialog('story',a.art?'紫塞  ·  写意取景':'承德避暑山庄  ·  湖区',a.name,'<p>'+a.detail+'</p><small>场景采用写意建模，景点间距、桥路和建筑细节经过调整。</small><button class="primary">打开游览图</button>');$('.primary').onclick=mapPanel
}
function helpPanel(){
 let rows=matchMedia('(pointer:coarse)').matches||innerWidth<701?[['左下摇杆','前后左右行走'],['拖动画面','转身或抬头低头'],['点击景名','查看介绍'],['游览图','切换位置']]:[['W A S D','前进、左移、后退、右移'],['方向键','前后走动、左右转身'],['拖动鼠标','环顾四周'],['Shift','按住快走'],['M　/　I','游览图、景点介绍'],['P　/　F','保存风景照、全屏'],['H　/　Esc','操作说明、关闭面板']];
 dialog('help','紫塞  ·  交互实验室','漫游指南',rows.map(a=>'<div class="row">'+a[0]+'<span>'+a[1]+'</span></div>').join('')+''+$('#notes').innerHTML+'<small>湖区写意漫游，不作测绘或导航依据。环境音默认关闭。</small><button class="primary">回到起点</button>');$('.primary').onclick=()=>{sheet.close();jump(stops[0])}
}
$('#day').onclick=()=>hoursOpen(hours.hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('nav'))hoursOpen(false)});
for(let a of hours.querySelectorAll('button'))a.onclick=()=>{
 let n=+a.dataset.mode;hoursOpen(false);if(n===timeMode)return;
 timeMode=n;icon($('#day i'),modeIcons[n]);$('#day span').textContent=modes[n];
 for(let k of hours.children)k.setAttribute('aria-pressed',String(k===a));
 grade(n);sky(n);dirty=true
};
$('#openmap').onclick=mapPanel;$('#hints').onclick=$('#help').onclick=helpPanel;$('#spot').onclick=spotPanel;
$('#close').onclick=()=>sheet.close();
sheet.addEventListener('close',()=>{canvas.focus({preventScroll:true});dirty=true});
sheet.addEventListener('click',e=>{if(e.target===sheet){let r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()}});
$('#full').onclick=async()=>{try{
 if(document.fullscreenElement)await document.exitFullscreen();
 else await $('#walk').requestFullscreen()
 }catch{message('当前窗口不支持全屏，请在浏览器中打开')}};
document.addEventListener('fullscreenchange',()=>{
 let full=!!document.fullscreenElement;
 icon($('#full i'),full?'shrink':'expand');$('#full').setAttribute('aria-label',full?'退出全屏':'全屏');$('#full').title=full?'退出全屏  F':'全屏  F'
});
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#photo').onclick=()=>{
 if(!ready)return;
 resetInput();drawStill();
 const image=canvas.toDataURL('image/jpeg',.945);
 const name='紫塞-'+stops[active].name+'-'+modes[timeMode]+'.jpg';
 dialog('print','紫塞  ·  '+modes[timeMode],stops[active].name,'<img alt="当前视角的风景照" id="postcard"><a id="save" class="primary">下载风景照</a><small>手机也可以长按图片保存</small>');
 $('#postcard').src=image;
 const save=$('#save');save.download=name;save.href=image;
 canvas.toBlob(blob=>{
  if(!blob||!sheet.open||!save.isConnected)return;
  const url=URL.createObjectURL(blob);save.href=url;
  sheet.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),5000),{once:true})
 },'image/jpeg',.945);
 if(!reduced)$('#flash').animate([{opacity:.8},{opacity:0}],{duration:310})
};
