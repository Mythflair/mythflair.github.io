/* The garden is composed in metres. Use the same footprints for the plan,
 * physical navigation and the paving. These are composed views, not survey data. */
const ground=1.16, lanes=[],trees=[],halls=[],pins=[];
const sides=[[-1,-1],[1,-1],[1,1],[-1,1]];
function box(x,y,z,w,h,d,m,l=1,top=m){
 let a=[x-w/2,y+h,z-d/2],b=[x+w/2,y+h,z-d/2],c=[x+w/2,y+h,z+d/2],e=[x-w/2,y+h,z+d/2];
 const down=p=>[p[0],y,p[2]],p=[a,b,c,e,a];
 for(let j=0;j<4;j++)quad(p[j],p[j+1],down(p[j+1]),down(p[j]),m,l*[.95,1,.86,.71][j]);
 quad(a,b,c,e,top,l);if(y>1.36)quad(down(a),down(b),down(c),down(e),m,.58*l)
}
function pole(x,y,z,r,h,m,R=r,n=10){
 let p=(i,r,h)=>[x+cos(i*TAU/n)*r,y+h,z+sin(i*TAU/n)*r];
 for(let i=0;i<n;i++){
   quad(p(i,R,h),p(i+1,R,h),p(i+1,r,0),p(i,r,0),m,.55+.45*max(0,cos((i+.5)*TAU/n-.22)));
   if(R>.015)face([x,y+h,z],p(i,R,h),p(i+1,R,h),m)
 }
}
function span(a,b,w,h,m,l=1){
 let dx=b[0]-a[0],dz=b[2]-a[2],s=w*.5/(hypot(dx,dz)||1);
 const p=(v,k,down=0)=>[v[0]-k*dz*s,v[1]-down,v[2]+k*dx*s],A=p(a,-1),B=p(b,-1),C=p(b,1),D=p(a,1);
 quad(A,B,C,D,m,l);quad(A,B,p(b,-1,h),p(a,-1,h),m,l*.86);
 quad(D,C,p(b,1,h),p(a,1,h),m,l*.73);quad(p(a,-1,h),p(b,-1,h),p(b,1,h),p(a,1,h),m,.55*l)
}
function panel(x,z,X,Z,y,h,m,u=1,l=1){
 quad([x,y+h,z],[X,y+h,Z],[X,y,Z],[x,y,z],m,l,u)
}
function deck(x,z,w,d,y,m,l=1){
 quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m,l,w/4,d/4)
}
function block(x,z,w,d){blocks.push({x,z,w:w*.5,d:d*.5})}
function plane(x,z,w,d,y=ground,type='grass',walk=true){
 batch(x,z);deck(x,z,w,d,y,type);
 let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
 panel(a,c,b,c,0,y,'blocks',w/3);panel(b,c,b,e,0,y,'blocks',d/3);
 panel(b,e,a,e,0,y,'blocks',w/3);panel(a,e,a,c,0,y,'blocks',d/3,.79);
 if(walk)lanes.push({x,z,w,d,y,type})
}
function road(x,z,w,d,y=ground){batch(x,z);deck(x,z,w,d,y+.022,'stone');lanes.push({x,z,w,d,y:y+.022,type:'path'})}
function finial(x,y,z,k){
 pole(x,y,z,.26*k,.18*k,'#635443',.21*k);
 pole(x,y+.17*k,z,.19*k,.24*k,'#e7b751',.29*k);pole(x,y+.41*k,z,.29*k,.23*k,'#ffcc64',.1*k);
 pole(x,y+.64*k,z,.1*k,.39*k,'#e5a23a',.006*k)
}
// Curved roof planes are tessellated along both axes. Ridge tiles and eaves
// follow the surface; the two upper end points coincide on a pyramidal roof.
function roof(x,z,y,w,d,h,ridge=0,rich=true,lip=.67){
 const N=rich?12:6,V=rich?5:3;
 function rp(f,t,u){
   let a=w*(1-t)+ridge*t,b=d*(1-t)+.008,xx=[u,1,-u,-1][f],zz=[-1,u,1,-u][f];
   return [x+xx*a,y+h*(.22*t+.78*t*t)+lip*(1-t)**2*(abs(u)**3),z+zz*b]
 }
 for(let f=0;f<4;f++){
   let wide=(f%2?d:w),repeat=max(1,wide*1.42);
   for(let i=0;i<N;i++){
     let u=i*2/N-1,v=(i+1)*2/N-1,pt=(u,t,add=0)=>{let p=rp(f,t,u);p[1]+=add;return p};
     for(let j=0;j<V;j++){
       const t=j/V,T=(j+1)/V;
       quad(pt(u,T),pt(v,T),pt(v,t),pt(u,t),'tile',[.89,1,.87,.76][f],repeat/N,2/V,i/N*repeat,2*(1-T))
     }
     let m=pt(u,0),n=pt(v,0),mb=pt(u,0,-.16),nb=pt(v,0,-.16);
     quad(m,n,nb,mb,'rim',1,repeat/N,1,i/N*repeat);
     quad(mb,nb,pt(v,0,-.22),pt(u,0,-.22),'#b55024');
     quad(pt(u,0,-.22),pt(v,0,-.22),[x+ridge*(f===1?1:-1),y+.15,z],[x,y+.15,z],'#582e1d',.76);
     if(rich){
       let A=pt(u,0,-.23),B=pt(v,0,-.23);
       quad(A,B,pt(v,0,-.3),pt(u,0,-.3),'#e9b860');
       const adjust=p=>[x+(p[0]-x)*.69,y-.28,z+(p[2]-z)*.69];
       span(A,adjust(A),.09,.09,'#bf562b')
     }
   }
   for(let j=0;j<V;j++){
     let a=rp(f,j/V,1),b=rp(f,(j+1)/V,1);
     a[1]+=.145;b[1]+=.145;span(a,b,.2,.19,'#8f8e7c');
     a[1]+=.043;b[1]+=.043;span(a,b,.085,.057,'#e1bf7c')
   }
   if(rich){
     const p=rp(f,0,1),dx=Math.sign(p[0]-x),dz=Math.sign(p[2]-z);
     span([p[0]-.14*dx,p[1]+.05,p[2]-.14*dz],[p[0]+.15*dx,p[1]+.42,p[2]+.15*dz],.17,.24,'#6c6450');
     pole(p[0]+.13*dx,p[1]+.39,p[2]+.13*dz,.09,.24,'#9c8047',.005,5);
     for(let j=1;j<4;j++){const a=rp(f,j*.055,1);pole(a[0],a[1]+.11,a[2],.067,.19,'#a39a72',.038,5)}
   }
 }
 if(ridge>.01){
  box(x,y+h-.05,z,ridge*2+.28,.28,.24,'#767566');box(x,y+h+.21,z,ridge*2+.35,.065,.19,'#d9ae63');
  for(let i of [-1,1]){
    pole(x+ridge*i,y+h+.17,z,.22,.4,'#918460',.12,6);
    span([x+ridge*i,y+h+.47,z],[x+(ridge+.19)*i,y+h+.89,z],.16,.22,'#a09067')
  }
 }else finial(x,y+h-.06,z,rich?1:.67)
}
function lamp(x,z,top,k=1){
 card(x,top-1.28*k,z,.68*k,1.29*k,'lamp');lights.push([x,top-.53*k,z,k])
}
function lintels(x,z,y,w,d,rich,tag='beam'){
 for(let i of [-1,1]){
   box(x,y,z+i*d,w*2+.5,.48,.23,tag,.96);
   box(x+w*i,y,z,.23,.48,d*2+.5,tag,.91);
   if(rich)for(let h of [y-.11,y+.46]){
     box(x,h,z+i*d,w*2+.51,.09,.29,'#a83d20');box(x+w*i,h,z,.29,.09,d*2+.54,'#a54426')
   }
 }
}
function post(x,z,y,h,hide=false){
 pole(x,y,z,.265,.18,'#b29d80',.255,8);pole(x,y+.18,z,.235,.128,'#e3c59b',.187,8);
 pole(x,y+.3,z,.187,h-.27,'#d14a28',.158);
 pole(x,y+.31,z,.195,.13,'#762b1e',.195,8);pole(x,y+.43,z,.19,.034,'#f2b95f',.19,8);
 box(x,y+h-.35,z,.49,.17,.49,'#733528');box(x,y+h-.19,z,.76,.16,.62,'beam');
 box(x,y+h-.065,z,.6,.1,.83,'#245758');
 if(!hide)block(x,z,.38,.38)
}
function pavilion(x,z,k=1,main=false){
 const y=ground+.06,wx=2.47*k,d=2.46*k,h=3.61*k;
 plane(x,z,wx*2+1.47,d*2+1.47,y,'stone');
 batch(x,z);halls.push([x,z,wx*2,d*2]);
 for(let i of [-1,1]){
   for(let j of [-1,1]){
     let px=x+i*wx,pz=z+j*d;post(px,pz,y,h);
     lamp(px+.38*i,pz+.38*j,y+h+.23,1.03*k);
     for(let r=0;r<3;r++){
       box(px,y+h+.34+r*.114,pz,1.07+r*.2,.115,.34,'#9d4326');
       box(px,y+h+.35+r*.11,pz,.3,.14,1.06+r*.23,'#2e746a')
     }
   }
   if(main){for(let j of [-1,1])post(x+i*wx,z+j*d*.42,y,h)}
   const xx=x+i*wx;
   box(xx,y+.31,z,.48,.19,d*2-.22,'#88321c');box(xx,y+.51,z,.5,.058,d*2-.22,'#cb6833');box(xx,y+1.04,z,.14,.115,d*2-.19,'#9e3b20');
   panel(xx,z-d,xx,z+d,y+.52,.54,'railing',4);
   block(xx,z,.55,d*2)
 }
 lintels(x,z,y+h-.06,wx,d,true);
 box(x,y+h+.42,z,wx*2+.68,.25,d*2+.68,'#7c3923',.85);
 for(let i=-4;i<=4;i++)box(x+wx*i/4,y+h+.16,z,.10,.21,d*2,'#853922');
 let ey=y+h+.76;
 roof(x,z,ey,wx+1.72,d+1.72,1.56,main?1.24:0,true,.62);
 const tw=wx*.84,td=d*.84;
 lintels(x,z,ey+.76,tw,td,false,'gold');
 box(x,ey+.56,z,tw*2+.03,.47,td*2+.03,'window');
 roof(x,z,ey+1.41,wx+1.08,d+1.08,2.54*k,main?1.42:0,true,.75);
 for(let i of [1,-1]){
   let zz=z+i*(d+.28),yp=y+h-.25;
   box(x,yp,zz,2.76,.74,.13,'#62351b');
   panel(x-1.39*i,zz+i*.075,x+1.39*i,zz+i*.075,yp,.74,'水心榭')
 }
 // The shaded interior and contact patches at the foot of the columns.
 deck(x-.14,z+.04,wx*2+.47,d*2+.46,y+.007,'stone',.86)
}
function hall(x,z,y,w,d,tiers,name){
 let foot=y;
 batch(x,z);halls.push([x,z,w*2,d*2]);block(x,z,w*2+.32,d*2+.32);
 for(let j=0;j<tiers;j++){
  let h=j?3.32:3.87;
  box(x,y,z,w*2-.74,h,d*2-.74,'wall');
  for(let s of [-1,1]){
    let zz=z+s*(d-.34),xx=x+s*(w-.34);
    panel(x-w+.48,zz,x+w-.48,zz,y+.46,h-1.08,'window',max(2,Math.round(w/1.12)),.9);
    panel(xx,z-d+.4,xx,z+d-.4,y+.46,h-1.08,'window',3,.84);
    for(let i=-2;i<=2;i++){
      if(j===0)post(x+i*w*.5,z+s*d,y,h-.45,true);
      else box(x+i*w*.5,y,z+s*d,.29,h,.29,'#b2381a')
    }
    box(x+s*w,y,z,.31,h,.31,'#ba461f');
    for(let n of [-1,1])lamp(x+w*n*.8,z+s*(d+.23),y+h-.44,.94);
    if(j===tiers-1)panel(x-1.58*s,z+s*(d+.2),x+1.58*s,z+s*(d+.2),y+h-1.01,.85,name);
    if(j){panel(x-w,z+s*(d+.57),x+w,z+s*(d+.57),y,1.04,'railing',5);box(x,y+.96,z+s*(d+.57),w*2+.2,.1,.16,'#b74924')}
  }
  lintels(x,z,y+h-.42,w,d,j===0);
  roof(x,z,y+h+.27,w+1.42,d+1.42,j===tiers-1?2.78:1.5,w>d+1?w*.61:0,true,.87);
  y+=h+1.08;w*=.91;d*=.91;box(x,y-.25,z,w*2+1.82,.29,d*2+1.82,'#963717')
 }
}
// Bridge and causeway. The same segment function works for rising paths.
function route(x,z,X,Z,width,type='bridge',ya=ground+.045,yb=ya){
 let len=hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len,p=(s,u,t=0)=>[x+dx*s+dz*u,lerp(ya,yb,s/len)+t,z+dz*s-dx*u];
 lanes.push({x,z,X,Z,width,type,ya,yb,len,dx,dz});
 batch((x+X)/2,(z+Z)/2);
 const w=width/2,steps=max(1,Math.round(len/2.6)),wood=type==='wood',stair=type==='steps',stone=type==='arch'||stair;
 let n=stair?ceil(abs(ya-yb)*5.5):1;
 for(let i=0;i<n;i++){
   let u=len*i/n,v=len*(i+1)/n,delta=(yb-ya)/n;
   quad(p(u,-w),p(u,w),p(v,w,-delta),p(v,-w,-delta),wood?'wood':'stone',1,width/4,(v-u)/4,0,(i%6)*.16);
   if(stair)quad(p(v,-w,-delta),p(v,w,-delta),p(v,w),p(v,-w),'#8e8476')
 }
 for(let k of [-1,1]){
   let a=w*k;
   if(stair)quad(p(0,a),p(len,a),[...p(len,a,-yb)],[...p(0,a,-ya)],'blocks',.9,len/4,1);
   if(type==='path')continue;
   span(p(0,a,-.016),p(len,a,-.016),.32,.44,wood?'#753d29':'#a69a86');
   span(p(0,a,.125),p(len,a,.125),.31,.16,wood?'#a34023':'#ddd0b0');
   const u=a*.971;
   for(let i=0;i<=steps;i++){
     let s=i*len/steps,[px,py,pz]=p(s,u);
     let postcol=stone?'#e8debc':'#af3a20';
     box(px,py+.02,pz,.236,1.02,.236,postcol);
     box(px,py+.11,pz,.313,.213,.313,stone?'#bcaf98':'#7f2818');
     box(px,py+.92,pz,.29,.093,.29,stone?'#baad92':'#e99d51');
     box(px,py+1.014,pz,.33,.086,.33,stone?'#e4d4b9':'#583b2b');
     pole(px,py+1.1,pz,.131,.162,stone?'#d6caab':'#ebae56',.065,6);
     if(!stair&&i%2===0){
       box(px,.02,pz,.43,py-.17,.42,wood?'#582518':'blocks')
     }
     if(i<steps){
       let t=(i+1)*len/steps;
       span(p(s,u,.91),p(t,u,.91),.14,.126,stone?'#d2c3aa':'#c04424');
       if(stone){
         span(p(s,u,.56),p(t,u,.56),.14,.32,'#dfd3bd')
       }else{
         quad(p(s,u,.803),p(t,u,.803),p(t,u,.187),p(s,u,.187),'railing',.94)
       }
     }
   }
 }
}
function tree(x,z,h,type=0,y=ground,solid=true){
 trees.push([x,z,h,type]);batch(x,z);
 let w=(type===3?.83:type===4?1.07:1.11)*h;
 card(x,y-.035,z,w,h,'tree'+type,rnd(.86,1));
 if(h>4.8&&solid){
   block(x,z,.43,.43);
   pole(x,y-.1,z,.033*h,h*.27,'#4d3228',h*.011,7);
   for(let i of [-1,1]){
     let a=[x,y+h*.19,z],b=[x+i*.13*h,y+.42*h,z+.095*i*h];
     span(a,b,.14,.13,'#40251b')
   }
 }
}
function rock(x,z,r,h,y=0){
 batch(x,z);
 const N=7,cap=[x+r*.09,y+h,z-r*.19],a=rnd(TAU);
 function ring(t,d){
   let pts=[];for(let i=0;i<N;i++){
     let ang=a+i*TAU/N+.13*t,rad=r*rnd(.81,1.19)*d;
     pts.push([x+cos(ang)*rad,y+h*(t+rnd(-.08,.06)),z+sin(ang)*rad*.81])
   }return pts
 }
 let b=ring(0,1),t=ring(.72,.77);
 for(let i=0;i<N;i++){let j=(i+1)%N;quad(b[i],b[j],t[j],t[i],pick(['#666b58','#717569','#878571','#524e45']),rnd(.8,1));face(t[i],cap,t[j],pick(['#908e78','#bbb095','#a29d88']))}
}
function flowers(x,z,r,n){
 batch(x,z,65);
 for(let i=0;i<n;i++){
   const angle=rnd(TAU),d=r*Math.sqrt(rnd()),a=x+d*cos(angle),b=z+d*sin(angle),size=rnd(.19,.5);
   const y=rnd(.026,.14),t=rnd(TAU),lean=rnd(-.13,.13);
   let p=(k,j)=>[a+size*(cos(t)*k+sin(t)*j),y+lean*j,b+size*(sin(t)*k-cos(t)*j)];
   quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),'pad',rnd(.67,1));
   if(rnd()<.24){let h=rnd(.49,.82);card(a,.01,b,h*.74,h,'lotus')}
 }
}
function arch(x,z,X,Z,w){
 const n=4,len=hypot(X-x,Z-z),b=(i)=>[lerp(x,X,i/n),lerp(z,Z,i/n)],hh=i=>ground+.04+1.9*sin(i/n*PI);
 for(let i=0;i<n;i++){
  route(...b(i),...b(i+1),w,'arch',hh(i),hh(i+1));
  for(let k of [-1,1]){
   let nx=k*(Z-z)/len*w*.48,nz=-k*(X-x)/len*w*.48;
   let p=(u,y)=>[lerp(x,X,u)+nx,y,lerp(z,Z,u)+nz];
   for(let m=i*5;m<(i+1)*5;m++){
     const low=u=>2.5*sqrt(max(0,1-(u-.5)**2*10)),high=u=>lerp(hh(i),hh(i+1),u*n-i)-.22;
     let u=m/20,v=(m+1)/20;
     quad(p(u,high(u)),p(v,high(v)),p(v,low(v)),p(u,low(u)),'blocks',.91,.46,.62)
   }
  }
 }
}
function gateway(x,z){
 batch(x,z);
 for(let k of [-1,1]){post(x+k*2.28,z,ground,4.1);for(let j of [-1,1])lamp(x+k*1.74,z+.39*j,ground+3.95,.89)}
 box(x,ground+3.94,z,6.04,.52,.48,'beam');
 roof(x,z,ground+4.68,3.55,1.59,1.62,2.12,true,.58);
 for(let j of [-1,1])panel(x-1.31*j,z+.29*j,x+1.31*j,z+.29*j,ground+3.67,.74,'避暑山庄')
}
function makeGarden(){
 seed=7053;
 // South and north banks
 plane(0,38.3,101,16.6);
 plane(0,-39,101,24);
 road(0,33.02,95,4.2);road(0,-31,96,4.35);
 for(let i of [-1,1]){
   batch(0,41*i);
   box(0,ground,42.5*i,106,2.16,.53,'wall');box(0,ground+2.1,42.5*i,106,.26,.97,'#37454a');
   block(0,42.5*i,106,1.4);
   for(let j=-5;j<=5;j++){
    batch(j*10,42.5*i);box(j*10,ground,42.5*i,.91,2.42,1.05,'#7f3124');
    tree(j*9.6+rnd(-2,2),46*i,rnd(6,12),pick([0,3,0,1]),ground,false)
   }
 }
 // Bridge pavilions
 route(-7.38,30.6,-.23,17.37,4.25);
 for(let s of [1,-1]){
   pavilion(0,s*14.4);
   route(0,s*11.29,0,s*3.52,3.74);
 }
 pavilion(0,0,1.18,true);route(0,-17.37,0,-27.55,4.23);
 road(0,-33.45,5.46,13.3);gateway(0,-35.65);
 for(let k of [1,-1]){
   for(let j=0;j<10;j++){
    let x=k*(6+4.33*j);
    if(abs(x-37)>3.6&&abs(x+32)>4)tree(x,-27.92,rnd(4,8.5),pick([4,4,1,3,0,0]));
    tree(x+rnd(-1,1),-37+rnd(-1.5,1.5),rnd(5.8,10),pick([1,2,3,3,0]));
    tree(x,38.3+rnd(-1.9,1.9),rnd(5.8,10),pick([0,1,3,3,2]));
   }
 }
 // Qinglian Island
 plane(-32,-3,23,26);
 road(-32,-3,5.5,26);road(-32,4,21,3.3);
 route(-32,-15.78,-32,-27.5,4,'wood');
 route(-32,9.8,-32,16,3.8,'wood');route(-32,16,-26,22,3.8,'wood');route(-26,22,-26,30.3,3.8,'wood');
 plane(-32,-8.8,15.2,10.3,ground+.32,'stone');
 hall(-32,-8.8,ground+.33,6.04,3.45,2,'烟雨楼');
 for(let k of [1,-1]){
  for(let a of [-14,-6.3,-2,8.48])tree(-32+k*9.18,a,rnd(6.2,9.3),pick([4,3,2,0]));
  tree(-32+k*7.1,.8,rnd(5.3,7.6),k===1?2:0);
  for(let j=0;j<5;j++)rock(-32+k*rnd(6.5,10.2),10.2,rnd(.55,1.73),rnd(.52,1.64))
 }
 for(let i=0;i<24;i++){
   let a=-19.8+sin(i*1.1)*.9,b=rnd(-15,10);
   rock(a,b,rnd(.74,1.78),rnd(.56,1.8));if(i%3===0){batch(a,b);card(a+.45,.01,b,2.6,1.35,'reed')}
 }
 // Jinshan — a terraced, eastern island above the water
 plane(37,1,18.7,23);
 plane(37,-1,14.5,13,3.42,'stone');
 route(37,11.1,37,4.94,4.72,'steps',ground+.021,3.47);
 route(37,-13,37,-7.32,4.68,'steps',ground+.021,3.47);
 plane(37,-11,11.7,7.8);
 arch(37,30.24,37,12.36,4.1);
 route(37,-14.6,37,-27.3,4,'wood');
 hall(37,-1,3.45,3.48,3.44,3,'上帝阁');
 for(let k of [-1,1]){
   for(let i=0;i<16;i++){
    let x=37+k*rnd(7.05,9.37),z=rnd(-8.6,12.7);
    rock(x,z,rnd(1.3,2.8),rnd(1.37,3.88));if(i%3===0)tree(x,z,rnd(3,5.7),pick([0,1,3,3]),2.5,false);
   }
   for(let i=0;i<10;i++){
     let x=37+k*rnd(4.6,9.97),z=rnd(7.3,12.76);
     rock(x,z,rnd(1.26,2.5),rnd(1.05,3.35));if(i%4===1)tree(x,z,rnd(4,6.4),pick([0,1,3,3]),2.58,false)
   }
   block(37+k*8.25,3,2.8,18);block(37+k*5.8,9,5.26,6.6)
 }
 for(let i=0;i<39;i++){
    let x=rnd(25.5,29.4),z=rnd(-6,12.57);
    rock(x,z,rnd(.64,1.68),rnd(.39,1.91));
    if(i%3===1){batch(x,z);card(x,.67,z,3.4,rnd(2.17,3.06),'tree'+pick([1,0,3]))}
 }
 // Landing and the southern lotus cove
 plane(14,28.7,10.7,4.9,ground+.04,'wood');
 for(let i=0;i<12;i++){
   let x=rnd(7.4,21),z=rnd(20,25.7);flowers(x,z,2.38,18)
 }
 for(let j=0;j<22;j++){
   let x=rnd(-48,49),z=rnd(30.7,31.25);
   if([37,-9,-26,14,-4].some(v=>abs(x-v)<4.7))continue;
   tree(x,z,rnd(5.87,10),pick([0,0,4,4,3,1]))
 }
 for(let [x,z,h,k] of [[-13.4,30.32,10.6,2],[-12.74,20.62,9.2,2],[5.27,29.55,8.7,4],[7.9,30.04,8.27,4],[19.75,30.47,7.7,1],[24.9,29.76,6.9,0],[-2.2,-39.4,5,3]])tree(x,z,h,k);
 for(let k of [1,-1]){
  for(let i=0;i<29;i++){
    let x=rnd(-51,51),z=(k===1?29.79:-26.75)+rnd(-.3,.3);
    if([37,k===1?-9:0,k===1?-26:-32,14].some(v=>abs(x-v)<4.2))continue;
    rock(x,z,rnd(.69,1.8),rnd(.63,1.98));batch(x,z,65);card(x,.06,z-.7*k,rnd(1.22,2.95),rnd(.56,1.5),'reed')
  }
 }
 for(let [x,z,r] of [[-10.93,25.81,2.17],[-12.53,22.02,2.53],[-3.85,27,2.17],[-1.05,24.68,2.26],[2,26,2],[3.63,17.6,2],[4,3.94,1.82],[-4.4,-.1,2.3],[-16,-2,3.9],[-14.75,3.66,3],[-34,14,3.38],[-26,14,2.36],[11,-22,4.2],[-4.7,-22,2.3],[24,-17,2.8],[-27,-24,2.95],[33,25,1.9]])flowers(x,z,r,45);
 for(let i=0;i<8;i++)rock(-14.3+rnd(-1.5,1.53),27.7+rnd(-1.6,1.02),rnd(.97,2.32),rnd(.82,2.15));
 for(let v of [-1,1]){
   plane(64*v,0,16,135,.64,'grass',false);
   for(let j=-18;j<=18;j++){let z=j*3.2;tree(59*v+rnd(-1.6,2.39),z,rnd(5.8,12),pick([3,3,4,0,0,0,1,2]),.64,false)}
   for(let i=0;i<3;i++){
    let x=v*(63+rnd(9)),z=i*26-21;
    batch(x,z);box(x,.9,z,10,4.3,6,'wall');roof(x,z,5.1,6,4,2.66,3.48,false)
   }
 }
 batch(-10,23.15,40);
 panel(-13.03,21.27,-6.04,25.04,3.75,4.1,'maples');
 batch(3,27,44);panel(.26,25.35,4.09,27.4,2.68,6.21,'willows');
 span([5.27,3.06,29.55],[4.56,5.72,28.64],.39,.31,'#463822');
 span([4.56,5.72,28.64],[4.09,8.64,27.4],.27,.2,'#423520');
 span([4.09,8.64,27.4],[.4,7.88,25.43],.107,.11,'#533b20');
 rock(3.6,28.94,2.6,1.6);
 signTextures();signpost(4.16,-29.04);signpost(-3.73,34.38);
 skiff(15.35,3.16,-.34,.84);skiff(-14.12,-9.72,.79,.77);
 // Scatter a few fallen leaves on the approach
 batch(-6,26,30);
 for(let i=0;i<68;i++){
    let s=rnd(.04,.89),u=pick([-1,1])*rnd(.38,1.78),x=-7.38+s*7.15+.88*u,z=30.6-s*13.23+.47*u,r=rnd(.046,.119);
    quad([x-r,1.216,z-r],[x+r,1.216,z-r],[x+r,1.216,z+r],[x-r,1.216,z+r],'leaf',rnd(.68,1))
 }
}
// Height query: support the deck, allow overlap at landings, and prevent
// climbing vertical walls. Margin keeps the eye inside the balustrades.
function floorAt(x,z,prev=undefined){
 let h=-100;
 for(let a of lanes){
   let val;
   if(a.len){
    let dx=x-a.x,dz=z-a.z,s=dx*a.dx+dz*a.dz,u=dx*a.dz-dz*a.dx;
    if(s<-.19||s>a.len+.19||abs(u)>a.width*.5-.34)continue;
    val=lerp(a.ya,a.yb,clamp(s/a.len))
   }else{if(abs(x-a.x)>a.w*.5-.15||abs(z-a.z)>a.d*.5-.15)continue;val=a.y}
   
   if(val>h)h=val
 }
 return h
}
function passable(x,z,y){
 let h=floorAt(x,z,y);if(h<0||h<y-.55||h>y+.43)return false;
 for(let b of blocks)if(abs(x-b.x)<b.w+.19&&abs(z-b.z)<b.d+.19)return false;
 return true
}

