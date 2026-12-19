import { createPlaceholderMesh } from './mesh-adapter.js';

const clamp = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

function createProgram(gl, vertexSource, fragmentSource) {
  const shaders = [];
  const program = gl.createProgram();
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`Scene shader failed: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Scene program failed: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    shaders.forEach(shader => gl.deleteShader(shader));
  }
}

// Column-major rotation, perspective, and view translation. Unlike the earlier
// prototype, clip-space z varies with camera depth, so hidden faces stay hidden.
function sceneMatrix(yaw, pitch, aspect, distance, shift) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const rotation = [cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0, 0, shift, -distance, 1];
  const near = 0.1, far = 40;
  const f = 1 / Math.tan(Math.PI / 7);
  const projection = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
  const matrix = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let inner = 0; inner < 4; inner += 1) {
        matrix[column * 4 + row] += projection[inner * 4 + row] * rotation[column * 4 + inner];
      }
    }
  }
  return { matrix, rotation: new Float32Array(rotation) };
}

/**
 * Creates the isolated scene, or throws so bootstrap can retain the HTML fallback.
 * Station keyboard controls, aria-pressed, and descriptive labels belong to main.js.
 * The optional mesh argument accepts the adapter interface, not a mesh file format.
 */
export function createSystemsMapScene(canvas, options = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL is unavailable.');
  const mesh = options.mesh ?? createPlaceholderMesh();
  const stations = (options.stations ?? []).map(station => ({ id: station.id, position: [...station.position] }));
  const derivativeEdges = Boolean(gl.getExtension('OES_standard_derivatives'));
  const resources = { programs: [], buffers: [] };
  let surface, markers;
  try {
    surface = createProgram(gl, `
      attribute vec3 aPosition;
      attribute vec3 aNormal;
      attribute vec3 aBarycentric;
      uniform mat4 uMatrix;
      uniform mat4 uRotation;
      varying vec3 vBarycentric;
      varying float vLight;
      void main() {
        vec3 normal = normalize(mat3(uRotation) * aNormal);
        vLight = 0.28 + 0.72 * max(dot(normal, normalize(vec3(-0.5, 0.8, 1.0))), 0.0);
        vBarycentric = aBarycentric;
        gl_Position = uMatrix * vec4(aPosition, 1.0);
      }`, `${derivativeEdges ? '#extension GL_OES_standard_derivatives : enable' : ''}
      precision mediump float;
      varying vec3 vBarycentric;
      varying float vLight;
      void main() {
        ${derivativeEdges
          ? 'vec3 width = fwidth(vBarycentric); vec3 smoothEdge = smoothstep(vec3(0.0), width * 1.15, vBarycentric);'
          : 'vec3 smoothEdge = smoothstep(vec3(0.0), vec3(0.035), vBarycentric);'}
        float edge = 1.0 - min(min(smoothEdge.x, smoothEdge.y), smoothEdge.z);
        vec3 fill = mix(vec3(0.055, 0.12, 0.13), vec3(0.17, 0.32, 0.33), vLight);
        vec3 wire = mix(vec3(0.28, 0.46, 0.45), vec3(0.71, 0.78, 0.64), vLight);
        gl_FragColor = vec4(mix(fill, wire, edge * 0.85), 1.0);
      }`);
    resources.programs.push(surface);
    markers = createProgram(gl, `
      attribute vec3 aPosition;
      uniform mat4 uMatrix;
      uniform float uSize;
      void main() {
        gl_Position = uMatrix * vec4(aPosition, 1.0);
        gl_PointSize = uSize;
      }`, `
      precision mediump float;
      uniform vec3 uColor;
      uniform bool uPoint;
      void main() {
        if (uPoint && length(gl_PointCoord - vec2(0.5)) > 0.5) discard;
        gl_FragColor = vec4(uColor, 1.0);
      }`);
    resources.programs.push(markers);
  } catch (error) {
    resources.programs.forEach(program => gl.deleteProgram(program));
    throw error;
  }

  const createBuffer = () => {
    const buffer = gl.createBuffer();
    resources.buffers.push(buffer);
    return buffer;
  };
  const surfaceBuffer = createBuffer();
  const stationBuffer = createBuffer();
  const linkBuffer = createBuffer();
  const surfaceLocations = {
    position: gl.getAttribLocation(surface, 'aPosition'),
    normal: gl.getAttribLocation(surface, 'aNormal'),
    barycentric: gl.getAttribLocation(surface, 'aBarycentric'),
    matrix: gl.getUniformLocation(surface, 'uMatrix'),
    rotation: gl.getUniformLocation(surface, 'uRotation'),
  };
  const markerLocations = {
    position: gl.getAttribLocation(markers, 'aPosition'),
    matrix: gl.getUniformLocation(markers, 'uMatrix'),
    size: gl.getUniformLocation(markers, 'uSize'),
    color: gl.getUniformLocation(markers, 'uColor'),
    point: gl.getUniformLocation(markers, 'uPoint'),
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, stationBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stations.flatMap(station => station.position)), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, linkBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stations.flatMap(station => [[0, 0, 0], station.position].flat())), gl.STATIC_DRAW);

  let destroyed = false, contextLost = false, visible = true;
  let paused = false, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, selectedId = null;
  let yaw = -0.35, pitch = 0.25, progress = 0;
  let morph = 0, targetMorph = 0, geometryDirty = true;
  let frame = 0, previousTime = 0, drag = null;
  let cssWidth = 1, cssHeight = 1, pixelRatio = 1;
  let currentMatrix;
  let surfaceData;
  const originalTouchAction = canvas.style.touchAction;
  // Vertical gestures retain document scrolling; horizontal drags rotate on touch.
  canvas.style.touchAction = 'pan-y';

  function uploadGeometry() {
    mesh.morphTo(morph);
    // Expand each triangle once for face normals and barycentric edges. Fill and
    // edges share fragments in ONE depth-tested draw: no offset wire pass or z fight.
    surfaceData = new Float32Array(mesh.indices.length * 9);
    for (let triangle = 0; triangle < mesh.indices.length; triangle += 3) {
      const points = [0, 1, 2].map(corner => {
        const index = mesh.indices[triangle + corner] * 3;
        return [mesh.positions[index], mesh.positions[index + 1], mesh.positions[index + 2]];
      });
      const u = points[1].map((value, axis) => value - points[0][axis]);
      const v = points[2].map((value, axis) => value - points[0][axis]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let corner = 0; corner < 3; corner += 1) {
        const offset = (triangle + corner) * 9;
        surfaceData.set([...points[corner], ...normal, Number(corner === 0), Number(corner === 1), Number(corner === 2)], offset);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, surfaceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, surfaceData, gl.DYNAMIC_DRAW);
    geometryDirty = false;
  }

  function cancelFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
  }

  function requestDraw() {
    if (!frame && !destroyed && !contextLost && visible && !document.hidden) {
      frame = requestAnimationFrame(draw);
    }
  }

  function draw(time) {
    frame = 0;
    if (destroyed || contextLost || !visible || document.hidden) return;
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;
    if (!paused && !reduced && !drag) yaw += dt * 0.065;
    if (Math.abs(targetMorph - morph) > 0.0001) {
      morph = reduced ? targetMorph : morph + (targetMorph - morph) * Math.min(1, dt * 7);
      if (Math.abs(targetMorph - morph) < 0.001) morph = targetMorph;
      geometryDirty = true;
    }
    if (geometryDirty) uploadGeometry();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);
    gl.cullFace(gl.BACK);
    const transform = sceneMatrix(yaw + progress * 0.32, pitch - progress * 0.1, cssWidth / cssHeight, 7.5 + progress * 0.8, progress * 0.18);
    currentMatrix = transform.matrix;
    gl.useProgram(surface);
    gl.bindBuffer(gl.ARRAY_BUFFER, surfaceBuffer);
    for (const [location, offset] of [[surfaceLocations.position, 0], [surfaceLocations.normal, 12], [surfaceLocations.barycentric, 24]]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 36, offset);
    }
    gl.uniformMatrix4fv(surfaceLocations.matrix, false, currentMatrix);
    gl.uniformMatrix4fv(surfaceLocations.rotation, false, transform.rotation);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.indices.length);
    for (const location of [surfaceLocations.position, surfaceLocations.normal, surfaceLocations.barycentric]) gl.disableVertexAttribArray(location);

    gl.useProgram(markers);
    gl.uniformMatrix4fv(markerLocations.matrix, false, currentMatrix);
    gl.enableVertexAttribArray(markerLocations.position);
    gl.bindBuffer(gl.ARRAY_BUFFER, linkBuffer);
    gl.vertexAttribPointer(markerLocations.position, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1i(markerLocations.point, 0);
    gl.uniform3f(markerLocations.color, 0.23, 0.36, 0.36);
    gl.drawArrays(gl.LINES, 0, stations.length * 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, stationBuffer);
    gl.vertexAttribPointer(markerLocations.position, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1i(markerLocations.point, 1);
    stations.forEach((station, index) => {
      const active = station.id === selectedId;
      gl.uniform1f(markerLocations.size, (active ? 17 : 9) * pixelRatio);
      gl.uniform3f(markerLocations.color, ...(active ? [1, 0.78, 0.46] : [0.62, 0.78, 0.75]));
      gl.drawArrays(gl.POINTS, index, 1);
    });
    gl.disableVertexAttribArray(markerLocations.position);
    if ((!paused && !reduced && !drag) || Math.abs(targetMorph - morph) > 0.0001) requestDraw();
    else previousTime = 0;
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    cssWidth = Math.max(1, bounds.width);
    cssHeight = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssWidth * pixelRatio);
    canvas.height = Math.round(cssHeight * pixelRatio);
    requestDraw();
  }

  function onVisibilityChange() {
    if (document.hidden) cancelFrame();
    else requestDraw();
  }

  function onPointerDown(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag.moved ||= Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 6;
    if (drag.moved) {
      yaw += dx * 0.008;
      pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.008));
      requestDraw();
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  }

  function pickStation(event) {
    if (!currentMatrix) return;
    const rect = canvas.getBoundingClientRect();
    const pointer = [event.clientX - rect.left, event.clientY - rect.top];
    const project = position => {
      const point = [...position, 1];
      const clip = [0, 1, 2, 3].map(row => point.reduce((sum, value, column) => sum + currentMatrix[column * 4 + row] * value, 0));
      const x = (clip[0] / clip[3] + 1) * cssWidth / 2;
      const y = (1 - clip[1] / clip[3]) * cssHeight / 2;
      return { x, y, depth: clip[2] / clip[3], w: clip[3] };
    };
    // Match the depth-tested markers: an occluded station must not become an
    // invisible click target. NDC depth is linear in screen barycentric space.
    const projectedVertices = Array.from({ length: mesh.positions.length / 3 }, (_, index) => project(mesh.positions.slice(index * 3, index * 3 + 3)));
    const isOccluded = point => {
      for (let index = 0; index < mesh.indices.length; index += 3) {
        const [a, b, c] = [0, 1, 2].map(corner => projectedVertices[mesh.indices[index + corner]]);
        if (a.w <= 0 || b.w <= 0 || c.w <= 0) continue;
        const denominator = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
        // WebGL keeps CCW faces in window coordinates. project() flips y for
        // DOM coordinates, so those same front faces have a negative area here.
        // Discard back faces as well as degenerate triangles before occlusion.
        if (denominator >= -0.0001) continue;
        const u = ((b.y - c.y) * (point.x - c.x) + (c.x - b.x) * (point.y - c.y)) / denominator;
        const v = ((c.y - a.y) * (point.x - c.x) + (a.x - c.x) * (point.y - c.y)) / denominator;
        const w = 1 - u - v;
        if (u >= 0 && v >= 0 && w >= 0 && u * a.depth + v * b.depth + w * c.depth < point.depth - 0.00001) return true;
      }
      return false;
    };
    const candidates = stations.map(station => {
      const point = project(station.position);
      return { station, ...point, distance: Math.hypot(pointer[0] - point.x, pointer[1] - point.y) };
    }).filter(candidate => candidate.w > 0 && candidate.distance < 22 && Math.abs(candidate.depth) <= 1 && !isOccluded(candidate));
    candidates.sort((a, b) => a.distance - b.distance || a.depth - b.depth);
    if (candidates.length) {
      selectedId = candidates[0].station.id;
      requestDraw();
      options.onStationSelect?.(selectedId);
    }
  }

  function finishPointer(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const wasClick = !drag.moved && event.type === 'pointerup';
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (wasClick) pickStation(event);
    requestDraw();
  }

  function onContextLost(event) {
    event.preventDefault();
    contextLost = true;
    cancelFrame();
    // Bootstrap can switch back to the native HTML stations on this event.
    canvas.dispatchEvent(new CustomEvent('sceneunavailable', { detail: 'context-lost' }));
  }

  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) requestDraw();
    else cancelFrame();
  });
  resizeObserver.observe(canvas);
  intersectionObserver.observe(canvas);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);
  canvas.addEventListener('lostpointercapture', finishPointer);
  canvas.addEventListener('webglcontextlost', onContextLost);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', resize);
  resize();

  return {
    selectStation(id) {
      if (destroyed) return;
      selectedId = stations.some(station => station.id === id) ? id : null;
      requestDraw();
    },
    setMorphAmount(amount) {
      if (destroyed) return;
      targetMorph = clamp(amount);
      if (reduced) { morph = targetMorph; geometryDirty = true; }
      requestDraw();
    },
    setScrollProgress(value) {
      if (destroyed) return;
      progress = clamp(value);
      requestDraw();
    },
    setMotionPaused(value) {
      if (destroyed) return;
      paused = Boolean(value);
      cancelFrame();
      requestDraw();
    },
    setReducedMotion(value) {
      if (destroyed) return;
      reduced = Boolean(value);
      if (reduced) { morph = targetMorph; geometryDirty = true; }
      cancelFrame();
      requestDraw();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelFrame();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishPointer);
      canvas.removeEventListener('pointercancel', finishPointer);
      canvas.removeEventListener('lostpointercapture', finishPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resize);
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
      canvas.style.touchAction = originalTouchAction;
      resources.buffers.forEach(buffer => gl.deleteBuffer(buffer));
      resources.programs.forEach(program => gl.deleteProgram(program));
    },
  };
}
