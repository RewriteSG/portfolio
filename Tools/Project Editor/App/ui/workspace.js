'use strict';
const $ = selector => document.querySelector(selector);
const nav = $('nav'), panel = $('section'), frame = $('iframe');
const origin = 'https://preview.invalid';
const send = (action, extra = {}) => chrome.webview.postMessage(JSON.stringify({action,...extra}));
let draft, defaults, selected, previewY = 0, refresh, previewReady, pendingView, smoke;
const get = (obj, keys) => keys.reduce((node, key) => node?.[key], obj);
const labelFor = key => String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
function el(root, tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  root.append(node);
  return node;
}
function button(root, text, callback, title) {
  const node = el(root, 'button', text);
  node.onclick = callback;
  node.title = title || text;
  return node;
}
function edit(mutator, redraw = true, session) {
  const next = structuredClone(draft);
  mutator(next);
  draft = next;
  send('edit',{draft,session});
  if (redraw) render();
  else hierarchy();
}
function set(keys, value, redraw = true, session) {
  edit(next => { get(next,keys.slice(0,-1))[keys.at(-1)] = value; }, redraw, session);
}
function askName(title, current, existing) {
  const name = prompt(title,current)?.trim();
  if (!name || name === current) return;
  if (['__proto__','constructor','prototype'].includes(name) ||
      existing.some(key => key.toLowerCase() === name.toLowerCase())) {
    alert('Choose a unique name.');
    return;
  }
  return name;
}
function move(root, keys, i) {
  for (const delta of [-1,1]) {
    const j = i + delta;
    button(root, delta < 0 ? '↑' : '↓', () => edit(next => {
      const items = get(next, keys);
      [items[i],items[j]] = [items[j],items[i]];
    }), delta < 0 ? 'Move up' : 'Move down').disabled = j < 0 || j >= get(draft,keys).length;
  }
}
function reset(root, keys) {
  const value = get(defaults,keys);
  if (value !== undefined) button(root,'↺',() => {
    if (typeof value !== 'object' || confirm('Restore original values for this group?'))
      set(keys,structuredClone(value));
  },'Restore original default');
}
function field(root, keys, options = {}) {
  const key = keys.at(-1), value = get(draft,keys) ?? '';
  const label = options.label ?? labelFor(key);
  const parent = keys.slice(0,-1);
  const array = Array.isArray(get(draft,parent));
  const dictionary = ['contacts','waves','links'].includes(parent.at(-1));
  const group = typeof value === 'object';
  const row = el(root,group ? 'h3' : 'div',null,group ? '' : 'row');
  const caption = el(row,'label',label);
  if (!group) {
    const choices = options.choices ?? (key === 'mode' ? ['Normal','Posterized','Voxelized'] :
      array && keys.includes('waves') ? Object.keys(draft.settings.encounters.enemies) : null);
    const input = el(row,choices ? 'select' : typeof value === 'string' && (value.length > 48 ||
      ['bio','approach','summary','built','description','intro'].includes(key)) ? 'textarea' : 'input');
    input.id = JSON.stringify(keys);
    caption.htmlFor = input.id;
    if (choices) {
      for (const choice of choices) el(input,'option',choice || 'None').value = choice;
    } else if (typeof value === 'number') {
      input.type = 'number';
      input.step = 'any';
    } else if (typeof value === 'boolean') {
      input.type = 'checkbox';
      input.checked = value;
    } else if (input.tagName === 'TEXTAREA') input.rows = 4;
    input.value = value;
    if (choices || input.type === 'checkbox') {
      input.onchange = () => set(keys, choices ? input.value : input.checked, !!choices);
    } else {
      let session;
      input.onfocus = () => session = crypto.randomUUID();
      input.oninput = () => {
        const next = input.type === 'number' ? input.valueAsNumber : input.value;
        if (Number.isNaN(next)) return;
        set(keys,next,false,session);
      };
      input.onblur = () => {
        if (input.type === 'number' && !Number.isFinite(input.valueAsNumber)) input.value = get(draft,keys);
      };
    }
    if (keys.includes('colors') || keys.includes('palette')) {
      const color = el(row,'input');
      color.type = 'color';
      color.value = value.slice(0,7);
      color.setAttribute('aria-label',label);
      color.onchange = () => set(keys,color.value + input.value.slice(7));
      input.addEventListener('change',() => color.value = input.value.slice(0,7));
    }
  }
  reset(row,keys);
  if (dictionary) {
    button(row,'✎',() => {
      const name = askName('Rename '+key,key,Object.keys(get(draft,parent)));
      if (name) set(parent,Object.fromEntries(Object.entries(get(draft,parent)).map(([k,v]) => [k === key ? name : k,v])));
    },'Rename');
  }
  if (array && ['systems', 'waves'].some(k => keys.includes(k))) move(row,parent,key);
  if (dictionary || array && (keys.includes('systems') || keys.includes('waves'))) {
    button(row,'×',() => {
      if (dictionary && !confirm('Remove '+key+'?')) return;
      edit(next => {
        const obj = get(next,parent);
        if (array) obj.splice(key,1);
        else delete obj[key];
      });
    },'Remove');
  }
  if (!group) return;
  if (Array.isArray(value)) {
    value.forEach((_,i) => field(root,[...keys,i],{label:key === 'pauseMs' ? ['Minimum','Maximum'][i] : '#'+(i+1)}));
    if (key === 'systems' || parent.at(-1) === 'waves')
      button(root,key === 'systems' ? '+ System' : '+ Enemy',() => set(keys,[...get(draft,keys),key === 'systems' ? '' : 'grunt']));
  } else {
    for (const child of Object.keys(value)) field(root,[...keys,child]);
    if (['links','contacts','waves'].includes(key)) button(root,key === 'waves' ? '+ Wave' : '+ Link',() => {
      const name = askName('Name','',Object.keys(value));
      if (name) set([...keys,name], key === 'waves' ? ['grunt'] : '');
    });
  }
}

