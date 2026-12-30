/* === catalog.js === */
'use strict';
// =============================================================================
// 作品分类与片单配置（以后改暂定片名、分类、集数或顺序，只改这里即可）
// - src:      对应 film-media/NN.mp4 与提取的真实剧照（0 -> 01.mp4 ... 15 -> 16.mp4），请勿修改
// - title:    暂定片名，定名后直接修改，景深/弧面/目录/播放条自动同步
// - cat:      分类 key，见下方 CATEGORIES
// - ep:       短剧集数（仅短剧系列使用）
// - note:     附注（如赞助、双语），不需要可删
// =============================================================================
window.ScreenCatalog = (function () {
  const CATEGORIES = {
    all: {
      zh: '全部',
      en: 'ALL WORKS',
      fx: 'focus',
      accent: '#f5f6f4',
      bg: '#0b0b0b',
      blob1: '#181c22',
      blob2: '#121215'
    },
    series: {
      zh: '短剧系列',
      en: 'SERIES',
      fx: 'dolly',
      accent: '#e8ddd0',
      bg: '#0c0a0a',
      blob1: '#231618',
      blob2: '#141012'
    },
    short: {
      zh: '短片',
      en: 'SHORT FILM',
      fx: 'dissolve',
      accent: '#dcd6c9',
      bg: '#0b0a09',
      blob1: '#1f1b15',
      blob2: '#13110e'
    }
  };

  // Secondary filters belong to the short-film programme.
  const formats = { adapt:['漫改真人','LIVE ACTION','split','#efe6dd'], overseas:['海外短片','INTERNATIONAL','sweep','#d4ebf1'], tvc:['TVC','COMMERCIAL','cut','#f4e0ab'] };
  for(const [key,[zh,en,fx,accent]] of Object.entries(formats))
    CATEGORIES[key]={...CATEGORIES.short,zh,en,fx,accent};
  const CAT_ORDER = ['all', 'series', 'short'];

  const RAW_CATALOG = [
    { src: 1,  title: '堀与宫村', cat: 'short', format: 'adapt', width: 1920, height: 1080, duration: 182.233333 },
    { src: 0,  title: '海外-狗', cat: 'short', format: 'overseas', width: 1080, height: 1920, duration: 123.1 },
    { src: 9,  title: '上司', cat: 'series', ep: 1, width: 1920, height: 1080, duration: 361.5 },
    { src: 5,  title: '上司', cat: 'series', ep: 2, width: 1920, height: 1080, duration: 367.033333 },
    { src: 6,  title: '上司', cat: 'series', ep: 3, width: 1920, height: 1080, duration: 215.3 },
    { src: 7,  title: '上司', cat: 'series', ep: 4, width: 1920, height: 1080, duration: 239.375 },
    { src: 8,  title: '上司', cat: 'series', ep: 5, width: 1920, height: 1080, duration: 247.208333 },
    { src: 2,  title: '麦当劳创意广告', cat: 'short', format: 'tvc', width: 1920, height: 1080, duration: 28.833333 },
    { src: 14, title: '逾期未死', cat: 'series', note: '双语版', width: 2538, height: 1080, duration: 208.8 },
    { src: 3,  title: '青春悖论 · 片头曲', cat: 'short', width: 1920, height: 1080, duration: 170 },
    { src: 4,  title: '青春观测：陷入时间悖论', cat: 'short', width: 1920, height: 1080, duration: 178.3 },
    { src: 10, title: '圣旨', cat: 'short', width: 1902, height: 1080, duration: 174.416667 },
    { src: 11, title: '文天祥', cat: 'short', width: 960, height: 544, duration: 326.5 },
    { src: 12, title: '羊年大作战', cat: 'short', width: 1920, height: 1080, duration: 187.375 },
    { src: 15, title: '云上锦天城', cat: 'short', width: 720, height: 960, duration: 221.28 }
  ];

  const pad = (n) => ('0' + n).slice(-2);
  const fmtTime = (t) => {
    const s = Math.max(0, Math.floor(t || 0));
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  };

  const items = RAW_CATALOG.map((f, idx) => {
    const display = f.ep ? f.title + ' EP' + pad(f.ep) : f.title;
    const defaultLabel = display + (f.note ? ' · ' + f.note : '');
    return Object.assign({}, f, {
      idx,
      display,
      defaultLabel,
      fullLabel: defaultLabel
    });
  });

  function renameItem(src) {
    const item = items.find((it) => it.src === src);
    return item ? item.fullLabel : '';
  }

  function hasOverrides() { return false; }
  function getOverrides() { return []; }

  function filtered(catKey) {
    return catKey === 'all' ? items.slice() : items.filter((it) => it.cat === catKey || it.format === catKey);
  }

  // Use stable source ids so title edits do not reorder the six prints.
  const features=[14,6,4,12,9,8];
  function projections(list){
    const wide=list.filter(f=>f.width>f.height);
    const first=features.map(src=>wide.find(f=>f.src===src)).filter(Boolean);
    return first.concat(wide.filter(f=>!features.includes(f.src))).slice(0,6);
  }

  return { CATEGORIES, CAT_ORDER, formats, RAW_CATALOG, items, filtered, projections, pad, fmtTime, renameItem, hasOverrides, getOverrides };
})();

;
/* === gallery3d.js === */
'use strict';
/*
 * Real WebGL2 Dual-Mode Cinema Gallery
 * - Depth tunnel adapted from:
 *     github.com/houmahani/codrops-depth-gallery (MIT License)
 * - Curved horizontal vertex bend adapted from:
 *     github.com/bizarro/infinite-webl-gallery (MIT License)
 * - Motion transitions driven by GSAP (github.com/codrops/GridToSlider, MIT License)
 */
