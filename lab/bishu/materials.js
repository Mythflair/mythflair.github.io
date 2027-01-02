/* Procedural materials. The textures and cutouts are painted once per visit. */
const serif='"Songti SC","STSong","SimSun","Noto Serif CJK SC",serif';
function materials(){
 paint('stone',512,512,(g,w,h)=>{
   g.fillStyle='#948775';g.fillRect(0,0,w,h);
   for(let j=0;j<8;j++){
     const step=j%3===1?128:171;
     for(let i=-1;i<5;i++){
       let x=step*i+(j%2?65:0),y=j*64;
       g.fillStyle=tint('#d8c9b3',rnd(.86,1.08));g.fillRect(x+1,y+1,step-2,62);
       line(g,'#f5e6cdab',2,[x+1,y+61],[x+1,y+2],[x+step-2,y+2]);
       for(let k=0;k<20;k++)oval(g,x+rnd(step),y+rnd(4,61),rnd(2,23),rnd(.2,2),'#6b5d4511')
     }
   }
   grain(g,14)
 });
 paint('blocks',256,256,g=>{
  g.fillStyle='#605e55';g.fillRect(0,0,256,256);
  for(let y=0;y<8;y++)for(let x=-1;x<3;x++){
    let a=x*124+(y%2)*60;g.fillStyle=tint('#b1a794',rnd(.77,1.18));g.fillRect(a,y*32+1,122,31);g.fillStyle='#e3dfc466';g.fillRect(a,y*32+1,122,2)
  }
  g.fillStyle=grad(g,256,'#695b4500','#434b431a','#323c39cb');g.fillRect(0,0,256,256);grain(g,18)
 });
 paint('wood',256,256,g=>{
  g.fillStyle='#b57b4d';g.fillRect(0,0,256,256);for(let j=0;j<8;j++){
    g.fillStyle=tint('#99613e',rnd(.83,1.2));g.fillRect(0,j*32,256,31);g.fillStyle='#65311c';g.fillRect(0,j*32+30,256,2);
    for(let i=0;i<28;i++)oval(g,rnd(256),j*32+rnd(30),rnd(3,116),rnd(.2,.9),'#49210639')
  }grain(g,8)
 });
 paint('wall',256,256,g=>{g.fillStyle=grad(g,256,'#925239','#b95e39','#cb7443','#8c4631');g.fillRect(0,0,256,256);grain(g,11)});
 paint('grass',256,256,g=>{
  g.fillStyle='#95a94e';g.fillRect(0,0,256,256);
  for(let i=0;i<4700;i++){let x=rnd(256),y=rnd(256);oval(g,x,y,rnd(1,9),rnd(1,3),pick(['#bcbc4535','#44662939','#b7be6e63','#f5d77138']),rnd(PI))}
  grain(g,19)
 });
 paint('tile',256,256,g=>{
   g.fillStyle='#253642';g.fillRect(0,0,256,256);
   for(let i=0;i<8;i++){
     let x=i*32,l=g.createLinearGradient(x,0,x+32,0);
     ['#21303a','#3e5158','#2a3943','#475762','#8d9a9c','#4e656c','#26343f'].forEach((c,j)=>l.addColorStop([0,.35,.49,.57,.72,.84,1][j],c));
     g.fillStyle=l;g.fillRect(x,0,32,256);
     for(let j=0;j<7;j++){
      let y=j*40+rnd(0,2);
      g.fillStyle='rgba(0,0,0,'+rnd(0,.14)+')';g.fillRect(x,y,32,39);
      line(g,'#a1b6ad8a',1,[x,y],[x+12,y+2],[x+21,y-1],[x+32,y]);
      line(g,'#101b23a8',3,[x,y+2],[x+12,y+4],[x+21,y+1],[x+32,y+2])
     }
   }grain(g,7)
 });
 paint('rim',256,32,g=>{
    g.fillStyle='#242b2e';g.fillRect(0,0,256,32);g.fillStyle='#998663';g.fillRect(0,0,256,3);
    for(let i=0;i<8;i++){
      let x=16+32*i;
      oval(g,x,13,13,13,'#748180');oval(g,x,14,11,10,'#354448');oval(g,x,14,5,5,'#b0afa0');
      poly(g,'#7f897f',[x+12,7],[x+17,31],[x+21,8])
    }
 });
 for(let t=0;t<2;t++)paint(t?'gold':'beam',512,64,g=>{
    const ochre='#ffe09a',teal=t?'#921f16':'#126358',blue=t?'#611613':'#143d4f';
    g.fillStyle=teal;g.fillRect(0,0,512,64);
    for(let y of [2,9,54,61])line(g,ochre,2,[0,y],[512,y]);
    for(let x of [26,126,256,386,486]){
      let w=x===256?106:45;poly(g,blue,[x-w,32],[x-.6*w,12],[x+.6*w,12],[x+w,32],[x+.6*w,52],[x-.6*w,52]);
      line(g,ochre,2,[x-w,32],[x-.6*w,12],[x+.6*w,12],[x+w,32],[x+.6*w,52],[x-.6*w,52],[x-w,32]);
      for(let i=0;i<8;i++)oval(g,x+cos(i*PI/4)*10,32+sin(i*PI/4)*9,4.8,3.5,ochre,i*PI/4);
      oval(g,x,32,5,5,'#d75025');
      for(let sign of [-1,1])for(let j=0;j<(x===256?4:1);j++)line(g,'#f4d386',1.7,[x+sign*(19+j*15),32],[x+sign*(25+j*15),24],[x+sign*(32+j*15),32],[x+sign*(25+j*15),40],[x+sign*(19+j*15),32])
    }
 });
 paint('railing',256,128,g=>{
   const red='#9a3424',gold='#ecaa59';
   for(let y of [9,108]){g.fillStyle=red;g.fillRect(0,y-5,256,16);g.fillStyle='#d76534';g.fillRect(0,y-6,256,3)}
   for(let x=0;x<=256;x+=32){
     g.fillStyle=red;g.fillRect(x-5,17,10,90);g.fillStyle='#d45732';g.fillRect(x-4,18,2,90);g.fillStyle=gold;g.fillRect(x-5,25,10,5)
   }
   line(g,red,9,[0,54],[256,54]);line(g,gold,2,[0,49],[256,49])
 });
 paint('window',256,256,g=>{
   g.fillStyle=grad(g,256,'#241f20','#75502c','#efb971','#61301d');g.fillRect(0,0,256,256);
   for(let i=0;i<=256;i+=32){line(g,'#66271f',6,[i,0],[i,256]);line(g,'#53271c',5,[0,i],[256,i])}
   for(let i=0;i<256;i+=64)for(let j=0;j<256;j+=64){
    line(g,'#6c2b21',4,[i,j+32],[i+32,j],[i+64,j+32],[i+32,j+64],[i,j+32])
   }
   for(let i=0;i<=256;i+=128){line(g,'#8e3223',16,[i,0],[i,256]);line(g,'#dd9a54',2,[i+5,0],[i+5,256])}
 });
 for(let name of ['水心榭','烟雨楼','上帝阁','避暑山庄'])paint(name,512,128,(g,w,h)=>{
   g.fillStyle='#58301e';g.fillRect(0,0,w,h);
   for(let i of [4,8,17,22]){g.strokeStyle=i===8?'#996136':'#eac279';g.lineWidth=i===8?6:2;g.strokeRect(i,i,w-i*2,h-i*2)}
   g.fillStyle='#142830';g.fillRect(24,24,464,80);
   for(let i=0;i<28;i++){oval(g,18+17.6*i,13,3,3,'#e8bf6f');oval(g,18+17.6*i,115,3,3,'#e8bf6f')}
   g.textAlign='center';g.textBaseline='middle';g.font='bold 71px '+serif;g.fillStyle='#ffda87';
   [...name].reverse().forEach((ch,i)=>g.fillText(ch,256+(i-(name.length-1)/2)*(name.length===4?104:125),62))
 });
 paint('lamp',128,256,g=>{
   line(g,'#662c19',3,[64,0],[64,218]);
   g.fillStyle='#482a19';g.fillRect(42,33,44,14);g.fillRect(42,148,44,16);
   let li=g.createRadialGradient(73,88,7,61,105,65);li.addColorStop(0,'#ff9a46');li.addColorStop(.5,'#ef4020');li.addColorStop(.9,'#b41b13');li.addColorStop(1,'#741116');
   oval(g,64,98,61,57,li);
   for(let i=1;i<6;i++){g.strokeStyle='#86240e8c';g.lineWidth=1.5;g.beginPath();g.ellipse(64,98,i*11.5,56,0,0,TAU);g.stroke()}
   for(let y of [37,44,151,159])line(g,'#fdc553',4,[42,y],[86,y]);
   oval(g,64,171,7,9,'#eca442');
   for(let i=-8;i<=8;i++)line(g,i%2?'#cd2610':'#fa6b1f',2,[64+i*.6,180],[64+i*1.35,rnd(221,238)])
 });
 paint('shade',256,256,g=>{let l=g.createRadialGradient(128,128,0,128,128,125);l.addColorStop(0,'#25302b');l.addColorStop(1,'#53583a00');g.fillStyle=l;g.fillRect(0,0,256,256)});
 for(let i=0;i<5;i++)makeTree(i);
 paint('reed',256,128,g=>{
   for(let i=0;i<85;i++){let x=rnd(32,224),h=rnd(23,125),s=rnd(-38,38);poly(g,pick(['#4e712d','#718931','#496c30','#aaba43','#bac558']),[x,128],[x+s,128-h],[x+5,128])}
   for(let j=0;j<16;j++){let x=rnd(25,230),y=rnd(16,64);line(g,'#93a343',2,[x,126],[x+3,y]);oval(g,x+3,y,2,14,'#a37d36',.1)}
 });
 paint('lotus',128,128,g=>{
   line(g,'#516425',4,[66,128],[61,56]);
   for(let j=0;j<3;j++)for(let i=-3;i<4;i++){
    let a=i*.34,w=38-j*7;
    let l=g.createLinearGradient(0,8+j*19,0,68+j*7);l.addColorStop(0,'#df316b');l.addColorStop(.55,'#ff88af');l.addColorStop(1,'#fff8e3');
    oval(g,63+sin(a)*w,63-cos(a)*w*.6+j*9,11,32-j*4,l,a)
   }
   oval(g,63,60,10,5,'#ffcb61')
 });
 paint('pad',128,128,g=>{
   g.fillStyle='#559540';g.beginPath();g.moveTo(62,63);for(let i=.16;i<6.19;i+=.07){let r=rnd(56,63);g.lineTo(64+cos(i)*r,64+sin(i)*r)}g.fill();
   for(let a=.21;a<6.21;a+=.16)line(g,'#b4c43590',1.8,[62,64],[64+58*cos(a),64+58*sin(a)]);
   oval(g,63,63,9,9,'#9ece50')
 });
 paint('leaf',64,64,g=>{
   poly(g,'#c74917',[31,61],[29,46],[8,47],[15,36],[2,28],[20,28],[14,10],[25,21],[33,0],[38,21],[52,11],[47,28],[63,26],[51,39],[57,46],[35,44]);
   line(g,'#f69826',2,[31,61],[33,14])
 });
}
// Branches taper fork by fork. Ordered flecks of light keep the crowns irregular.
function makeTree(type){
 let set=[['#153c34','#225240','#467431','#7fa736','#bcd64b'],['#462e18','#945011','#c8860d','#edad27','#ffdb54'],['#401d18','#782315','#bc3216','#ec5319','#ff892c'],['#112f2e','#17483a','#206144','#438451','#7aa04b'],['#314c24','#516d24','#6c9033','#95b83d','#c9dd52']][type];
 const pine=type===3,willow=type===4;
 paint('tree'+type,512,512,g=>{
   const hits=[];
   function limb(x,y,w,a,r,n){
    let nx=x+sin(a)*r,ny=y-cos(a)*r;
    poly(g,'#3e3027',[x-cos(a)*w,y-sin(a)*w],[nx-cos(a)*w*.56,ny-sin(a)*w*.56],[nx+cos(a)*w*.56,ny+sin(a)*w*.56],[x+cos(a)*w,y+sin(a)*w]);
    line(g,'#815030',w*.19,[x+cos(a)*w*.77,y+sin(a)*w*.77],[nx+cos(a)*w*.47,ny+sin(a)*w*.47]);
    if(n===0){hits.push([clamp(nx,65,447),clamp(ny,68,310),rnd(.6,1.23)]);return}
    limb(nx,ny,w*.65,a*.75+rnd(-.36,.36),r*.78,n-1);
    limb(nx,ny,w*.6,a*.71+(rnd()<.5?-1:1)*rnd(.6,1.42),r*.73,n-1)
   }
   for(let i=-2;i<=2;i++){limb(256,512,13,0,rnd(84,146),1);limb(256,420,10,i*.57,rnd(94,132),4)}
   hits.sort((a,b)=>b[1]-a[1]);
   for(let [x,y,s] of hits){
     let r=52*s,q=(pine?.32:.76)*r;
     for(let j=0;j<35;j++){
       let a=rnd(TAU),d=rnd(.1,1.12),xx=x+cos(a)*r*d,yy=y+sin(a)*q*d;
       let lit=(xx-x)/r*.65-(yy-y)/q+(.5-y/260);
       let k=clamp(floor(lit+1.7+rnd(-.6,.9)),0,4);
       oval(g,xx,yy,rnd(7,19),rnd(4,pine?7:15),set[k],-.14);
       for(let i=0;i<7;i++){
         let f=clamp(k+pick([-1,0,0,1,1]),0,4);oval(g,xx+rnd(-20,20),yy+rnd(-13,9),rnd(2,6.5),rnd(.9,3.7),set[f],rnd(PI))
       }
     }
     if(willow)for(let j=0;j<5;j++){
        let a=x+rnd(-37,37),h=rnd(50,176),k=pick([1,2,2,3]);line(g,set[k],.8,[a,y],[a+4,y+h]);
        for(let i=0;i<h;i+=rnd(2,6))oval(g,a+sin(i/15)*3+rnd(-3,4),y+i,1.2,rnd(3,8),set[clamp(k+floor(rnd(-.5,1.6)),0,4)],rnd(-.35,.57))
     }
   }
 },5)
}