function choose(keys) {
  selected = keys;
  render(true);
}
function projectFile(current = '') {
  const slug = prompt('Project filename without .json',current.replace(/\.json$/,''))?.trim();
  if (!slug) return;
  const file = slug+'.json';
  if (!/^[a-z\d_-]+$/i.test(slug) || ['settings.json',...Object.keys(draft.projects)].some(k => k.toLowerCase() === file.toLowerCase()))
    return alert('Choose a unique filename using letters, numbers, hyphens or underscores.');
  return file;
}
function createProject(from) {
  const file = projectFile();
  if (!file) return;
  selected = ['projects',file];
  edit(next => {
    next.settings.projects.push(file);
    const name = file.slice(0,-5);
    next.projects[file] = from ? {...structuredClone(next.projects[from]), name:next.projects[from].name+' copy'} :
      {name,genre:'',summary:'',role:'',built:'',systems:[],placeholder:true,availability:'',
       media:{src:'',poster:'',demo:'squarefall'},links:{Play:''},palette:['#65ffeb','#206f89','#ffffff'],
       emblem:{bloom:1,svg:'',shapes:[]}};
  });
}
function projectActions(path) {
  const bar = el(panel,'div','','actions');
  button(bar,'Duplicate',() => createProject(path));
  button(bar,'Rename file',() => {
    const file = projectFile(path);
    if (!file) return;
    selected = ['projects',file];
    edit(next => {
      next.projects[file] = next.projects[path];
      delete next.projects[path];
      for (const key of ['projects','featured']) next.settings[key] = next.settings[key].map(x => x === path ? file : x);
    });
  });
  button(bar,'Delete',() => {
    if (!confirm('Remove '+path+' from the site on Save?')) return;
    selected = null;
    edit(next => {
      delete next.projects[path];
      for (const key of ['projects','featured']) next.settings[key] = next.settings[key].filter(x => x !== path);
    });
  });
  const featured = draft.settings.featured.includes(path);
  button(bar,featured ? 'Unfeature' : 'Feature',() => edit(next => {
    next.settings.featured = featured ? next.settings.featured.filter(x => x !== path) : [...next.settings.featured,path];
  }));
}
function hierarchy() {
  const scroll = nav.scrollTop;
  nav.replaceChildren();
  const active = keys => JSON.stringify(selected) === JSON.stringify(keys) ? 'selected' : '';
  function item(keys,name) {
    const b = button(nav,name,() => choose(keys));
    b.className = active(keys);
  }
  for (const key of ['projects','featured']) {
    el(nav,'h2',key === 'projects' ? 'Projects' : 'Showcase');
    draft.settings[key].forEach((path,i) => {
      const keys = ['projects',path];
      const row = el(nav,'div','','entry '+active(keys));
      button(row,draft.projects[path].name || path,() => {
        choose(keys);
        previewProject(path,key === 'projects' ? 'index' : 'showcase');
      });
      move(row,['settings',key],i);
    });
    if (key === 'projects') button(nav,'＋ New project',() => createProject());
    else if (!draft.settings.featured.length) el(nav,'small','Select a project to feature it.');
  }
  for (const [key,title] of [['copy','Page Content'],['appearance','Appearance']]) {
    el(nav,'h2',title);
    for (const group of Object.keys(draft.settings[key])) item(['settings',key,group],labelFor(group));
    if (key === 'copy') {
      item(['settings','profile'],'About');
      item(['settings','contacts'],'Contact links');
    }
  }
  el(nav,'h2','Effects');
  for (const key of ['visuals','animation','cursor','smoke','audio','encounters']) item(['settings',key],labelFor(key));
  el(nav,'h2','Assets');
  button(nav,'＋ Import files',() => send('import'));
  for (const path of Object.keys(draft.assets)) item(['assets',path],path.split('/').at(-1));
  nav.scrollTop = scroll;
}