window.ScreenGallery3D = (function () {
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const DEPTH_OFFSETS = [
    [-1.45, 0.10],
    [1.45, -0.06],
    [-1.35, -0.08],
    [1.38, 0.08],
    [-1.28, 0.06],
    [1.32, -0.07]
  ];

  // The auditorium stays perfectly still. Only category changes alter the light.
  const BG_VERT = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const BG_FRAG = `
    varying vec2 vUv;
    uniform vec3 uBackgroundColor;
    uniform vec3 uBlob1Color;
    uniform vec3 uBlob2Color;
    void main() {
      vec2 wall = (vUv - vec2(0.50, 0.57)) * vec2(2.2, 3.0);
      vec2 floorLight = (vUv - vec2(0.50, 0.27)) * vec2(2.8, 8.5);
      vec3 color = mix(uBackgroundColor, uBlob1Color, 0.56 * exp(-dot(wall, wall)));
      color = mix(color, uBlob2Color, 0.42 * exp(-dot(floorLight, floorLight)));
      // Explicit linear to sRGB conversion, including the low-light linear segment.
      vec3 srgb = mix(12.92 * color, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055,
                      step(vec3(0.0031308), color));
      gl_FragColor = vec4(srgb, 1.0);
    }
  `;

  // Curved plane shader (bizarro/infinite-webl-gallery + derivative-free rounded cinema matte)
  const PLANE_VERT = `
    #define PI 3.14159265358979323846
    varying vec2 vUv;
    uniform float uViewportWidth;
    uniform float uBendStrength;
    uniform float uWaveStrength;

    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      float curve = sin(mvPos.x / max(uViewportWidth, 1.0) * PI + PI * 0.5);
      mvPos.z += -abs(curve * uBendStrength);
      mvPos.z += sin(uv.x * PI) * uWaveStrength;
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const PLANE_FRAG = `
    varying vec2 vUv;
    uniform sampler2D uMap;
    uniform float uOpacity;
    uniform float uDim;
    uniform float uHover;
    uniform vec2 uAspect;
    uniform vec2 uTexAspect;

    float roundedRectSDF(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + vec2(r);
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    }

    vec2 coverUv(vec2 uv, vec2 planeSize, vec2 texSize) {
      float pr = planeSize.x / max(planeSize.y, 0.001);
      float tr = texSize.x / max(texSize.y, 0.001);
      vec2 s = pr > tr ? vec2(1.0, tr / pr) : vec2(pr / tr, 1.0);
      return (uv - 0.5) * s + 0.5;
    }

    void main() {
      vec2 p = (vUv - 0.5) * uAspect;
      float r = 0.022 * min(uAspect.x, uAspect.y);
      float dist = roundedRectSDF(p, uAspect * 0.5, r);
      float mask = 1.0 - smoothstep(-0.004, 0.004, dist);
      if (mask < 0.01) discard;

      vec2 uv = coverUv(vUv, uAspect, uTexAspect);
      vec3 col = texture2D(uMap, clamp(uv, 0.003, 0.997)).rgb;

      // Subtle edge vignette + background depth dimming + crisp hairline rim (true 1:1 sRGB cover color)
      float vig = smoothstep(0.0, 0.06, -dist);
      col *= mix(0.93, 1.0, vig);
      col *= uDim;
      col += vec3(0.055) * uHover;
      float rim = (1.0 - smoothstep(0.0, 0.012, -dist)) * (0.28 + 0.35 * uHover);
      col = mix(col, vec3(0.92, 0.94, 0.95), rim);

      gl_FragColor = vec4(col, mask * uOpacity);
    }
  `;

  function create(canvas, stillsMap, catalog, callbacks) {
    const T = window.THREE;
    const gsap = window.gsap;
    if (!T || !canvas) return null;

    // Pre-check WebGL2 before constructing THREE.WebGLRenderer (0 console errors when disabled)
    let gl = null;
    try {
      gl = canvas.getContext
        ? canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
        : null;
    } catch { gl = null; }
    if (!gl) return null;

    let renderer = null;
    let disposed = false;
    let running = false;
    let rafId = 0;

    try {
      renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false });
      renderer.outputColorSpace = T.SRGBColorSpace || undefined;
      renderer.autoClear = false;
    } catch {
      return null;
    }

    // Two scenes: fixed auditorium lighting + moving cinema planes
    const bgScene = new T.Scene();
    const bgCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgMat = new T.ShaderMaterial({
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uBackgroundColor: { value: new T.Color('#0b0b0b') },
        uBlob1Color: { value: new T.Color('#181c22') },
        uBlob2Color: { value: new T.Color('#121215') }
      }
    });
    const bgMesh = new T.Mesh(new T.PlaneGeometry(2, 2), bgMat);
    bgScene.add(bgMesh);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(44, 1, 0.1, 140);
    const planeGap = 5.4;
    const firstOffset = 5.0;
    const arcSpacing = 3.85;
    camera.position.set(0, 0, firstOffset);

    // Load real embedded film stills as WebGL textures (data-URI => zero CORS taint on file://)
    const stillsMeta = window.SCREEN_STILLS_META || {};
    const loader = new T.TextureLoader();
    const planeGeo = new T.PlaneGeometry(1, 1, 24, 12);
    const allPlanes = catalog.items.map((item) => {
      const src = stillsMap && stillsMap[item.src];
      const meta = stillsMeta[item.src];
      const rawRatio = item.width && item.height ? item.width / item.height : 16 / 9;
      const coverRatio = meta && meta[0] && meta[1] ? meta[0] / meta[1] : rawRatio;
      const dispRatio = clamp(coverRatio, 0.52, 1.92);
      const baseH = dispRatio < 1.0 ? 2.38 : 2.16;
      const baseW = baseH * dispRatio;

      const mat = new T.ShaderMaterial({
        vertexShader: PLANE_VERT,
        fragmentShader: PLANE_FRAG,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: {
          uMap: { value: null },
          uOpacity: { value: 0 },
          uDim: { value: 1.0 },
          uHover: { value: 0 },
          uAspect: { value: new T.Vector2(baseW, baseH) },
          uTexAspect: { value: new T.Vector2(coverRatio, 1.0) },
          uViewportWidth: { value: 12 },
          uBendStrength: { value: 0 },
          uWaveStrength: { value: 0 }
        }
      });

      const mesh = new T.Mesh(planeGeo, mat);
      mesh.userData = {
        item,
        mat,
        baseW,
        baseH,
        slot: -1,
        visible: true,
        hover: 0,
        opacity: 0,
        normD: 0
      };

      const tex = src ? loader.load(src, (loadedTex) => {
        if (disposed) return;
        const img = loadedTex.image;
        const iw = img && (img.naturalWidth || img.width);
        const ih = img && (img.naturalHeight || img.height);
        if (iw && ih) {
          const r = iw / ih;
          const dr = clamp(r, 0.52, 1.92);
          const nh = dr < 1.0 ? 2.38 : 2.16;
          const nw = nh * dr;
          mesh.userData.baseW = nw;
          mesh.userData.baseH = nh;
          mat.uniforms.uAspect.value.set(nw, nh);
          mat.uniforms.uTexAspect.value.set(r, 1.0);
        }
        if (mesh.userData.visible) invalidate();
      }) : null;
      // Keep NoColorSpace so raw ShaderMaterial outputs 1:1 original sRGB without double-gamma saturation boost
      if (tex) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
      mat.uniforms.uMap.value = tex;

      scene.add(mesh);
      return mesh;
    });

    // Interaction & physics state (adapted directly from Scroll.js & Gallery.js)
    let activeList = catalog.items.slice();
    let activePlanes = [];
    let mode = 'depth'; // 'depth' | 'arc'
    let modeMix = { value: 0 }; // 0 = depth, 1 = arc
    let screeningMix = { value: 0 }; // 0 = browse, 1 = video playing
    const trans = { x: 0, y: 0, z: 0, scale: 1 };
    let activeSlot = 0;

    let scrollTarget = 0;
    let scrollCurrent = 0;
    let prevScroll = 0;
    let velocity = 0;
    let arcTarget = 0;
    let arcCurrent = 0;
    let prevArc = 0;
    let arcVel = 0;

    const pointerTarget = new T.Vector2(0, 0);
    const pointerCurrent = new T.Vector2(0, 0);
    const raycaster = new T.Raycaster();
    const pointerNDC = new T.Vector2(99, 99);
    let hoveredMesh = null;

    let viewportW = 1440;
    let viewportH = 900;
    let worldWidth = 10;
    let focusVisW = 10;
    let isMobile = false;
    let dragState = null;
    let lastFrame = 0;
    let screening = false;
    let sizeDirty = true, pixelRatio = 0;
    let pendingHover = null;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    // Coalesce input, texture completion and GSAP updates into one draw. Idle
    // pages retain their composited frame without burning GPU time in a loop.
    function invalidate() {
      if (disposed || !running || rafId || document.hidden || canvas.hidden) return;
      rafId = requestAnimationFrame(render);
    }

    function stopDrawing() {
      cancelAnimationFrame(rafId);
      rafId = lastFrame = 0;
      dragState = hoveredMesh = pendingHover = null;
      pointerTarget.set(0, 0);
    }

    function resize() {
      sizeDirty = true;
      invalidate();
    }

    function visibilityChange() {
      if (document.hidden) stopDrawing();
      else resize();
    }

    const redrawTween = { onUpdate: invalidate, onComplete: invalidate };

    function rebuildSlots(list) {
      activeList = list.slice();
      const set = new Set(list.map((it) => it.idx));
      activePlanes = [];
      allPlanes.forEach((m) => {
        const show = set.has(m.userData.item.idx);
        m.userData.visible = show;
        m.visible = show;
        if (show) {
          m.userData.slot = activeList.findIndex((it) => it.idx === m.userData.item.idx);
          activePlanes.push(m);
        } else {
          m.userData.slot = -1;
        }
      });
      activePlanes.sort((a, b) => a.userData.slot - b.userData.slot);
    }

    function maxDepthScroll() {
      return Math.max(0, (activePlanes.length - 1) * planeGap);
    }

    function maxArcScroll() {
      return Math.max(0, (activePlanes.length - 1) * arcSpacing);
    }

    function updateSize() {
      sizeDirty = false;
      const width = canvas.clientWidth || window.innerWidth || 1;
      const height = canvas.clientHeight || window.innerHeight || 1;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (width === viewportW && height === viewportH && ratio === pixelRatio) return;
      viewportW = width;
      viewportH = height;
      pixelRatio = ratio;
      isMobile = viewportW <= 768;
      camera.aspect = viewportW / viewportH;
      camera.fov = isMobile ? 52 : 44;
      camera.updateProjectionMatrix();
      // Resizing clears the backbuffer. Do this only when necessary, in the
      // same frame as rendering, to avoid a blank flash on view changes.
      renderer.setDrawingBufferSize(viewportW, viewportH, pixelRatio);
      const fovRad = (camera.fov * Math.PI) / 180;
      worldWidth = 2 * Math.tan(fovRad / 2) * (isMobile ? 7.2 : 6.2) * camera.aspect;
      focusVisW = 2 * Math.tan(fovRad / 2) * firstOffset * camera.aspect;
    }

    function pickPlane(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNDC.y = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      raycaster.setFromCamera(pointerNDC, camera);
      const candidates = activePlanes.filter((m) => m.visible && m.userData.opacity > 0.22 && (mode === 'arc' || (m.userData.normD ?? 0) > -0.22));
      const hits = raycaster.intersectObjects(candidates, false);
      return hits.length ? hits[0].object : null;
    }

    function reportSlot(slot) {
      const safe = clamp(slot, 0, Math.max(0, activePlanes.length - 1));
      if (safe !== activeSlot) {
        activeSlot = safe;
        const item = activeList[safe];
        if (item) callbacks.onActiveChange?.(item, safe, activePlanes.length);
      }
    }

    function onPointerDown(e) {
      if (!running || screening || screeningMix.value > 0.25 || !e.isPrimary || e.button !== 0) return;
      dragState = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        baseDepth: scrollTarget,
        baseArc: arcTarget,
        hit: pickPlane(e.clientX, e.clientY),
        moved: false
      };
    }

    function onPointerMove(e) {
      if (!running || screening || !e.isPrimary || (e.target !== canvas && !dragState)) return;
      invalidate();
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height && !reduced?.matches) {
        pointerTarget.set(
          clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
          clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1)
        );
      }
      if (dragState) {
        if (e.pointerId !== dragState.pointerId) return;
        const dx = e.clientX - dragState.x;
        const dy = e.clientY - dragState.y;
        if (Math.hypot(dx, dy) > 7) dragState.moved = true;
        if (dragState.moved) {
          if (mode === 'depth') {
            scrollTarget = clamp(dragState.baseDepth + (dy * -0.028 + dx * -0.016), 0, maxDepthScroll());
            reportSlot(Math.round(scrollTarget / planeGap));
          } else {
            arcTarget = clamp(dragState.baseArc - dx * 0.011, 0, maxArcScroll());
            reportSlot(Math.round(arcTarget / arcSpacing));
          }
        }
        return;
      }
      if (e.pointerType !== 'touch' && screeningMix.value < 0.2) {
        pendingHover = e;
      }
    }

    function onPointerLeave() {
      if (!running || dragState || screening) return;
      pendingHover = hoveredMesh = null;
      pointerTarget.set(0, 0);
      canvas.style.cursor = 'grab';
      invalidate();
    }

    function onPointerUp(e) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const st = dragState;
      dragState = null;

      if (e.type === 'pointercancel') {
        goToSlot(activeSlot);
        return;
      }
      if (st.moved) {
        if (mode === 'depth') {
          goToSlot(Math.round(scrollTarget / planeGap));
        } else {
          const carry = clamp(arcVel * 0.35, -1.2, 1.2) * arcSpacing;
          goToSlot(Math.round((arcTarget + carry) / arcSpacing));
        }
        return;
      }

      if (st.hit) {
        const slot = st.hit.userData.slot;
        if (slot === activeSlot || activePlanes.length === 1) {
          callbacks.onSelectFilm?.(st.hit.userData.item);
        } else {
          goToSlot(slot);
        }
      } else {
        callbacks.onBlankClick?.();
      }
    }

    function onContextLost(e) {
      if (e && e.preventDefault) e.preventDefault();
      running = false;
      stopDrawing();
      callbacks.onWebGLLost?.();
    }

    // Report the destination once. The interpolated camera must not emit intermediate
    // selections or rewind the active title during quick successive wheel gestures.
    function goToSlot(slot, immediate = false) {
      if (disposed || !activePlanes.length || !Number.isFinite(slot)) return false;
      const safe = clamp(Math.round(slot), 0, activePlanes.length - 1);
      const changed = safe !== activeSlot;
      scrollTarget = safe * planeGap;
      arcTarget = safe * arcSpacing;
      if (immediate || reduced?.matches) {
        scrollCurrent = scrollTarget;
        arcCurrent = arcTarget;
        velocity = arcVel = 0;
        activePlanes.forEach((m) => { m.userData.opacity = 0; });
      }
      reportSlot(safe);
      invalidate();
      return changed;
    }

    function render(time) {
      rafId = 0;
      if (disposed || !running || document.hidden || canvas.hidden) return;
      if (sizeDirty) updateSize();
      if (pendingHover) {
        hoveredMesh = pickPlane(pendingHover.clientX, pendingHover.clientY);
        pendingHover = null;
        canvas.style.cursor = hoveredMesh ? 'pointer' : 'grab';
      }

      // Normalize damping to elapsed time, including 120 Hz screens.
      const dt = lastFrame ? clamp((time - lastFrame) * 0.06, 0.1, 3) : 1;
      lastFrame = time;
      const damp = k => reduced?.matches ? 1 : 1 - Math.pow(1 - k, dt);
      pointerCurrent.lerp(pointerTarget, damp(0.19));

      // Inertial depth & arc scroll physics (Scroll.js)
      prevScroll = scrollCurrent;
      scrollCurrent = lerp(scrollCurrent, scrollTarget, damp(0.115));
      velocity = lerp(velocity, (scrollCurrent - prevScroll) * 8.5 / dt, damp(0.14));

      prevArc = arcCurrent;
      arcCurrent = lerp(arcCurrent, arcTarget, damp(0.115));
      arcVel = lerp(arcVel, (arcCurrent - prevArc) * 8.5 / dt, damp(0.14));

      // Snap subpixel residuals to the target so a later wake-up never
      // resumes old inertia or pops a partially faded card back into view.
      if (pointerCurrent.distanceToSquared(pointerTarget) < 1e-6) pointerCurrent.copy(pointerTarget);
      if (Math.abs(scrollTarget - scrollCurrent) < 0.0004) scrollCurrent = scrollTarget;
      if (Math.abs(arcTarget - arcCurrent) < 0.0004) arcCurrent = arcTarget;
      if (Math.abs(velocity) < 0.001) velocity = 0;
      if (Math.abs(arcVel) < 0.001) arcVel = 0;
      let settling = scrollCurrent !== scrollTarget || arcCurrent !== arcTarget ||
        velocity !== 0 || arcVel !== 0 || !pointerCurrent.equals(pointerTarget);

      const m = modeMix.value;
      const scr = screeningMix.value;
      const activeVel = reduced?.matches ? 0 : clamp(lerp(velocity, arcVel, m), -1.4, 1.4);
      const velNorm = clamp(Math.abs(activeVel) / 1.4, 0, 1);

      // Slight upward framing so cards clear the bottom kinetic title HUD generously
      const depthCamZ = firstOffset - scrollCurrent;
      const arcCamZ = isMobile ? 7.2 : 6.15;
      camera.position.z = lerp(depthCamZ, arcCamZ, m);
      camera.position.x = pointerCurrent.x * 0.12;
      camera.position.y = -0.28 + pointerCurrent.y * 0.08;
      camera.lookAt(0, -0.28, camera.position.z - 5.0);

      // Update each plane's dual-mode transform + shader uniforms
      const xSpread = isMobile ? 0.24 : 1.0;

      for (let i = 0; i < activePlanes.length; i++) {
        const mesh = activePlanes[i];
        const ud = mesh.userData;
        const slot = ud.slot;
        const mat = ud.mat;
        const meshFit = Math.min(1.0, (focusVisW * (isMobile ? 0.84 : 0.78)) / ud.baseW);

        // Depth Gallery pose (center focus, lateral parting on exit, dimmed tunnel behind)
        const dZ = -slot * planeGap;
        const depthDist = (camera.position.z - firstOffset) - dZ;
        const normD = depthDist / planeGap; // 0 = hero focus, >0 = behind, <0 = passed toward camera
        const sideDir = slot % 2 === 0 ? -1 : 1;
        const backSpread = smoothstep(0.0, 0.85, Math.max(0, normD));
        const frontP = clamp(-normD, 0, 1);
        const partX = sideDir * Math.pow(frontP, 1.25) * (isMobile ? 2.6 : 4.4);
        const off = DEPTH_OFFSETS[slot % DEPTH_OFFSETS.length];
        const dX = off[0] * xSpread * backSpread + partX + pointerCurrent.x * 0.14;
        const dY = off[1] * backSpread + pointerCurrent.y * 0.07;

        let dOp = 0;
        let dDim = 1.0;
        if (normD < 0) {
          // Dissolve completely by normD = -0.46 (still 2.5 units in front of lens -> never looms huge)
          dOp = 1.0 - smoothstep(0.04, 0.46, frontP);
          dDim = lerp(1.0, 0.65, smoothstep(0.0, 0.46, frontP));
        } else {
          // Smooth deep-tunnel falloff behind the hero card
          dOp = normD < 0.08 ? 1.0 : lerp(1.0, 0.42, smoothstep(0.08, 1.0, normD)) * (1.0 - smoothstep(1.3, 2.7, normD));
          dDim = lerp(1.0, 0.48, smoothstep(0.10, 1.0, normD));
        }
        const dYaw = -sideDir * frontP * 0.34;
        const dScale = meshFit * (1.0 + velNorm * 0.02);

        // Curved Arc pose (bizarro/infinite-webl-gallery)
        const aX = slot * arcSpacing - arcCurrent;
        const aY = Math.sin(aX * 0.18) * 0.06 + pointerCurrent.y * 0.05;
        const aZ = -Math.abs(aX) * 0.18;
        const aOp = clamp(1.15 - Math.abs(aX) / (worldWidth * 0.88), 0, 1);
        const aDim = lerp(1.0, 0.56, clamp(Math.abs(aX) / (arcSpacing * 1.1), 0, 1));
        const aScale = meshFit * (isMobile ? 0.84 : 0.88) * (1.0 - Math.min(0.18, Math.abs(aX) * 0.032));

        // Blend poses smoothly via GSAP modeMix + restrained 3D category transition offset
        let fx = lerp(dX, aX, m) + trans.x;
        let fy = lerp(dY, aY, m) + trans.y;
        let fz = lerp(dZ, aZ, m) + trans.z;
        let fOp = lerp(dOp, aOp, m);
        let fDim = lerp(dDim, aDim, m);
        let fScale = lerp(dScale, aScale, m) * trans.scale;

        // Part surrounding planes into dark depth when a film is screening inline
        if (scr > 0.001) {
          const dir = fx >= 0 ? 1 : -1;
          fx += dir * scr * (isMobile ? 2.2 : 3.2);
          fz -= scr * 3.6;
          fOp *= lerp(1.0, 0.12, scr);
        }

        const hoverTarget = hoveredMesh === mesh && scr < 0.2 ? 1 : 0;
        ud.hover = lerp(ud.hover, hoverTarget, damp(0.14));
        if (Math.abs(hoverTarget - ud.hover) < 0.001) ud.hover = hoverTarget;
        const opRate = fOp < ud.opacity ? 0.36 : 0.18;
        ud.opacity = lerp(ud.opacity, fOp, damp(opRate));
        if (Math.abs(fOp - ud.opacity) < 0.001) ud.opacity = fOp;
        if (fOp < 0.005 && ud.opacity < 0.015) ud.opacity = fOp = 0;
        if (ud.opacity !== fOp || ud.hover !== hoverTarget) settling = true;

        ud.normD = normD;
        mesh.visible = ud.visible && ud.opacity > 0.008 && (m > 0.5 || dZ < camera.position.z - 0.35);
        mesh.renderOrder = m < 0.5 ? Math.round(100 - normD * 20) : Math.round(100 - Math.abs(aX) * 10);

        mesh.position.set(fx, fy, fz);
        mesh.scale.set(ud.baseW * fScale * (1 + ud.hover * 0.032), ud.baseH * fScale * (1 + ud.hover * 0.032), 1);
        mesh.rotation.x = -pointerCurrent.y * 0.045 * (0.35 + velNorm * 0.65);
        mesh.rotation.y = pointerCurrent.x * 0.048 * (0.35 + velNorm * 0.65) + lerp(dYaw, clamp(-aX * 0.075, -0.35, 0.35), m);

        mat.uniforms.uOpacity.value = ud.opacity;
        mat.uniforms.uDim.value = fDim;
        mat.uniforms.uHover.value = ud.hover;
        mat.uniforms.uViewportWidth.value = worldWidth;
        mat.uniforms.uBendStrength.value = lerp(velNorm * 0.16, 0.36 + activeVel * 0.32, m);
        mat.uniforms.uWaveStrength.value = activeVel * 0.085;
      }

      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);
      if (settling && !(screening && scr === 1)) invalidate();
      else lastFrame = 0;
    }

    // The site navigation owns the wheel so the first/last frame can hand off to a page.
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', visibilityChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', resize, { passive: true });

    rebuildSlots(catalog.items);

    return {
      start() {
        if (disposed || running) return;
        running = true;
        lastFrame = 0;
        sizeDirty = true;
        render(performance.now());
      },
      pause() {
        running = false;
        stopDrawing();
      },
      setMode(nextMode) {
        mode = nextMode === 'arc' ? 'arc' : 'depth';
        const targetMix = mode === 'arc' ? 1 : 0;
        if (mode === 'arc') arcTarget = activeSlot * arcSpacing;
        else scrollTarget = activeSlot * planeGap;
        if (gsap && !reduced?.matches && modeMix.value !== targetMix) {
          gsap.to(modeMix, { ...redrawTween, value: targetMix, duration: 0.78, ease: 'power3.inOut', overwrite: true });
        } else {
          gsap?.killTweensOf(modeMix);
          modeMix.value = targetMix;
        }
        invalidate();
      },
      setCategory(list, catMeta) {
        rebuildSlots(list);
        dragState = hoveredMesh = pendingHover = null;
        activeSlot = 0;
        scrollTarget = scrollCurrent = 0;
        arcTarget = arcCurrent = 0;
        velocity = arcVel = 0;
        allPlanes.forEach((m) => {
          if (m.userData.visible) {
            m.userData.opacity = 0;
            m.userData.normD = 0;
            m.visible = true;
          }
        });
        if (catMeta) {
          bgMat.uniforms.uBackgroundColor.value.set(catMeta.bg || '#0b0b0b');
          bgMat.uniforms.uBlob1Color.value.set(catMeta.blob1 || '#181c22');
          bgMat.uniforms.uBlob2Color.value.set(catMeta.blob2 || '#121215');
        }
        if (gsap && !reduced?.matches) {
          gsap.killTweensOf(trans);
          const fx = catMeta && catMeta.fx;
          if (fx === 'dolly') {
            gsap.fromTo(trans, { x: 0, y: -0.22, z: -0.95, scale: 0.98 }, { ...redrawTween, x: 0, y: 0, z: 0, scale: 1, duration: 0.64, ease: 'power3.out' });
          } else if (fx === 'slide') {
            gsap.fromTo(trans, { x: 1.15, y: 0, z: 0, scale: 1 }, { ...redrawTween, x: 0, y: 0, z: 0, scale: 1, duration: 0.52, ease: 'power4.out' });
          } else if (fx === 'dissolve') {
            gsap.fromTo(trans, { x: 0, y: 0, z: -0.45, scale: 0.96 }, { ...redrawTween, x: 0, y: 0, z: 0, scale: 1, duration: 0.60, ease: 'power2.out' });
          } else {
            gsap.fromTo(trans, { x: 0, y: 0, z: -0.65, scale: 0.97 }, { ...redrawTween, x: 0, y: 0, z: 0, scale: 1, duration: 0.58, ease: 'power3.out' });
          }
        }
        callbacks.onActiveChange?.(activeList[0], 0, activeList.length);
        invalidate();
      },
      setScreening(active) {
        if (screening === active) return;
        screening = active;
        dragState = hoveredMesh = pendingHover = null;
        const dest = active ? 1 : 0;
        if (running && gsap && !reduced?.matches) {
          gsap.to(screeningMix, { ...redrawTween, value: dest, duration: 0.56, ease: 'power3.inOut', overwrite: true });
        } else {
          gsap?.killTweensOf(screeningMix);
          screeningMix.value = dest;
        }
        invalidate();
      },
      goToSlot,
      shift(delta) {
        if (!Number.isFinite(delta) || delta === 0 || activePlanes.length < 2) return false;
        return goToSlot(activeSlot + Math.sign(delta));
      },
      getActiveSlot: () => activeSlot,
      getCount: () => activePlanes.length,
      dispose() {
        disposed = true;
        running = false;
        stopDrawing();
        gsap?.killTweensOf([trans, modeMix, screeningMix]);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', visibilityChange);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('resize', resize);
        planeGeo.dispose();
        bgMesh.geometry.dispose();
        bgMat.dispose();
        allPlanes.forEach((m) => {
          m.userData.mat.uniforms.uMap.value?.dispose?.();
          m.userData.mat.dispose();
        });
        renderer.dispose();
      }
    };
  }

  return { create };
})();

;
/* === optics.js === */
'use strict';
// The four side prints and illuminated top share one draw call. Geometry and
// texture coordinates do not change while rotating; no layout reads per frame.
window.ProjectionBlock=function(button,invalidate){
  const T=window.THREE;
  if(!T)return null;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(19,1,.1,25);
  camera.position.z=11.4;
  const geometry=new T.BoxGeometry(2,2,2,18,18,18);
  geometry.clearGroups();
  // Move vertices towards the perimeter to put the detail in the bevels.
  const pos=geometry.attributes.position,norm=geometry.attributes.normal;
  const p=new T.Vector3(),n=new T.Vector3(),core=new T.Vector3();
  const faces=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    n.fromBufferAttribute(norm,i);
    faces[i]=n.y>.5?4:n.y<-.5?5:n.x>.5?1:n.x<-.5?3:n.z>.5?0:2;
    p.fromBufferAttribute(pos,i);
    p.set(Math.sin(p.x*Math.PI/2),Math.sin(p.y*Math.PI/2),Math.sin(p.z*Math.PI/2));
    core.copy(p).clampScalar(-.86,.86);
    n.subVectors(p,core).normalize();
    p.copy(core).addScaledVector(n,.14);
    pos.setXYZ(i,p.x,p.y,p.z);norm.setXYZ(i,n.x,n.y,n.z)
  }
  geometry.setAttribute('sideId',new T.BufferAttribute(faces,1));
  const vertexShader=`
    attribute float sideId;
    varying float face;
    varying vec3 N,V,local;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      V=-v.xyz;local=position;face=sideId;
      gl_Position=projectionMatrix*v;
    }`;
  const fragmentShader=`
    uniform sampler2D front,rightSide,back,leftSide;
    uniform vec4 aspect;
    varying float face;
    varying vec3 N,V,local;
    void main(){
      vec3 n=normalize(N),v=normalize(V);
      float f=clamp(dot(n,v),0.,1.);
      vec3 r=reflect(-v,n);
      float rim=pow(1.-f,3.);
      float sky=smoothstep(.1,1.,r.y-.16*r.x);
      float strip=smoothstep(.62,.95,-r.x+.33*r.y);
      vec3 shell=vec3(.075,.09,.107)+(.5+n.y*.5)*vec3(.12,.135,.15)
                +vec3(.8,.9,1.)*(.17*sky+.26*strip+.27*rim);
      vec3 col=shell;
      if(face<3.5){
        vec2 paper;float a;
        if(face<.5){paper=local.xy;a=aspect.x;}
        else if(face<1.5){paper=vec2(-local.z,local.y);a=aspect.y;}
        else if(face<2.5){paper=vec2(-local.x,local.y);a=aspect.z;}
        else {paper=local.zy;a=aspect.w;}
        vec2 uv=.5+.54*paper*vec2(1./a,1.);
        vec3 printColor;
        if(face<.5)printColor=texture2D(front,uv).rgb;
        else if(face<1.5)printColor=texture2D(rightSide,uv).rgb;
        else if(face<2.5)printColor=texture2D(back,uv).rgb;
        else printColor=texture2D(leftSide,uv).rgb;
        vec2 q=abs(paper)-.84;
        float d=length(max(q,0.))+min(max(q.x,q.y),0.);
        float ink=1.-smoothstep(.065,.088,d);
        float clarity=smoothstep(.04,.87,f);
        col=mix(shell,printColor*(.62+.38*clarity)+.026*sky,ink*(.49+.51*clarity));
      }else if(face<4.5){
        float dist=length(local.xz);
        float aperture=1.-smoothstep(.24,.30,dist);
        float lip=1.-smoothstep(0.,.025,abs(dist-.33));
        col*=1.-.65*aperture;
        col+=vec3(.65,.85,1.)*(.46*exp(-dist*dist*3.6)+.28*lip+.7*exp(-dist*dist*24.));
      }
      gl_FragColor=vec4(col,1.);
    }`;
  const names=['front','rightSide','back','leftSide'];
  const uniforms={aspect:{value:new T.Vector4(1,1,1,1)}};
  for(const key of names)uniforms[key]={value:null};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms});
  const block=new T.Mesh(geometry,material);
  block.frustumCulled=false;scene.add(block);
  button.querySelector('.cube-body').append(canvas);
  let lost=false,size=0;
  const cache=new Map();
  function load(img){
    if(!cache.has(img)){
      const map=new T.Texture(img);
      map.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());
      const ready=()=>{
        if(cache.get(img)!==map)return;
        map.needsUpdate=true;
        names.forEach((name,i)=>{
          if(uniforms[name].value===map)uniforms.aspect.value.setComponent(i,img.naturalWidth/img.naturalHeight)
        });
        invalidate()
      };
      cache.set(img,map);
      if(img.complete&&img.naturalWidth)ready();else img.addEventListener('load',ready,{once:true})
    }
    return cache.get(img)
  }
  function prints(images){
    images.forEach((img,i)=>{
      uniforms[names[i]].value=load(img);
      uniforms.aspect.value.setComponent(i,img.naturalWidth/img.naturalHeight||16/9)
    });
    // Reversing direction reuses the same six textures instead of uploading again.
    if(cache.size>6)for(const [img,tex] of cache){
      if(!images.includes(img)){cache.delete(img);tex.dispose()}
      if(cache.size<=6)break
    }
  }
  function resize(edge){
    const next=Math.min(720,Math.round(edge*1.81*Math.min(1.7,devicePixelRatio)));
    if(next>0&&size!==next){size=next;renderer.setSize(next,next,false)}
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;button.classList.remove('has-model')});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;invalidate()});
  function draw({angle,pitch,yaw}){
    if(lost||!size)return;
    block.rotation.set(pitch,yaw-angle*Math.PI*.5,0,'XYZ');
    renderer.render(scene,camera);
    if(!button.classList.contains('has-model'))button.classList.add('has-model')
  }
  return {prints,resize,draw};
};

;
/* === cube.js === */
'use strict';
// One interaction area spans the projector and the floating, uncropped poster.
window.FilmCube=function({play,change,reduced,stills,catalog}){
  const root=document.getElementById('cube-deck'),button=root.querySelector('.cube-hit');
  const body=button.querySelector('.cube-body'),poster=button.querySelector('.holo-poster');
  const caption=root.querySelector('#cube-label'),meta=root.querySelector('#cube-meta');
  const wrap=(n,m)=>(n%m+m)%m, clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const slot=()=>wrap(turn,list.length||1);
  const posters=new Map();
  let list=[],turn=0,mounted=null,model,run=false,frame=0,last=0,edge=180;
  let drag=null,hand=null,skip=false,timer=0;
  // Exact damped oscillator, measured in seconds. A small overshoot on release
  // dissipates naturally without depending on the user's refresh rate.
  function spring(initial){
    let value=initial,target=initial,velocity=0;
    return {
      get value(){return value},
      aim(t){target=t},
      reset(t){target=value=t;velocity=0},
      step(dt,frequency,damping){
        if(reduced.matches){this.reset(target);return false}
        const a=frequency*damping,b=frequency*Math.sqrt(1-damping*damping);
        const e=Math.exp(-a*dt),c=Math.cos(b*dt),s=Math.sin(b*dt)/b,x=value-target;
        value=target+e*(x*c+(velocity+a*x)*s);
        velocity=e*(velocity*c-(velocity*a+x*frequency*frequency)*s);
        if(Math.abs(value-target)<.00038&&Math.abs(velocity)<.005){this.reset(target);return false}
        return true
      }
    }
  }
  const rotation=spring(0),pitch=spring(.26),yaw=spring(-.37);
  function wake(){if(run&&!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
  function resize(){
    if(!run)return;
    edge=body.clientWidth||edge;
    model?.resize(edge);wake()
  }
  new ResizeObserver(resize).observe(body);
  function prepare(){
    if(model!==undefined)return;
    try{model=window.ProjectionBlock(button,wake)}catch{model=null}
    if(!model){
      const box=document.createElement('i');
      button.querySelector('.cube-fallback').append(box);
      const sides=Array.from({length:6},(_,i)=>{
        const face=document.createElement('b');box.append(face);
        const pose=i<4?'rotateY('+i*90+'deg)':'rotateX('+(i===4?90:-90)+'deg)';
        face.style.transform=pose+' translateZ(calc(var(--edge)*.5))';
        return face
      });
      model={
        prints(imgs){imgs.forEach((img,i)=>sides[i].style.backgroundImage='url("'+img.src+'")')},
        draw({angle,yaw,pitch}){box.style.transform='rotateX('+pitch+'rad) rotateY('+(yaw-angle*Math.PI/2)+'rad)'},
        resize(){}
      }
    }
  }
  function printAround(index){
    if(mounted===index)return;
    mounted=index;
    const sides=[];
    for(let i=-1;i<=2;i++){
      const film=list[wrap(index+i,list.length)];
      sides[wrap(index+i,4)]=posters.get(film.src)
    }
    model.prints(sides)
  }
  function tick(now){
    frame=0;if(!run||document.hidden)return;
    const dt=last?clamp((now-last)*.001,.001,.045):1/60;last=now;
    const active=drag||hand,rate=drag?36:hand?25:14.6;
    const rotating=rotation.step(dt,rate,active ? .88 : .686);
    const lifting=pitch.step(dt,active?23:11.8,active ? .86 : .72);
    const nudging=yaw.step(dt,active?20:13.6,.77);
    const angle=rotation.value;
    printAround(Math.round(angle));
    model.draw({angle,pitch:pitch.value,yaw:yaw.value});
    if(rotating||lifting||nudging)wake();else last=0
  }
  function show(){
    const film=list[slot()];if(!film)return;
    const current=posters.get(film.src);
    const old=poster.querySelector('.is-current');
    if(old!==current){
      old?.classList.remove('is-current');
      current.classList.add('is-current')
    }
    caption.textContent=film.fullLabel;
    meta.textContent=catalog.pad(slot()+1)+' / '+catalog.pad(list.length)+'　　 '+catalog.CATEGORIES[film.format||film.cat].zh+' · '+catalog.fmtTime(film.duration);
    button.setAttribute('aria-label','放映 '+film.fullLabel+'，移动鼠标或左右滑动翻面');
    change(film,slot())
  }
  function select(n){
    if(n!==turn){turn=n;show()}
  }
  function rest(){
    clearTimeout(timer);hand=null;
    rotation.aim(turn);pitch.aim(.26);yaw.aim(-.37);wake()
  }
  function step(d,loop=false){
    if(list.length<2||(!loop&&(slot()+d<0||slot()+d>=list.length)))return false;
    drag=null;select(turn+d);rest();return true
  }
  const start=e=>({x:e.clientX,y:e.clientY,prev:e.clientX,time:e.timeStamp,
    id:e.pointerId,base:turn,offset:0,velocity:0});
  function follow(h,e,pressed){
    const scale=clamp(edge*(pressed ? .94 : 1.12),124,226);
    const dx=h.x-e.clientX,dy=e.clientY-h.y;
    const dt=Math.max(5,e.timeStamp-h.time);
    const v=clamp((h.prev-e.clientX)*1000/(scale*dt),-4,4);
    h.velocity+= (v-h.velocity)*(1-Math.exp(-dt/42));
    h.prev=e.clientX;h.time=e.timeStamp;
    // Keep a deliberate drag on a single detent; free hover can span two.
    const range=pressed?1:2;
    h.offset=list.length>1?clamp(dx/scale,-range,range):0;
    rotation.aim(h.base+h.offset);
    // Keep the aperture in view during a light pass, allow a deeper tilt on drag.
    pitch.aim(.26-(pressed?clamp(dy*.0074,-1.18,1.18):.34*Math.tanh(dy/74)));
    yaw.aim(-.37+clamp(-dx*.00066,-.115,.115));
    // Hysteresis prevents the lit poster alternating at a facet boundary.
    if(Math.abs(h.base+h.offset-turn)>.61)select(Math.round(h.base+h.offset));
    wake()
  }
  function settle(h){
    if(!h)return;
    const drift=Math.abs(h.offset)>.20&&Math.abs(h.velocity)>.48?clamp(h.velocity*.082,-.24,.24):0;
    if(list.length>1)select(h.base+Math.round(h.offset+drift));
    rest()
  }
  const light=on=>button.classList.toggle('is-lit',on);
  button.onpointerenter=e=>{
    if(!run||e.pointerType==='touch'||drag)return;
    light(true)
  };
  button.onpointerleave=()=>{
    if(drag)return;
    light(false);settle(hand)
  };
  button.onpointerdown=e=>{
    if(!run||e.button!==0||!e.isPrimary)return;
    clearTimeout(timer);hand=null;drag=start(e);skip=false;light(true);
    button.setPointerCapture(e.pointerId)
  };
  button.onpointermove=e=>{
    if(!run)return;
    if(drag&&e.pointerId===drag.id){
      if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>7)skip=true;
      if(skip)follow(drag,e,true);
    }else if(e.pointerType==='mouse'&&!e.buttons){
      // Travelling across the projection to click Play must not change films.
      if(reduced.matches||!body.contains(e.target)){
        if(hand)rest();
        return
      }
      if(!hand){hand=start(e);return}
      if(!hand.moved&&Math.hypot(e.clientX-hand.x,e.clientY-hand.y)<3)return;
      hand.moved=true;
      follow(hand,e,false);
      clearTimeout(timer);
      timer=setTimeout(()=>settle(hand),235)
    }
  };
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const h=drag,dx=h.x-e.clientX,dy=h.y-e.clientY;
    drag=null;
    if(e.type==='pointerup'&&Math.abs(dx)>22&&Math.abs(dx)>Math.abs(dy)&&list.length>1){
      skip=true;select(h.base+Math.sign(dx))
    }else select(h.base);
    if(e.pointerType==='touch'||!button.matches(':hover'))light(false);
    rest()
  }
  button.onpointerup=button.onpointercancel=release;
  const fire=()=>{if(list.length)play(list[slot()])};
  button.onclick=e=>{if(!skip||!e.detail)fire();skip=false};
  root.querySelector('#cube-play').onclick=fire;
  root.querySelector('#cube-prev').onclick=()=>step(-1,true);
  root.querySelector('#cube-next').onclick=()=>step(1,true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  reduced.addEventListener?.('change',rest);
  return {step,sync:show,getSlot:slot,
    warm(items){
      if(!items||!items.length||run)return;
      list=items;
      for(let i=-1;i<=2;i++){
        const film=items[wrap(i,items.length)];
        if(!posters.has(film.src)){
          const img=new Image();img.alt='';img.draggable=false;img.decoding='async';
          img.src=stills[film.src];posters.set(film.src,img)
        }
      }
      prepare();
      if(model){
        const estEdge=innerWidth<=860?Math.min(innerWidth*.88,(innerHeight-262)*.76)*.445:Math.min(innerWidth*.5,innerHeight*.6,(innerHeight-246)*.822)*.34;
        const curEdge=body.clientWidth||estEdge||180;
        model.resize(curEdge);
        printAround(0);
        model.draw({angle:0,pitch:pitch.value,yaw:yaw.value});
      }
    },
    mount(items,index=0){
      if(!items.length)return;
      clearTimeout(timer);drag=hand=null;skip=false;light(false);
      list=items;turn=clamp(index,0,list.length-1);
      rotation.reset(turn);pitch.reset(.26);yaw.reset(-.37);
      for(const film of list)if(!posters.has(film.src)){
        const img=new Image();img.alt='';img.draggable=false;img.decoding='async';
        img.src=stills[film.src];posters.set(film.src,img)
      }
      poster.replaceChildren(...list.map(f=>posters.get(f.src)));
      for(const img of poster.children)img.classList.remove('is-current');
      mounted=null;root.hidden=false;run=true;last=0;
      prepare();resize();show();
      if(model){printAround(Math.round(turn));model.draw({angle:turn,pitch:pitch.value,yaw:yaw.value})}
    },
    resume(){run=true;resize();rest()},
    pause(){
      run=false;clearTimeout(timer);drag=hand=null;light(false);
      cancelAnimationFrame(frame);frame=0;last=0
    }
  };
};

;
/* === wall.js === */
'use strict';
// Keep the click and rename handlers on their original elements. Only the
// photo moves, so its hit area and caption stay still throughout the tilt.
window.FilmWall = function (view) {
  const grid = view.querySelector('.wall-grid');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  view.wallReveal?.disconnect();
  const reveal = view.wallReveal = reduce.matches ? null : new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      e.target.classList.add('in-wall');
      e.target.classList.remove('wall-wait');
      reveal.unobserve(e.target);
    }
  }, {root: view, rootMargin: '0px 0px 28px'});

  let idx = 0;
  for (const card of grid.children) {
    const img = card.querySelector('.wall-img');
    const [w,h] = window.SCREEN_STILLS_META?.[card.dataset.src] ||
      (card.classList.contains('is-portrait') ? [3,4] : [16,9]);
    card.style.setProperty('--ratio', w / h);
    const print = document.createElement('span');
    print.className = 'wall-print';
    print.setAttribute('aria-hidden','true');
    img.draggable = false;
    img.before(print);
    const play = document.createElement('span');
    play.className = 'wall-play';
    print.append(img,play);
    if (reveal && idx >= 6) {
      card.classList.add('wall-wait');
      reveal.observe(card);
    } else {
      card.classList.add('in-wall');
    }
    idx++;

    let frame = 0, x = 0, y = 0;
    function tilt() {
      frame = 0;
      const r = card.getBoundingClientRect();
      const u = Math.max(-1, Math.min(1, 2 * (x - r.left) / r.width - 1));
      const v = Math.max(-1, Math.min(1, 2 * (y - r.top) / r.height - 1));
      print.style.setProperty('--yaw', (u * 4).toFixed(2) + 'deg');
      print.style.setProperty('--pitch', (-v * 3).toFixed(2) + 'deg');
      print.style.setProperty('--pan', (u * 3).toFixed(2) + '%');
      print.style.setProperty('--rise', (v * 3).toFixed(2) + '%');
      card.classList.add('tracking');
    }
    card.onpointermove = e => {
      if (e.pointerType !== 'mouse' || e.buttons || reduce.matches) return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(tilt);
    };
    card.onpointerleave = card.onpointercancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      card.classList.remove('tracking');
    };
  }
};

;
/* === chapters.js === */
'use strict';
// Interactive chapters use the same content and playback handlers as the dossier.
window.DirectorChapters = function({root,profile,el,reduced}) {
  const find=(sel,base=root)=>base.querySelector(sel);
  const all=(sel,base=root)=>Array.from(base.querySelectorAll(sel));
  const pad=n=>String(n).padStart(2,'0');
  const button=(cls,text,label)=>{
    const b=el('button',cls,text); b.type='button';
    if(label)b.setAttribute('aria-label',label);
    return b;
  };
  function animate(node,frames,duration=440){
    if(!reduced.matches){
      node.getAnimations().forEach(a=>{if(!a.animationName&&!a.transitionProperty)a.cancel()});
      node.animate(frames,{duration,easing:'cubic-bezier(.2,.82,.22,1)'});
    }
  }
  function transport(id,count,select){
    const nav=el('div','frame-nav');
    const num=el('output','frame-counter');
    const prev=button('','←','上一项'),next=button('','→','下一项');
    prev.id=id+'-prev';next.id=id+'-next';
    let current=0;
    prev.onclick=()=>select((current+count-1)%count);
    next.onclick=()=>select((current+1)%count);
    nav.append(prev,num,next);
    return {nav,set(i){current=i;num.textContent=pad(i+1)+' / '+pad(count)}}
  }
  // Only consume horizontal drags. The document keeps the vertical page gesture.
  function swipe(node,nav){
    let start=null,block=false;
    node.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      block=false;start={x:e.clientX,y:e.clientY,id:e.pointerId};
      if(!e.target.closest('button'))node.setPointerCapture(e.pointerId)
    });
    node.addEventListener('pointercancel',()=>{start=null});
    node.addEventListener('pointerup',e=>{
      if(!start||start.id!==e.pointerId)return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      start=null;
      if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.35)return;
      block=true;
      (dx>0?nav.firstChild:nav.lastChild).click()
    });
    node.addEventListener('click',e=>{
      if(block&&e.detail){e.preventDefault();e.stopPropagation();block=false}
    },true);
    node.addEventListener('dragstart',e=>e.preventDefault());
  }
  function arrows(node,onMove){
    node.addEventListener('keydown',e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();onMove(e.key==='ArrowRight'?1:-1)
    })
  }

  // The dates form a seekable timeline. Read the scroll position once per frame
  // via the journey controller, without a second animation loop.
  const cv=find('#panel-resume'),entries=cv?all('.art-cv-row',cv):[];
  let timeline=()=>{};
  if(cv&&entries.length){
    const history=el('div','cv-history'),line=el('nav','cv-rail');
    const year=el('div','cv-year'),track=el('div','cv-track'),ledger=el('div','cv-ledger');
    line.setAttribute('aria-label','按时间定位经历');
    line.append(year,track);history.append(line,ledger);
    ledger.append(...Array.from(cv.children).slice(1));cv.append(history);
    const stops=entries.map((row,i)=>{
      const date=find('.art-cv-period',row).textContent;
      const stop=button('cv-stop',date.split(' ')[0],date+' '+find('h3',row).textContent);
      stop.onclick=()=>{
        setYear(i);
        const mobile=innerWidth<=860;
        const margin=find('.profile-top').offsetHeight+(mobile?line.offsetHeight:0)+24;
        const y=row.getBoundingClientRect().top+root.scrollTop-margin;
        root.scrollTo({top:y,behavior:reduced.matches?'instant':'smooth'})
      };
      track.append(stop);return stop
    });
    let currentYear=-1;
    function setYear(i){
      if(currentYear===i)return;
      const direction=i>currentYear?1:-1;
      currentYear=i;
      const next=stops[i].textContent.slice(0,4);
      if(year.textContent!==next){
        year.textContent=next;
        animate(year,[{transform:'translateY('+direction*20+'%)',opacity:0},{transform:'none',opacity:1}]);
      }
      line.style.setProperty('--at',i);
      stops.forEach((stop,j)=>{
        stop.setAttribute('aria-current',String(i===j));entries[j].classList.toggle('cv-now',i===j)
      })
    }
    timeline=function(){
      const mobile=innerWidth<=860;
      const target=find('.profile-top').offsetHeight+(mobile?line.offsetHeight:0)+Math.min(130,innerHeight*.19);
      let active=0;
      for(let i=1;i<entries.length;i++)if(entries[i].getBoundingClientRect().top<=target)active=i;
      if(root.scrollTop>0&&root.scrollTop+root.clientHeight>=root.scrollHeight-3)active=entries.length-1;
      setYear(active)
    };
    setYear(0);
  }

  // One projection stage and a directly selectable index. Preserve the image
  // lightbox on the first project and the separate playlist for the eight MVs.
  const credits=find('#panel-credits .art-dark-window'),groups=all('.art-credit-group',credits);
  const reel=el('div','credit-reel'),screen=el('div','credit-screen'),menu=el('div','credit-list');
  const tray=el('div','credit-tray');
  const cards=all('.art-credit-card',credits),choices=[];
  const nav=transport('credit',cards.length,pickCredit);
  const anchors=new Map();
  let activeCredit=-1;
  function pickCredit(i){
    if(i===activeCredit)return;
    const d=i>activeCredit?1:-1;activeCredit=i;
    cards.forEach((card,n)=>{
      card.hidden=n!==i;
      choices[n].setAttribute('aria-pressed',String(n===i));
    });
    nav.set(i);
    animate(cards[i],[{opacity:.2,transform:'translateX('+d*22+'px)'},{opacity:1,transform:'none'}],370)
  }
  let cueTimer;
  for(const group of groups){
    anchors.set(group.id,choices.length);
    const grid=find('.art-credit-grid',group);
    for(const card of all('.art-credit-card',grid)){
      const i=choices.length;
      const pick=button('credit-pick');
      const poster=card.classList.contains('art-poster-card');
      pick.append(el('span','credit-order',pad(i+1)),el('span','credit-name',find('strong',card).textContent),
        el(poster?'span':'time','credit-kind',find('time',card)?.textContent||'⤢'));
      pick.setAttribute('aria-label',(poster?'放大':'播放')+find('strong',card).textContent);
      pick.onclick=()=>{clearTimeout(cueTimer);pickCredit(i);card.click()};
      // Crossing the index on the way to the screen should not cue each row.
      pick.onfocus=()=>{clearTimeout(cueTimer);pickCredit(i)};
      pick.onpointerenter=e=>{
        if(e.pointerType!=='mouse'||innerWidth<=860)return;
        clearTimeout(cueTimer);
        cueTimer=setTimeout(()=>pickCredit(i),85)
      };
      pick.onpointerleave=()=>clearTimeout(cueTimer);
      choices.push(pick);
      grid.append(pick);
      tray.append(card);
    }
    menu.append(group);
  }
  screen.append(tray,nav.nav);reel.append(screen,menu);credits.append(reel);pickCredit(0);
  swipe(tray,nav.nav);
  arrows(reel,d=>{const n=(activeCredit+d+cards.length)%cards.length;pickCredit(n);choices[n].focus({preventScroll:true})});
  function group(id){
    const i=anchors.get('credit-group-'+id);
    if(i==null)return;
    pickCredit(i);
    requestAnimationFrame(()=>{if(!credits.closest('[hidden]'))screen.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})})
  }

  // A silent slate doubles as a service selector and a subject for an email.
  const contact=find('.art-contact-stage'),direct=find('.art-contact-list',contact);
  const left=el('div','contact-info'),right=el('div','slate-studio');
  const slate=button('slate','','打板，切换合作方向');
  const stick=el('span','slate-stick'),slateBody=el('span','slate-body');
  const title=el('span','slate-title'),take=el('span','slate-number');
  const base=el('span','slate-base'),id=profile.identity;
  base.append(el('span','',id.name),el('span','',id.city));
  slateBody.append(el('span','slate-brand',id.brand),title,base,take);
  slate.append(stick,slateBody);
  const services=el('div','art-services'),mail=el('a','mail-project','邮件洽谈 ↗');
  const address=profile.contact.direct.find(item=>item.href?.startsWith('mailto:'))?.href;
  mail.hidden=!address;
  left.append(...Array.from(contact.children));
  right.append(slate,services,mail);
  contact.append(left,right);
  let service=-1;
  const options=profile.contact.services.map((s,i)=>{
    const pick=button('service-pick',s);
    pick.onclick=()=>choose(i);
    services.append(pick);return pick;
  });
  function choose(i){
    const changed=service!==i;service=i;
    options.forEach((p,n)=>p.setAttribute('aria-pressed',String(i===n)));
    title.textContent=profile.contact.services[i];
    take.textContent=pad(i+1);
    if(address)mail.href=address+'?subject='+encodeURIComponent(title.textContent+' · 合作咨询');
    animate(stick,[{transform:'rotate(-9deg)'},{transform:'rotate(-21deg)',offset:.27},
      {transform:'rotate(0)',offset:.52},{transform:'rotate(-12deg)',offset:.83},{transform:'rotate(-9deg)'}],520);
    if(changed)animate(title,[{transform:'translateY(10px)',opacity:0},{transform:'none',opacity:1}])
  }
  slate.onclick=()=>choose((service+1)%options.length);
  arrows(right,d=>choose((service+d+options.length)%options.length));choose(0);
  const timeouts=new WeakMap();
  function copied(row){
    clearTimeout(timeouts.get(row));
    const status=find('em',row);
    row.classList.add('did-copy');status.textContent='已复制 ✓';
    timeouts.set(row,setTimeout(()=>{row.classList.remove('did-copy');status.textContent='点击复制'},1700))
  }
  all('button',direct).forEach(row=>find('em',row).setAttribute('aria-live','polite'));
  function enter(tab){
    clearTimeout(cueTimer);
    if(tab==='contact')choose(service);
  }
  return {group,timeline,enter,copied};
};

;
/* === dossier.js === */
'use strict';
// The first portrait grows into a projection. Its size depends on the scroll
// position, so the same edit can be explored in both directions.
window.DirectorScene=function(root,profile,showWorks){
  const hero=root.querySelector('.art-hero'),badge=hero.querySelector('.art-role-badge');
  const head=hero.querySelector('.art-hero-left'),windowEl=hero.querySelector('.art-squircle');
  const body=hero.querySelector('.art-hero-right'),lead=body.querySelector('.art-lead');
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  const track=document.createElement('div');track.className='dossier-track';hero.before(track);track.append(hero);
  const sign=document.createElement('span');sign.className='autograph';
  sign.innerHTML='<svg viewBox="0 0 310 97" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">'+
    '<path pathLength="1" d="M9 66Q22 34 43 11Q49 17 50 68M14 50L61 39M87 43C85 12 54 52 64 61Q71 70 101 46M94 35L133 30M118 14Q97 60 106 65Q110 70 128 53M142 33Q126 61 133 64Q138 68 153 54M148 14L145 19M174 34C160 34 148 72 165 64Q184 50 176 35Q180 50 196 39L186 63Q221 24 214 44C201 74 222 63 235 49M263 10L245 48M238 64L240 62M31 85Q130 68 284 80L196 87"/>'+
    '</svg>';
  const greeting=document.createElement('span');greeting.className='greeting';greeting.textContent="Hi, I’m";
  head.prepend(greeting,sign);
  const caption=document.createElement('div');caption.className='dossier-caption';
  caption.append(badge,lead);
  hero.append(caption);
  const story=document.createElement('div');story.className='dossier-story';
  story.append(body);track.after(story);
  const show=document.createElement('button');show.type='button';show.className='to-reel';show.textContent='个人作品 ↗';show.onclick=showWorks;
  body.append(show);
  const label=document.createElement('span');label.className='dossier-brand';label.textContent=profile.identity.brand;
  windowEl.append(label);
  windowEl.tabIndex=0;windowEl.setAttribute('role','button');windowEl.setAttribute('aria-label','放大或收起放映画面');
  const smooth=x=>x*x*(3-2*x),clamp=x=>Math.max(0,Math.min(1,x));
  let pct=0,edge=-1;
  windowEl.onclick=()=>root.scrollTo({top:pct<.42?track.offsetTop+track.offsetHeight*.4:track.offsetTop+track.offsetHeight-hero.offsetHeight,behavior:mq.matches?'auto':'smooth'});
  windowEl.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();windowEl.click()}};
  hero.addEventListener('pointermove',e=>{
    if(mq.matches||e.pointerType==='touch')return;
    hero.style.setProperty('--lean',(e.clientX/innerWidth-.5)*9+'deg')
  });
  const observer=new IntersectionObserver(changes=>{
    for(const c of changes)if(c.isIntersecting){c.target.classList.add('in-view');observer.unobserve(c.target)}
  },{root,rootMargin:'0px 0px 8% 0px',threshold:.025});
  for(const n of root.querySelectorAll('.art-stat,.art-wf-row,.art-cv-row,.art-hl')){
    n.classList.add('roll-on');observer.observe(n)
  }
  return function update(){
    if(root.hidden||hero.closest('[hidden]'))return;
    const H=hero.offsetHeight,W=hero.clientWidth;
    if(!H||!W)return;
    // Both offsets can refer to different containing blocks. Use viewport
    // coordinates for the pinned span instead of a fixed scroll step.
    pct=clamp((parseFloat(getComputedStyle(hero).top)-track.getBoundingClientRect().top)/Math.max(1,track.offsetHeight-H));
    const k=mq.matches?0:smooth(clamp(pct/.61))*(1-smooth(clamp((pct-.68)/.32))*.75);
    const side=Math.min(W*.36,H*.236,232);
    const w=side+(W*.992-side)*k,h=side*1.07+(H*.975-side*1.07)*k;
    windowEl.style.width=w+'px';windowEl.style.height=h+'px';
    windowEl.style.borderRadius=Math.round(4+(1-k)*side*.41)+'px';
    windowEl.style.top=(54-k*4)+'%';
    label.style.opacity=clamp((k-.51)*2.5);
    const fade=clamp(1-k*2.8);
    head.style.opacity=caption.style.opacity=fade;
    head.style.transform='translateY('+(-k*65)+'px)';
    caption.style.transform='translateY('+k*72+'px)';
    if(edge!==root.clientWidth){edge=root.clientWidth;hero.style.setProperty('--docw',edge+'px')}
  };
};

;
/* === journey.js === */
'use strict';
// One gesture moves inside a long chapter first. Only a fresh gesture at its
// boundary may change chapters. Trackpad momentum cannot skip that boundary.
window.ScreenJourney=function(api){
  const rail=document.querySelector('#journey'),motion=matchMedia('(prefers-reduced-motion:reduce)');
  const entries=[
    ['cover','首页'],['cube','立方'],['wall','影墙'],['index','列表'],['depth','景深'],
    ['about','简介'],['workflow','工作流'],['resume','履历'],['credits','参与项目'],['contact','联系']
  ].filter(([k])=>k!=='resume'||Boolean(document.querySelector('#panel-resume')));
  let last=0,delta=0,sign=0,lock=0,touch=null,dragged=false,timer=0,frame=0;
  const layouts=['depth','wall','index'];
  // Three views of one programme occupy the same stop on the rail.
  function pages(){
    const selected=api.layout();
    return entries.filter(([k])=>!layouts.includes(k)||k===selected)
  }
  function nodes(){return [...rail.querySelectorAll('button')]}
  function progress(){
    frame=0;
    const s=api.state(),set=pages(),i=set.findIndex(([k])=>k===s.key);
    rail.hidden=s.hide||s.key==='cover'&&!s.controls;
    rail.classList.toggle('on-white',i>=set.findIndex(([k])=>k==='about'));
    nodes().forEach(n=>{
      n.hidden=!set.some(([key])=>key===n.dataset.page);
      n.setAttribute('aria-current',String(n.dataset.page===s.key));
    });
    const t=s.scroller,extent=t?t.scrollHeight-t.clientHeight:0;
    const ratio=extent>2?t.scrollTop/extent:s.progress||0;
    rail.style.setProperty('--fraction',Math.max(0,Math.min(1,(i+ratio*.88)/(set.length-.12))));
    api.styleProfile?.();
  }
  const sync=()=>{if(!frame)frame=requestAnimationFrame(progress)};
  function jump(k,reverse){
    if(!k)return;
    api.go(k,reverse);sync();
    lock=performance.now()+(motion.matches?145:505);
  }
  for(const [key,title] of entries){
    const b=document.createElement('button');b.type='button';
    b.dataset.page=key;b.setAttribute('aria-label',title);b.innerHTML='<span>'+title+'</span>';
    b.onclick=()=>jump(key,false);rail.append(b)
  }
  let destination=0,destNode=null;
  function navigate(dir,amount,source,burst=false){
    const s=api.state(),t=s.scroller,now=performance.now();
    if(api.overlay(dir,amount,source))return;
    if(burst&&now<lock)return;
    if(t){
      const limit=Math.max(0,t.scrollHeight-t.clientHeight);
      const here=t.scrollTop;
      const edge=dir>0?here>=limit-2:here<=2;
      if(limit>2&&!edge){
        if(source==='touch')return;
        if(destNode!==t||!burst||Math.abs(here-destination)>t.clientHeight)destination=here;
        destNode=t;
        const step=source==='key'?t.clientHeight*.77:Math.min(t.clientHeight*.9,amount*1.43);
        destination=Math.max(0,Math.min(limit,destination+dir*step));
        t.scrollTo({top:destination,behavior:motion.matches?'instant':'smooth'});
        return
      }
      if(burst&&source==='wheel'&&limit>2)return;
    }
    if(now<lock)return;
    if(api.step(s.key,dir,source)){lock=now+(motion.matches?115:345);sync();return}
    const set=pages(),ix=set.findIndex(([key])=>s.key===key);
    const target=set[ix+dir];
    if(target)jump(target[0],dir<0);
  }
  function isEditing(t){return t.closest('input:not([type=range]),textarea,select,[contenteditable=true]')}
  function wheel(e){
    if(e.ctrlKey||e.metaKey||isEditing(e.target)||e.defaultPrevented)return;
    const dx=e.deltaX,dy=e.deltaY;
    if(e.target.closest('.cat-tabs,.profile-tabs')&&Math.abs(dx)>Math.abs(dy))return;
    const raw=Math.abs(dx)>Math.abs(dy)?dx:dy;
    if(!raw)return;
    e.preventDefault();
    const n=performance.now(),dir=Math.sign(raw),amt=Math.abs(raw)*(e.deltaMode===1?22:e.deltaMode===2?innerHeight*.8:1);
    const burst=sign===dir&&n-last<136;
    if(!burst)delta=0;
    last=n;sign=dir;delta+=amt;
    const scroller=api.state().scroller;
    if(scroller&&scroller.scrollHeight>scroller.clientHeight+2){
      const edge=dir>0?scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-2:scroller.scrollTop<=2;
      if(!edge){navigate(dir,amt,'wheel',burst);delta=0;return}
    }
    if(delta<31||burst&&amt<5)return;
    // Fresh wheel detents and intentional sustained scrolling both advance.
    if(burst&&amt<28&&n<lock+220)return;
    navigate(dir,Math.min(delta,175),'wheel',burst&&amt<35);delta=0;
  }
  window.addEventListener('wheel',wheel,{capture:true,passive:false});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||isEditing(e.target)||e.target.closest('input,video'))return;
    const dir=({ArrowUp:-1,PageUp:-1,ArrowDown:1,PageDown:1})[e.key];
    if(dir){e.preventDefault();navigate(dir,innerHeight*.75,'key')}
    if(e.key==='Home'&&!api.state().hide){e.preventDefault();jump('cover',false)}
    if(e.key==='End'&&!api.state().hide){e.preventDefault();jump('contact',false)}
  });
  window.addEventListener('touchstart',e=>{
    touch=null;dragged=false;
    if(e.touches.length!==1||e.target.closest('video,input,dialog,.rename-input'))return;
    const p=e.touches[0],s=api.state(),t=s.scroller;
    touch={x:p.clientX,y:p.clientY,top:!t||t.scrollTop<=3,bottom:!t||t.scrollTop+t.clientHeight>=t.scrollHeight-3,
      key:s.key,at:s.key==='depth'?s.progress:0}
  },{passive:true,capture:true});
  window.addEventListener('touchend',e=>{
    if(!touch)return;
    const p=e.changedTouches[0],d=touch.y-p.clientY,dx=p.clientX-touch.x,s=api.state(),start=touch;touch=null;
    if(Math.abs(d)<48||Math.abs(d)<Math.abs(dx)*1.28||s.key!==start.key)return;
    if(d<0?!start.top:!start.bottom)return;
    if(s.key==='depth'&&e.target.closest('#gallery-gl')&&(d>0?start.at<1:start.at>0)&&api.multiDepth())return;
    dragged=true;clearTimeout(timer);timer=setTimeout(()=>dragged=false,330);
    navigate(Math.sign(d),Math.abs(d),'touch');
  },{passive:true,capture:true});
  window.addEventListener('click',e=>{if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation();dragged=false}},true);
  document.addEventListener('scroll',sync,{capture:true,passive:true});window.addEventListener('resize',sync);
  sync();return {sync,jump};
};

;
/* === fall.js === */
'use strict';
// =============================================================================
// ScreenFall — Subtle translucent glass-dust click feedback (self-starting)
// Zero dependencies, zero pixelation/squares/flicker, zero idle CPU usage.
// API: window.ScreenFall = { spawn(x, y, count), clear(), destroy() }
// =============================================================================
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.ScreenFall) return;

  const POOL_SIZE = 56;
  const SPRITE_SIZE = 32;
  const HALF_SPRITE = SPRITE_SIZE * 0.5;
  const FADE_IN_SEC = 0.07;

  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const randInt = (lo, hi) => Math.floor(lo + Math.random() * (hi - lo + 1));
  const smoothstep = (t) => t * t * (3 - 2 * t);

  const reducedMq = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  let canvas = null;
  let ctx = null;
  let sprites = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let resizeRaf = 0;
  let lastTs = 0;
  let activeCount = 0;
  let destroyed = false;

  // Pre-allocated particle pool (zero per-frame allocations)
  const pool = new Array(POOL_SIZE);
  for (let i = 0; i < POOL_SIZE; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      g: 140,
      radius: 2,
      sprite: 0,
      age: 0,
      life: 1.2,
      peakAlpha: 0.25,
      swayAmp: 0,
      swayFreq: 1,
      phase: 0,
      rot: 0,
      vrot: 0
    };
  }
  let writeCursor = 0;

  function makeSprite(center, mid, edge, scaleY) {
    try {
      const c = document.createElement('canvas');
      c.width = SPRITE_SIZE;
      c.height = SPRITE_SIZE;
      const g = c.getContext('2d');
      if (!g) return null;
      g.imageSmoothingEnabled = true;
      g.save();
      g.translate(HALF_SPRITE, HALF_SPRITE);
      if (scaleY !== 1) g.scale(1, scaleY);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, HALF_SPRITE - 1);
      grad.addColorStop(0, center);
      grad.addColorStop(0.36, mid);
      grad.addColorStop(0.68, edge);
      grad.addColorStop(1, 'rgba(160,175,190,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, HALF_SPRITE - 1, 0, Math.PI * 2);
      g.fill();
      g.restore();
      return c;
    } catch {
      return null;
    }
  }

  function buildSprites() {
    // 0: cool translucent glass mote (visible softly on dark #0b0b0b & light #ffffff)
    const s0 = makeSprite(
      'rgba(255,253,248,0.85)',
      'rgba(195,212,226,0.36)',
      'rgba(150,166,182,0.14)',
      1
    );
    // 1: warm-ivory glass mote
    const s1 = makeSprite(
      'rgba(255,248,234,0.82)',
      'rgba(226,216,198,0.34)',
      'rgba(176,168,152,0.14)',
      1
    );
    // 2: softly stretched crystalline dust fleck (zero hard corners)
    const s2 = makeSprite(
      'rgba(252,253,255,0.84)',
      'rgba(202,216,230,0.35)',
      'rgba(154,170,184,0.13)',
      0.46
    );
    sprites = [s0, s1, s2];
  }

  function applySize() {
    resizeRaf = 0;
    if (!canvas || !ctx || destroyed) return;
    width = window.innerWidth || document.documentElement.clientWidth || 0;
    height = window.innerHeight || document.documentElement.clientHeight || 0;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.round(width * dpr));
    const ph = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  function scheduleResize() {
    if (resizeRaf || destroyed) return;
    resizeRaf = window.requestAnimationFrame(applySize);
  }

  function acquireSlot() {
    for (let i = 0; i < POOL_SIZE; i++) {
      const idx = (writeCursor + i) % POOL_SIZE;
      if (!pool[idx].active) {
        writeCursor = (idx + 1) % POOL_SIZE;
        return pool[idx];
      }
    }
    // Pool full: recycle oldest cursor slot without allocating
    const slot = pool[writeCursor];
    writeCursor = (writeCursor + 1) % POOL_SIZE;
    return slot;
  }

  function computeAlpha(p) {
    if (p.age <= 0 || p.age >= p.life) return 0;
    if (p.age < FADE_IN_SEC) {
      return p.peakAlpha * smoothstep(p.age / FADE_IN_SEC);
    }
    const u = (p.age - FADE_IN_SEC) / Math.max(0.001, p.life - FADE_IN_SEC);
    return p.peakAlpha * Math.pow(1 - u, 1.85);
  }

  function drawParticle(p, alpha) {
    if (!ctx || alpha <= 0.002) return;
    const sp = sprites[p.sprite];
    const size = p.radius * 3.4;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    if (p.sprite === 2 && p.rot !== 0) ctx.rotate(p.rot);
    if (sp) {
      ctx.drawImage(sp, -size * 0.5, -size * 0.5, size, size);
    } else {
      // Minimal fallback if offscreen sprite creation is unavailable
      const r = p.radius * 1.4;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, p.sprite === 1 ? 'rgba(255,248,234,0.82)' : 'rgba(255,253,248,0.85)');
      grad.addColorStop(0.55, p.sprite === 1 ? 'rgba(210,198,180,0.28)' : 'rgba(182,198,214,0.28)');
      grad.addColorStop(1, 'rgba(160,175,190,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function step(ts) {
    rafId = 0;
    if (destroyed || !ctx || document.hidden || reducedMq.matches) {
      clear();
      return;
    }
    const now = typeof ts === 'number' ? ts : performance.now();
    const dt = lastTs ? Math.min(Math.max((now - lastTs) / 1000, 0.001), 0.05) : 1 / 60;
    lastTs = now;

    ctx.clearRect(0, 0, width, height);

    const dampX = Math.exp(-2.6 * dt);
    const dampY = Math.exp(-1.55 * dt);
    let alive = 0;

    for (let i = 0; i < POOL_SIZE; i++) {
      const p = pool[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }

      // Gravity + exponential damping + gentle continuous air drift
      p.vx *= dampX;
      p.vy = (p.vy + p.g * dt) * dampY;
      p.x += p.vx * dt + Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.vrot *= dampX;

      if (p.y - p.radius * 3 > height + 12) {
        p.active = false;
        continue;
      }

      const alpha = computeAlpha(p);
      drawParticle(p, alpha);
      alive++;
    }

    activeCount = alive;
    if (alive > 0) {
      rafId = window.requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, width, height);
      lastTs = 0;
    }
  }

  function startLoop() {
    if (rafId || destroyed || document.hidden || reducedMq.matches) return;
    lastTs = 0;
    rafId = window.requestAnimationFrame(step);
  }

  function spawn(x, y, count) {
    if (destroyed || !canvas || !ctx || document.hidden || reducedMq.matches) return;
    if (typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) return;
    const n = typeof count === 'number' && count > 0
      ? Math.min(Math.round(count), 16)
      : randInt(5, 8);

    for (let i = 0; i < n; i++) {
      const p = acquireSlot();
      const wasActive = p.active;
      p.active = true;
      p.x = x + rand(-5, 5);
      p.y = y + rand(-5, 5);
      p.vx = rand(-24, 24);
      p.vy = rand(-16, 10);
      p.g = rand(115, 165);
      p.radius = rand(1.2, 2.9);
      p.sprite = i % 3;
      p.age = 0;
      p.life = rand(0.95, 1.65);
      p.peakAlpha = rand(0.18, 0.36);
      p.swayAmp = rand(5, 13);
      p.swayFreq = rand(1.6, 2.9);
      p.phase = rand(0, Math.PI * 2);
      p.rot = rand(0, Math.PI * 2);
      p.vrot = rand(-1.8, 1.8);
      if (!wasActive) activeCount++;
    }
    startLoop();
  }

  function clear() {
    for (let i = 0; i < POOL_SIZE; i++) pool[i].active = false;
    activeCount = 0;
    lastTs = 0;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (ctx && width && height) {
      ctx.clearRect(0, 0, width, height);
    }
  }

  function onPointerDown(e) {
    if (destroyed || document.hidden || reducedMq.matches) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    spawn(e.clientX, e.clientY);
  }

  function onVisibilityChange() {
    if (document.hidden) clear();
  }

  function onReducedChange() {
    if (reducedMq.matches) clear();
  }

  function init() {
    if (destroyed || canvas || !document.body) return;
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('data-screen-fall', '');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      canvas = null;
      return;
    }
    buildSprites();
    applySize();
    document.body.appendChild(canvas);

    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('orientationchange', scheduleResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (reducedMq.addEventListener) reducedMq.addEventListener('change', onReducedChange);
    else if (reducedMq.addListener) reducedMq.addListener(onReducedChange);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clear();
    if (resizeRaf) {
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = 0;
    }
    window.removeEventListener('pointerdown', onPointerDown, { capture: true });
    window.removeEventListener('resize', scheduleResize);
    window.removeEventListener('orientationchange', scheduleResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (reducedMq.removeEventListener) reducedMq.removeEventListener('change', onReducedChange);
    else if (reducedMq.removeListener) reducedMq.removeListener(onReducedChange);
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
    ctx = null;
    sprites = [];
  }

  window.ScreenFall = { spawn, clear, destroy };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

;
/* === stream-manifests.js === */
'use strict';
window.ScreenManifests = {"r01":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.1]],"r02":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.233]],"r03":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.833]],"r04":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]],"r05":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.3]],"r06":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.033]],"r07":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.3]],"r08":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.375]],"r09":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.208]],"r10":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.5]],"r11":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.417]],"r12":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.5]],"r13":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.375]],"r15":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.8]],"r16":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.28]],"k01":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.1]],"k02":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.867]],"k03":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.767]],"k04":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.433]],"k05":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.167]],"k06":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.333]],"k07":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0.8]],"k08":[2,[2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1.717]]};

;
/* === web-runtime.js === */
'use strict';
// =============================================================================
// Web Runtime (deploy-web only):
// 1. 0ms inline manifest synthesis via window.ScreenManifests (no m.dat wait)
// 2. Obfuscated binary chunk loader (s2/<alias>/cNNN.dat) with LRU cache,
//    in-flight request deduplication, silent hover prefetch & prioritized
//    c000 -> c001+c002 fetch on play -> ZERO .m3u8 / .ts / .mp4 URLs exposed
// 3. Canvas Mirror Renderer + instant poster backdrop + minimal buffer ring
//    + transparent .vid-shield -> defeats mobile <video> hijacking & black screen
// 4. Global anti-save-as guards for images & videos (desktop + mobile/WeChat)
// =============================================================================
(function () {
  const STREAM_DIR = 's2';
  const SCRAMBLE_BYTES = 2048;
  const MAX_CACHE_CHUNKS = 24;
  const instances = new WeakMap();
  const mirrors = new WeakMap();
  const lookaheadCtrls = new WeakMap(); // video -> Set<AbortController>
  const chunkCache = new Map(); // absUrl -> raw ArrayBuffer (un-decoded)
  const inflight = new Map();   // absUrl -> Promise<ArrayBuffer>
  let activePrefetchCtrls = [];

  function seedFor(clipId, fileName) {
    const key = 'XFRD-2026::' + clipId + '::' + fileName;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h || 0x9e3779b9;
  }

  function xorSlice(u8, len, seed) {
    const n = Math.min(u8.length, len);
    let x = seed >>> 0;
    for (let i = 0; i < n; i++) {
      x ^= (x << 13) >>> 0;
      x ^= (x >>> 17) >>> 0;
      x ^= (x << 5) >>> 0;
      u8[i] ^= (x & 0xff);
    }
  }

  function resolveAbs(url) {
    try { return new URL(url, location.href).href; } catch { return url; }
  }

  function chunkUrl(alias, idx) {
    return resolveAbs(STREAM_DIR + '/' + alias + '/c' + String(idx).padStart(3, '0') + '.dat');
  }

  function toStreamUrl(rawUrl) {
    if (!rawUrl) return '';
    if (/(?:^|\/)s2\/[rk]\d+\/m\.dat(\?|$)/i.test(rawUrl)) return resolveAbs(rawUrl);
    const fm = /^film-media\/(\d+)\.mp4$/i.exec(rawUrl);
    if (fm) return resolveAbs(STREAM_DIR + '/r' + fm[1] + '/m.dat');
    const sc = /^company-media\/sc-(\d+)\.mp4$/i.exec(rawUrl);
    if (sc) return resolveAbs(STREAM_DIR + '/k' + sc[1] + '/m.dat');
    return rawUrl;
  }

  function parseDatParts(url) {
    const m = /(?:^|\/)s2\/([rk]\d+)\/([mc]\d*\.dat)(?:\?|$)/i.exec(String(url || ''));
    return m ? { alias: m[1], file: m[2] } : null;
  }

  function buildManifestText(alias) {
    const all = window.ScreenManifests;
    const entry = all && all[alias];
    if (!entry || !Array.isArray(entry) || !Array.isArray(entry[1]) || !entry[1].length) return null;
    const targetDur = entry[0] || 2;
    const durs = entry[1];
    const lines = [
      '#EXTM3U',
      '#EXT-X-VERSION:6',
      '#EXT-X-TARGETDURATION:' + targetDur,
      '#EXT-X-MEDIA-SEQUENCE:0',
      '#EXT-X-PLAYLIST-TYPE:VOD',
      '#EXT-X-INDEPENDENT-SEGMENTS'
    ];
    for (let i = 0; i < durs.length; i++) {
      lines.push('#EXTINF:' + Number(durs[i]).toFixed(3) + ',', 'c' + String(i).padStart(3, '0') + '.dat');
    }
    lines.push('#EXT-X-ENDLIST', '');
    return lines.join('\n');
  }

  function cacheGet(key) {
    if (!chunkCache.has(key)) return null;
    const val = chunkCache.get(key);
    chunkCache.delete(key);
    chunkCache.set(key, val);
    return val;
  }

  function cacheSet(key, buf) {
    if (!buf || !buf.byteLength) return;
    if (chunkCache.has(key)) chunkCache.delete(key);
    chunkCache.set(key, buf);
    while (chunkCache.size > MAX_CACHE_CHUNKS) {
      const oldest = chunkCache.keys().next().value;
      chunkCache.delete(oldest);
    }
  }

  function fetchChunkRaw(absUrl, opts) {
    const isRange = Boolean(opts && opts.headers && opts.headers.Range);
    if (!isRange) {
      const hit = cacheGet(absUrl);
      if (hit) return Promise.resolve({ url: absUrl, buf: hit, status: 200, res: null, fromCache: true });
      const pending = inflight.get(absUrl);
      if (pending) return pending;
    }

    const p = fetch(absUrl, opts).then((res) => {
      if (!res.ok) {
        const err = new Error('HTTP ' + res.status);
        err.status = res.status;
        throw err;
      }
      return res.arrayBuffer().then((buf) => {
        const finalUrl = res.url ? resolveAbs(res.url) : absUrl;
        if (!isRange) {
          cacheSet(absUrl, buf);
          if (finalUrl !== absUrl) cacheSet(finalUrl, buf);
        }
        return { url: finalUrl, buf, status: res.status || 200, res, fromCache: false };
      });
    }).finally(() => {
      if (!isRange) inflight.delete(absUrl);
    });

    if (!isRange) inflight.set(absUrl, p);
    return p;
  }

  function cancelIdlePrefetches(keepAlias) {
    for (const item of activePrefetchCtrls) {
      if (keepAlias && item && item.alias === keepAlias) continue;
      try { if (item && item.ctrl) item.ctrl.abort(); } catch {}
    }
    activePrefetchCtrls = [];
  }

  function cancelLookahead(video) {
    if (!video) return;
    const set = lookaheadCtrls.get(video);
    if (!set) return;
    for (const ctrl of set) {
      try { ctrl.abort(); } catch {}
    }
    set.clear();
  }

  function bufferAhead(video) {
    if (!video || !video.buffered) return 0;
    const ct = video.currentTime || 0;
    for (let i = 0; i < video.buffered.length; i++) {
      const s = video.buffered.start(i);
      const e = video.buffered.end(i);
      if (ct >= s - 0.15 && ct <= e + 0.15) return Math.max(0, e - ct);
    }
    return video.buffered.length ? Math.max(0, video.buffered.end(video.buffered.length - 1) - ct) : 0;
  }

  function pumpLookahead(alias, fromIdx, video) {
    if (!video || !instances.has(video)) return;
    const ahead = bufferAhead(video);
    const want = ahead >= 4.5 ? 2 : ahead >= 2.2 ? 1 : 0;
    if (want <= 0) return;

    const all = window.ScreenManifests;
    const entry = all && all[alias];
    const maxSegs = entry && Array.isArray(entry[1]) ? entry[1].length : (fromIdx + want);
    let set = lookaheadCtrls.get(video);
    if (!set) {
      set = new Set();
      lookaheadCtrls.set(video, set);
    }
    if (set.size >= want) return;
    const end = Math.min(fromIdx + want, maxSegs);
    for (let i = fromIdx; i < end && set.size < want; i++) {
      const u = chunkUrl(alias, i);
      if (chunkCache.has(u) || inflight.has(u)) continue;
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const opts = { method: 'GET', credentials: 'same-origin', priority: 'low' };
      if (ctrl) {
        opts.signal = ctrl.signal;
        set.add(ctrl);
      }
      fetchChunkRaw(u, opts)
        .catch(() => {})
        .finally(() => { if (ctrl) set.delete(ctrl); });
    }
  }

  function kickInitialFetch(alias, video, hls) {
    const c0Url = chunkUrl(alias, 0);
    const c1Url = chunkUrl(alias, 1);
    const all = window.ScreenManifests;
    const entry = all && all[alias];
    const maxSegs = entry && Array.isArray(entry[1]) ? entry[1].length : 2;
    const warmC1 = () => {
      if (instances.get(video) !== hls || maxSegs <= 1) return;
      if (chunkCache.has(c1Url) || inflight.has(c1Url)) return;
      fetchChunkRaw(c1Url, { method: 'GET', credentials: 'same-origin', priority: 'high' }).catch(() => {});
    };
    if (chunkCache.has(c0Url)) {
      warmC1();
      return;
    }
    fetchChunkRaw(c0Url, { method: 'GET', credentials: 'same-origin', priority: 'high' })
      .then(warmC1, () => {});
  }

  function prefetch(rawUrl, count) {
    const streamUrl = toStreamUrl(rawUrl);
    const parts = parseDatParts(streamUrl);
    if (!parts) return;
    cancelIdlePrefetches();
    const all = window.ScreenManifests;
    const entry = all && all[parts.alias];
    const maxSegs = entry && Array.isArray(entry[1]) ? entry[1].length : 1;
    const total = Math.min(count || 1, maxSegs);
    for (let i = 0; i < total; i++) {
      const url = chunkUrl(parts.alias, i);
      if (chunkCache.has(url) || inflight.has(url)) continue;
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const opts = { method: 'GET', credentials: 'same-origin' };
      if (ctrl) {
        opts.signal = ctrl.signal;
        activePrefetchCtrls.push({ alias: parts.alias, ctrl });
      }
      fetchChunkRaw(url, opts).catch(() => {});
    }
  }

  // Custom Fetch-based hls.js loader:
  // - 0ms inline manifest synthesis for m.dat (falls back to network if missing)
  // - Reuses cached/in-flight raw ArrayBuffer (.slice(0) before XOR decode!)
  // - Mutates this.stats in-place so frag.stats references stay bound
  class SecureStreamLoader {
    constructor() {
      this.ctrl = null;
      this.res = null;
      this.timer = 0;
      this.context = null;
      this.callbacks = null;
      this.stats = {
        aborted: false,
        loaded: 0,
        retry: 0,
        total: 0,
        chunkCount: 0,
        bwEstimate: 0,
        loading: { start: 0, first: 0, end: 0 },
        parsing: { start: 0, end: 0 },
        buffering: { start: 0, first: 0, end: 0 }
      };
    }
    _clearTimer() {
      if (this.timer) { clearTimeout(this.timer); this.timer = 0; }
    }
    destroy() {
      this.abort();
      this._clearTimer();
      this.callbacks = null;
      this.context = null;
      this.res = null;
    }
    abort() {
      this._clearTimer();
      if (this.ctrl && !this.stats.loading.end) {
        this.stats.aborted = true;
        try { this.ctrl.abort(); } catch {}
      } else if (!this.stats.loading.end) {
        this.stats.aborted = true;
      }
    }
    getCacheAge() {
      if (!this.res || !this.res.headers) return null;
      const age = this.res.headers.get('age');
      return age ? parseFloat(age) : null;
    }
    getResponseHeader(name) {
      return this.res && this.res.headers ? this.res.headers.get(name) : null;
    }
    load(context, config, callbacks) {
      this.context = context;
      this.callbacks = callbacks;
      const st = this.stats;
      st.aborted = false;
      st.loaded = 0;
      st.total = 0;
      st.chunkCount = 0;
      st.loading.start = performance.now();
      st.loading.first = 0;
      st.loading.end = 0;

      const absUrl = resolveAbs(context.url);
      const urlParts = parseDatParts(absUrl) || parseDatParts(context.url);

      // 0ms inline manifest synthesis — eliminates m.dat round-trip completely
      if (context.responseType !== 'arraybuffer' && urlParts && urlParts.file === 'm.dat') {
        const inlineText = buildManifestText(urlParts.alias);
        if (inlineText) {
          Promise.resolve().then(() => {
            if (st.aborted) return;
            const now = Math.max(performance.now(), st.loading.start);
            st.loading.first = now;
            st.loading.end = now;
            st.loaded = inlineText.length;
            st.total = inlineText.length;
            st.chunkCount = 1;
            if (this.callbacks && this.callbacks.onSuccess) {
              this.callbacks.onSuccess({ url: absUrl, data: inlineText, code: 200 }, st, context, null);
            }
          });
          return;
        }
      }

      const isRange = Boolean(context.rangeEnd);
      const useShared = context.responseType === 'arraybuffer' && !isRange && urlParts && urlParts.file !== 'm.dat';
      this.ctrl = (!useShared && typeof AbortController === 'function') ? new AbortController() : null;
      const timeoutMs = (config && config.timeout) || 20000;
      this._clearTimer();
      this.timer = setTimeout(() => {
        if (!st.loading.end && !st.aborted) {
          this.abort();
          if (this.callbacks && this.callbacks.onTimeout) {
            this.callbacks.onTimeout(st, context, this.res);
          }
        }
      }, timeoutMs);

      const opts = { method: 'GET', credentials: 'same-origin' };
      if (this.ctrl) opts.signal = this.ctrl.signal;
      if (isRange) {
        opts.headers = { Range: 'bytes=' + context.rangeStart + '-' + (context.rangeEnd - 1) };
      }

      const req = useShared
        ? fetchChunkRaw(absUrl, { method: 'GET', credentials: 'same-origin', priority: 'high' })
        : fetch(absUrl, opts).then((res) => {
            if (!res.ok) {
              const err = new Error('HTTP ' + res.status);
              err.status = res.status;
              throw err;
            }
            return res.arrayBuffer().then((buf) => ({
              url: res.url ? resolveAbs(res.url) : absUrl,
              buf,
              status: res.status || 200,
              res,
              fromCache: false
            }));
          });

      req.then(({ url: finalUrl, buf, status, res }) => {
        this._clearTimer();
        if (st.aborted) return;
        this.res = res || null;
        const now = Math.max(performance.now(), st.loading.start);
        st.loading.first = now;
        st.loading.end = now;
        st.loaded = buf.byteLength;
        st.total = buf.byteLength;
        st.chunkCount = 1;

        const parts = parseDatParts(finalUrl) || urlParts;
        // Always copy cached ArrayBuffer before XOR decode so cache stays intact
        const workBuf = useShared ? buf.slice(0) : buf;
        const u8 = new Uint8Array(workBuf);
        let data = workBuf;

        if (context.responseType === 'arraybuffer') {
          if (parts && parts.file !== 'm.dat') {
            xorSlice(u8, SCRAMBLE_BYTES, seedFor(parts.alias, parts.file));
          }
          data = workBuf;
        } else {
          if (parts && parts.file === 'm.dat') {
            xorSlice(u8, u8.length, seedFor(parts.alias, parts.file));
          }
          if (typeof TextDecoder === 'function') {
            data = new TextDecoder('utf-8').decode(u8);
          } else {
            let s = '';
            for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
            data = s;
          }
        }

        if (this.callbacks && this.callbacks.onSuccess) {
          this.callbacks.onSuccess({ url: finalUrl, data, code: status || 200 }, st, context, res);
        }
        if (useShared && this._boundVideo && parts) {
          const cm = /^c(\d+)\.dat$/i.exec(parts.file);
          if (cm) {
            const idx = Number(cm[1]);
            const vRef = this._boundVideo;
            if (idx >= 1) {
              const curHls = instances.get(vRef);
              pumpLookahead(parts.alias, idx + 1, vRef);
              setTimeout(() => {
                if (curHls && instances.get(vRef) === curHls) pumpLookahead(parts.alias, idx + 1, vRef);
              }, 80);
            }
          }
        }
      }).catch((err) => {
        this._clearTimer();
        if (st.aborted || (err && err.name === 'AbortError')) {
          if (this.callbacks && this.callbacks.onAbort) {
            this.callbacks.onAbort(st, context, this.res);
          }
          return;
        }
        if (this.callbacks && this.callbacks.onError) {
          this.callbacks.onError(
            { code: (err && err.status) || 0, text: (err && err.message) || 'fetch error' },
            context,
            this.res,
            st
          );
        }
      });
    }
  }

  function createLoaderFor(video) {
    return class BoundSecureStreamLoader extends SecureStreamLoader {
      constructor(config) {
        super(config);
        this._boundVideo = video;
      }
    };
  }

  function syncMuteUi(video) {
    if (!video) return;
    const btn = video.id === 'cin-video' ? document.getElementById('cin-mute') : document.getElementById('tr-mute');
    if (btn) btn.textContent = video.muted ? '×' : '♪';
  }

  function hardenVideo(v) {
    if (!v) return;
    v.controls = false;
    v.removeAttribute('controls');
    v.setAttribute('controlslist', 'nodownload noremoteplayback');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('disableremoteplayback', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('x5-playsinline', '');
    v.setAttribute('x5-video-player-type', 'h5-page');
    v.setAttribute('x5-video-orientation', 'portrait');
    v.setAttribute('x5-video-player-fullscreen', 'false');
    v.setAttribute('aria-hidden', 'true');
    try { v.disablePictureInPicture = true; } catch {}
    try { v.disableRemotePlayback = true; } catch {}
  }

  function hardenImage(img) {
    if (!img) return;
    img.draggable = false;
    img.setAttribute('draggable', 'false');
  }

  // Canvas Mirror Renderer: hides real <video> at 16x16px behind <canvas> + poster backdrop + loader + shield
  function ensureMirror(video) {
    if (!video) return null;
    let m = mirrors.get(video);
    if (m) return m;
    const host = video.closest('.sp-frame, .cin-stage');
    if (!host) return null;

    host.classList.add('is-mirrored');
    let canvas = host.querySelector('canvas.vid-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'vid-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      host.insertBefore(canvas, video.nextSibling);
    }
    let poster = host.querySelector('img.vid-poster');
    if (!poster) {
      poster = document.createElement('img');
      poster.className = 'vid-poster';
      poster.alt = '';
      poster.draggable = false;
      poster.hidden = true;
      poster.setAttribute('aria-hidden', 'true');
      host.insertBefore(poster, canvas.nextSibling);
    }
    let shield = host.querySelector('.vid-shield');
    if (!shield) {
      shield = document.createElement('div');
      shield.className = 'vid-shield';
      shield.setAttribute('aria-label', '播放或暂停');
      host.appendChild(shield);
    }
    let loader = host.querySelector('.vid-loader');
    if (!loader) {
      loader = document.createElement('div');
      loader.className = 'vid-loader';
      loader.setAttribute('aria-hidden', 'true');
      loader.innerHTML = '<span class="vid-spinner"></span><small>缓冲中</small>';
      host.appendChild(loader);
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    m = { host, canvas, poster, loader, ctx, shield, rafId: 0, vfcId: 0, waitTimer: 0, posterHideTimer: 0, active: false };

    const clearBuffering = () => {
      if (m.waitTimer) { clearTimeout(m.waitTimer); m.waitTimer = 0; }
      if (host.classList.contains('is-buffering')) host.classList.remove('is-buffering');
    };

    const drawFrame = () => {
      if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return;
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (!host.classList.contains('has-frame')) {
          host.classList.add('has-frame');
          if (m.posterHideTimer) clearTimeout(m.posterHideTimer);
          m.posterHideTimer = setTimeout(() => {
            m.posterHideTimer = 0;
            if (host.classList.contains('has-frame')) poster.hidden = true;
          }, 300);
        }
        if (m.waitTimer || host.classList.contains('is-buffering')) clearBuffering();
      } catch {}
    };

    const stopLoop = () => {
      m.active = false;
      if (m.rafId) { cancelAnimationFrame(m.rafId); m.rafId = 0; }
      if (m.vfcId && typeof video.cancelVideoFrameCallback === 'function') {
        try { video.cancelVideoFrameCallback(m.vfcId); } catch {}
        m.vfcId = 0;
      }
    };

    const scheduleNext = () => {
      if (!m.active) return;
      if (typeof video.requestVideoFrameCallback === 'function') {
        m.vfcId = video.requestVideoFrameCallback(() => {
          m.vfcId = 0;
          drawFrame();
          if (!video.paused && !video.ended) scheduleNext();
          else m.active = false;
        });
      } else {
        m.rafId = requestAnimationFrame(() => {
          m.rafId = 0;
          drawFrame();
          if (!video.paused && !video.ended) scheduleNext();
          else m.active = false;
        });
      }
    };

    const startLoop = () => {
      drawFrame();
      if (m.active) return;
      m.active = true;
      scheduleNext();
    };

    const clearCanvas = () => {
      stopLoop();
      clearBuffering();
      if (m.posterHideTimer) { clearTimeout(m.posterHideTimer); m.posterHideTimer = 0; }
      host.classList.remove('has-frame');
      poster.hidden = true;
      poster.removeAttribute('src');
      if (canvas.width && canvas.height) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    };

    m.drawFrame = drawFrame;
    m.startLoop = startLoop;
    m.stopLoop = stopLoop;
    m.clearCanvas = clearCanvas;
    m.clearBuffering = clearBuffering;

    video.addEventListener('loadeddata', drawFrame);
    video.addEventListener('seeked', drawFrame);
    video.addEventListener('canplay', () => { drawFrame(); clearBuffering(); });
    video.addEventListener('playing', () => { clearBuffering(); startLoop(); });
    video.addEventListener('play', startLoop);
    video.addEventListener('pause', () => { drawFrame(); stopLoop(); clearBuffering(); });
    video.addEventListener('ended', () => { drawFrame(); stopLoop(); clearBuffering(); });
    video.addEventListener('waiting', () => {
      if (video.paused) return;
      if (m.waitTimer) clearTimeout(m.waitTimer);
      m.waitTimer = setTimeout(() => {
        if (!video.paused && video.readyState < 3) host.classList.add('is-buffering');
      }, 850);
    });
    video.addEventListener('timeupdate', () => {
      if (video.currentTime > 0 && video.readyState >= 2) {
        if (!host.classList.contains('has-frame')) drawFrame();
        else clearBuffering();
      }
    });

    shield.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (video.paused) {
        video.play().catch(() => {
          video.muted = true;
          syncMuteUi(video);
          video.play().catch(() => {});
        });
      } else {
        video.pause();
      }
    });
    shield.addEventListener('contextmenu', (e) => e.preventDefault());

    mirrors.set(video, m);
    return m;
  }

  function detach(video) {
    if (!video) return;
    cancelLookahead(video);
    const prev = instances.get(video);
    if (prev) {
      try { prev.destroy(); } catch {}
      instances.delete(video);
    }
    const m = mirrors.get(video);
    if (m) m.clearCanvas();
    try {
      video.querySelectorAll('source').forEach((s) => s.remove());
    } catch {}
    video.onerror = null;
  }

  function reportFail(video, onError, code) {
    const host = video && video.closest('.sp-frame, .cin-stage');
    if (host) {
      host.classList.remove('is-buffering');
      const msg = host.querySelector('#sp-fail span, #cin-fail');
      if (msg && code) {
        msg.textContent = code === 'NO_MSE'
          ? '当前浏览器内核不支持加密流播放，请使用微信、Safari 或 Chrome 打开。(' + code + ')'
          : '影片暂时无法播放，请重试或更换浏览器。(' + code + ')';
      }
    }
    if (onError) onError(code);
  }

  function attach(video, rawUrl, onError, posterSrc) {
    if (!video) return;
    detach(video);
    hardenVideo(video);
    const mirror = ensureMirror(video);
    const streamUrl = toStreamUrl(rawUrl);
    if (!streamUrl) {
      reportFail(video, onError, 'NO_URL');
      return;
    }

    if (mirror) {
      if (mirror.posterHideTimer) { clearTimeout(mirror.posterHideTimer); mirror.posterHideTimer = 0; }
      mirror.host.classList.remove('has-frame');
      mirror.host.classList.add('is-buffering');
      if (posterSrc) {
        mirror.poster.src = posterSrc;
        mirror.poster.hidden = false;
      } else {
        mirror.poster.hidden = true;
        mirror.poster.removeAttribute('src');
      }
    }

    const Hls = window.Hls;
    const rawMse = Boolean(window.MediaSource || window.ManagedMediaSource || window.WebKitMediaSource);
    const useMse = Boolean(Hls && ((typeof Hls.isSupported === 'function' && Hls.isSupported()) || rawMse));

    if (useMse && /\.dat(\?|$)/i.test(streamUrl)) {
      const parts = parseDatParts(streamUrl);
      if (parts) {
        // Keep any matching hover prefetch alive; abort unrelated idle prefetches so bandwidth goes to this film
        cancelIdlePrefetches(parts.alias);
      }

      const preferMMS = !window.MediaSource && Boolean(window.ManagedMediaSource);
      let hls;
      try {
        hls = new Hls({
          enableWorker: false,
          lowLatencyMode: false,
          progressive: false,
          startFragPrefetch: true,
          preferManagedMediaSource: preferMMS,
          loader: createLoaderFor(video),
          maxBufferLength: 20,
          maxMaxBufferLength: 36,
          backBufferLength: 16,
          maxBufferHole: 0.5,
          fragLoadingMaxRetry: 4,
          manifestLoadingMaxRetry: 3
        });
      } catch (e) {
        reportFail(video, onError, 'INIT');
        return;
      }

      instances.set(video, hls);
      if (parts) kickInitialFetch(parts.alias, video, hls);
      let recoveredMedia = 0;
      let retriedNet = 0;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (video.paused && !video.closest('[hidden]') && (!video.closest('dialog') || video.closest('dialog').open)) {
          video.play().catch(() => {
            video.muted = true;
            syncMuteUi(video);
            video.play().catch(() => {});
          });
        }
        if (mirror) mirror.startLoop();
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data || !data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && retriedNet < 3) {
          retriedNet++;
          hls.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && recoveredMedia < 2) {
          recoveredMedia++;
          hls.recoverMediaError();
        } else {
          const code = (data.details || data.type || 'HLS').toString().slice(0, 24);
          detach(video);
          reportFail(video, onError, code);
        }
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      return;
    }

    // Never leak raw downloadable .m3u8/.mp4 URLs on browsers lacking MSE
    reportFail(video, onError, 'NO_MSE');
  }

  window.ScreenMedia = { attach, detach, prefetch, toStreamUrl };

  // Global anti-save-as guards (preserve input/textarea editing & click-to-copy)
  document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
    e.preventDefault();
  }, true);

  document.addEventListener('dragstart', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.tagName === 'IMG' || t.tagName === 'VIDEO' || t.tagName === 'CANVAS' || (t.closest && t.closest('.wall-card, .lb-fig, .art-credit-thumb, .sp-frame, .cin-stage'))) {
      e.preventDefault();
    }
  }, true);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.ctrlKey || e.metaKey) {
      const k = (e.key || '').toLowerCase();
      if (k === 's' || k === 'u') e.preventDefault();
    }
  }, true);

  function scanTree(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('video').forEach((v) => { hardenVideo(v); ensureMirror(v); });
    root.querySelectorAll('img').forEach(hardenImage);
  }

  function bootGuards() {
    scanTree(document);
    if (window.MutationObserver && document.body) {
      new MutationObserver((muts) => {
        for (const m of muts) {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.tagName === 'VIDEO') { hardenVideo(node); ensureMirror(node); }
            else if (node.tagName === 'IMG') hardenImage(node);
            else scanTree(node);
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGuards, { once: true });
  } else {
    bootGuards();
  }
})();

;
/* === app.js === */
'use strict';
(function () {
  const $ = (s, e = document) => e.querySelector(s);
  const $$ = (s, e = document) => Array.from(e.querySelectorAll(s));
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gsap = window.gsap;
  if (gsap && window.Flip) {
    try { gsap.registerPlugin(window.Flip); } catch {}
  }

  const catalog = window.ScreenCatalog;
  const profile = window.ScreenProfile;
  const stills = window.SCREEN_STILLS || {};
  const stillsMeta = window.SCREEN_STILLS_META || {};
  const companyStills = window.COMPANY_STILLS || {};
  const { CATEGORIES, CAT_ORDER, items, filtered, pad, fmtTime } = catalog;
  const count = items.length;
  const mediaUrl = (item) => 'film-media/' + pad(item.src + 1) + '.mp4';

  const isPortraitStill = (f) => {
    const m = stillsMeta[f.src];
    if (m && m[0] && m[1]) return m[0] < m[1];
    return Boolean(f.width && f.height && f.width < f.height);
  };

  const coverView = $('#cover-view');
  const room = $('#room');
  const roomCanvas = $('#room-canvas');
  const coverScreen = $('#cover-screen');
  const coverAmbA = $('#cover-amb-a');
  const coverAmbB = $('#cover-amb-b');
  const coverGrain = $('#cover-grain');
  const projImgA = $('#proj-img-a');
  const projImgB = $('#proj-img-b');
  const coverGateTitle = $('#cover-gate-title');
  const coverGateTc = $('#cover-gate-tc');
  const coverScrub = $('#cover-scrub');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const worksView = $('#works-view');
  const ambientImg = $('#ambient-img');
  const galleryCanvas = $('#gallery-gl');
  const catTabs = $('#cat-tabs');
  const catFx = $('#cat-fx');
  const wallView = $('#wall-view');
  const wallGrid = $('#wall-grid');
  const indexView = $('#index-view');
  const filmrowsEl = $('#filmrows');
  const stagePlayer = $('#stage-player');
  const spFrame = $('#sp-frame');
  const inlineVideo = $('#inline-video');
  const spFail = $('#sp-fail');
  const profileSheet = $('#profile-sheet');
  const copyToast = $('#copy-toast');
  const cinema = $('#cinema');
  const cinVideo = $('#cin-video');
  const posterLightbox = $('#poster-lightbox');

  // The projection, cube and poster overlays take pointer hits above the media.
  const mediaSurface = 'img,video,canvas,.cube-hit,.wall-print,.art-credit-thumb,.art-squircle,.mini-scrim,#cover-screen';
  for (const type of ['contextmenu', 'dragstart']) {
    document.addEventListener(type, event => {
      if (event.target.closest?.(mediaSurface)) event.preventDefault();
    }, true);
  }
  document.addEventListener('copy', event => {
    if (event.target.closest?.('input,textarea,[contenteditable]')) return;
    const selection = window.getSelection();
    // Keep the text in mixed selections without copying embedded images as HTML.
    const includesMedia = selection && !selection.isCollapsed &&
      $$('img,video,canvas').some(node => selection.containsNode(node, true));
    if (!includesMedia && !event.target.closest?.('img,video,canvas')) return;
    event.preventDefault();
    if (selection && !selection.isCollapsed) {
      event.clipboardData?.setData('text/plain', selection.toString());
    }
  }, true);

  let activeCat = 'all';
  let wMode = 'cube';
  let visibleList = items.slice();
  let cubeList = catalog.projections(visibleList);
  const playbackList=()=>homePlayer?coverReel:wMode==='cube'?cubeList:visibleList;
  let activeSlot = 0;
  let activeFilm = items[0];
  let previewFilm = items[0];
  let inWorks = false;
  let screening = false;
  let fxTimer = 0;
  let gallery = null;
  let webglFailed = false;
  let activeProfileTab = 'about';
  let toastTimer = 0;
  let cinList = [];
  let cinPos = 0;
  let journey,styleProfile,chapters,transition,homePlayer=false;
  let modeTransition=null,profileTransition=null,tabTransition=null;
  let prefetchTimer = 0;
  function schedulePrefetch(rawUrl, delayMs) {
    clearTimeout(prefetchTimer);
    if (!rawUrl || screening || cinema.open || !window.ScreenMedia?.prefetch) return;
    prefetchTimer = setTimeout(() => {
      if (screening || cinema.open) return;
      window.ScreenMedia.prefetch(rawUrl, 1);
    }, delayMs);
  }
  const cube=window.FilmCube({
    play:openInlinePlayer, change(film,k){
      activeFilm=film;activeSlot=k;journey?.sync();
      if(inWorks&&wMode==='cube')schedulePrefetch(mediaUrl(film),450);
    },reduced,stills,catalog
  });
  const cubeDeck=$('#cube-deck');
  const typeName=f=>CATEGORIES[f.format||f.cat].zh;

  $('#cover-count').textContent = count;

  const glowLayers=[ambientImg,ambientImg.cloneNode(false)];
  glowLayers[1].removeAttribute('id');
  ambientImg.after(glowLayers[1]);
  let litLayer=0,litSrc=-1;
  function setAmbient(f) {
    if (wMode==='cube'||!f || f.src===litSrc || !stills[f.src]) return;
    const incoming=glowLayers[1-litLayer];
    incoming.src=stills[f.src];
    incoming.classList.add('is-ready');
    glowLayers[litLayer].classList.remove('is-ready');
    litLayer=1-litLayer;litSrc=f.src;
  }

  // ===========================================================================
  // 1. INTERFACE 1 — XUEFU RD. silver screen
  // ===========================================================================
  function rng(seed = 734981) {
    return () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  }
  const sq = (x) => x * x, max = Math.max, min = Math.min, exp = Math.exp;
  // Reuse the seeded, still projection when returning from the gallery.
  let exposureKey = '', expW = 0, expH = 0, expDpr = 0;
  function expose() {
    const w = room.clientWidth || coverView.clientWidth, h = room.clientHeight || coverView.clientHeight;
    if (!h || !w) return;
    const dpr = devicePixelRatio || 1;
    const portrait = w / h < 0.8;
    const key = w + '/' + h + '/' + dpr;
    if (exposureKey === key) return;
    if (exposureKey && w === expW && dpr === expDpr && Math.abs(h - expH) <= 90) return;
    expW = w; expH = h; expDpr = dpr;
    const W = roomCanvas.width = Math.round(min(w * min(devicePixelRatio || 1, 2), 1760, 2112 * w / h));
    const H = roomCanvas.height = Math.round(W * h / w);
    const cw = portrait ? 0.442 : min(0.307, 0.519 * h / w);
    const ch = portrait ? cw * w / h / 1.8 : cw * w / h / 2.24;
    const cy = portrait ? 0.438 : 0.457;
    const floor = cy + ch + (portrait ? 0.044 : 0.047);

    coverScreen.style.width = cw * 200 + '%';
    coverScreen.style.height = ch * 200 + '%';
    coverScreen.style.top = cy * 100 + '%';
    coverScreen.style.fontSize = (cw * w * 0.244) + 'px';

    const ctx = roomCanvas.getContext('2d');
    const img = ctx.createImageData(W, H);
    const data = img.data;
    const r = rng();
    const d = min(cw * w / h, ch), a = cw * w / h;
    const cols = Array.from({ length: W }, (_, i) => {
      const x = (i + 0.5 - W / 2) / H;
      const ax = Math.abs(x), edge = ax - a, wx = edge / d;
      const x2 = sq(x / a);
      return { x, ax, edge, wx, x2, glow: exp(-8 * x2), bounceX: exp(-sq(x / (a * 1.85))),
        floorX: portrait ? exp(-sq(ax / (a * 1.4))) : 0, wall: Math.cos(x * 26) * 0.8 + Math.sin(x * 66) * 0.44 + (r() - 0.5) * 0.8 };
    });
    let id = 0;
    for (let j = 0; j < H; j++) {
      const v = (j + 0.5) / H, y = v - cy, dy = (Math.abs(y) - ch) / d;
      const ground = v > floor, z = max(0, v - floor), fr = r() - 0.5;
      const y2 = sq(y / ch), glowY = 12 * exp(-4 * y2), bounceY = (1 + Math.cos(y * 5.7)) * 0.5;
      const fade = exp(-z * 9), blend = 1 - exp(-z * 72), lip = exp(-z * 170) * 12;
      for (let i = 0; i < W; i++) {
        const { x, ax, edge, wx, x2, glow, bounceX, floorX, wall } = cols[i];
        const inside = wx <= 0 && dy <= 0;
        const grain = r() + r() + r() - 1.5;
        let R, G, B;
        if (inside) {
          const radial = 1 - x2 * 0.53 - y2 * 0.47;
          const n = 0.6 * wall + grain * 7;
          const bloom = 25 * radial + glow * glowY;
          R = 197 + bloom + n; G = 205 + bloom + n; B = 198 + bloom + n;
        } else {
          const bounce = bounceX * bounceY;
          let light;
          if (ground) {
            const drift = (grain * 0.28 + fr * 0.26 + Math.sin(x * 120 + fr) * 0.2) * (z + 0.005);
            const reflection = 1 / (1 + exp((edge - 0.32 * z + drift) / (0.011 + z * 0.41)));
            const spread = exp(-sq(ax / (a + 0.45 * z)));
            light = (3 + 9 * bounce + 16 * spread + reflection * (62 + 100 * z + 28 * spread) + fr * 13 + grain * 6) * fade;
            if (portrait) {
              const outer = exp(-2.18 * Math.sqrt(sq(max(wx, 0)) + sq(dy)));
              light = (19 + 15 * outer + 5 * bounce) * floorX * (1 - blend) + light * blend;
            } else {
              light += lip;
            }
          } else {
            const dist = Math.sqrt(sq(max(wx, 0)) + sq(max(dy, 0)));
            light = 14 * bounce + 53 * exp(-2.18 * dist) + 28 * exp(-9 * dist) + 39 * exp(-96 * dist);
            light += wall + 2.8 * Math.cos(4 * x + v);
            light *= 1 / (1 + max(0, wx - 1.05) * 0.9);
          }
          const n = grain * (3.4 + light * 0.033);
          R = 4 + light * 0.78 + n; G = 6 + light * 0.94 + n; B = 9 + light * 1.08 + n;
        }
        data[id++] = R; data[id++] = G; data[id++] = B; data[id++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    exposureKey = key;
  }

  // 1b. Optical cover reel, ambient tint, grain & fine-pointer choreography
  const COVER_REEL_SRCS = [14, 4, 9];
  const coverReel = COVER_REEL_SRCS
    .map((src) => items.find((it) => it.src === src))
    .filter((it) => it && stills[it.src]);
  let coverIdx = 0;
  let coverProjBuf = 0;
  let coverAmbBuf = 0;
  let coverProjecting = false;
  let clockTimer = 0, elapsed = 0, startedAt = 0;

  if (coverScrub) {
    coverScrub.innerHTML = '';
    coverReel.forEach((_, i) => {
      const seg = document.createElement('i');
      if (i === 0) seg.className = 'is-on';
      coverScrub.append(seg);
    });
  }

  function initCoverGrain() {
    if (!coverGrain) return;
    try {
      const g = document.createElement('canvas');
      g.width = 96; g.height = 96;
      const gctx = g.getContext('2d');
      const img = gctx.createImageData(96, 96);
      const d = img.data;
      const r = rng(421907);
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(r() * 255);
        d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
      }
      gctx.putImageData(img, 0, 0);
      coverGrain.style.backgroundImage = 'url(' + g.toDataURL('image/png') + ')';
    } catch {}
  }

  function updateCoverGateTitle() {
    if (!coverGateTitle || !coverReel.length) return;
    const film = coverReel[coverIdx] || coverReel[0];
    coverGateTitle.textContent = pad(coverIdx + 1) + ' / ' + pad(coverReel.length) + ' · ' + film.fullLabel;
  }

  function setCoverPreview(idx, immediate) {
    if (!coverReel.length) return;
    const next = clamp(idx, 0, coverReel.length - 1);
    if (!immediate && next === coverIdx) return;
    coverIdx = next;
    const film = coverReel[next];
    const url = stills[film.src];
    if (url) {
      if (immediate) {
        projImgA.src = url; projImgA.classList.add('is-live'); projImgB.classList.remove('is-live');
        coverAmbA.src = url; coverAmbA.classList.add('is-live'); coverAmbB.classList.remove('is-live');
        coverProjBuf = 0; coverAmbBuf = 0;
      } else {
        const pIn = coverProjBuf === 0 ? projImgB : projImgA;
        const pOut = coverProjBuf === 0 ? projImgA : projImgB;
        pIn.src = url; pIn.classList.add('is-live'); pOut.classList.remove('is-live');
        coverProjBuf = 1 - coverProjBuf;

        const aIn = coverAmbBuf === 0 ? coverAmbB : coverAmbA;
        const aOut = coverAmbBuf === 0 ? coverAmbA : coverAmbB;
        aIn.src = url; aIn.classList.add('is-live'); aOut.classList.remove('is-live');
        coverAmbBuf = 1 - coverAmbBuf;
      }
    }
    updateCoverGateTitle();
    if (!immediate) schedulePrefetch(mediaUrl(film), 350);
    if (coverScrub) {
      $$('i', coverScrub).forEach((seg, i) => seg.classList.toggle('is-on', i === next));
    }
  }

  function formatCoverTc(sec) {
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60) % 60;
    const s = whole % 60;
    const f = Math.floor((sec - whole) * 24) % 24;
    return pad(m) + ':' + pad(s) + ':' + pad(f);
  }

  // The frame counter is the only recurring work on the cover. Keep the
  // system pointer and film controls stationary, even on high-refresh displays.
  function syncCoverClock() {
    const active = coverProjecting && !inWorks && !screening && profileSheet.hidden &&
      !document.hidden && !reduced.matches && finePointer.matches;
    if (active && !clockTimer) {
      startedAt = performance.now();
      clockTimer = setInterval(() => {
        coverGateTc.textContent = formatCoverTc((elapsed + performance.now() - startedAt) / 1000);
      }, 1000 / 24);
    } else if (!active && clockTimer) {
      elapsed += performance.now() - startedAt;
      clearInterval(clockTimer);
      clockTimer = 0;
    }
  }

  function setCoverProjecting(on) {
    if (coverProjecting === on) return;
    coverProjecting = on;
    coverScreen.classList.toggle('is-projecting', on);
    coverView.classList.toggle('is-projecting', on);
    syncCoverClock();
  }

  function initCoverInteractions() {
    const cue = $('#cover-cursor .cc-pill');
    if (cue) $('.gate-top', coverScreen).append(cue);
    coverScreen.addEventListener('pointermove', (e) => {
      if (!finePointer.matches || e.pointerType === 'touch' || inWorks || screening || !profileSheet.hidden) return;
      const r = coverScreen.getBoundingClientRect();
      if (!r.width) return;
      const t = clamp((e.clientX - r.left) / r.width, 0, 1);
      if (coverReel.length) setCoverPreview(min(coverReel.length - 1, Math.floor(t * coverReel.length)), false);
      setCoverProjecting(true);
    });
    coverScreen.addEventListener('pointerleave', () => setCoverProjecting(false));
    document.addEventListener('visibilitychange', syncCoverClock);
    reduced.addEventListener('change', syncCoverClock);
    finePointer.addEventListener('change', syncCoverClock);
  }

  // ===========================================================================
  // 2. INTERFACE 1 <-> INTERFACE 2 TRANSITION
  // ===========================================================================
  function ensureGallery() {
    if (gallery || webglFailed) return gallery;
    gallery = window.ScreenGallery3D?.create(galleryCanvas, stills, catalog, {
      onActiveChange(item, slot, len) { updateHud(item, slot, len); },
      onSelectFilm(item) { openInlinePlayer(item); },
      onBlankClick() { toggleZen(); },
      onWebGLLost() {
        webglFailed = true;
        gallery?.dispose?.();
        gallery = null;
        galleryCanvas.hidden = true;
        $('#mode-tabs [data-wmode="depth"]').hidden=true;
        if (wMode === 'depth') setWorksMode('wall');
        journey?.sync();
      }
    }) || null;
    if (!gallery) {
      webglFailed = true;
      galleryCanvas.hidden = true;
      const depthBtn = $('#mode-tabs [data-wmode="depth"]');
      if (depthBtn) depthBtn.hidden = true;
    }
    return gallery;
  }

  const MODE_ORDER = ['cube', 'depth', 'wall', 'index'];
  const viewOf = (m) => m === 'cube' ? cubeDeck : m === 'wall' ? wallView : m === 'index' ? indexView : galleryCanvas;
  const PTABS = ['about', 'workflow', 'resume', 'credits', 'contact'];

  function resetModeViews(keepMode) {
    MODE_ORDER.forEach((m) => {
      const el = viewOf(m);
      if (!el) return;
      if (gsap) gsap.set(el, { clearProps: 'transform,opacity' });
      if (m !== keepMode) el.hidden = true;
    });
  }

  function enterWorks(mode='cube',reverse=false) {
    if (inWorks) return;
    if(screening)closeInlinePlayer();
    transition?.kill();
    modeTransition?.kill();
    inWorks=true;
    setCoverProjecting(false);
    const targetMode = typeof mode==='string'?mode:'cube';
    if (gsap && !reduced.matches) {
      gsap.set(worksView, { opacity: 0, y: reverse ? -22 : 22, scale: 0.985 });
    }
    worksView.hidden = false;
    setWorksMode(targetMode, reverse, { silent: true });
    journey?.sync();
    $('#ws-count').textContent = '[' + visibleList.length + ']';

    if (gsap && !reduced.matches) {
      transition=gsap.timeline({
        onComplete: () => {
          coverView.hidden = true;
          gsap.set(room, { clearProps: 'transform,opacity' });
          gsap.set(worksView, { clearProps: 'transform,opacity' });
        }
      })
        .fromTo(room, { opacity: 1, scale: 1 }, { scale: 1.07, opacity: 0, duration: 0.52, ease: 'power3.inOut' }, 0)
        .to(worksView, { opacity: 1, y: 0, scale: 1, duration: 0.50, ease: 'power3.out' }, 0.05);
    } else {
      coverView.hidden = true;
      worksView.style.opacity = '1';
      worksView.style.transform = '';
    }
  }

  function backToCover() {
    if (!inWorks) return;
    if (screening) closeInlinePlayer();
    toggleZen(false);
    transition?.kill();
    modeTransition?.kill();
    cube.pause();
    inWorks = false;
    gallery?.pause?.();
    const firstReturn = coverView.classList.contains('is-first-visit');
    coverView.classList.remove('is-first-visit');
    $$('.cover-rail', coverView).forEach((el) => {
      el.removeAttribute('aria-hidden');
      el.inert = false;
    });
    if (gsap && !reduced.matches) gsap.set(room, { opacity: 1, scale: 1.06 });
    coverView.hidden = false;
    journey?.sync();
    updateCoverGateTitle();
    expose();
    if (gsap && !reduced.matches) {
      const tl = transition = gsap.timeline({
        onComplete: () => {
          worksView.hidden = true;
          gsap.set(worksView, { clearProps: 'transform,opacity' });
          gsap.set(room, { clearProps: 'transform,opacity' });
        }
      })
        .to(worksView, { opacity: 0, y: 18, scale: 0.988, duration: 0.40, ease: 'power3.inOut' }, 0)
        .to(room, { scale: 1, opacity: 1, duration: 0.52, ease: 'power3.out' }, 0.04);
      if (firstReturn) {
        tl.fromTo('.cover-top', { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.22)
          .fromTo('.cover-base', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.22);
      }
    } else {
      worksView.hidden = true;
    }
  }

  // ===========================================================================
  // 3. CATEGORIES, MODES (影墙 / 列表 / 景深) & WALL / INDEX RENDERING
  // ===========================================================================
  function triggerFx(fxName) {
    if (reduced.matches) return;
    catFx.className = 'cat-fx';
    void catFx.offsetWidth;
    catFx.classList.add('play-' + fxName);
    const base=wMode==='wall'?wallView:wMode==='index'?indexView:wMode==='cube'?cubeDeck:galleryCanvas;
    const frames={
      focus:[{opacity:.45,transform:'scale(.95)'},{opacity:1,transform:'none'}],
      dolly:[{transform:'perspective(900px) translateZ(-165px) rotateX(8deg)',opacity:.1},{transform:'perspective(900px) translateZ(0) rotateX(0)',opacity:1}],
      dissolve:[{opacity:.1},{opacity:1}],
      split:[{clipPath:'polygon(47% 0,49% 0,53% 100%,51% 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}],
      sweep:[{transform:'translateX(14%)',opacity:.03},{transform:'translateX(0)',opacity:1}],
      cut:[{clipPath:'inset(50% 0)',transform:'scale(1.15)'},{clipPath:'inset(0% 0)',transform:'none'}]
    };
    base.animate(frames[fxName]||frames.focus,{duration:fxName==='cut'?400:670,easing:'cubic-bezier(.17,.85,.21,1)'});
    clearTimeout(fxTimer);
    fxTimer = setTimeout(() => { catFx.className = 'cat-fx'; }, 580);
  }

  function buildCatTabs() {
    catTabs.innerHTML = '';
    [...CAT_ORDER,...Object.keys(catalog.formats)].forEach((key, i) => {
      if (i > 0) {
        const sep = document.createElement('span');
        sep.className = 'cat-sep';
        sep.textContent = '|';
        sep.setAttribute('aria-hidden', 'true');
        catTabs.append(sep);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-tab' + (key === 'all' ? ' is-active' : '');
      b.dataset.cat = key;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', key === 'all' ? 'true' : 'false');
      b.innerHTML = CATEGORIES[key].zh + '<sup>' + filtered(key).length + '</sup>';
      b.onclick = () => selectCategory(key);
      if(catalog.formats[key])b.classList.add('subtype');
      catTabs.append(b);
    });
  }

  function updateHud(item, slot, len) {
    if (!item) return;
    activeFilm = item;
    activeSlot = slot;
    journey?.sync();
    $('#hud-idx').textContent = pad(slot + 1) + ' / ' + pad(len);
    $('#hud-cat').textContent = typeName(item);
    $('#hud-dur').textContent = fmtTime(item.duration);
    $('#hud-title').textContent = item.fullLabel;
    const pct = len <= 1 ? 100 : ((slot + 1) / len) * 100;
    $('#dp-fill').style.width = pct.toFixed(1) + '%';
    if (inWorks && wMode === 'depth') schedulePrefetch(mediaUrl(item), 450);
    if (gsap && !reduced.matches && wMode === 'depth') {
      gsap.fromTo(['#hud-title', '#hud-idx', '#hud-cat', '#hud-dur'], { yPercent: 105, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.42, stagger: 0.03, ease: 'power3.out', overwrite: 'auto' });
    }
  }

  function selectCategory(catKey) {
    if (catKey === activeCat) return;
    worksView.dataset.cat=catKey;
    worksView.style.setProperty('--tone',CATEGORIES[catKey].accent);
    activeCat = catKey;
    const cat = CATEGORIES[catKey];
    $$('.cat-tab', catTabs).forEach((b) => {
      const on = b.dataset.cat === catKey;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    const selected=$('.cat-tab.is-active',catTabs);
    if(selected)catTabs.scrollTo({left:selected.offsetLeft-(catTabs.clientWidth-selected.offsetWidth)/2,behavior:reduced.matches?'auto':'smooth'});
    triggerFx(cat.fx);
    if (screening) closeInlinePlayer();
    visibleList = filtered(catKey);
    cubeList = catalog.projections(visibleList);
    activeSlot = 0;
    activeFilm = visibleList[0] || items[0];
    $('#ws-count').textContent = '[' + visibleList.length + ']';
    setAmbient(activeFilm);
    wallView.scrollTop=indexView.scrollTop=0;
    journey?.sync();
    if(wMode==='cube'&&!cubeList.length)setWorksMode('depth');
    else if(wMode==='cube')cube.mount(cubeList);
    else if (wMode === 'wall') renderWall();
    else if (wMode === 'index') renderIndex();
    else {
      gallery?.setCategory?.(visibleList, cat);
      updateHud(activeFilm, 0, visibleList.length);
    }
  }

  function setWorksMode(mode, reverse=false, opts={}) {
    if (screening) closeInlinePlayer();
    const prevMode = wMode;
    const prevEl = viewOf(prevMode);
    if (mode === 'cube' && !cubeList.length) selectCategory('all');
    if (mode === 'depth' && !ensureGallery()) mode = 'wall';
    const nextEl = viewOf(mode);
    const animateSwitch = !opts.silent && gsap && !reduced.matches && inWorks && prevMode !== mode && prevEl && nextEl && !prevEl.hidden;

    if (modeTransition) {
      modeTransition.kill();
      modeTransition = null;
      resetModeViews(prevMode);
    }

    wMode = mode;
    worksView.dataset.wmode = mode;
    journey?.sync();
    $$('#mode-tabs button').forEach(b=>{
      const selected=b.dataset.wmode===mode;
      b.classList.toggle('is-active',selected);
      b.setAttribute('aria-pressed',String(selected));
    });
    if (mode==='wall'||mode==='index') setAmbient(activeFilm);

    const mountNext = () => {
      if (mode === 'depth') {
        const g = gallery;
        galleryCanvas.hidden = false;
        g.setCategory(visibleList, CATEGORIES[activeCat]);
        g.setMode('depth');
        g.goToSlot(reverse?visibleList.length-1:0,true);
        g.start();
        updateHud(visibleList[activeSlot] || items[0], activeSlot, visibleList.length);
      } else {
        if (mode === 'cube') cube.mount(cubeList, reverse?Math.min(2,cubeList.length-1):0);
        else if (mode === 'wall') renderWall();
        else renderIndex();
        const scroll = mode==='wall'?wallView:indexView;
        if (mode === 'wall' || mode === 'index') scroll.scrollTop = reverse?scroll.scrollHeight:0;
      }
    };

    if (!animateSwitch) {
      cube.pause();
      if (mode !== 'depth') gallery?.pause?.();
      resetModeViews(mode);
      nextEl.hidden = false;
      mountNext();
      return;
    }

    const dir = typeof opts.dir === 'number'
      ? opts.dir
      : (MODE_ORDER.indexOf(mode) >= MODE_ORDER.indexOf(prevMode) ? 1 : -1);

    // Pause inactive 3D loops only after fade-out completes so prevEl stays rendered cleanly
    gsap.set(nextEl, { opacity: 0, y: 18 * dir });
    nextEl.hidden = false;
    mountNext();

    modeTransition = gsap.timeline({
      onComplete: () => {
        if (prevMode === 'cube' && mode !== 'cube') cube.pause();
        if (prevMode === 'depth' && mode !== 'depth') gallery?.pause?.();
        resetModeViews(mode);
        modeTransition = null;
      }
    })
      .to(prevEl, { opacity: 0, y: -14 * dir, duration: 0.20, ease: 'power2.in' }, 0)
      .to(nextEl, { opacity: 1, y: 0, duration: 0.40, ease: 'power3.out' }, 0.10);
  }

  function renderWall() {
    wallGrid.innerHTML = '';
    visibleList.forEach((f) => {
      const card = document.createElement('div');
      card.className = 'wall-card' + (isPortraitStill(f) ? ' is-portrait' : '');
      card.dataset.src = String(f.src);
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      const src = stills[f.src] || '';
      const img = document.createElement('img');
      img.className = 'wall-img';
      img.src = src;
      img.alt = f.fullLabel;
      img.loading = 'lazy';
      img.decoding = 'async';
      try { img.fetchPriority = 'low'; } catch {}
      card.append(img);

      const scrim = document.createElement('div');
      scrim.className = 'wall-scrim';
      const title = document.createElement('span');
      title.className = 'wall-title';
      title.textContent = f.fullLabel;
      const meta = document.createElement('span');
      meta.className = 'wall-meta';
      meta.append(el('span','wall-category',typeName(f) + ' · '),el('time','',fmtTime(f.duration)));
      scrim.append(title, meta);
      card.append(scrim);

      card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setAmbient(f); });
      card.addEventListener('click', () => { openInlinePlayer(f); });
      card.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === card) {
          e.preventDefault();
          openInlinePlayer(f);
        }
      });
      wallGrid.append(card);
    });
    window.FilmWall(wallView);
  }

  function updateMini(f) {
    if (!f) return;
    previewFilm = f;
    setAmbient(f);
    $$('.row', filmrowsEl).forEach((r) => r.classList.toggle('current', Number(r.dataset.idx) === f.idx));
    const img = $('#mini-img');
    const miniBtn = $('#mini-btn');
    const src = stills[f.src];
    miniBtn.classList.toggle('is-portrait', isPortraitStill(f));
    if (src && img.src !== src) img.src = src;
    img.alt = f.fullLabel;
    $('#mini-cat').textContent = typeName(f) + ' · ' + fmtTime(f.duration);
    $('#mini-title').textContent = f.fullLabel;
    $('#mini-id').textContent = pad(f.idx + 1) + ' / ' + pad(count);
    if (inWorks && wMode === 'index') schedulePrefetch(mediaUrl(f), 450);
  }

  function renderIndex() {
    filmrowsEl.innerHTML = '';
    visibleList.forEach((f, k) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.dataset.idx = String(f.idx);
      row.innerHTML =
        '<button type="button" class="row-main">' +
        '  <small>' + pad(k + 1) + '</small>' +
        '  <span></span>' +
        '  <em>' + typeName(f) + '</em>' +
        '  <time>' + fmtTime(f.duration) + '</time>' +
        '</button>' +
        '<button type="button" class="row-fs" title="全屏影院" aria-label="全屏影院">⤢</button>';
      const spanEl = $('span', row);
      spanEl.textContent = f.fullLabel;
      const mainBtn = row.querySelector('.row-main');
      mainBtn.onclick = () => { openInlinePlayer(f); };
      mainBtn.onpointerenter = (e) => { if (e.pointerType === 'mouse') updateMini(f); };
      mainBtn.onfocus = () => updateMini(f);
      row.querySelector('.row-fs').onclick = (e) => { e.stopPropagation(); openFullscreen(f, 0); };
      filmrowsEl.append(row);
    });
    updateMini(visibleList.includes(activeFilm) ? activeFilm : (visibleList[0] || items[0]));
    if (gsap && !reduced.matches) {
      gsap.fromTo('.index-view aside, .index-view .row', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, stagger: 0.02, ease: 'power3.out', overwrite: 'auto' });
    }
  }

  // Progress bar jump in Depth mode
  const depthProgress = $('#depth-progress');
  depthProgress.addEventListener('click', (e) => {
    const r = depthProgress.getBoundingClientRect();
    const p = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    gallery?.goToSlot?.(Math.round(p * Math.max(0, visibleList.length - 1)));
  });

  // ===========================================================================
  // 4. IN-STAGE VIDEO PLAYER + FULLSCREEN DIALOG + LIGHTBOX + ZEN MODE
  // ===========================================================================
  const trToggle = $('#tr-toggle');
  const trMute = $('#tr-mute');
  const trTime = $('#tr-time');
  const ilScrub = $('#il-scrub');
  let scrubbing = false;

  function sizePlayerFrame(item) {
    const vw = worksView.clientWidth || innerWidth;
    const vh = worksView.clientHeight || innerHeight;
    const mobile = vw < 860;
    const ratio = item.width && item.height ? item.width / item.height : 16 / 9;
    const maxW = vw * (mobile ? 0.92 : 0.78);
    const maxH = Math.max(180, vh - (mobile ? 220 : 170));
    let w = maxW, h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    spFrame.style.width = Math.round(w) + 'px';
    spFrame.style.height = Math.round(h) + 'px';
  }

  function openInlinePlayer(item) {
    if (!item) return;
    cube.pause();
    homePlayer=!inWorks;
    if(homePlayer){
      setCoverProjecting(false);coverView.append(stagePlayer);
      coverView.classList.add('show-film');
      const pos=coverReel.indexOf(item);
      if(pos>=0)setCoverPreview(pos,false);
    }else worksView.append(stagePlayer);
    toggleZen(false);
    activeFilm = item;
    const slot = playbackList().findIndex((f) => f.idx === item.idx);
    if (slot >= 0) activeSlot = slot;
    screening = true;journey?.sync();
    $('#tr-close').textContent=homePlayer?'返回首页 ×':'返回影廊 ×';
    ilScrub.value=0;
    worksView.classList.add('is-playing');
    gallery?.setScreening?.(true);
    stagePlayer.hidden = false;
    spFail.hidden = true;
    $('#tr-title').textContent = item.fullLabel;
    trToggle.textContent = '❚❚';
    trMute.textContent = '♪';
    sizePlayerFrame(item);
    if (gsap && !reduced.matches) {
      gsap.fromTo(stagePlayer, { opacity: 0 }, { opacity: 1, duration: 0.34, ease: 'power3.out' });
    }
    inlineVideo.muted = false;
    if (window.ScreenMedia && window.ScreenMedia.attach) {
      window.ScreenMedia.attach(inlineVideo, mediaUrl(item), () => { spFail.hidden = false; }, stills[item.src] || '');
    } else {
      inlineVideo.src = mediaUrl(item);
      inlineVideo.onerror = () => { if (inlineVideo.src) spFail.hidden = false; };
    }
    const p = inlineVideo.play();
    if (p && p.catch) {
      p.catch(error => {
        if(!error||error.name==='AbortError'||(window.ScreenMedia&&error.name==='NotSupportedError')||!screening||item!==activeFilm)return;
        if (inlineVideo.error && !window.ScreenMedia) { spFail.hidden = false; return; }
        inlineVideo.muted = true;
        trMute.textContent = '×';
        inlineVideo.play().catch(() => {});
      });
    }
  }

  function closeInlinePlayer() {
    if (!screening) return;
    screening = false;
    toggleZen(false);
    inlineVideo.pause();
    inlineVideo.onerror = null;
    window.ScreenMedia?.detach?.(inlineVideo);
    inlineVideo.removeAttribute('src');
    inlineVideo.load();
    spFail.hidden = true;
    stagePlayer.hidden = true;
    if(homePlayer){
      homePlayer=false;coverView.classList.remove('show-film');
      worksView.append(stagePlayer);
    }else if(wMode==='cube'&&inWorks){cube.mount(cubeList,activeSlot)}
    journey?.sync();
    worksView.classList.remove('is-playing');
    gallery?.setScreening?.(false);
    if (inWorks && wMode === 'depth') {gallery?.goToSlot(activeSlot,true);updateHud(activeFilm,activeSlot,visibleList.length)}
  }

  inlineVideo.addEventListener('timeupdate', () => {
    if (!inlineVideo.duration || !isFinite(inlineVideo.duration)) return;
    if (!scrubbing) ilScrub.value = String(Math.round((inlineVideo.currentTime / inlineVideo.duration) * 1000));
    trTime.textContent = fmtTime(inlineVideo.currentTime) + ' / ' + fmtTime(inlineVideo.duration);
  });
  function switchFilm(dir){
    const pool=playbackList();
    const next=(activeSlot+dir+pool.length)%pool.length;
    if(inWorks&&wMode==='depth')gallery?.goToSlot?.(next,true);
    openInlinePlayer(pool[next])
  }
  inlineVideo.loop=false;
  inlineVideo.addEventListener('ended',()=>switchFilm(1));
  inlineVideo.onclick=()=>trToggle.click();
  inlineVideo.onplay=()=>trToggle.textContent='❚❚';
  inlineVideo.onpause=()=>trToggle.textContent='▶';
  ilScrub.addEventListener('pointerdown', () => { scrubbing = true; });
  ilScrub.addEventListener('pointerup', () => { scrubbing = false; });
  ilScrub.addEventListener('input', () => {
    if (inlineVideo.duration) inlineVideo.currentTime = (Number(ilScrub.value) / 1000) * inlineVideo.duration;
  });

  function openPosterLightbox(src, title, sub) {
    $('#lb-img').src = src;
    $('#lb-img').alt = title;
    $('#lb-title').textContent = title;
    $('#lb-sub').textContent = sub || '';
    if (!posterLightbox.open) posterLightbox.showModal();
  }
  $('#lb-close').onclick = () => posterLightbox.close();
  posterLightbox.addEventListener('click', (e) => {
    if (e.target === posterLightbox) posterLightbox.close();
  });

  const cinToggle = $('#cin-toggle');
  const cinMute = $('#cin-mute');
  const cinTime = $('#cin-time');
  const cinScrub = $('#cin-scrub');
  let cinScrubbing = false;

  function openCinemaPlaylist(list, pos, startAt) {
    if (!list || !list.length) return;
    if (screening) closeInlinePlayer();
    cinList = list;
    cinPos = (pos + list.length) % list.length;
    const entry = cinList[cinPos];
    if (!cinema.open) cinema.showModal();
    $('#cin-title').textContent = entry.title;
    $('#cin-idx').textContent = pad(cinPos + 1) + ' / ' + pad(cinList.length);
    $('#cin-fail').hidden = true;
    cinVideo.muted = false;
    if (cinToggle) cinToggle.textContent = '❚❚';
    if (cinMute) cinMute.textContent = '♪';
    if (cinScrub) cinScrub.value = '0';
    if (cinTime) cinTime.textContent = '00:00 / 00:00';
    if (window.ScreenMedia && window.ScreenMedia.attach) {
      window.ScreenMedia.attach(cinVideo, entry.url, () => { $('#cin-fail').hidden = false; }, entry.poster || '');
    } else {
      cinVideo.src = entry.url;
      cinVideo.onerror = () => { if (cinVideo.src) $('#cin-fail').hidden = false; };
    }
    if (startAt > 0) {
      cinVideo.addEventListener('loadedmetadata', () => { try { cinVideo.currentTime = startAt; } catch {} }, { once: true });
    }
    const p = cinVideo.play();
    if (p && p.catch) {
      p.catch((error) => {
        if (!error || error.name === 'AbortError' || (window.ScreenMedia && error.name === 'NotSupportedError')) return;
        if (cinVideo.error && !window.ScreenMedia) { $('#cin-fail').hidden = false; return; }
        cinVideo.muted = true;
        if (cinMute) cinMute.textContent = '×';
        cinVideo.play().catch(() => {});
      });
    }
  }
  function openFullscreen(item, startAt) {
    if (!item) return;
    activeFilm = item;
    const pool=playbackList();
    openCinemaPlaylist(pool.map((f) => ({ title: f.fullLabel, url: mediaUrl(f), poster: stills[f.src] || '' })), Math.max(0,pool.indexOf(item)), startAt);
  }
  cinema.onclose = () => {
    cinVideo.pause();
    cinVideo.onerror = null;
    window.ScreenMedia?.detach?.(cinVideo);
    cinVideo.removeAttribute('src');
    cinVideo.load();
  };
  cinVideo.addEventListener('timeupdate', () => {
    if (!cinVideo.duration || !isFinite(cinVideo.duration)) return;
    if (!cinScrubbing && cinScrub) cinScrub.value = String(Math.round((cinVideo.currentTime / cinVideo.duration) * 1000));
    if (cinTime) cinTime.textContent = fmtTime(cinVideo.currentTime) + ' / ' + fmtTime(cinVideo.duration);
  });
  cinVideo.onclick = () => cinToggle && cinToggle.click();
  cinVideo.onplay = () => { if (cinToggle) cinToggle.textContent = '❚❚'; };
  cinVideo.onpause = () => { if (cinToggle) cinToggle.textContent = '▶'; };
  if (cinToggle) {
    cinToggle.onclick = () => {
      if (cinVideo.paused) { cinVideo.play().catch(() => {}); cinToggle.textContent = '❚❚'; }
      else { cinVideo.pause(); cinToggle.textContent = '▶'; }
    };
  }
  if (cinMute) {
    cinMute.onclick = () => {
      cinVideo.muted = !cinVideo.muted;
      cinMute.textContent = cinVideo.muted ? '×' : '♪';
    };
  }
  if (cinScrub) {
    cinScrub.addEventListener('pointerdown', () => { cinScrubbing = true; });
    cinScrub.addEventListener('pointerup', () => { cinScrubbing = false; });
    cinScrub.addEventListener('input', () => {
      if (cinVideo.duration) cinVideo.currentTime = (Number(cinScrub.value) / 1000) * cinVideo.duration;
    });
  }
  $('#cin-prev').onclick = () => openCinemaPlaylist(cinList, cinPos - 1, 0);
  $('#cin-next').onclick = () => openCinemaPlaylist(cinList, cinPos + 1, 0);
  $$('[data-dismiss]').forEach((b) => b.onclick = () => b.closest('dialog').close());

  function toggleZen(force) {
    const next = typeof force === 'boolean' ? force : !worksView.classList.contains('is-zen');
    worksView.classList.toggle('is-zen', next);
    stagePlayer.classList.toggle('hide-transport',next);journey?.sync();
    $('#btn-zen').textContent = next ? '显屏' : '隐屏';
  }
  stagePlayer.addEventListener('click', (e) => { if (e.target === stagePlayer) toggleZen(); });

  // ===========================================================================
  // 6. DIRECTOR DOSSIER — Artem Shcherbakov Gallery White + Dark Windows
  // ===========================================================================
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function svgEl(viewBox, cls, inner) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', viewBox);
    if (cls) s.setAttribute('class', cls);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = inner;
    return s;
  }
  function showToast(msg) {
    copyToast.textContent = msg;
    copyToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { copyToast.hidden = true; }, 1600);
  }
  function copyValue(val, onCopy) {
    const done = () => onCopy ? onCopy() : showToast('已复制：' + val);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(done).catch(() => fallbackCopy(val, done));
    } else fallbackCopy(val, done);
  }
  function fallbackCopy(val, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = val; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); const copied = document.execCommand('copy'); ta.remove();
      if (copied) done(); else showToast('未能复制，请手动选择');
    } catch { showToast('未能复制，请手动选择'); }
  }

  function renderProfile() {
    if (!profile) return;
    const id = profile.identity;

    // ── ABOUT (Artem 3-col gallery white hero + squircle + manifesto) ─────────
    const aboutEl = $('#panel-about');
    aboutEl.innerHTML = '';
    const hero = el('div', 'art-hero');

    const hLeft = el('div', 'art-hero-left');
    hLeft.append(el('h2', 'art-name', id.name));
    const roleWrap = el('div', 'art-role-badge', id.roleZh + ' · ' + id.roleEn);
    roleWrap.append(svgEl('0 0 180 62', 'art-scribble',
      '<path d="M8 38 C 44 6, 134 2, 170 28 C 176 42, 118 58, 34 52 C 12 50, 2 44, 18 32" fill="none" stroke="#00fe40" stroke-width="3.2" stroke-linecap="round"/>'
    ));
    hLeft.append(roleWrap);

    const squircle = el('div', 'art-squircle');
    // Each print has a focal point for the small portrait and the expanding window.
    const sqSrcs = [[6,88,40],[4,62,40],[9,35,30],[14,81,32],[3,50,50],[8,27,42],[1,50,8]];
    sqSrcs.forEach(([src,x,y], idx) => {
      const im = document.createElement('img');
      im.draggable = false;
      im.src = stills[src]; im.alt = '';
      im.style.objectPosition=x+'% '+y+'%';
      if (idx === 0) im.classList.add('is-on');
      squircle.append(im);
    });
    if (sqSrcs.length > 1) {
      const imgs = $$('img', squircle);
      let cur = 0, timer = 0, visible = false;
      const sync = () => {
        clearInterval(timer);
        if (!visible || document.hidden || reduced.matches) return;
        timer = setInterval(() => {
          imgs[cur].classList.remove('is-on');
          cur = (cur + 1) % imgs.length;
          imgs[cur].classList.add('is-on');
        }, 3700);
      };
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }, { root: profileSheet }).observe(squircle);
      document.addEventListener('visibilitychange', sync);
      reduced.addEventListener('change', sync);
    }

    const hRight = el('div', 'art-hero-right');
    hRight.append(
      el('div', 'art-mini-tag', id.brand + ' · ' + id.city),
      el('p', 'art-lead', profile.about.lead)
    );
    profile.about.paragraphs.forEach((t, i) => {
      hRight.append(el('p', 'art-bio' + (i === profile.about.paragraphs.length - 1 ? ' art-bio-fade' : ''), t));
    });
    hero.append(hLeft, squircle, hRight);
    aboutEl.append(hero);

    const stats = el('div', 'art-stats');
    profile.about.stats.forEach((s) => {
      const box = el('div', 'art-stat');
      box.append(el('strong', '', s.num), el('span', '', s.label));
      stats.append(box);
    });
    aboutEl.append(stats);

    const man = el('div', 'art-manifesto');
    man.append(el('div', 'art-eyebrow', '身份与认证 · CREDENTIALS'));
    const stmt = el('p', 'art-big-statement');
    profile.about.accreditations.forEach((a, i) => {
      const label = [a.platform, a.title].filter(Boolean).join(' ');
      const hl = el('span', 'art-hl ' + (i === 0 ? 'is-green' : i < 4 ? 'is-blue' : 'is-muted'), label);
      stmt.append(hl);
      if (i < profile.about.accreditations.length - 1) stmt.append(document.createTextNode('  '));
    });
    man.append(stmt);

    const navRow = el('div', 'art-nav-row');
    [
      ['workflow', 'SZL 影视工作流 →'],
      ...(profile.resume && $('#panel-resume') ? [['resume', '履历 →']] : []),
      ['credits', '参与项目 →'],
      ['contact', '合作联系 →']
    ].forEach(([tab, label]) => {
      const btn = el('button', '', label);
      btn.type = 'button';
      btn.onclick = () => switchProfileTab(tab);
      navRow.append(btn);
    });
    man.append(navRow);
    aboutEl.append(man);

    // ── WORKFLOW (Pure gallery white 6-step table + call-sheet tools) ─────────
    const wfEl = $('#panel-workflow');
    wfEl.innerHTML = '';
    const wfHead = el('div', 'art-page-head');
    const wfH2 = el('h2', '', 'SZL 影视工作流');
    wfH2.append(svgEl('0 0 420 18', 'art-under',
      '<path d="M4 12 C 110 3, 290 16, 416 7" fill="none" stroke="#004fe4" stroke-width="4" stroke-linecap="round"/>'
    ));
    wfHead.append(el('div', 'art-eyebrow', 'WORKFLOW & SKILL SYSTEM'), wfH2, el('p', '', profile.workflow.intro));
    wfEl.append(wfHead);

    const wfTable = el('div', 'art-table');
    profile.workflow.stages.forEach((st) => {
      const row = el('div', 'art-wf-row');
      row.append(el('span', 'art-wf-num', st.num), el('h3', '', st.title));
      const body = el('div', 'art-wf-body');
      body.append(el('p', '', st.desc));
      const tags = el('div', 'art-tags');
      st.tags.forEach((tg) => tags.append(el('span', '', tg)));
      body.append(tags);
      row.append(body);
      wfTable.append(row);
    });
    wfEl.append(wfTable);

    const toolsGrid = el('div', 'art-tools');
    profile.workflow.tools.forEach((tg) => {
      const col = el('div', 'art-tool-col');
      col.append(el('h4', '', tg.group), el('p', '', tg.items.join(' / ')));
      toolsGrid.append(col);
    });
    wfEl.append(toolsGrid);

    // ── RESUME (Pure gallery white Swiss call-sheet credits) ──────────────────
    const cvEl = $('#panel-resume');
    if (cvEl && profile.resume) {
      cvEl.innerHTML = '';
      const cvHead = el('div', 'art-page-head');
      cvHead.append(el('div', 'art-eyebrow', 'RESUME / CREDITS'), el('h2', '', '履历与经历'), el('p', '', id.name + '  ·  ' + id.roleZh + '  ·  ' + id.city));
      cvEl.append(cvHead);

      const cvTable = el('div', 'art-table');
      profile.resume.experience.forEach((exp) => {
        const row = el('div', 'art-cv-row');
        row.append(el('div', 'art-cv-period', exp.period));
        const body = el('div', 'art-cv-body');
        body.append(el('h3', '', exp.company), el('span', 'art-role-pill', exp.role));
        const ul = el('ul');
        exp.bullets.forEach((b) => ul.append(el('li', '', b)));
        body.append(ul);
        if (exp.creditAnchor) {
          const jmp = el('button', 'art-cv-jump', exp.creditLabel || '查看参与项目 →');
          jmp.type = 'button';
          jmp.onclick = () => {
            switchProfileTab('credits');
            chapters.group(exp.creditAnchor);
          };
          body.append(jmp);
        }
        row.append(body);
        cvTable.append(row);
      });
      cvEl.append(cvTable);

      const eduHead = el('div', 'art-eyebrow', '教育背景 · EDUCATION');
      eduHead.style.marginTop = '44px';
      cvEl.append(eduHead);
      const eduTable = el('div', 'art-table');
      profile.resume.education.forEach((ed) => {
        const row = el('div', 'art-cv-row');
        row.append(el('div', 'art-cv-period', ed.period));
        const body = el('div', 'art-cv-body');
        body.append(el('h3', '', ed.school), el('span', 'art-role-pill', ed.degree), el('p', 'art-edu-detail', ed.detail));
        row.append(body);
        eduTable.append(row);
      });
      cvEl.append(eduTable);
    }

    // ── CREDITS (Artem Dark Obsidian Window — 《异女》 = Poster Image Only!) ──
    const crEl = $('#panel-credits');
    crEl.innerHTML = '';
    if (profile.credits) {
      const win = el('div', 'art-dark-window');
      win.append(
        el('div', 'art-eyebrow', 'SELECTED CREDITS · COMPANY'),
        el('h2', '', profile.credits.headline),
        el('p', 'art-dark-intro', profile.credits.intro)
      );

      // Build video-only playlist for 《瞬创视界》 MVs (excludes poster-only 《异女》!)
      const videoCredits = [];
      const videoIndexMap = {};
      profile.credits.groups.forEach((grp) => {
        grp.items.forEach((it) => {
          if (it.type !== 'image' && it.videoUrl) {
            videoIndexMap[it.id] = videoCredits.length;
            videoCredits.push({ title: it.title + ' · ' + it.sub, url: it.videoUrl, poster: companyStills[it.stillKey] || '' });
          }
        });
      });

      profile.credits.groups.forEach((grp) => {
        const sec = el('section', 'art-credit-group');
        sec.id = 'credit-group-' + grp.id;
        const head = el('div', 'art-credit-head');
        head.append(el('h3', '', grp.company), el('span', '', grp.period + ' · ' + grp.role));
        sec.append(head);

        const grid = el('div', 'art-credit-grid');
        grp.items.forEach((it) => {
          const isImgOnly = it.type === 'image';
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'art-credit-card' + (isImgOnly ? ' art-poster-card' : '');
          const thumb = el('div', 'art-credit-thumb' + (it.portrait ? ' is-portrait' : ''));
          const img = document.createElement('img');
          img.draggable = false;
          const imgSrc = companyStills[it.stillKey] || '';
          img.src = imgSrc;
          img.alt = it.title;
          thumb.append(img);

          if (isImgOnly) {
            thumb.append(el('span', 'art-credit-icon', '⤢'));
            const meta = el('div', 'art-credit-meta');
            meta.append(el('strong', '', it.title));
            card.append(thumb, meta, el('span', 'art-credit-sub', it.sub));
            card.onclick = () => openPosterLightbox(imgSrc, it.title, it.sub);
          } else {
            thumb.append(el('span', 'art-credit-icon', '▶'));
            const meta = el('div', 'art-credit-meta');
            meta.append(el('strong', '', it.title), el('time', '', fmtTime(it.duration)));
            card.append(thumb, meta, el('span', 'art-credit-sub', it.sub));
            const pos = videoIndexMap[it.id] || 0;
            card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') schedulePrefetch(it.videoUrl, 350); });
            card.onclick = () => openCinemaPlaylist(videoCredits, pos, 0);
          }
          grid.append(card);
        });
        sec.append(grid);
        win.append(sec);
      });
      crEl.append(win);
    }

    // ── CONTACT (Artem Dark Obsidian Stage with neon-green SVG doodles) ───────
    const ctEl = $('#panel-contact');
    ctEl.innerHTML = '';
    const stage = el('div', 'art-dark-window art-contact-stage');
    stage.append(
      el('div', 'art-eyebrow', 'CONTACT & COLLABORATION'),
      el('h2', '', profile.contact.headline.replace('与商业','与\n商业')),
      el('p', 'art-dark-intro', profile.contact.lead)
    );

    const ctList = el('div', 'art-contact-list');
    profile.contact.direct.forEach((item) => {
      const row = item.copyable ? document.createElement('button') : document.createElement('div');
      row.className = 'art-contact-row';
      if (item.copyable) { row.type = 'button'; row.onclick = () => copyValue(item.value, () => chapters.copied(row)); }
      row.append(el('span', '', item.label), el('strong', '', item.value), el('em', '', item.copyable ? '点击复制' : ''));
      ctList.append(row);
    });
    stage.append(ctList);

    const socials = el('div', 'art-socials');
    profile.contact.socials.forEach((s) => {
      const a = document.createElement('a');
      a.href = s.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = s.label + ' ↗';
      socials.append(a);
    });
    stage.append(socials);
    ctEl.append(stage);
    chapters = window.DirectorChapters({root:profileSheet,profile,el,reduced});
  }

  function resetProfilePanels(keepTab) {
    PTABS.forEach((k) => {
      const p = $('#panel-' + k);
      if (!p) return;
      if (gsap) gsap.set(p, { clearProps: 'transform,opacity' });
      p.hidden = k !== keepTab;
    });
  }

  function switchProfileTab(tabKey, opts={}) {
    if (tabKey === 'resume' && (!profile?.resume || !$('#panel-resume'))) tabKey = 'about';
    const prevKey = activeProfileTab;
    const prevPanel = $('#panel-' + prevKey);
    const nextPanel = $('#panel-' + tabKey);
    if (tabKey === prevKey && !opts.immediate && nextPanel && !nextPanel.hidden) return;

    const dir = typeof opts.reverse === 'boolean'
      ? (opts.reverse ? -1 : 1)
      : (PTABS.indexOf(tabKey) >= PTABS.indexOf(prevKey) ? 1 : -1);

    if (tabTransition) {
      tabTransition.kill();
      tabTransition = null;
      resetProfilePanels(prevKey);
    }

    activeProfileTab = tabKey;
    $$('#profile-tabs button').forEach((b) => {
      const on = b.dataset.ptab === tabKey;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });

    const scrollTarget = () => {
      profileSheet.scrollTop = opts.reverse ? profileSheet.scrollHeight : 0;
    };

    if (!opts.immediate && gsap && !reduced.matches && prevPanel && nextPanel && prevPanel !== nextPanel && !prevPanel.hidden) {
      tabTransition = gsap.timeline({
        onComplete: () => {
          resetProfilePanels(tabKey);
          tabTransition = null;
        }
      })
        .to(prevPanel, { opacity: 0, y: -12 * dir, duration: 0.16, ease: 'power2.in' }, 0)
        .add(() => {
          prevPanel.hidden = true;
          gsap.set(prevPanel, { clearProps: 'transform,opacity' });
          scrollTarget();
          gsap.set(nextPanel, { opacity: 0, y: 16 * dir });
          nextPanel.hidden = false;
          chapters?.enter(tabKey);
          journey?.sync();
        })
        .to(nextPanel, { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' });
    } else {
      resetProfilePanels(tabKey);
      scrollTarget();
      chapters?.enter(tabKey);
      journey?.sync();
    }
  }

  function openProfile(tabKey, opts={}) {
    toggleZen(false);
    profileTransition?.kill();
    if (!inWorks) {
      setCoverProjecting(false);
    } else {
      gallery?.pause?.();
      if (screening && !inlineVideo.paused) { inlineVideo.pause(); trToggle.textContent = '▶'; }
    }
    cube.pause();
    const baseView = inWorks ? worksView : coverView;
    baseView.inert = true;
    if (gsap && !reduced.matches) {
      gsap.set(profileSheet, { opacity: 0, y: opts.reverse ? -20 : 28 });
    }
    profileSheet.hidden = false;
    switchProfileTab(tabKey || activeProfileTab || 'about', { immediate: true, reverse: Boolean(opts.reverse) });
    if (gsap && !reduced.matches) {
      profileTransition = gsap.timeline({
        onComplete: () => {
          gsap.set(profileSheet, { clearProps: 'transform,opacity' });
          gsap.set(baseView, { clearProps: 'transform,opacity' });
          profileTransition = null;
        }
      })
        .to(baseView, { scale: 0.985, opacity: 0.62, duration: 0.38, ease: 'power3.out' }, 0)
        .to(profileSheet, { opacity: 1, y: 0, duration: 0.44, ease: 'power3.out' }, 0);
    }
  }
  function closeProfile(opts={}) {
    if (profileSheet.hidden) return;
    profileTransition?.kill();
    tabTransition?.kill();
    tabTransition = null;
    const baseView = inWorks ? worksView : coverView;
    worksView.inert = coverView.inert = false;
    if (inWorks && wMode === 'cube' && !screening) cube.resume();
    if (inWorks && wMode === 'depth') gallery?.start?.();
    if (gsap && !reduced.matches) {
      if (!opts.skipBase) gsap.set(baseView, { opacity: 0.72, scale: 0.988 });
      profileTransition = gsap.timeline({
        onComplete: () => {
          profileSheet.hidden = true;
          gsap.set(profileSheet, { clearProps: 'transform,opacity' });
          if (!opts.skipBase) gsap.set(baseView, { clearProps: 'transform,opacity' });
          profileTransition = null;
          journey?.sync();
        }
      })
        .to(profileSheet, { opacity: 0, y: opts.reverse ? 22 : -22, duration: 0.34, ease: 'power3.inOut' }, 0);
      if (!opts.skipBase) {
        profileTransition.to(baseView, { opacity: 1, scale: 1, duration: 0.40, ease: 'power3.out' }, 0.04);
      }
    } else {
      profileSheet.hidden = true;
      journey?.sync();
    }
  }

  // Button bindings
  function showChrome(show){
    coverView.classList.toggle('is-first-visit',!show);
    $$('.cover-rail',coverView).forEach(n=>{
      n.inert=!show;n.setAttribute('aria-hidden',String(!show))
    });
    journey?.sync()
  }
  function flipChrome(){showChrome(coverView.classList.contains('is-first-visit'))}
  coverView.addEventListener('click',e=>{
    if(e.target.closest('button,input,.stage-player')||screening)return;
    flipChrome()
  });
  $('#cover-screen').onclick=()=>openInlinePlayer(coverReel[coverIdx]||items[0]);
  $('#btn-enter').onclick=()=>enterWorks();
  $('#cube-wall').onclick=()=>route('depth');
  $('#btn-back-cover').onclick = backToCover;
  const btnNavWorks = $('#btn-nav-works');
  if (btnNavWorks) btnNavWorks.onclick = () => { selectCategory('all'); };
  $('#btn-dossier').onclick = () => openProfile('about');
  $('#btn-works-contact').onclick = () => openProfile('contact');
  $$('[data-profile-tab]').forEach((b) => b.onclick = () => openProfile(b.dataset.profileTab));
  $$('#profile-tabs button').forEach((b) => b.onclick = () => switchProfileTab(b.dataset.ptab));
  $('#btn-close-profile').onclick = closeProfile;
  $('#btn-profile-home').onclick=()=>{backToCover();closeProfile({skipBase:true})};
  $$('#mode-tabs button').forEach((b) => b.onclick = () => setWorksMode(b.dataset.wmode));
  $('#btn-prev').onclick = () => gallery?.shift?.(-1);
  $('#btn-next').onclick = () => gallery?.shift?.(1);
  $('#btn-play').onclick = () => openInlinePlayer(activeFilm);
  $('#btn-zen').onclick = () => toggleZen();
  $('#zen-restore').onclick = () => toggleZen(false);
  $('#mini-btn').onclick = () => openInlinePlayer(previewFilm);
  $('#mini-inline').onclick = () => openInlinePlayer(previewFilm);
  $('#mini-fs').onclick = () => openFullscreen(previewFilm, 0);
  $('#tr-prev').onclick=()=>switchFilm(-1);
  $('#tr-next').onclick=()=>switchFilm(1);
  $('#tr-close').onclick = closeInlinePlayer;
  $('#sp-retry').onclick = () => openInlinePlayer(activeFilm);
  $('#tr-toggle').onclick = () => {
    if (inlineVideo.paused) { inlineVideo.play().catch(() => {}); trToggle.textContent = '❚❚'; }
    else { inlineVideo.pause(); trToggle.textContent = '▶'; }
  };
  $('#tr-mute').onclick = () => {
    inlineVideo.muted = !inlineVideo.muted;
    trMute.textContent = inlineVideo.muted ? '×' : '♪';
  };
  $('#tr-fs').onclick = () => openFullscreen(activeFilm, inlineVideo.currentTime || 0);

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.altKey || e.metaKey || e.ctrlKey || cinema.open || posterLightbox.open || e.target === ilScrub) return;
    if (e.key === 'Escape') {
      if (!profileSheet.hidden) closeProfile();
      else if (screening) closeInlinePlayer();
      else if (worksView.classList.contains('is-zen')) toggleZen(false);
      else if (inWorks) backToCover();
    } else if(!profileSheet.hidden)return;
    else if(e.key.toLowerCase()==='h'){
      if(inWorks||screening)toggleZen();else flipChrome()
    }else if(!inWorks){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        const d=e.key==='ArrowLeft'?-1:1;
        if(screening)switchFilm(d);
        else {setCoverPreview((coverIdx+d+coverReel.length)%coverReel.length);setCoverProjecting(true)}
      }else if((e.key==='Enter'||e.key===' ')&&e.target===document.body){
        e.preventDefault();if(screening)trToggle.click();else coverScreen.click()
      }
    }else if(inWorks && e.key === 'ArrowRight'){
      e.preventDefault();
      if (screening) $('#tr-next').click();
      else if (wMode==='depth')gallery?.shift?.(1);else if(wMode==='cube')cube.step(1,true);
    } else if (inWorks && e.key === 'ArrowLeft') {
      e.preventDefault();
      if (screening) $('#tr-prev').click();
      else if (wMode==='depth')gallery?.shift?.(-1);else if(wMode==='cube')cube.step(-1,true);
    } else if (inWorks && e.key === ' ' && e.target === document.body) {
      e.preventDefault();
      if (screening) $('#tr-toggle').click();
      else if(wMode==='depth'||wMode==='cube')openInlinePlayer(activeFilm);
    }
  });

  function route(key,reverse=false){
    if(screening)closeInlinePlayer();
    if(key==='depth'&&!ensureGallery())key='wall';
    if(key==='cube'&&reverse&&!cubeList.length)key='cover';
    if(!['cover','wall','cube','depth','index'].includes(key)){
      if(profileSheet.hidden)openProfile(key,{reverse});
      else switchProfileTab(key,{reverse});
      return
    }
    if(!profileSheet.hidden)closeProfile({reverse});
    if(key==='cover'){backToCover();return}
    if(!inWorks)enterWorks(key,reverse);
    else setWorksMode(key,reverse,{dir:reverse?-1:1});
  }
  function getState(){
    const key=!profileSheet.hidden?activeProfileTab:!inWorks?'cover':wMode;
    const scroller=!profileSheet.hidden?profileSheet:(key==='wall'?wallView:key==='index'?indexView:null);
    return {key,scroller,hide:screening||worksView.classList.contains('is-zen'),
      controls:!coverView.classList.contains('is-first-visit'),
      progress:key==='depth'?(gallery?.getActiveSlot()||0)/Math.max(1,visibleList.length-1):key==='cube'?Math.min(1,cube.getSlot()/2):0}
  }
  function takeWheel(dir,amount,source){
    if(posterLightbox.open){posterLightbox.close();return true}
    if(cinema.open||screening&&profileSheet.hidden){
      const v=cinema.open?cinVideo:inlineVideo;
      if(Number.isFinite(v.duration))v.currentTime=clamp(v.currentTime+dir*(source==='key'?10:clamp(amount/20,1,9)),0,v.duration);
      return true;
    }
    return false
  }
  // Boot pure minimal Cover
  buildCatTabs();
  renderProfile();
  initCoverGrain();
  setCoverPreview(0, true);
  schedulePrefetch(mediaUrl(coverReel[0] || items[0]), 800);
  const warmCube = () => { if (!inWorks && !screening) cube.warm(cubeList); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => setTimeout(warmCube, 600), { timeout: 2200 });
  else setTimeout(warmCube, 900);
  initCoverInteractions();
  expose();
  const aboutScene=window.DirectorScene(profileSheet,profile,()=>route('depth'));
  styleProfile=()=>{if(profileSheet.hidden)return; if(activeProfileTab==='about')aboutScene(); else if(activeProfileTab==='resume')chapters?.timeline?.()};
  journey=window.ScreenJourney({
    state:getState,go:route,styleProfile,overlay:takeWheel,
    layout:()=>inWorks&&wMode!=='cube'?wMode:webglFailed?'wall':'depth',
    multiDepth:()=>visibleList.length>1,
    step(key,dir,source){
      if(key==='depth')return gallery?.shift(dir);
      if(key==='cube'){
        // Direct wheel interaction can explore every face. Outside the
        // object, three turns are enough to continue the page tour.
        const direct=source==='wheel'&&$('.cube-hit',cubeDeck).matches(':hover');
        if(!direct&&dir>0&&cube.getSlot()>=Math.min(2,cubeList.length-1))return false;
        return cube.step(dir)
      }
      return false
    }
  });
  journey.sync();
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&!inWorks&&!screening&&profileSheet.hidden)showChrome(true)
  });
  let startX=0,startY=0,suppress=false;
  coverScreen.addEventListener('touchstart',e=>{const p=e.touches[0];startX=p.clientX;startY=p.clientY;suppress=false},{passive:true});
  coverScreen.addEventListener('touchend',e=>{
    const p=e.changedTouches[0],d=startX-p.clientX;
    if(Math.abs(d)>34&&Math.abs(d)>Math.abs(startY-p.clientY)){
      suppress=true;setCoverPreview((coverIdx+Math.sign(d)+coverReel.length)%coverReel.length,false);setCoverProjecting(true);
      setTimeout(()=>suppress=false,480)
    }
  },{passive:true});
  coverScreen.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){inlineVideo.pause();cinVideo.pause()}});
  

  let repaint = 0;
  new ResizeObserver(() => {
    clearTimeout(repaint);
    if (!inWorks) repaint = setTimeout(expose, 90);
    if (screening) sizePlayerFrame(activeFilm);
  }).observe(document.documentElement);
})();