// A projected silhouette atlas is baked at ground height for railings,
// overhanging eaves and tree crowns. Contact shadows stay fixed as the eye moves.
const shadowSize=2048;
let shadowPixels;
function bakeShadows(){
 const g=cv(shadowSize),s=shadowSize/112;
 g.setTransform(s,0,0,s,shadowSize/2,shadowSize/2);g.fillStyle='#000';
 let X=1.51,Z=.04;
 for(let b of batches){
  if(abs(b.x)>56)continue;
  g.beginPath();let nf=0;
  for(let f of b.faces){
   let a=f.a,c=f.b,d=f.c;
   if(a.offset||c.offset||d.offset||min(a.y,c.y,d.y)<1.24||f.m===mats.railing)continue;
   let p=a.x-(a.y-ground)*X,q=a.z-(a.y-ground)*Z,r=c.x-(c.y-ground)*X,t=c.z-(c.y-ground)*Z,u=d.x-(d.y-ground)*X,v=d.z-(d.y-ground)*Z;
   g.moveTo(p,q);
   if((r-p)*(v-q)<(u-p)*(t-q)){g.lineTo(u,v);g.lineTo(r,t)}else{g.lineTo(r,t);g.lineTo(u,v)}
   g.closePath();
   if(++nf%200===0){g.fill();g.beginPath()}
  }g.fill()
 }
 for(let [x,z,h,k] of trees){
   let tex=mats['tree'+k].mip[2],im=new ImageData(new Uint8ClampedArray(tex.p.buffer),tex.w,tex.h);
   let a=cv(tex.w,tex.h);a.putImageData(im,0,0);
   g.save();g.translate(x,z);g.rotate(1.135);g.drawImage(a.canvas,-h*.45,0,h*.9,h*.81);g.restore()
 }
 const b=cv(shadowSize);b.filter='blur(1.8px)';b.drawImage(g.canvas,0,0);shadowPixels=getPixels(b)
}
function groundShading(){
 let sz=shadowSize/112;
 for(let y=max(0,ceil(cy+F*sp/cp));y<H;y++){
   let dy=(cy-y-.5)/F,ny=sp+cp*dy,nz=cp-sp*dy;
   let ylo=eye-ground-.19,yhi=eye-ground+.04;
   for(let j=y*W,end=j+W,x=0;j<end;j++,x++){
    let q=depth[j];if(!q||-ny>q*yhi||-ny<q*ylo)continue;
    let dist=1/q,side=(x-cx)/F,wx=(cam.x+(nz*sy+side*cr)*dist)*sz+1024,wz=(cam.z+(side*sy-nz*cr)*dist)*sz+1024;
    let a=shadowPixels[(wz|0)*shadowSize+(wx|0)]>>>24;
    if(a>3){let p=pix[j],f=(a*min(1,33*q))|0;
      pix[j]=rgb((p&255)*(256-f*.37)/256,(p>>8&255)*(256-f*.30)/256,(p>>16&255)*(256-f*.18)/256)
    }
   }
 }
}