function assetInspector(path) {
  const media = el(panel,/\.(webm|mov|mp4)$/i.test(path) ? 'video' : 'img');
  media.controls = true;
  media.src = origin+'/wing-2/'+path+'?id='+draft.assets[path];
  const uses = [];
  for (const [file,project] of Object.entries(draft.projects)) {
    for (const [group,key] of [['media','src'],['media','poster'],['emblem','svg']]) {
      if (project[group]?.[key] === path) uses.push([file,group,key]);
    }
  }
  el(panel,'h3','Used by');
  for (const [file,group,key] of uses) button(panel,file+' · '+key,() => choose(['projects',file]));
  if (['square.svg','wing.svg','gun.svg','dust.svg'].includes(path)) {
    el(panel,'small','Required by the site template.');
    return;
  }
  if (!uses.length) el(panel,'small','No projects');
  function replace(name) {
    selected = name ? ['assets',name] : null;
    edit(next => {
      if (name) next.assets[name] = next.assets[path];
      delete next.assets[path];
      for (const [file,group,key] of uses) next.projects[file][group][key] = name;
    });
  }
  const bar = el(panel,'div','','actions');
  button(bar,'Rename',() => {
    const name = prompt('New filename without extension',path.split('/').pop().split('.')[0])?.trim();
    if (!name) return;
    const dest = 'assets/'+name+path.slice(path.lastIndexOf('.'));
    if (!/^[a-z\d_-]+$/i.test(name) || Object.keys(draft.assets).some(key => key.toLowerCase() === dest.toLowerCase()))
      return alert('Choose a unique name using letters, numbers, hyphens or underscores.');
    replace(dest);
  });
  button(bar,'Delete',() => {
    if (confirm('Delete '+path+' on Save and clear '+uses.length+' project references?')) replace('');
  });
}
function render(top = false) {
  if (!selected || get(draft,selected) == null) selected = ['settings','copy','hero'];
  const scroll = top ? 0 : $('aside').scrollTop;
  hierarchy();
  panel.replaceChildren();
  const [type,key] = selected;
  $('aside h2').textContent = type === 'settings' ? 'Inspector' : key;
  if (type === 'projects') {
    projectActions(key);
    projectInspector(panel,key);
  } else if (type === 'assets') assetInspector(key);
  else field(panel,selected);
  $('aside').scrollTop = scroll;
  if (top) $('nav .selected')?.scrollIntoView({block:'nearest'});
}

function fit() {
  const [w,h] = {Desktop:[1440,900],Tablet:[768,1024],Mobile:[390,844]}[$('#viewport').value];
  const scale = Math.min(($('main').clientWidth-16)/w,($('main').clientHeight-16)/h);
  frame.width = w;
  frame.height = h;
  frame.style.transform = 'translate(-50%,-50%) scale('+scale+')';
  $('#scale').textContent = w+' × '+h+'   /   '+Math.round(scale*100)+'%';
}
new ResizeObserver(fit).observe($('main'));
$('#viewport').onchange = fit;
function toFrame(message = {}) {
  frame.contentWindow.postMessage({select:$('#select').checked,...message},origin);
}
$('#select').onchange = () => toFrame();
function previewProject(path,view) {
  if (view === 'showcase' && !draft.settings.featured.includes(path)) {
    alert('Feature this project first.');
    return;
  }
  $('#select').checked = false;
  if (previewReady) toFrame({path,view});
  else pendingView = {path,view};
}
window.addEventListener('message',e => {
  if (e.origin !== origin || e.source !== frame.contentWindow) return;
  if (typeof e.data?.href === 'string') return send('link',{href:e.data.href});
  const {ready,count,y,pick,project} = e.data;
  if (smoke && phase === 5 && 'media' in e.data) {
    if (!e.data.media) return send('smoke',{ok:false});
    phase++;
    send('discard');
    return;
  }
  if (ready) {
    previewReady = true;
    toFrame(pendingView || {y:previewY});
    pendingView = null;
    if (smoke) runSmoke(count,e.data.name);
  }
  if (Number.isFinite(y)) previewY = y;
  if (!$('#select').checked || !pick && !project) return;
  let keys;
  if (pick && typeof pick === 'string') {
    keys = ['settings',...pick.split('.')];
    if (keys[1] === 'contacts') keys = ['settings','contacts',pick.slice(9)];
    if (!['copy','contacts','profile'].includes(keys[1]) || get(draft,keys) == null) return;
    choose(keys.slice(0,keys[1] === 'copy' ? 3 : 2));
  } else if (Object.hasOwn(draft.projects,project)) {
    choose(['projects',project]);
    keys = ['projects',project,...(e.data.field || 'name').split('.')];
  }
  document.getElementById(JSON.stringify(keys))?.focus();
  if (smoke && phase === 7) send('smoke',{ok:document.activeElement.id === JSON.stringify(['settings','copy','hero','name'])});
});

