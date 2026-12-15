(()=>{
const root=document.getElementById('zs-star');
const data=[["天狼星", "Sirius", 8.6, 2018, "当代", "金庸", 94, 536, 241, 332, 90, "1924 年 3 月生。按 8.6 光年回推到 2018 年 5 月前后，金庸 94 岁，沈楠 39 岁。"], ["弧矢七", "Adhara", 430, 1596, "明", "汤显祖", 46, 52, 702, 105, 674, "1550 年生。写下《牡丹亭》的汤显祖，当年约 46 岁。"], ["军市一", "Mirzam", 500, 1526, "明", "王阳明", 54, 737, 451, 562, 546, "1472 年生。王阳明与下方时间表中的杜甫，在各自的参照年份里恰好同龄。"], ["参宿六", "Saiph", 650, 1376, "明", "朱元璋", 48, 1332, 358, 1020, 303, "1328 年生。这一年，明太祖的年龄恰好与摄影者沈楠拍摄时相同。"], ["参宿七", "Rigel", 860, 1166, "南宋", "辛弃疾", 26, 1716, 555, 1750, 398, "1140 年生。此时南宋词人辛弃疾还很年轻。参宿七就在画面右侧屋檐上方。"], ["参宿三", "Mintaka", 900, 1126, "北宋", "李清照", 42, 1810, 76, 1765, 186, "1084 年生。参宿三位于照片中腰带三星的最右侧。"], ["参宿一", "Alnitak", 1260, 766, "唐", "杜甫", 54, 1659, 80, 1070, 31, "712 年生。杜甫这一年到了夔州，今天重庆奉节一带。"], ["弧矢一", "Wezen", 1600, 426, "南朝宋", "谢灵运", 41, 15, 524, 78, 404, "385 年生。山水诗人谢灵运生活在东晋和南朝宋之交。"], ["参宿二", "Alnilam", 2000, 26, "东汉", "刘秀", 30, 1733, 83, 1400, 167, "公元前 5 年生。刘秀在公元 25 年称帝。公元前后没有公元零年。"]],svg=root.querySelector('svg'),body=root.querySelector('tbody'),sky=root.querySelector('#sky'),note=root.querySelector('#note'),initial=note.innerHTML;
let selected=-1;
function pick(i){selected=selected===i?-1:i;root.querySelectorAll('[data-id]').forEach(e=>e.classList.toggle('sel',+e.dataset.id===selected));let [n,en,d,y,a,p,k,x,v,l,t,story]=data[i];note.innerHTML=selected<0?initial:'<b>'+n+' · '+en+'</b>　'+a+' · 公元'+y+'年　'+p+'约'+k+'岁。'+story;if(selected>=0){sky.classList.remove('raw');root.querySelector('#raw').setAttribute('aria-pressed',false);sky.scrollLeft=Math.max(0,((x+l+137)/2)*svg.clientWidth/2048-sky.clientWidth/2)}}
data.forEach(([n,en,d,y,a,p,k,x,v,l,t],i)=>{let c=[0,1,2,7].includes(i)?'#ffdb91':'#92edeb',w=268,h=97,tx=Math.min(Math.max(x,l+15),l+w-15),ty=Math.min(Math.max(v,t+8),t+h-8),r=i===7?13:17,len=Math.hypot(tx-x,ty-v),g=document.createElementNS(svg.namespaceURI,'g');g.dataset.id=i;g.setAttribute('stroke',c);g.setAttribute('stroke-width',2);g.innerHTML=`<line x1="${x+(tx-x)*r/len}" y1="${v+(ty-v)*r/len}" x2="${tx}" y2="${ty}"/><circle cx="${x}" cy="${v}" r="${r}" fill="transparent"/><rect x="${l}" y="${t}" width="${w}" height="${h}" rx="11" fill="#071524" fill-opacity=".89" stroke-opacity=".65"/><text x="${l+13}" y="${t+39}" stroke="none" style="fill:${c};font-weight:600">${n} · ${d} 光年</text><text x="${l+13}" y="${t+78}" class="sub" stroke="none">${a}　${p} ${k} 岁</text>`;svg.append(g);let tr=body.insertRow();tr.dataset.id=i;tr.style.color=c;tr.innerHTML=`<td>${n}<em>${en}</em></td><td>${d}</td><td>${y}</td><td>${a}</td><td>${p}</td><td>${k} 岁</td>`;tr.onclick=g.onclick=()=>pick(i);});
for(let key of ['raw','full','zoom']){let el=root.querySelector('#'+key);el.onclick=()=>{let on=sky.classList.toggle(key);el.setAttribute('aria-pressed',on);if(key==='full')svg.setAttribute('viewBox','0 0 2048 '+(on?1536:875))}}

const toggle=root.querySelector('#screen');
function mode(on){
 root.classList.toggle('focus',on);
 toggle.textContent=on?'退出全屏':'全屏浏览';
 toggle.setAttribute('aria-pressed',String(on));
 if(on)root.scrollTop=0;
}
toggle.onclick=async()=>{
 if(document.fullscreenElement){try{await document.exitFullscreen()}catch{}return}
 if(root.classList.contains('focus')){mode(false);return}
 mode(true);
 if(root.requestFullscreen && document.fullscreenEnabled!==false){
  try{await root.requestFullscreen()}catch{ /* keep in-page focus layout */ }
 }
};
document.addEventListener('fullscreenchange',()=>mode(Boolean(document.fullscreenElement)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement)mode(false)});
root.querySelectorAll('[data-id]').forEach(item=>{
 item.tabIndex=0;
 item.setAttribute('aria-label','查看'+data[+item.dataset.id][0]+'详情');
 item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();item.onclick()}});
});

})();
