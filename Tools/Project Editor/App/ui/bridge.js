(() => {
  const origin = 'https://editor.invalid';
  const send = data => parent.postMessage(data, origin);
  let picking = false, hovered;
  const target = node => node.closest('[data-edit],[data-project]');
  const style = document.createElement('style');
  style.textContent = '[data-pick]{outline:2px solid #78baff!important;outline-offset:4px}';
  document.head.append(style);
  document.addEventListener('pointermove', e => {
    if (!picking) return;
    hovered?.removeAttribute('data-pick');
    hovered = target(e.target);
    hovered?.setAttribute('data-pick','');
  }, true);
  document.addEventListener('click', e => {
    if (!picking) {
      const link = e.target.closest('a');
      if (e.isTrusted && link && /^(https?:|mailto:)/i.test(link.getAttribute('href'))) {
        e.preventDefault();
        send({href:link.href});
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    const node = target(e.target);
    if (node) {
      const project = node.closest('[data-project]')?.dataset.project;
      const field = {title:'name',description:'summary',role:'role',built:'built',genre:'genre',
        player:'media.src',actions:'availability'}[e.target.closest('[id]')?.id] ||
        (e.target.closest('.summary') ? 'summary' : e.target.closest('.media') ? 'media.src' : 'name');
      send({pick:node.dataset.edit,project,field});
    }
  }, true);
  addEventListener('scroll', () => send({y:scrollY}), {passive:true});
  addEventListener('message', e => {
    if (e.origin !== origin || e.source !== parent) return;
    const {select,y,path,view,checkMedia,checkPick} = e.data;
    picking = select;
    if (checkPick) {
      document.querySelector('h1').click();
      return;
    }
    if (checkMedia) {
      const video = document.querySelector('.feature video');
      if (!video) return send({media:false});
      const poster = new Image();
      poster.src = video.poster;
      video.onloadeddata = async () => {
        try { await poster.decode(); send({media:video.videoWidth > 0}); }
        catch { send({media:false}); }
      };
      video.onerror = () => send({media:false});
      video.preload = 'auto';
      video.load();
      return;
    }
    if (!picking) hovered?.removeAttribute('data-pick');
    if (typeof y === 'number') scrollTo({top:y,behavior:'instant'});
    if (!path) return;
    document.querySelector('dialog')?.close();
    const item = [...document.querySelectorAll(view === 'showcase' ? '.feature' : '.row')]
      .find(node => node.dataset.project === path);
    if (!item) return;
    item.scrollIntoView({block:'center',behavior:'instant'});
    requestAnimationFrame(() => {
      if (view === 'detail') item.click();
      if (view === 'hover') item.dispatchEvent(new PointerEvent('pointermove',
        {pointerType:'mouse',clientX:innerWidth/2,clientY:innerHeight/2}));
    });
  });
  addEventListener('load', async () => {
    const {projectResults,copy} = await import('./config.js'); await projectResults;
    requestAnimationFrame(() => send({ready:true, count:document.querySelectorAll('.row').length,
      name:(document.querySelector('h1').getAttribute('aria-label') || document.querySelector('h1').textContent).slice(0,copy.hero.name.length)}));
  });
})();

