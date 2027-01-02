/* 紫塞 · 湖区漫游 | A small perspective rasterizer. +X east, -Z north, Y up.
 * Geometry and materials live in memory. No 3D library, network or GPU required.
 * Each texel is an ABGR value on little-endian hardware.
 */
'use strict';
const $=s=>document.querySelector(s), canvas=$('#world'), ctx=canvas.getContext('2d',{alpha:false});
const {sin,cos,sqrt,floor,ceil,abs,atan2,min,max,PI,hypot,random}=Math, TAU=2*PI;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let seed=33453;
function rnd(a=1,b){seed=(Math.imul(1664525,seed)+1013904223)>>>0;let t=seed/4294967296;return b===undefined?t*a:a+(b-a)*t}
const pick=a=>a[floor(rnd(a.length))],rgb=(r,g,b)=>0xff000000|clamp(r,0,255)|clamp(g,0,255)<<8|clamp(b,0,255)<<16;
function tint(hex,t){let i=parseInt(hex.slice(1),16);return 'rgb('+min(255,(i>>16)*t|0)+','+min(255,(i>>8&255)*t|0)+','+min(255,(i&255)*t|0)+')'}
function cv(w,h=w){let a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d',{willReadFrequently:true})}
function line(g,c,w,...points){g.beginPath();g.strokeStyle=c;g.lineWidth=w;for(let p of points)g.lineTo(...p);g.stroke()}
function poly(g,c,...pts){g.fillStyle=c;g.beginPath();for(let p of pts)g.lineTo(...p);g.fill()}
function oval(g,x,y,w,h,col,rad=0){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,rad,0,TAU);g.fill()}
function grad(g,h,...colors){let l=g.createLinearGradient(0,0,0,h);colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l}
function grain(g,s=16){let w=g.canvas.width,h=g.canvas.height,d=g.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){let v=rnd(-s,s);a[i]+=v;a[i+1]+=v;a[i+2]+=v}g.putImageData(d,0,0)}
function getPixels(g){return new Uint32Array(g.getImageData(0,0,g.canvas.width,g.canvas.height).data.buffer)}
const mats={}, colors={};
function paint(id,w,h,fn,levels=4){
 let g=cv(w,h);fn(g,w,h);let a=[],base=w*h;
 for(let i=0;i<levels&&w>=2&&h>=2;i++){
   a.push({w,h,p:getPixels(g)});
   if(i+1<levels){w>>=1;h>>=1;let s=cv(w,h);s.drawImage(g.canvas,0,0,w,h);g=s}
 }
 mats[id]={mip:a,base};return id
}
function mat(c){
 if(typeof c==='number')return c;
 if(c[0]!=='#')return mats[c];
 if(!colors[c]){let k=parseInt(c.slice(1),16);colors[c]=rgb(k>>16,k>>8&255,k&255)}return colors[c]
}
const batches=[],blocks=[],lights=[],marks=[];
let group;
function batch(x=0,z=0,range=999,near=0){group={x,z,range,near,v:[],faces:[],r:1,ymin:200,ymax:-50};batches.push(group)}
// u,v are normalized material coordinates, projected with reciprocal depth
function vertex(p,u,v,offset=0){
 const [x,y,z]=p;group.r=max(group.r,abs(offset)+hypot(x-group.x,z-group.z));group.ymin=min(group.ymin,y);group.ymax=max(group.ymax,y);
 let a={x,y,z,u,v,offset,dx:0,dy:0,d:0,s:0,t:0,q:0,uq:0,vq:0,mask:0};group.v.push(a);return a
}
function tri(a,b,c,m,l=1){group.faces.push({a,b,c,m,light:floor(l*256)})}
function face(a,b,c,m,l=1){tri(vertex(a,0,0),vertex(b,1,0),vertex(c,.5,1),mat(m),l)}
function quad(a,b,c,d,m,l=1,u=1,v=1,off=0,oy=0){
 let A=vertex(a,off,oy),B=vertex(b,off+u,oy),C=vertex(c,off+u,oy+v),D=vertex(d,off,oy+v);
 m=mat(m);tri(A,B,C,m,l);tri(A,C,D,m,l)
}
function card(x,y,z,w,h,m,l=1){
 let top=[x,y+h,z],btm=[x,y,z],A=vertex(top,0,0,-w/2),B=vertex(top,1,0,w/2),C=vertex(btm,1,1,w/2),D=vertex(btm,0,1,-w/2);
 m=mat(m);tri(A,B,C,m,l);tri(A,C,D,m,l)
}
let W=0,H=0,F,cx,cy,sy,cp,sp,cr,eye,aspect,clipX,clipY,reflected=false;
let pix,depth,buf,mainZ,mirror,mz,sw,sh,screen,surface,rays,mirrW,mirrH;
const near=.085, mixRB=0xff00ff,mixG=0xff00, dark=0xff000000;
const cam={x:-6.85,z:29.58,y:3.04,yaw:.493,pitch:.055};
let quality=1,timeMode=0,lightLUT=new Uint32Array(65536);
function grade(mode){
 for(let i=0;i<65536;i++){
 let r=(i&31)*8+3,g=((i>>5)&63)*4+1,b=(i>>11)*8+3;
 let lum=r*.30+g*.52+b*.18,hot=clamp((r-g-22)/100)*clamp((r-120)/80),gold=clamp((r-b-38)/94)*clamp((r-134)/90);
 lightLUT[i]=mode===1?rgb(r*1.12+lum*.07+6,g*.83+lum*.036,b*.83+23-lum*.08):rgb(r*.26+lum*.035+hot*132+gold*100+3,g*.39+gold*70+hot*16+9,b*.56+lum*.1+gold*7+20)
 }
}
function tone(c){return lightLUT[(c>>3&31)|(c>>5&2016)|(c>>8&63488)]}
function size(q){
 let ar=canvas.clientWidth/canvas.clientHeight;if(!isFinite(ar)||!ar)return;
 const area=ar<.9?1050000:2030000,desired=Math.min(Math.max(1.22,devicePixelRatio),2.3)*q;
 let s=min(desired,sqrt(area*q*q/(canvas.clientWidth*canvas.clientHeight)));
 sw=max(2,Math.round(canvas.clientWidth*s/2)*2);sh=max(2,Math.round(canvas.clientHeight*s/2)*2);
 if(canvas.width===sw&&canvas.height===sh&&screen)return;
 canvas.width=sw;canvas.height=sh;aspect=ar;
 screen=ctx.createImageData(sw,sh);surface=new Uint32Array(screen.data.buffer);
 buf=new Uint32Array(sw*sh);mainZ=new Float32Array(sw*sh);
 mirrW=sw/2;mirrH=sh/2;mirror=new Uint32Array(mirrW*mirrH);mz=new Float32Array(mirror.length);rays=new Float32Array(sw);
}
function setupView(ref){
 reflected=ref;
 if(ref){pix=mirror;depth=mz;W=mirrW;H=mirrH}
 else{pix=buf;depth=mainZ;W=sw;H=sh}
 depth.fill(0);cx=W*.5;cy=H*.5;F=H/(1.096*max(1,min(1.4,Math.pow(1.14/aspect,.55))));
 sy=sin(cam.yaw);cr=cos(cam.yaw);cp=cos(cam.pitch);sp=sin(cam.pitch);eye=cam.y;clipX=cx/F;clipY=cy/F
}
function project(v){
 const q=1/v.d,s=cx+F*v.dx*q,t=cy-F*v.dy*q;
 v.s=s;v.t=t;v.q=q;v.uq=q*v.u;v.vq=q*v.v;
 v.mask=(s<0?1:s>=W?2:0)|(t<0?4:t>=H?8:0)
}
function edge(a,b){
 let s=(near-a.d)/(b.d-a.d),v={dx:lerp(a.dx,b.dx,s),dy:lerp(a.dy,b.dy,s),d:near,u:lerp(a.u,b.u,s),v:lerp(a.v,b.v,s)};
 project(v);return v
}
function cut(a,b,c,m,l){
 if(a.d<near&&b.d<near&&c.d<near)return;
 if(a.d>=near){if(b.d<near)return cut(b,c,a,m,l);return cut(c,a,b,m,l)}
 if(b.d<near)return raster(edge(c,a),edge(c,b),c,m,l);
 if(c.d<near)return raster(edge(b,a),b,edge(b,c),m,l);
 const r=edge(a,b),t=edge(a,c);raster(r,b,c,m,l);raster(r,c,t,m,l)
}
let fogRGB=0;
function raster(a,b,c,m,bright){
 if(a.mask&b.mask&c.mask)return;
 let k;if(a.t>b.t){k=a;a=b;b=k}if(b.t>c.t){k=b;b=c;c=k}if(a.t>b.t){k=a;a=b;b=k}
 let y0=max(0,ceil(a.t-.5)),y1=min(H,ceil(c.t-.5));if(y0>=y1)return;
 let x0=a.s,dx1=b.s-x0,dx2=c.s-x0,dy1=b.t-a.t,dy2=c.t-a.t,det=dx1*dy2-dy1*dx2;
 if(abs(det)<.12)return;
 let dq1=b.q-a.q,dq2=c.q-a.q,izx=(dq1*dy2-dq2*dy1)/det,izy=(dq2*dx1-dq1*dx2)/det;
 let long=dx2/dy2,up=dy1?dx1/dy1:0,lo=(c.s-b.s)/(c.t-b.t||1);
 let ux=0,uy=0,vx=0,vy=0,tw=0,th=0,tex=null,solid=0;
 let fog=clamp(((a.d+b.d+c.d)/3-13)*.0068,0,.67);
 let add=0;
 if(fog>.002){add=rgb(176*fog,212*fog,216*fog)&0xffffff;bright=bright*(1-fog)|0}
 if(typeof m==='number'){
   solid=(((m&mixRB)*bright>>8)&mixRB)|(((m&mixG)*bright>>8)&mixG);
   solid=solid+add|dark
 }else{
   const L=m.mip,area=m.base*abs((b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u))/abs(det);
   const mip=L[min(L.length-1,area<2.6?0:area<10?1:area<41?2:area<160?3:4)];
   tw=mip.w;th=mip.h;tex=mip.p;
   let du1=b.uq-a.uq,du2=c.uq-a.uq,dv1=b.vq-a.vq,dv2=c.vq-a.vq;
   ux=(du1*dy2-du2*dy1)/det*tw;uy=(du2*dx1-du1*dx2)/det*tw;
   vx=(dv1*dy2-dv2*dy1)/det*th;vy=(dv2*dx1-dv1*dx2)/det*th;
 }
 const startZ=a.q,startU=tw*a.uq,startV=th*a.vq,wm=tw-1,hm=th-1;
 for(let y=y0;y<y1;y++){
   const ya=y+.5-a.t,yb=y+.5-b.t;let xa=x0+long*ya,xb=yb<0?x0+up*ya:b.s+lo*yb;
   let x=max(0,ceil(min(xa,xb)-.5)),end=min(W,ceil(max(xa,xb)-.5));if(end<=x)continue;
   const ex=x+.5-x0;let q=startZ+izx*ex+izy*ya,idx=y*W+x,last=y*W+end;
   if(tex===null){
     for(;idx<last;idx++,q+=izx){if(q>depth[idx]){depth[idx]=q;pix[idx]=solid}}
   }else{
     let u=startU+ux*ex+uy*ya,v=startV+vx*ex+vy*ya;
     for(;idx<last;idx++,q+=izx,u+=ux,v+=vx){
       if(q<=depth[idx])continue;
       const one=1/q,col=tex[((v*one)&hm)*tw+((u*one)&wm)];
       if(col>=2147483648){
         depth[idx]=q;
         if(bright===256)pix[idx]=col;
         else pix[idx]=((((col&mixRB)*bright>>8)&mixRB)|(((col&mixG)*bright>>8)&mixG))+add|dark
       }
     }
   }
 }
}
function scene(ref){
 setupView(ref);
 let seen=[],factor=ref?-1:1;
 for(const b of batches){
   let x=b.x-cam.x,z=b.z-cam.z,r=b.r,y0=b.ymin*factor-eye,y1=b.ymax*factor-eye;
   let base=x*sy-z*cr,rad=hypot(x,z);if(rad>b.range||rad<b.near)continue;
   let d=(base+r)*cp+max(y0*sp,y1*sp);
   if(d<=0||abs(x*cr+z*sy)>clipX*d+r||min(y0,y1)*cp-base*sp-abs(r*sp)>clipY*d||max(y0,y1)*cp-base*sp+abs(r*sp)<-clipY*d)continue;
   b.dist=rad;seen.push(b)
 }
 seen.sort((a,b)=>a.dist-b.dist);
 for(let b of seen){
   const v=b.v;
   for(let i=0;i<v.length;i++){
     let p=v[i],x=p.x-cam.x,y=p.y*factor-eye,z=p.z-cam.z;
     let h=x*sy-z*cr;
     p.d=h*cp+y*sp;p.dx=x*cr+z*sy+p.offset;p.dy=y*cp-h*sp;
     if(p.d>=near)project(p)
   }
   let fs=b.faces;
   for(let i=0;i<fs.length;i++){
     const f=fs[i],a=f.a,b1=f.b,c=f.c;
     if(a.d>=near&&b1.d>=near&&c.d>=near)raster(a,b1,c,f.m,f.light);
     else cut(a,b1,c,f.m,f.light)
   }
 }
}
function projectPoint(x,y,z){
 let dx=x-cam.x,dz=z-cam.z,dy=y-eye,h=dx*sy-dz*cr,d=h*cp+dy*sp;
 if(d<near)return null;
 return [cx+F*(dx*cr+dz*sy)/d,cy-F*(dy*cp-h*sp)/d,d]
}

