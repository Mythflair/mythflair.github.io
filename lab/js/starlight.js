(() => {
  function mount(root) {
    if (root.dataset.ready) return;
    const sky = root.querySelector('.zs-sky');
    const svg = sky.querySelector('svg');
    const note = root.querySelector('.zs-note');
    const hint = note.textContent;
    const buttons = Object.fromEntries([...root.querySelectorAll('[data-action]')]
      .map(button => [button.dataset.action, button]));
    let selected = null;

    function draw(parent, tag, attrs, text) {
      const el = document.createElementNS(svg.namespaceURI, tag);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (text) el.textContent = text;
      parent.append(el);
      return el;
    }

    root.querySelectorAll('[data-star]').forEach(row => {
      const s = JSON.parse(row.dataset.star);
      const {x,y,left,top} = s;
      const tx = Math.min(Math.max(x,left+15),left+253);
      const ty = Math.min(Math.max(y,top+8),top+89);
      const r = s.name === '弧矢一' ? 13 : 17;
      const scale = r / (Math.hypot(tx-x,ty-y) || 1);
      const g = draw(svg,'g', {class:s.group});
      draw(g,'line',{x1:x+(tx-x)*scale,y1:y+(ty-y)*scale,x2:tx,y2:ty});
      draw(g,'circle',{cx:x,cy:y,r,fill:'transparent'});
      draw(g,'rect',{x:left,y:top,width:268,height:97,rx:11});
      draw(g,'text',{x:left+13,y:top+39},s.name+' · '+s.distance+' 光年');
      draw(g,'text',{x:left+13,y:top+78,class:'sub'},s.era+'　'+s.person+' '+s.age+' 岁');

      function select() {
        selected = selected === row ? null : row;
        root.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
        note.textContent = hint;
        if (!selected) return;
        row.classList.add('active');
        g.classList.add('active');
        if (sky.classList.contains('raw')) buttons.raw.click();
        note.textContent = s.name+' · '+s.english+'　'+s.era+' · 公元'+s.year+'年　'+s.note;
        sky.scrollLeft = (x+left+134)*svg.clientWidth/4096 - sky.clientWidth/2;
      }
      for (const el of [row,g]) {
        el.setAttribute('tabindex','0');
        el.setAttribute('aria-label','查看'+s.name+'详情');
        el.addEventListener('click',select);
        el.addEventListener('keydown',e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
        });
      }
      g.setAttribute('role','button');
    });
    for (const key of ['raw','zoom','full']) {
      buttons[key].onclick = () => {
        const on = sky.classList.toggle(key);
        buttons[key].setAttribute('aria-pressed',String(on));
        if (key === 'full') svg.setAttribute('viewBox','0 0 2048 '+(on ? 1536 : 875));
      };
    }

    function mode(on) {
      root.classList.toggle('focus',on);
      buttons.screen.textContent = on ? '退出全屏' : '全屏浏览';
      buttons.screen.setAttribute('aria-pressed',String(on));
      root.scrollTop = 0;
    }
    buttons.screen.onclick = async () => {
      if (document.fullscreenElement === root) {
        await document.exitFullscreen();
      } else if (root.classList.contains('focus')) {
        mode(false);
      } else {
        mode(true);
        try { await root.requestFullscreen?.(); } catch { /* Keep CSS fullscreen. */ }
      }
    };
    document.addEventListener('fullscreenchange',() => mode(document.fullscreenElement === root));
    document.addEventListener('keydown',e => {
      if (e.key === 'Escape' && !document.fullscreenElement) mode(false);
    });
    root.querySelector('.zs-tools').hidden = false;
    root.dataset.ready = 'true';
  }
  document.querySelectorAll('.zs-star').forEach(mount);
})();
