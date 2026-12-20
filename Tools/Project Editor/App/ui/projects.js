// Layer selection is workspace state. Geometry and colors belong to the draft.
const selectedLayers = new Map();

function projectInspector(root, path) {
  const project = draft.projects[path];
  const keys = ['projects', path];
  const files = Object.keys(draft.assets).sort();
  function asset(label, group, key, filter) {
    const current = project[group][key] || '';
    const choices = [...new Set(['', current, ...files.filter(file => filter.test(file))])];
    field(root, [...keys, group, key], { label, choices });
  }

  const views = el(root, 'div', '', 'actions');
  for (const view of ['showcase', 'index', 'hover', 'detail']) {
    const label = view[0].toUpperCase() + view.slice(1);
    button(views, label, () => previewProject(path, view));
  }
  for (const key of ['name', 'genre', 'summary', 'placeholder', 'role', 'built', 'systems', 'links', 'availability']) {
    field(root, [...keys, key]);
  }

  el(root, 'h3', 'Gameplay');
  asset('Video or image', 'media', 'src', /\.(mp4|webm|mov|png|jpe?g|gif|webp|avif|svg)$/i);
  asset('Poster', 'media', 'poster', /\.(png|jpe?g|gif|webp|avif|svg)$/i);
  field(root, [...keys, 'media', 'demo'], {
    label: 'Demo if empty', choices: ['', 'squarefall', 'ascension', 'overdrive']
  });
  el(root, 'small', 'Import files in Assets, then select them here.');

  el(root, 'h3', 'Palette');
  project.palette.forEach((_, i) => field(root, [...keys, 'palette', i], { label: 'Color ' + (i + 1) }));
  const palette = el(root, 'div', '', 'actions');
  button(palette, 'Add color', () => edit(next => next.projects[path].palette.push('#ffffff')));
  const shapes = project.emblem?.shapes || [];
  const last = project.palette.length - 1;
  if (last >= 2 && !shapes.some(shape => shape.color === last)) {
    button(palette, 'Remove last color', () => edit(next => next.projects[path].palette.pop()));
  }

  el(root, 'h3', 'Emblem');
  if (!project.emblem) {
    button(root, 'Create emblem', () => edit(next => {
      next.projects[path].emblem = { bloom: 1, svg: '', shapes: [] };
    }));
    return;
  }
  field(root, [...keys, 'emblem', 'bloom'], { label: 'Glow' });
  asset('SVG override', 'emblem', 'svg', /\.svg$/i);
  if (project.emblem.svg) {
    button(root, 'Use polygons instead', () => edit(next => { next.projects[path].emblem.svg = ''; }));
    return;
  }
  polygonInspector(root, path, shapes, project.palette);
}