// Two-way wooden direction boards at the ends of the walk.
function signpost(x,z){
 batch(x,z);block(x,z,.39,.39);
 pole(x,ground,z,.285,.48,'#908471',.23,8);pole(x,ground+.28,z,.133,2.45,'#733819',.11,8);
 box(x,ground+2.71,z,.42,.089,.42,'#76492c');finial(x,ground+2.79,z,.46);
 for(let s of [-1,1]){
   let y=ground+1.9+s*.268;
   box(x,y,z,3.04,.505,.22,'#5f3924');
   for(let side of [-1,1]){
     let Z=z+side*.118;
     panel(x-1.51*side,Z,x+1.51*side,Z,y+.014,.48,s===1?'westWay':'eastWay');
     let a=[x-1.5*s,y+.5,Z],b=[x-1.5*s,y,Z],c=[x-1.92*s,y+.25,Z];face(a,b,c,'#794427')
   }
 }
}
function signTextures(){
 for(let [key,txt] of [['westWay','西　 烟雨楼'],['eastWay','金山 　 东']]){
  paint(key,512,128,g=>{
    g.fillStyle='#5b3422';g.fillRect(0,0,512,128);g.strokeStyle='#c9955f';g.lineWidth=4;g.strokeRect(7,7,498,114);
    g.fillStyle='#ffe6a4';g.font='bold 66px '+serif;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,62);grain(g,6)
  })
 }
}
// A pair of moored pleasure boats among the lotus leaves.
function skiff(x,z,a,k){
 batch(x,z,100);let xx=cos(a)*k,zz=sin(a)*k,P=(l,w,h)=>[x+l*xx-w*zz,h*k,z+l*zz+w*xx];
 for(let i=0;i<12;i++){
   let A=i/6-1,B=(i+1)/6-1,R=t=>1.01-.84*t**4,T=t=>.65+.56*t**4;
   for(let s of [1,-1]){
     let p=P(3.69*A,s*R(A),T(A)),q=P(3.69*B,s*R(B),T(B));
     quad(p,q,P(3.55*B,.7*s*R(B),0),P(3.55*A,.7*s*R(A),0),'#72371f');
     span(p,q,.123,.114,'#d5974c')
   }
   quad(P(3.69*A,R(A),T(A)),P(3.69*B,R(B),T(B)),P(3.69*B,-R(B),T(B)),P(3.69*A,-R(A),T(A)),'wood',.82)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
  let [xx,y,zz]=P(i*1.54,j*.71,.6);
  pole(xx,y,zz,.073*k,1.65*k,'#9f351f',.061*k,6)
 }
 for(let i=0;i<8;i++){
  let u=i*PI/8,v=(i+1)*PI/8,Q=(s,t)=>P(s*1.95,cos(t)*1.12,2.03+sin(t)*.68);
  quad(Q(-1,u),Q(1,u),Q(1,v),Q(-1,v),i%2?'#375455':'#416060');
  for(let j of [-1,1])span(Q(j,u),Q(j,v),.087,.11,'#e9ba6b')
 }
 let p=P(1.67,.57,2.12);lamp(p[0],p[2],p[1],k*.57)
}