// Acer bough on the south bank, an alpha cutout in the scene, not a HUD layer.
function maple(){
 paint('maples',1024,512,(g,w,h)=>{
  let prev=seed;seed=874;
  const colors=['#632513','#8e2511','#b62c0b','#db400a','#ed5d0f','#ff831b','#ffab27'];
  function leaf(x,y,r,l){
   let ang=rnd(-1.7,1.7),c=colors[l];
   g.save();g.translate(x,y);g.rotate(ang);g.scale(r,rnd(.59,1.36)*r);
   poly(g,c,[-.1,-.54],[-.8,-.45],[-.48,-.12],[-.95,.29],[-.35,.25],[-.49,.71],[-.23,.59],[0,1.15],[.19,.37],[.5,.65],[.32,.15],[.96,.22],[.44,-.13],[.72,-.52],[.05,-.34]);
   line(g,'#ffb85579',.046,[.04,-.81],[0,.72]);g.restore()
  }
  function branch(x,y,X,Y,r,n){
    let dx=X-x,dy=Y-y,m=hypot(dx,dy),sx=-dy/m*r,sy=dx/m*r;
    poly(g,'#42211d',[x+sx,y+sy],[X+sx*.31,Y+sy*.31],[X-sx*.31,Y-sy*.31],[x-sx,y-sy]);
    if(n===0){
      let lum=floor(rnd(1,5));
      for(let j=0;j<47;j++){
       let t=rnd(TAU),d=rnd(10,86);
       leaf(X+cos(t)*d,Y+sin(t)*d*.68,rnd(5,13),clamp(ceil(lum+sin(t)+rnd(-1,1.4)),0,6))
      }
      return
    }
    for(let j=0;j<4;j++){
      let t=rnd(.15,1),a=atan2(dy,dx)+rnd(-1.22,1.22),d=m*rnd(.24,.52);
      let px=x+dx*t,py=y+dy*t;branch(px,py,px+cos(a)*d,py+sin(a)*d,r*.47,n-1)
    }
  }
  branch(0,408,710,200,32,3);branch(70,87,728,143,21,3);
  branch(275,357,592,383,11,2);branch(326,289,856,268,9,2);branch(544,281,830,178,11,2);
  seed=prev
 },5)
}
function willow(){
 paint('willows',1024,1024,g=>{
  let keep=seed;seed=2458;
  const colors=['#2f5326','#427426','#63802f','#9ab937','#bdd449','#d9e857'];
  for(let i=0;i<130;i++){
   let x=rnd(45,1024),h=clamp(x*.72+rnd(30,421),153,1000),sw=rnd(.32,1.3),phase=rnd(PI),l=rnd(1,4.6);
   let pos=y=>x+sin(y/109+phase)*23*sw+cos(y/48+phase)*5+32*sin(y/280);
   let start=173-.121*x+sin(x/50)*11;g.beginPath();
   for(let y=start;y<h;y+=10)g.lineTo(pos(y),y);
   g.strokeStyle='#688424';g.lineWidth=2;g.stroke();
   for(let y=start+rnd(22);y<h-16;y+=rnd(9,23)){
     let px=pos(y),a=(rnd()<.5?-1:1)*rnd(.11,.65);
     oval(g,px-sin(a)*16,y,4.3,rnd(12,28),colors[clamp(floor(l+rnd(-1,2)),0,5)],a)
   }
  }
  seed=keep
 },5)
}