function polygonInspector(root, path, shapes, palette) {
  const bar = el(root, 'div', '', 'actions');
  function change(update, selection) {
    selectedLayers.set(path, selection);
    edit(next => update(next.projects[path].emblem.shapes ??= []));
  }
  function add(type, points) {
    change(list => list.push({ type, points, color: 0 }), shapes.length);
  }
  button(bar, '+ Triangle', () => add('triangle', [50, 15, 85, 85, 15, 85]));
  button(bar, '+ Quadrilateral', () => add('quadrilateral', [20, 20, 80, 20, 80, 80, 20, 80]));
  if (!shapes.length) return;
  el(root, 'small', 'Select a shape and drag its corners. Coordinates run from 0 to 100.');
  const board = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  board.setAttribute('viewBox', '-4 -4 108 108');
  board.style.cssText = 'display:block;width:100%;max-width:320px;aspect-ratio:1;touch-action:none;margin:8px auto;background:#191a1c';
  root.append(board);
  const layer = el(root, 'select');
  layer.setAttribute('aria-label', 'Emblem layer');
  shapes.forEach((shape, i) => layer.add(new Option((i + 1) + ' · ' + shape.type, i)));
  const controls = el(root, 'div');
  layer.onchange = () => select(layer.selectedIndex);
  select(Math.min(selectedLayers.get(path) ?? 0, shapes.length - 1));

  function graphic(tag, attributes) {
    const node = document.createElementNS(board.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    board.append(node);
    return node;
  }

  function select(index) {
    selectedLayers.set(path, index);
    layer.selectedIndex = index;
    controls.replaceChildren();
    board.replaceChildren();
    for (let i = 0; i <= 100; i += 10) {
      graphic('path', { d: 'M0 ' + i + 'h100M' + i + ' 0v100', stroke: '#36383b', 'stroke-width': .25 });
    }
    const polygons = shapes.map(({ points, color }, i) => {
      const fill = /^#[0-9a-f]{6}$/i.test(palette[color]) ? palette[color] : '#fff';
      const polygon = graphic('polygon', { points: points.join(' '), fill, cursor: 'pointer' });
      polygon.onclick = () => select(i);
      return polygon;
    });
    const shape = shapes[index];
    const outline = graphic('polygon', {
      points: shape.points.join(' '), fill: 'none', stroke: 'white',
      'stroke-width': .6, 'stroke-dasharray': '2 1', 'pointer-events': 'none'
    });
    const colors = el(controls, 'div', '', 'actions');
    palette.forEach((color, i) => {
      const swatch = el(colors, 'button');
      swatch.title = 'Color ' + (i + 1) + ' · ' + color;
      swatch.setAttribute('aria-label', swatch.title);
      swatch.setAttribute('aria-pressed', i === shape.color);
      swatch.style.cssText = 'width:26px;height:24px;border:2px solid #202124';
      swatch.style.backgroundColor = color;
      if (i === shape.color) swatch.style.outline = '1px solid white';
      swatch.onclick = () => change(list => { list[index].color = i; }, index);
    });
    const actions = el(controls, 'div', '', 'actions');
    function move(to) {
      change(list => list.splice(to, 0, list.splice(index, 1)[0]), to);
    }
    if (index) button(actions, 'Backward', () => move(index - 1));
    if (index < shapes.length - 1) button(actions, 'Forward', () => move(index + 1));
    button(actions, 'Remove shape', () => change(list => list.splice(index, 1), Math.max(0, index - 1)));

    // Keep drag feedback local so one drag creates one history entry.
    for (let offset = 0; offset < shape.points.length; offset += 2) {
      const row = el(controls, 'div', '', 'actions');
      el(row, 'span', 'Point ' + (offset / 2 + 1));
      const points = [...shape.points];
      const inputs = ['X', 'Y'].map((axis, i) => {
        const label = el(row, 'label', axis + ' ');
        const input = el(label, 'input');
        input.style.width = '5em';
        Object.assign(input, { type: 'number', min: 0, max: 100, step: 'any', required: true, value: points[offset + i] });
        input.onchange = () => {
          if (input.reportValidity()) change(list => { list[index].points[offset + i] = input.valueAsNumber; }, index);
          else input.value = points[offset + i];
        };
        return input;
      });
      const handle = graphic('circle', { cx: points[offset], cy: points[offset + 1], r: 2.35,
        stroke: '#111', 'stroke-width': .7, fill: 'white', cursor: 'grab' });
      handle.onpointerdown = event => {
        if (event.button === 0 && event.isPrimary) handle.setPointerCapture(event.pointerId);
      };
      handle.onpointermove = event => {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(board.getScreenCTM().inverse());
        [local.x, local.y].forEach((coord, i) => {
          const value = Math.max(0, Math.min(100, Math.round(coord)));
          inputs[i].value = points[offset + i] = value;
          handle.setAttribute(i ? 'cy' : 'cx', value);
        });
        for (const polygon of [polygons[index], outline]) polygon.setAttribute('points', points.join(' '));
      };
      handle.onpointercancel = () => select(index);
      handle.onpointerup = event => {
        if (handle.hasPointerCapture(event.pointerId) && points.some((v, i) => v !== shape.points[i])) {
          change(list => { list[index].points = points; }, index);
        }
      };
    }
  }
}