for (const action of ['save','undo','redo','discard','reload']) {
  $('#'+action).onclick = () => {
    if (['discard','reload'].includes(action) && !$('#discard').disabled &&
        !confirm('Lose all draft changes and pending imports?')) return;
    send(action);
  };
}
document.addEventListener('keydown',e => {
  if (!e.ctrlKey || !['s','z','y'].includes(e.key.toLowerCase())) return;
  e.preventDefault();
  document.activeElement.blur();
  const action = e.key.toLowerCase() === 's' ? 'save' : e.key.toLowerCase() === 'y' || e.shiftKey ? 'redo' : 'undo';
  send(action);
});
document.ondragover = e => {
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  document.body.classList.add('drag');
};
document.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove('drag'); };
document.ondrop = e => {
  e.preventDefault();
  document.body.classList.remove('drag');
  if (e.dataTransfer.files.length) chrome.webview.postMessageWithAdditionalObjects(JSON.stringify({action:'drop'}),[...e.dataTransfer.files]);
};
chrome.webview.addEventListener('message',event => {
  const data = JSON.parse(event.data);
  if (data.defaults) {
    defaults = {settings:data.defaults};
    smoke = data.smoke;
  }
  if (data.draft) {
    draft = data.draft;
    if (data.asset) selected = ['assets',data.asset];
    render(!!data.asset);
  }
  $('#status').textContent = data.message || (data.dirty ? 'Unsaved changes' : 'Saved');
  $('#save').disabled = $('#discard').disabled = !data.dirty;
  $('#undo').disabled = !data.undo;
  $('#redo').disabled = !data.redo;
  $('#info').textContent = draft.settings.projects.length+' projects   /   '+draft.settings.featured.length+' featured   /   Drop files to import';
  if (data.error) return alert(data.error);
  previewReady = false;
  clearTimeout(refresh);
  refresh = setTimeout(() => frame.src = origin+'/wing-2/index.html?draft='+Date.now(),150);
});

// Exercises the real EditorKit command stack and WebView2 frame without enabling Save.
let phase = 0;
function runSmoke(count,name) {
  if (count !== draft.settings.projects.length) return send('smoke',{ok:false});
  const keys = ['settings','copy','hero','name'];
  if (phase === 0) {
    for (const path of draft.settings.projects) choose(['projects',path]);
    choose(['settings','encounters']);
    choose(keys.slice(0,-1));
    phase++;
    set(keys,'Test draft');
  } else if (phase === 1 && name === 'Test draft' && !$('#undo').disabled) {
    phase++;
    send('undo');
  } else if (phase === 2 && !$('#redo').disabled) {
    phase++;
    send('redo');
  } else if (phase === 3 && name === 'Test draft') {
    phase++;
    send('fixtures');
  } else if (phase === 4) {
    phase++;
    edit(next => {
      const [src,poster] = Object.keys(next.assets).slice(-2);
      next.projects['test-video.json'] = {...structuredClone(next.projects[next.settings.projects[0]]),
        name:'Test video',media:{src,poster}};
      next.settings.projects.push('test-video.json');
      next.settings.featured.unshift('test-video.json');
    });
  } else if (phase === 5) toFrame({checkMedia:true});
  else if (phase === 6 && name === get(draft,keys) && $('#undo').disabled) {
    phase++;
    $('#select').checked = true;
    toFrame({checkPick:true});
  } else send('smoke',{ok:false});
}
send('start');