// Cylindrical, layered skyline. The hills are outside the traversable garden.
let panorama, skyW=6144,skyH=1100,azSun=.858,altSun=.37,sunScreen,waterRows=[],noise=new Float32Array(65536),waves=new Float32Array(2048);
function sky(mode){
 const save=seed;seed=201906;
 const w=skyW,h=skyH,unit=w/TAU,g=cv(w,h),night=mode===2,dusk=mode===1;
 const at=a=>h-unit*a;
 altSun=night?.39:dusk?.255:.386;
 g.fillStyle=grad(g,h,...(night?['#081229','#132445','#264679','#6589ab']:dusk?['#363859','#8b6586','#f69c79','#ffe5a8']:['#105091','#237abb','#76c5e4','#fff4cf']));
 g.fillRect(0,0,w,h);
 if(night)for(let i=0;i<2800;i++)oval(g,rnd(w),rnd(h),rnd(.4,1.5),rnd(.4,1.5),'rgba(240,249,255,'+rnd(.2,.9)+')');
 let sunX=(azSun+PI)*unit,sunY=at(altSun);
 function bloom(x,y,r,s){
   let l=g.createRadialGradient(x,y,0,x,y,r);s.forEach(([i,c])=>l.addColorStop(i,c));g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2)
 }
 bloom(sunX,sunY,850,[[0,night?'#a3deff90':'#fffddbdd'],[.32,night?'#86a1df30':dusk?'#ffae5a77':'#fff0ba60'],[1,'#ffe4a000']]);
 // Transparent banks of cloud, with thin, sunlit upper edges
 for(let i=0;i<66;i++){
   let x=rnd(w),y=at(rnd(.115,.755)),r=rnd(47,215);
   if(abs(sunX-x)<240&&abs(sunY-y)<145)continue;
   if(i===0||i===1){x=sunX-(i===1?705:1280);y=at(i===1?.375:.37);r=163}
   if(x<r*1.6||x>w-r*1.6)continue;
   let cloud=g.createLinearGradient(0,y-r*.47,0,y+r*.14);
   cloud.addColorStop(0,night?'#61739b':dusk?'#ffd791':'#fffcee');
   cloud.addColorStop(.66,night?'#435683':dusk?'#fcb284':'#fffcf4');
   cloud.addColorStop(1,night?'#29396000':dusk?'#df8a7a00':'#feffff00');
   g.globalAlpha=rnd(.37,.84)*(night?.4:1);g.fillStyle=cloud;g.beginPath();
   for(let j=0;j<42;j++){
     let d=rnd(-1.3,1.3),a=r*(1.42-abs(d))*.65,b=a*rnd(.23,.56);
     let sx=x+d*r,yy=y-b*.25+r*.10*sin(d*6);
     g.moveTo(sx+a,yy);g.ellipse(sx,yy,a,b,0,0,TAU)
   }
   g.fill();g.globalAlpha=1;
   for(let j=0;j<12;j++)oval(g,x+rnd(-r,r),y+rnd(-.15,.21)*r,r*rnd(.16,.56),rnd(.6,3.5),night?'#828fab0d':dusk?'#ffd29b39':'#ffffff39',-.04)
 }
 bloom(sunX,sunY,night?160:300,[[0,'#fffdeaff'],[.2,night?'#caecff45':'#fff2b09f'],[1,'#ffd79a00']]);
 if(night||dusk)oval(g,sunX,sunY,night?32:39,night?32:39,night?'#fffbe2':'#fff8c7');
 if(!night)oval(g,sunX,sunY,24,24,'#fffef3');
 let pals=night?['#495e88','#3b527b','#344a6f','#233e60','#19344e','#122d40']:dusk?['#df9385','#c07c78','#986a70','#745a65','#534c5e','#424655']:['#b2cdd5','#91b4c3','#719ca9','#507f8f','#37646c','#2f5559'];
 for(let layer=0;layer<6;layer++){
   let ys=new Float32Array(w+1),sum=[241,200,149,106,60,21][layer];
   for(let j=0;j<9;j++){
     let k=[6,11,17,41,67,121,233,498,1477][j]+floor(rnd(7)),phi=rnd(TAU);
     for(let x=0;x<w;x++)ys[x]+=sin(x*TAU/w*k+phi)*sum*.149*Math.pow(.67,j)
   }
   let col=pals[layer],fill=g.createLinearGradient(0,h-sum*1.18,0,h);
   fill.addColorStop(0,col);fill.addColorStop(1,layer<4?(night?'#576689':dusk?'#ffc698':'#d8e9df'):tint(col,1.4));
   g.beginPath();g.moveTo(0,h);
   for(let x=0;x<w;x++){
     let y=h-sum-ys[x]+sum*.24*cos((x-sunX)/227)-rnd(layer>=4?6:1.5);
     ys[x]=y;g.lineTo(x,y)
   }g.lineTo(w,h);g.fillStyle=fill;g.fill();
   if(layer===2){ // A stylized Qingchui peak on the eastern skyline
     let x=(PI-.005)*unit,y=ys[x|0];g.save();g.translate(x,y);
     poly(g,col,[-24,13],[-22,-26],[-29,-56],[-30,-105],[-26,-121],[-18,-125],[21,-124],[31,-115],[27,-62],[18,-12],[20,6]);
     poly(g,tint(col,1.13),[-27,-97],[-25,-118],[-18,-124],[6,-124],[-7,-40],[-14,-28],[-20,-53]);
     poly(g,tint(col,.88),[12,-113],[27,-108],[24,-58],[13,-19]);g.restore()
   }
   if(layer>=3)for(let x=0;x<w;x+=2){let r=rnd(1,layer*1.5);oval(g,x,ys[x],r,rnd(.6,2)*r,tint(col,rnd(.94,1.15)))}
 }
 for(let i=0;i<420;i++){
   const x=rnd(w),y=h-rnd(4,24),r=rnd(5,28);
   oval(g,x,y,r,r*rnd(.4,1.6),tint(pals[5],rnd(.79,1.25)))
 }
 // Soft mist along the foot of the hills
 let mist=g.createLinearGradient(0,h-100,0,h);mist.addColorStop(0,'#d8f1ee00');mist.addColorStop(1,night?'#617bb52a':dusk?'#ffc78b72':'#dfefcd5e');
 g.fillStyle=mist;g.fillRect(0,h-100,w,100);panorama=getPixels(g);
 for(let i=0;i<65536;i++)noise[i]=rnd(-1,1);
 for(let i=0;i<2048;i++)waves[i]=sin(i*TAU/2048);
 seed=save
}
function skyRows(){
 const horiz=cy+F*sp/cp,unit=skyW/TAU,yaw=cam.yaw+PI;
 const above=clamp(ceil(horiz),0,H);
 // Analytical ray at block endpoints, bilinear interpolation over the scan line.
 for(let y=0;y<H;y++){
   let screenY=(cy-y-.5)/F,dy=sp+cp*screenY,dz=cp-sp*screenY;
   let u=0,v=0;const air=y<above;
   let j=y*W;
   for(let x=0;x<=W;x+=8){
     let dx=(x-cx)/F,U=(yaw+atan2(dx,dz))*unit,V=clamp(skyH-1-atan2(abs(dy),sqrt(dx*dx+dz*dz))*unit,0,skyH-1);
     if(x>0){
       if(abs(U-u)>skyW*.5)u+=U>u?skyW:-skyW;
       let du=(U-u)/8,dv=(V-v)/8,end=j+8;
       for(;j<end;j++,u+=du,v+=dv){
         if(depth[j]===0)pix[j]=panorama[(v|0)*skyW+(((u+skyW*2)|0)%skyW)]
       }
     }
     u=U;v=V
   }
   if(W%8){for(let x=W-W%8;x<W;x++)if(!depth[y*W+x]){
     let dx=(x-cx)/F,U=(yaw+atan2(dx,dz))*unit,V=clamp(skyH-1-atan2(abs(dy),sqrt(dx*dx+dz*dz))*unit,0,skyH-1);
     pix[y*W+x]=panorama[(V|0)*skyW+(((U+skyW*2)|0)%skyW)]
   }}
 }
}
function compose(){
 scene(true);skyRows();if(timeMode)for(let i=0;i<mirror.length;i++)if(mz[i])mirror[i]=tone(mirror[i]);
 scene(false);skyRows();groundShading();if(timeMode)for(let i=0;i<buf.length;i++)if(mainZ[i])buf[i]=tone(buf[i]);
 let hx=cy+F*sp/cp;waterRows.length=0;
 let rel=azSun-cam.yaw;
 sunScreen=cx+F*sin(rel)/max(.04,cos(rel)*cp);
 let sunStrength=clamp((cos(rel)-.25)*1.5);
 for(let y=max(0,ceil(hx));y<sh;y++){
   let iy=y*sw;const d=min(240,eye*F/((y+.5-hx)*cp)),strength=clamp(1.1-11/d,.12,1),fac=sh/950;
   const center=cx+(sunScreen-cx)*(1+(y-hx)*sp/F),m=1/(1+(d/21)**1.75);
   for(let x=0;x<sw;){
     if(mainZ[iy+x]){x++;continue}
     let start=x;while(x<sw&&!mainZ[iy+x])x++;
     waterRows.push({y,x0:start,x1:x,phase:(d*130)|0,sun:center,sunStrength,far:strength,scale:fac,m})
   }
 }
 surface.set(buf)
}
function water(t){
 const time=t*55|0,mode=timeMode,base=[0xff958429,0xff79634d,0xff4a2e17][mode];
 for(let r of waterRows){
   const y=r.y,d=r.phase,offset=y*sw,sy0=y>>1;
   const mix=clamp(158+65*r.far,146,220)|0,salt=noise[((d*7-time>>2)&255)<<8|((y*11)&255)];
   const rb=(base&mixRB)*(256-mix),g=(base&mixG)*(256-mix);
   let zi=d+time*2,zi2=d*2-time*3;
   const freq=(d%65)*.017+1.6,maxShift=(2.7+5*r.m)*r.scale,center=r.sun,spread=(14+110*r.m)*r.scale,sm=1/(spread*spread),sun=r.sunStrength;
   for(let x=r.x0;x<r.x1;x++){
     const px=x+(y>>2),wave=waves[(px*3+zi)&2047]+.62*waves[(px*9-zi2)&2047]+.27*waves[(px*22-zi*3)&2047]+.42*salt;
     let ii=(x>>1)+(wave*maxShift*.27|0),jj=sy0+(wave*maxShift*.68|0);
     if(ii<0)ii=0;else if(ii>=mirrW)ii=mirrW-1;
     if(jj<0)jj=0;else if(jj>=mirrH)jj=mirrH-1;
     let p=mirror[jj*mirrW+ii],k=x-center;
     let light=sun/(1+k*k*sm),spark=wave+noise[(d*17+((x+time)>>2))&65535]*.4;
     let high=spark>1.45-light*.96;
     let shade=(((p&mixRB)*mix+rb>>8)&mixRB)|(((p&mixG)*mix+g>>8)&mixG);
     if(light>.06||high||spark< -1.72){
       let f=min(247,(light*(high?226:63)+(high?27:spark< -1.72?14:0))|0),col=light>.10?(mode===2?0xfff7efd2:0xffc5efff):(mode===2?0xffba8156:0xffffffe5);
       shade=((((shade&mixRB)*(256-f)+(col&mixRB)*f)>>8)&mixRB)|((((shade&mixG)*(256-f)+(col&mixG)*f)>>8)&mixG)
     }
     surface[offset+x]=shade|dark
   }
 }
 ctx.putImageData(screen,0,0)
}
