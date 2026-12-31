// Draws the island: ground, sea, light and camera. Which tile is what comes from Blood.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as models from './models.js';
import { LANDS } from './battles.js';

// Soft shadow edges from 4 samples instead of 25: on the ground this runs for every pixel.
{
  const all = THREE.ShaderChunk.shadowmap_pars_fragment, from = all.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), to = all.indexOf('#elif', from + 5);
  if (from > 0 && to > 0) THREE.ShaderChunk.shadowmap_pars_fragment = `${all.slice(0, from)}#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 texel = 1. / shadowMapSize, cell = shadowCoord.xy * shadowMapSize - .5, part = fract(cell), at = (floor(cell) + .5) * texel;
      shadow = mix(mix(texture2DCompare(shadowMap, at, shadowCoord.z), texture2DCompare(shadowMap, at + vec2(texel.x, 0.), shadowCoord.z), part.x),
        mix(texture2DCompare(shadowMap, at + vec2(0., texel.y), shadowCoord.z), texture2DCompare(shadowMap, at + texel, shadowCoord.z), part.x), part.y);
    ${all.slice(to)}`;
}

export const T = { VOID: 0, PLAIN: 1, FOREST: 2, HILL: 3, PEAK: 4, WATER: 5, BRIDGE: 6, MINE: 7, BASE: 8 };

export function createWorld({ cols, rows, base, count }, canvas) {
  const SQ3 = Math.sqrt(3), CX = SQ3 * (cols - .5) / 2, CZ = 1.5 * (rows - 1) / 2;
  const xOf = (i) => SQ3 * (i % cols + .5 * (Math.floor(i / cols) & 1)) - CX;
  const zOf = (i) => 1.5 * Math.floor(i / cols) - CZ;

  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffffff', 38, 95);
  const camera = new THREE.PerspectiveCamera(38, 1, .5, 220);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: .08, minDistance: 8, maxDistance: 46, minPolarAngle: .25, maxPolarAngle: 1.2, screenSpacePanning: false, zoomToCursor: true });
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .35, .6, 1);
  // The glow is blurred anyway, so a small picture is enough.
  const sizeBloom = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => sizeBloom(w / 4, h / 4);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // Light and sky
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 18, bottom: -18, near: 1, far: 90 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);
  // Smooth noise for the ground and the mist, looked up instead of worked out for every pixel.
  const grain = new THREE.DataTexture(Uint8Array.from({ length: 65536 }, () => Math.random() * 256), 256, 256, THREE.RedFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = grain.minFilter = THREE.LinearFilter; grain.needsUpdate = true;
  const NOISE = 'uniform sampler2D grain; float n(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return texture2D(grain,(i+f+.5)/256.).r; }', FINISH = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const time = { value: 0 }, wind = { value: 0 };
  const skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top,low; uniform float night;
      void main(){ vec3 n=normalize(d); vec3 c=mix(low,top,smoothstep(-.02,.45,n.y));
      vec3 g=floor(n*140.); float h=fract(sin(dot(g,vec3(12.99,78.23,37.7)))*43758.5);
      c+=night*step(.997,h)*smoothstep(.05,.3,n.y)*.9; gl_FragColor=vec4(c,1.);${FINISH}}`,
  })); dome.renderOrder = 2; scene.add(dome);

  // Sea and river share one surface; a texture holds the distance to land for foam and shallows.
  const SW = 68, SH = 44, TW = 272, TH = 176;
  const shore = new THREE.DataTexture(new Uint8Array(TW * TH), TW, TH, THREE.RedFormat);
  shore.magFilter = shore.minFilter = THREE.LinearFilter;
  shore.unpackAlignment = 1;
  const seaU = { grain: { value: grain }, dry: { value: 0 }, time, shore: { value: shore }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, haze: { value: scene.fog.color } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: seaU,
    vertexShader: 'varying vec3 w; varying float depth; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 v=viewMatrix*p; depth=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `varying vec3 w; varying float depth; uniform float time,dry; uniform sampler2D shore; uniform vec3 deep,shallow,foam,haze;
      ${NOISE}
      void main(){ vec2 uv=w.xz/vec2(${SW}.,${SH}.)+.5; float s=texture2D(shore,clamp(uv,0.,1.)).r;
      vec3 c; if(dry<.5){ float a=n(w.xz*1.3+vec2(time*.25,time*.4)), b=n(w.xz*2.7-vec2(time*.35,-time*.3));
      c=mix(deep,shallow,clamp(s*.95+(a-.5)*.18,0.,1.));
      float wave=sin((s*13.)-time*1.6+a*3.);
      float f=smoothstep(.93,.98,s+b*.05)+smoothstep(.86,1.,wave)*smoothstep(.55,.9,s)*.45;
      f+=smoothstep(.8,.95,a*b*1.35)*.22; c=mix(c,foam,clamp(f,0.,1.)*.75); }
      else { float d=n(w.xz*.12+n(w.xz*.05)*3.), rip=sin(w.x*1.1+w.z*2.6+n(w.xz*.35)*7.); c=mix(deep,shallow,clamp(d*1.1+rip*.05+s*.25,0.,1.)); c=mix(c,foam,smoothstep(.6,.9,d)*.4+smoothstep(.75,1.,s)*.25); }
      gl_FragColor=vec4(mix(c,haze,smoothstep(38.,95.,depth)),1.);${FINISH}}`,
  }));
  sea.position.y = -.24; sea.renderOrder = 1;
  scene.add(sea);

  // Fog of war. A small picture of the island says how thick it is at each spot; the ground, the
  // trees and two drifting sheets of mist all read it.
  const FS = 4, paper = document.createElement('canvas'); paper.width = SW * FS; paper.height = SH * FS;
  const ink = paper.getContext('2d'), veil = new THREE.CanvasTexture(paper);
  veil.flipY = false; veil.generateMipmaps = false; veil.minFilter = THREE.LinearFilter;
  const mistColor = new THREE.Color(), fogU = { veil: { value: veil }, mist: { value: mistColor } };
  const thick = new Float32Array(count), wanted = new Float32Array(count);
  let fogMoves = false;
  function drawVeil() {
    ink.globalCompositeOperation = 'source-over'; ink.fillStyle = '#000'; ink.fillRect(0, 0, paper.width, paper.height);
    ink.globalCompositeOperation = 'lighten';
    for (let i = 0; i < count; i++) {
      if (thick[i] < .01) continue;
      const v = Math.round(thick[i] * 255), x = (xOf(i) + SW / 2) * FS, y = (zOf(i) + SH / 2) * FS;
      ink.fillStyle = `rgb(${v},${v},${v})`; ink.beginPath();
      for (let k = 0; k < 6; k++) ink.lineTo(x + Math.sin(k * Math.PI / 3) * 1.08 * FS, y + Math.cos(k * Math.PI / 3) * 1.08 * FS);
      ink.fill();
    }
    veil.needsUpdate = true;
  }
  /// `seen` holds 1 for every cell in view; null lifts the fog from the whole island.
  /// With `wave` the fog leaves the hall's surroundings first and the far side last, as if pushed by the light.
  const late = new Float32Array(count); let heart = base;
  function setSeen(seen, now, wave) {
    for (let i = 0; i < count; i++) late[i] = wave ? Math.hypot(xOf(i) - xOf(heart), zOf(i) - zOf(heart)) * .075 : 0;
    for (let i = 0; i < count; i++) { wanted[i] = seen && map.tiles[i] !== T.VOID && !seen[i] ? 1 : 0; if (now) thick[i] = wanted[i]; }
    if (now) drawVeil(); else fogMoves = true;
  }
  function stepFog(dt) {
    if (!fogMoves) return;
    fogMoves = false;
    for (let i = 0; i < count; i++) { const d = wanted[i] - thick[i]; if (!d) continue; if (late[i] > 0) { late[i] -= dt; fogMoves = true; continue; } thick[i] = Math.abs(d) < .03 ? wanted[i] : thick[i] + d * Math.min(1, dt * 5); fogMoves = true; }
    drawVeil();
  }
  const foggy = (s) => {
    Object.assign(s.uniforms, fogU);
    s.vertexShader = 'varying vec2 vLand;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 land = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        land = instanceMatrix * land;
      #endif
      vLand = (modelMatrix * land).xz;`);
    s.fragmentShader = 'varying vec2 vLand; uniform sampler2D veil; uniform vec3 mist;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float hid = texture2D(veil, vLand / vec2(${SW}., ${SH}.) + .5).r;
      outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.3, .5, .2))) * .42 + mist * .2, hid * .85);
      #include <opaque_fragment>`);
  };
  const sheets = [.95, 1.7].map((y, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...fogU, time, grain: { value: grain } },
      vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float time; uniform sampler2D veil; uniform vec3 mist;
        ${NOISE}
        void main(){ float v=texture2D(veil,p/vec2(${SW}.,${SH}.)+.5).r; if(v<.02) discard;
          vec2 q=p*.42+vec2(time*${k ? '.09' : '-.06'},time*.045); float c=n(q)*.6+n(q*2.3+7.)*.4;
          gl_FragColor=vec4(mist*(.85+c*.3),smoothstep(.1,.9,v)*smoothstep(.18,.8,c)*${k ? '.5' : '.62'});
          ${FINISH}}`,
    }));
    m.position.y = y; m.renderOrder = 5; scene.add(m);
    return m;
  });

  // Shared materials and shapes
  const solid = (sway = 0) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    m.onBeforeCompile = (s) => {
      foggy(s);
      if (!sway) return;
      s.uniforms.time = wind;
      s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += sin(time*1.7+instanceMatrix[3].x*.9+instanceMatrix[3].z*.6)*${sway.toFixed(3)}*position.y*position.y;`);
    };
    m.customProgramCacheKey = () => `sway${sway}`;
    return m;
  };
  const still = solid(), leafy = solid(.055), grassy = solid(1.1), reedy = solid(.35);
  const glow = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, flatShading: true, roughness: .3, metalness: .2 });
  const goldMat = glow('#ffb52e', .55), windowMat = glow('#ffc766', .2);
  const shapes = { pine: models.pine(), oak: models.oak(), dead: models.deadTree(), tuft: models.tuft(), flower: models.flower(), stone: models.stone(), cypress: models.cypress(), olive: models.olive(), tent: models.persianTent(), hut: models.hut(), burnt: models.burntHut(), boar: models.boar(), autumnOak: models.autumnOak(), larch: models.larch(), ovoo: models.ovoo(), cairn: models.cairn(), bones: models.bones(), jinBanner: models.jinBanner(), romanRuin: models.romanRuin(), wheel: models.brokenWheel(), peak: models.peak(), rock: models.mineRock(), gold: models.crystals(), bridge: models.bridge(), torch: models.torch(), cliff: models.cliff(), reed: models.reed(), lily: models.lily(), bush: models.bush(), mushroom: models.mushroom(), log: models.log(), grave: models.grave(), ruin: models.ruin(), wheat: models.wheat(), fence: models.fence() };
  const capShape = new THREE.CylinderGeometry(.94, 1.003, .1, 6), bodyShape = new THREE.CylinderGeometry(1.003, 1.003, 1, 6);
  const plain = () => { const m = new THREE.MeshLambertMaterial({ flatShading: true }); m.onBeforeCompile = foggy; return m; };
  const capMat = plain(), bodyMat = plain();
  const flat = new THREE.CircleGeometry(.86, 6, Math.PI / 6).rotateX(-Math.PI / 2);
  const overlay = (opacity, order) => { const m = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }), count); m.count = 0; m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };
  const marks = overlay(.62, 2);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.84, .97, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, depthWrite: false }));
  ring.visible = false; ring.renderOrder = 4;
  scene.add(ring);

  // The village stands on the same cell in every map; a duel has one more across the field.
  const halls = [[models.townHall(), models.townWindows()], [models.temple(), models.templeLight()], [models.praetorium(), models.praetoriumLight()], [models.khanTent(), models.khanLight()], [models.greatHouse(), models.greatLight()]];
  const flames = [], flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.7, .4) });
  const raise = () => {
  const village = new THREE.Group(), hall = new THREE.Mesh(halls[0][0], still), panes = new THREE.Mesh(halls[0][1], windowMat);
  hall.castShadow = hall.receiveShadow = true;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.42, .24, 8, 1).translate(.21, 0, 0), new THREE.MeshLambertMaterial({ color: '#f2b84b', side: THREE.DoubleSide }));
  village.add(hall, panes, cloth); scene.add(village);
  for (const [x, z] of [[-.5, .72], [.5, .72]]) {
    const post = new THREE.Mesh(shapes.torch, still); post.position.set(x, .1, z);
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(.06).scale(1, 1.6, 1), flameMat); f.position.set(x, .68, z);
    flames.push(f); village.add(post, f);
  }
  return { village, hall, panes, cloth };
  };
  let razed = null; const villages = [raise(), raise()], { village } = villages[0]; villages[1].village.visible = false;
  // The Gate of the Dead: two old stones that glow in the colour of whoever holds them.
  const gateGlow = new THREE.MeshBasicMaterial({ color: '#8a5cff' }), gate = new THREE.Group(); gate.visible = false; scene.add(gate);
  { const stones = new THREE.Mesh(models.gateStones(), still), runes = new THREE.Mesh(models.gateRunes(), gateGlow); stones.castShadow = stones.receiveShadow = true; gate.add(stones, runes); }
  const hearth = new THREE.PointLight('#ff9a45', 0, 11, 1.6); hearth.position.set(0, 1.3, 1.2);
  village.add(hearth);

  const cloudMat = new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .9, fog: true });
  const cloudShape = models.cloud(), clouds = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(cloudShape, cloudMat), side = i % 3;
    m.position.set(-45 + i * 11, 5 + (i % 4), side === 0 ? -24 - i : side === 1 ? -32 : -40);
    m.scale.setScalar(1.3 + (i % 3) * .5); clouds.push(m); scene.add(m);
  }

  // Fireflies
  const flies = new THREE.BufferGeometry(), FN = 150, flyAt = new Float32Array(FN * 3);
  for (let i = 0; i < FN; i++) { flyAt[i * 3] = (Math.random() - .5) * 40; flyAt[i * 3 + 1] = .5 + Math.random() * 1.6; flyAt[i * 3 + 2] = (Math.random() - .5) * 20; }
  flies.setAttribute('position', new THREE.BufferAttribute(flyAt, 3));
  const flyU = { time, night: skyU.night };
  const swarm = new THREE.Points(flies, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: flyU,
    vertexShader: `uniform float time,night; varying float a; void main(){ vec3 p=position; float k=p.x*7.+p.z*3.;
      p.x+=sin(time*.5+k)*.7; p.y+=sin(time*.9+k*2.)*.3; p.z+=cos(time*.4+k)*.7; a=night*(.35+.65*pow(max(0.,sin(time*1.3+k*5.)),2.));
      vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=95./-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.6,1.9,.6),a*smoothstep(.5,.05,d));' + FINISH + '}',
  })); scene.add(swarm);

  // Rain, falling around wherever the camera looks, and what the wind carries: leaves or dust.
  const wetU = { time: wind, center: { value: new THREE.Vector3() }, on: { value: 0 }, night: skyU.night };
  const RN = 850, drops = new THREE.BufferGeometry(), dropAt = new Float32Array(RN * 6), dropEnd = new Float32Array(RN * 2);
  for (let i = 0; i < RN; i++) { const p = [Math.random(), Math.random(), Math.random()]; dropAt.set([...p, ...p], i * 6); dropEnd[i * 2 + 1] = 1; }
  drops.setAttribute('position', new THREE.BufferAttribute(dropAt, 3)); drops.setAttribute('end', new THREE.BufferAttribute(dropEnd, 1));
  const rain = new THREE.LineSegments(drops, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: wetU,
    vertexShader: `attribute float end; uniform float time,on; uniform vec3 center; varying float a; void main(){ vec3 p=vec3((position.x-.5)*46.,mod(position.y*16.-time*(19.+position.z*5.),16.),(position.z-.5)*34.);
      p.y+=end*.62; p.x+=p.y*.16; p+=vec3(center.x,0.,center.z); a=on*(.34+.3*position.x)*(.35+.65*end); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: 'uniform float night; varying float a; void main(){ gl_FragColor=vec4(mix(vec3(.82,.9,1.),vec3(.45,.55,.8),night),a);' + FINISH + '}',
  })); rain.frustumCulled = false; rain.renderOrder = 7; rain.visible = false; scene.add(rain);
  const LN = 110, blown = new THREE.BufferGeometry(), blownAt = new Float32Array(LN * 3); for (let i = 0; i < LN * 3; i++) blownAt[i] = Math.random();
  blown.setAttribute('position', new THREE.BufferAttribute(blownAt, 3));
  const driftU = { time: wind, center: wetU.center, on: { value: 0 }, dust: { value: 0 }, night: skyU.night };
  const drift = new THREE.Points(blown, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: driftU,
    vertexShader: `uniform float time,on,dust; uniform vec3 center; varying float a,spin,kind; void main(){ float go=time*(1.6+position.z*1.4+dust*2.2);
      vec3 p=vec3(mod(position.x*44.+go,44.)-22.,.25+position.y*(3.2-dust*1.6)+sin(time*1.7+position.x*40.)*.35,(position.z-.5)*30.+sin(time*.7+position.y*30.)*.9)+vec3(center.x,0.,center.z);
      spin=time*(1.5+position.y*3.)+position.x*30.; kind=position.y; a=on*smoothstep(22.,16.,abs(p.x-center.x)); vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=mix(150.,1500.*(.4+position.x),dust*step(.25,position.z))/-v.z; gl_Position=projectionMatrix*v; a*=mix(1.,.13,dust*step(.25,position.z)); if(dust*step(.25,position.z)>.5) kind=2.; }`,
    fragmentShader: `uniform float night; varying float a,spin,kind; void main(){ vec2 p=gl_PointCoord-.5; vec3 c;
      if(kind>1.5){ c=vec3(.9,.75,.5); gl_FragColor=vec4(c*(1.-night*.75),a*smoothstep(.5,.0,length(p))); }
      else { p=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p; p.y/=max(.25,abs(cos(spin*.7))); if(length(vec2(p.x*1.1,p.y*2.3))>.45) discard; c=mix(vec3(.72,.3,.1),vec3(.85,.62,.16),kind); gl_FragColor=vec4(c*(1.-night*.7),a); }
      ${FINISH}}`,
  })); drift.frustumCulled = false; drift.renderOrder = 7; drift.visible = false; scene.add(drift);
  let sky = 'clear', haze = 0, sink = 0, sinkGoal = 0, bridges = null, fallen = new Map(), wet = 0, blow = 0, omen = 0, omenGoal = 0;

  let world = null, map = null, tops = null, caps = null, trees = new Map(), veins = null;
  const dummy = new THREE.Object3D(), color = new THREE.Color(), other = new THREE.Color();

  let land = LANDS[0], landId = 0, gfx = { shadows: true, details: true, motion: true, weather: true, moments: true, glow: true, smooth: true, limit: false };
  const TREES = new Set(['pine', 'oak', 'cypress', 'olive', 'autumnOak', 'larch', 'dead']), DECOR = new Set(['tuft', 'flower', 'lily', 'mushroom', 'log', 'reed', 'bush', 'stone', 'wheat', 'fence', 'grave', 'ruin', 'tent', 'wheel', 'hut', 'burnt', 'boar', 'ovoo', 'cairn', 'bones', 'jinBanner', 'romanRuin']);
  /// `sides` tells where each hall stands, whose it is and its colour; `gated` puts the gate in the middle.
  function build(newMap, seed, battle = 0, sides = [{ cell: base, host: battle }], gated = null) {
    land = LANDS[battle]; if (gated) land = { ...land, town: 0 }; landId = battle; seaU.dry.value = land.dry; light();
    villages.forEach((v, i) => { const s = sides[i]; razed = null; v.panes.visible = v.cloth.visible = true; v.hall.rotation.set(0, 0, 0); v.hall.position.y = 0; v.level = 0; v.village.visible = !!s; if (!s) return; v.cell = s.cell; v.hall.geometry = halls[s.host][0]; v.panes.geometry = halls[s.host][1]; v.cloth.position.set(...LANDS[s.host].flagAt); v.cloth.material.color.set(s.color ?? LANDS[s.host].flag); });
    gate.visible = !!gated;
    map = { ...newMap, tiles: newMap.tiles.slice() };
    trees = new Map(); veins = null; bridges = null; fallen = new Map(); sink = sinkGoal = 0; settled = performance.now() + 2500;
    if (world) { scene.remove(world); world.traverse((o) => o.isInstancedMesh && o.dispose()); }
    world = new THREE.Group();
    let s = seed * 7919 + 13;
    const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    tops = new Float32Array(count);
    const put = {}, add = (kind, x, y, z, size, tint, turn = rnd() * 6.28, tall = 1) => (put[kind] ??= []).push([x, y, z, size, tint, turn, here, tall]);
    let here = 0;
    const s0 = seed % 17;
    // Neighbours counter-clockwise from the east, -1 beyond the edge, as in hex.blood.
    const around = (i) => { const c = i % cols, r = Math.floor(i / cols), o = r & 1; return [[1, 0], [o, -1], [o - 1, -1], [-1, 0], [o - 1, 1], [o, 1]].map(([a, b]) => c + a < 0 || c + a >= cols || r + b < 0 || r + b >= rows ? -1 : (r + b) * cols + c + a); };
    const solidCells = [];
    for (let i = 0; i < count; i++) {
      const t = map.tiles[i], up = map.lift[i] / 200;
      tops[i] = t === T.WATER || t === T.VOID ? -.24 : t === T.BRIDGE ? .06 : t === T.HILL ? .95 + up * .35 : t === T.PEAK ? .6 : t === T.BASE ? .12 : .04 + up * .16;
      if (t !== T.VOID) solidCells.push(i);
    }
    const ground = solidCells.filter((i) => map.tiles[i] !== T.WATER && map.tiles[i] !== T.BRIDGE);
    caps = new THREE.InstancedMesh(capShape, capMat, ground.length);
    const bodies = new THREE.InstancedMesh(bodyShape, bodyMat, ground.length);
    caps.userData = { cells: ground, bodies };
    ground.forEach((i, k) => {
      const t = map.tiles[i], x = xOf(i), z = zOf(i), y = tops[i];
      here = i;
      // The east belongs to the dead: colour drains away towards the horde's side.
      const east = THREE.MathUtils.smoothstep(i % cols + rnd() * 1.6, 19.5, 23), town = land.town ? Math.hypot(x - xOf(land.town), z - zOf(land.town)) : 99;
      const home = Math.min(...sides.map((s) => Math.hypot(x - xOf(s.cell), z - zOf(s.cell)))), rot = gated ? THREE.MathUtils.smoothstep(6 - Math.hypot(x - (xOf(gated[0]) + xOf(gated[1])) / 2, (z - zOf(gated[0])) * .6) + rnd() * .8, .3, 4.2) * .75 : land.town ? THREE.MathUtils.smoothstep(6.6 - town + rnd() * .8, .6, 3.4) * .62 : east;
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.position.set(x, y - .05, z); dummy.updateMatrix(); caps.setMatrixAt(k, dummy.matrix);
      dummy.scale.set(1, y + 1.4, 1); dummy.position.set(x, (y - .1 - 1.5) / 2, z); dummy.updateMatrix(); bodies.setMatrixAt(k, dummy.matrix);
      const by = around(i), coast = by.some((n) => n < 0 || map.tiles[n] === T.VOID || map.tiles[n] === T.WATER);
      color.set(t === T.HILL ? land.hill : t === T.PEAK ? '#8b8a78' : t === T.FOREST ? land.forest : t === T.MINE ? land.mine : t === T.BASE ? land.base : land.plain);
      if (coast && t === T.PLAIN) color.lerp(other.set(land.beach), .5);
      // Broad patches of lighter and darker grass instead of a checkerboard.
      color.multiplyScalar(.96 + Math.sin(x * .55 + s0) * Math.cos(z * .7 - s0) * .1 + rnd() * .06).lerp(other.set('#5a4f5e'), rot * .85); caps.setColorAt(k, color);
      color.set(t === T.HILL ? land.hillSide : land.side).multiplyScalar(.85 + rnd() * .3).lerp(other.set('#3c3342'), rot * .8); bodies.setColorAt(k, color);
      const spot = (r) => { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
      if (t === T.FOREST) for (let j = 0, n = 5 + (rnd() * 3 | 0); j < n; j++) {
        const a = j / n * 6.28 + rnd() * .5, d = .52 + rnd() * .2, kind = rot > .4 ? 'dead' : land.trees[rnd() < .68 ? 0 : 1];
        add(kind, x + Math.cos(a) * d, y, z + Math.sin(a) * d, .72 + rnd() * .5, color.setHSL(0, 0, .82 + rnd() * .18).getHex());
      }
      // Rock faces wherever high ground drops away: this is what has to be climbed.
      if (t === T.HILL) by.forEach((n, dir) => {
        if (n >= 0 && (map.tiles[n] === T.HILL || map.tiles[n] === T.PEAK)) return;
        const low = n < 0 ? -.24 : Math.max(-.24, tops[n]), a = -dir * Math.PI / 3, tall = y - low - .03;
        add('cliff', x + Math.cos(a) * .86, low - .02, z + Math.sin(a) * .86, 1, color.setHSL(0, 0, .86 + rnd() * .14).multiply(other.set(land.cliff)).lerp(other.set('#6a5d72'), rot * .6).getHex(), Math.PI / 2 - a, tall);
      });
      if (t === T.PLAIN && coast && rot < .5) by.forEach((n, dir) => {
        if (n < 0 || map.tiles[n] !== T.WATER || rnd() > .55) return;
        const a = -dir * Math.PI / 3 + (rnd() - .5) * .5; add('reed', x + Math.cos(a) * .8, y - .03, z + Math.sin(a) * .8, .8 + rnd() * .5);
      });
      if (t === T.FOREST && rot < .4 && !land.arid) { if (rnd() < .5) { const [a, b] = spot(.5); add('mushroom', a, y, b, .9 + rnd() * .6); } if (rnd() < .22) { const [a, b] = spot(.4); add('log', a, y, b, 1); } }
      // The town on its hill: round houses, some of them burnt, around the boar standard.
      if (land.town && t === T.HILL && town < 5.4) {
        if (i === land.town) add('boar', x, y, z - .5, 1.25, undefined, .5);
        else if (rnd() < .6) { const a = rnd() * 6.28; add(rnd() < .68 ? 'hut' : 'burnt', x + Math.cos(a) * .4, y, z + Math.sin(a) * .4, .85 + rnd() * .35, undefined, (rnd() - .5) * 2); }
      }
      // The passes: stones piled by travellers, and what the lost army left behind.
      if (land.pass && t === T.PLAIN && home > 3) {
        const walls = by.filter((n) => n >= 0 && map.tiles[n] === T.PEAK).length;
        if (rnd() < walls * .45) add('ovoo', x - .52, y, z - .42, 1.05);
        else if (i % cols > 11 && rnd() < .3) { const [a, b] = spot(.5), what = rnd(); add(what < .6 ? 'bones' : what < .85 ? 'jinBanner' : 'wheel', a, y, b, .9 + rnd() * .35); }
      }
      if (t === T.PLAIN && rot > .5 && land.arid) { const pickOne = rnd(); if (pickOne < .3) { const [a, b] = spot(.3); add('tent', a, y, b, .8 + rnd() * .3); } else if (pickOne < .55) { const [a, b] = spot(.5); add('wheel', a, y, b, .8 + rnd() * .4); } }
      if (t === T.PLAIN && rot > .5 && !land.arid) { if (rnd() < .5) { const [a, b] = spot(.55); add(land.graves ?? 'grave', a, y, b, .9 + rnd() * .4, undefined, (rnd() - .5) * .9); } else if (rnd() < .28) { const [a, b] = spot(.45); add('ruin', a, y, b, .9 + rnd() * .5); } }
      if (t === T.PLAIN && rot < .3 && !coast && rnd() < .13) { const [a, b] = spot(.6); add('bush', a, y, b, .8 + rnd() * .5, land.grass); }
      // Small fields around the village; nomads have none.
      if (!land.pass && t === T.PLAIN && home > 2.6 && home < 4.2 && rnd() < .5) { const turn = (rnd() * 3 | 0) * Math.PI / 3; for (const k of [-.36, .36]) add('wheat', x + Math.sin(turn) * k, y, z + Math.cos(turn) * k, 1, undefined, turn); add('fence', x + Math.sin(turn) * .72, y, z + Math.cos(turn) * .72, 1, undefined, turn); }
      if (t === T.PEAK) add('peak', x, y, z, .95 + rnd() * .25);
      if (t === T.MINE) { add('rock', x, y, z, 1, undefined, 0); add('gold', x, y, z, 1, undefined, 0); }
      if (t === T.PLAIN || t === T.HILL) {
        if (rot > .5) { if (rnd() < .35) { const [a, b] = spot(.6); add('dead', a, y, b, .6 + rnd() * .5); } } else {
          for (let j = 0, n = 2 + rnd() * 5 | 0; j < n; j++) { const [a, b] = spot(.76); add('tuft', a, y, b, .8 + rnd() * .8, land.grass); }
          if (rnd() < (land.arid ? .08 : land.town ? .16 : .3)) { const c = ['#ffd84f', '#ff8fa3', '#ffffff', '#b79bff'][rnd() * 4 | 0]; for (let j = 0; j < 4; j++) { const [a, b] = spot(.7); add('flower', a, y, b, 1 + rnd() * .5, c); } }
        }
        if (rnd() < (t === T.HILL ? .7 : .14)) { const [a, b] = spot(.65); add('stone', a, y, b, .6 + rnd() * 1.1); }
      }
    });
    for (let i = 0; i < count; i++) if (map.tiles[i] === T.BRIDGE) add('bridge', xOf(i), -.06, zOf(i), 1, undefined, 0);
      else if (map.tiles[i] === T.WATER && rnd() < .3) { here = i; add('lily', xOf(i) + (rnd() - .5) * .7, -.215, zOf(i) + (rnd() - .5) * .7, .8 + rnd() * .5); }
    for (const m of [caps, bodies]) { m.receiveShadow = true; m.castShadow = true; world.add(m); }
    for (const [kind, list] of Object.entries(put)) {
      const m = new THREE.InstancedMesh(shapes[kind], kind === 'gold' ? goldMat : ['tuft', 'flower', 'wheat', 'reed'].includes(kind) ? (kind === 'tuft' || kind === 'flower' ? grassy : reedy) : kind !== 'dead' && TREES.has(kind) ? leafy : still, list.length);
      list.forEach(([x, y, z, size, tint, turn, , tall], k) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, turn, 0); dummy.scale.set(size, size * tall, size); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix);
        m.setColorAt(k, color.set(tint ?? '#ffffff'));
      });
      m.userData.decor = DECOR.has(kind); m.visible = !m.userData.decor || gfx.details;
      if (TREES.has(kind)) list.forEach((at, k) => { if (map.tiles[at[6]] === T.FOREST) trees.set(at[6], [...(trees.get(at[6]) ?? []), [m, k, at]]); });
      if (kind === 'gold') veins = [m, list]; if (kind === 'bridge') bridges = m;
      m.receiveShadow = true; m.castShadow = !['tuft', 'flower', 'lily', 'mushroom', 'wheat', 'fence', 'reed'].includes(kind);
      world.add(m);
    }
    scene.add(world);
    for (const v of villages) if (v.village.visible) v.village.position.set(xOf(v.cell), tops[v.cell], zOf(v.cell));
    if (gated) gate.position.set((xOf(gated[0]) + xOf(gated[1])) / 2, tops[gated[0]], zOf(gated[0]));

    const dry = ground.map((i) => [xOf(i), zOf(i)]), px = shore.image.data;
    for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
      const x = (u + .5) / TW * SW - SW / 2, z = (v + .5) / TH * SH - SH / 2;
      let d = 9;
      for (const [a, b] of dry) { const dx = Math.abs(x - a), dz = Math.abs(z - b); if (dx < 3.5 && dz < 3.5) d = Math.min(d, Math.max(dx, dx * .5 + dz * SQ3 / 2) - SQ3 / 2); }
      px[v * TW + u] = 255 * Math.min(1, Math.max(0, 1 - d / 2.4));
    }
    shore.needsUpdate = true;
    ring.visible = false; marks.count = 0; lowered = new Set();
    setGold(map.gold); redrawShadow = 3;
  }

  // Trees shrink around anyone standing among them, so units stay visible.
  let lowered = new Set();
  function setOccupied(cells) {
    let changed = false;
    for (const i of new Set([...lowered, ...cells])) {
      if (lowered.has(i) === cells.has(i)) continue;
      for (const [m, k, [x, y, z, size, , turn]] of trees.get(i) ?? []) {
        dummy.position.set(x, y, z); dummy.rotation.set(0, turn, 0); dummy.scale.setScalar(size * (cells.has(i) ? .5 : 1)); dummy.updateMatrix();
        m.setMatrixAt(k, dummy.matrix); m.instanceMatrix.needsUpdate = true; changed = true;
      }
    }
    if (changed) redrawShadow = 2;
    lowered = new Set(cells);
  }
  function setGold(gold) {
    if (!veins) return;
    veins[1].forEach(([x, y, z, , , , i], k) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(gold[i] ? .55 + .45 * Math.min(1, gold[i] / 100) : .001); dummy.updateMatrix(); veins[0].setMatrixAt(k, dummy.matrix);
    });
    veins[0].instanceMatrix.needsUpdate = true;
  }
  // A felled forest loses its trees and turns into open field.
  function setTiles(tiles) {
    for (let i = 0; i < count; i++) {
      if (map.tiles[i] === tiles[i]) continue;
      // Rocks that close a pass, and may open again when a turn is watched from the start.
      if (tiles[i] === T.PEAK) { const m = new THREE.Mesh(shapes.peak, still); place(i, m.position); m.position.y -= .1; m.scale.setScalar(1.12); m.rotation.y = i; m.castShadow = m.receiveShadow = true; world.add(m); fallen.set(i, m); }
      else if (fallen.has(i)) { world.remove(fallen.get(i)); fallen.delete(i); }
      map.tiles[i] = tiles[i];
      for (const [m, k] of trees.get(i) ?? []) { dummy.position.set(0, -9, 0); dummy.scale.setScalar(.0001); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); m.instanceMatrix.needsUpdate = true; }
      trees.delete(i);
      const k = caps.userData.cells.indexOf(i);
      if (k >= 0) { caps.setColorAt(k, color.set(tiles[i] === T.PEAK ? '#8b8a78' : land.felled)); caps.instanceColor.needsUpdate = true; }
      redrawShadow = 3;
    }
  }
  const topOf = (i) => tops[i] + (map.tiles[i] === T.BRIDGE ? .2 - sinkGoal : 0);
  const place = (i, into = new THREE.Vector3()) => into.set(xOf(i), topOf(i), zOf(i));
  function mark(list) {
    marks.count = list.length;
    list.forEach(([i, tint, size = 1], k) => {
      place(i, dummy.position).y += .03; dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(size); dummy.updateMatrix();
      marks.setMatrixAt(k, dummy.matrix); marks.setColorAt(k, color.set(tint));
    });
    marks.instanceMatrix.needsUpdate = true;
    if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
  }
  function point(i) { ring.visible = i >= 0; if (i >= 0) place(i, ring.position).y += .045; }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), level = new THREE.Plane(new THREE.Vector3(0, 1, 0), .1), hit = new THREE.Vector3();
  function pick(ev) {
    mouse.set(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2);
    ray.setFromCamera(mouse, camera);
    const found = ray.intersectObjects([caps, caps.userData.bodies])[0];
    if (found) return caps.userData.cells[found.instanceId];
    if (!ray.ray.intersectPlane(level, hit)) return -1;
    let best = -1, d = .95;
    for (let i = 0; i < count; i++) { if (map.tiles[i] !== T.WATER && map.tiles[i] !== T.BRIDGE) continue; const e = Math.hypot(hit.x - xOf(i), hit.z - zOf(i)); if (e < d) { d = e; best = i; } }
    return best;
  }
  const view = renderer.domElement;
  let hour = 0, goal = 0;

  // Day, dusk and night, blended by the hour
  const looks = [
    { top: '#3f8fdc', low: '#cfe9f7', sun: '#fff0cf', power: 3.1, sky: '#cfe6ff', earth: '#8a9a5e', fill: 1.25, deep: '#1c6f9e', shallow: '#53c4c4', foam: '#f4ffff', cloud: '#ffffff' },
    { top: '#4a3f7d', low: '#ff9d63', sun: '#ff9a55', power: 2.7, sky: '#c79ab8', earth: '#6b5548', fill: .95, deep: '#33406f', shallow: '#b0777d', foam: '#ffd9bd', cloud: '#ffb08c' },
    { top: '#070b20', low: '#24335c', sun: '#8fb0ff', power: 1.5, sky: '#5f7cc4', earth: '#2c3352', fill: 1, deep: '#0a1836', shallow: '#1f4d70', foam: '#8fb2d6', cloud: '#34426d' },
  ].map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));
  const mix = new THREE.Color();
  function light() {
    const a = hour < .5 ? looks[0] : looks[1], b = hour < .5 ? looks[1] : looks[2], k = hour < .5 ? hour * 2 : hour * 2 - 1;
    const c = (key, into) => into.copy(a[key]).lerp(b[key], k), sands = land.sea?.map((row) => row.map((x) => new THREE.Color(x))), sand = (i, into) => { const at = hour < .5 ? 0 : 1; into.copy(sands[at][i]).lerp(sands[at + 1][i], k); }, n = (key) => a[key] + (b[key] - a[key]) * k;
    c('top', skyU.top.value); c('low', skyU.low.value); c('low', scene.fog.color); c('sun', sun.color); c('sky', hemi.color); c('earth', hemi.groundColor);
    if (sands) { sand(0, seaU.deep.value); sand(1, seaU.shallow.value); sand(2, seaU.foam.value); } else { c('deep', seaU.deep.value); c('shallow', seaU.shallow.value); c('foam', seaU.foam.value); } c('cloud', mix); cloudMat.color.copy(mix);
    const dark = THREE.MathUtils.smoothstep(hour, .5, 1);
    // The sun sinks in the west, then the moon takes over the same light.
    const low = 1 - Math.abs(hour * 2 - 1);
    sun.intensity = n('power') * (1 - .55 * Math.pow(low, 8)); hemi.intensity = n('fill');
    sun.position.set(-16 - 14 * low + dark * 34, 30 - 20 * low, 14 - 4 * low - dark * 8);
    skyU.night.value = dark; windowMat.emissiveIntensity = .2 + dark * 2.6; goldMat.emissiveIntensity = .45 + dark * .5; hearth.intensity = 4 + dark * 26;
    mistColor.set('#b9c8d6').lerp(other.set('#d9a08c'), Math.max(0, 1 - Math.abs(hour * 2 - 1)) * .6).lerp(other.set('#26345e'), dark);
    bloom.strength = .22 + dark * .4;
    // Rain takes the colour out of the day; an eclipsed moon turns the night red.
    if (wet) { const grey = other.set('#8d9aa6').multiplyScalar(1 - dark * .75).clone(); skyU.top.value.lerp(grey, wet * .7); skyU.low.value.lerp(grey, wet * .7); scene.fog.color.lerp(grey, wet * .6); sun.intensity *= 1 - wet * .55; hemi.color.lerp(grey, wet * .35); cloudMat.color.lerp(grey, wet * .6); }
    // A sandstorm closes the horizon.
    scene.fog.near = 38 - 6 * haze; scene.fog.far = 95 - 18 * haze;
    if (haze) { const sand = other.set('#d2a567').multiplyScalar(1 - dark * .78).clone(); skyU.top.value.lerp(sand, haze * .85); skyU.low.value.lerp(sand, haze * .85); scene.fog.color.lerp(sand, haze * .85); sun.intensity *= 1 - haze * .4; sun.color.lerp(sand, haze * .5); hemi.color.lerp(sand, haze * .55); cloudMat.color.lerp(sand, haze * .7); }
    if (omen) { const k = omen * dark; sun.color.lerp(other.set('#e0705c'), k * .62); hemi.color.lerp(other.set('#7a5080'), k * .4); skyU.top.value.lerp(other.set('#1a0610'), k * .8); skyU.low.value.lerp(other.set('#5a1a24'), k * .7); scene.fog.color.lerp(other.set('#5a1a24'), k * .6); mistColor.lerp(other.set('#4a2036'), k * .7); }
    redrawShadow = 2;
  }

  let slow = 0, settled = performance.now() + 2500;
  let redrawShadow = 3, frames = 0, quality = Math.min(devicePixelRatio, 1.5), drawnAt = 0, onSlow = null;
  const SHARP = [0, .6, .8, 1], best = () => Math.min(devicePixelRatio, 1.5) * SHARP[gfx.sharp ?? 3];
  const direct = () => !gfx.glow && !gfx.smooth, draw = () => { if (direct()) renderer.render(scene, camera); else composer.render(); };
  // A new size empties the picture, so it waits for the next drawing: otherwise the screen would flash black.
  let resized = false; const resize = () => { resized = true; };
  function fit() {
    resized = false; renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(quality); composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1.2 ? 55 : 38; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); fit();
  /// Takes the choices of settings.js.
  function setGraphics(g) {
    gfx = { ...g }; sun.castShadow = g.shadows; bloom.enabled = g.glow; for (const m of sheets) m.visible = g.mist; swarm.visible = g.motion; for (const m of clouds) m.visible = g.motion;
    for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== (g.smooth ? 4 : 0)) { t.samples = g.smooth ? 4 : 0; t.dispose(); }
    world?.traverse((o) => { if (o.userData.decor) o.visible = g.details; });
    quality = best(); slow = 0; settled = performance.now() + 1200; redrawShadow = 3; resize();
  }
  light();
  controls.target.set(-1, 0, 2.6);
  const from = new THREE.Vector3(-26, 13, 27), to = new THREE.Vector3(-3, 25.5, 27);
  camera.position.copy(from);
  let intro = 1, shake = 0, last = performance.now();
  let goTo = null;
  // Walking with the arrows: where to, across and into the screen, and the speed reached so far.
  const stride = { x: 0, y: 0 }, pacing = new THREE.Vector3(), ahead = new THREE.Vector3(), across = new THREE.Vector3();
  const onFrame = [], step = new THREE.Vector3(), jolt = new THREE.Vector3();
  // Big moments: the camera leans in, waits and goes back to where the player had it; time can slow down.
  let film = null, pace = 1, paceFor = 0, onFilm = null;
  const IN = .9, OUT = 1.1, soft = (t) => t * t * (3 - 2 * t);
  function shootFilm(i, { near = 11, hold = 1.4, low = 1.02, up = 0 } = {}) {
    if (!gfx.moments) return false;
    intro = 1; goTo = null;
    const back = film ? film.back : [camera.position.clone(), controls.target.clone()], aim = place(i).clone().setY(up), a = Math.atan2(back[0].x - back[1].x, back[0].z - back[1].z);
    film = { t: 0, hold, start: [camera.position.clone(), controls.target.clone()], back, to: [new THREE.Vector3(Math.sin(a) * Math.sin(low), Math.cos(low), Math.cos(a) * Math.sin(low)).multiplyScalar(near).add(aim), aim] };
    onFilm?.(true); return true;
  }
  function playFilm(dt) {
    film.t += dt; const { t, hold, start, back, to } = film;
    const [a, b, k] = t < IN ? [start, to, soft(t / IN)] : t < IN + hold ? [to, to, 0] : [to, back, soft(Math.min(1, (t - IN - hold) / OUT))];
    camera.position.lerpVectors(a[0], b[0], k); controls.target.lerpVectors(a[1], b[1], k);
    if (t >= IN + hold && !film.over) { film.over = true; onFilm?.(false); }
    if (t >= IN + hold + OUT) film = null;
  }
  const stop = () => { intro = 1; goTo = null; if (film && film.t < IN + film.hold) { film.to = [camera.position.clone(), controls.target.clone()]; film.t = IN + film.hold; } };
  view.addEventListener('pointerdown', stop); view.addEventListener('wheel', stop, { passive: true });

  // While nobody touches anything and nothing happens, half the frames are enough and keep the machine cool.
  let awakeAt = 0, moved = true; const seenFrom = new THREE.Matrix4();
  const wake = () => { awakeAt = performance.now(); };
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, wake, { passive: true });
  renderer.setAnimationLoop((now) => {
    const calm = now - awakeAt > 1200, held = gfx.limit || calm;
    if (held && now - drawnAt < 31) return;
    drawnAt = now;
    const raw = (now - last) / 1000, real = Math.min(.05, raw); last = now;
    if (paceFor > 0 && (paceFor -= real) <= 0) pace = 1;
    const dt = real * pace; time.value += dt; if (gfx.motion) wind.value += dt; frames++;
    if (intro < 1) { intro = Math.min(1, intro + dt / 3.5); camera.position.lerpVectors(from, to, 1 - Math.pow(1 - intro, 3)); }
    if (film) playFilm(Math.min(.25, raw));
    const rainy = gfx.weather && sky === 'rain' ? 1 : 0, windy = gfx.weather && (sky === 'leaves' || sky === 'dust' || sky === 'storm') ? 1 : 0, dusty = gfx.weather && sky === 'storm' ? 1 : 0;
    if (sink !== sinkGoal) { sink = sinkGoal > sink ? Math.min(sinkGoal, sink + dt * .25) : Math.max(sinkGoal, sink - dt * .25); if (bridges) bridges.position.y = -sink; redrawShadow = 2; wake(); }
    if (wet !== rainy || omen !== omenGoal || haze !== dusty) { const ease = (a, b) => (b > a ? Math.min(b, a + dt / 3) : Math.max(b, a - dt / 3)); wet = ease(wet, rainy); omen = ease(omen, omenGoal); haze = ease(haze, dusty); if (hour === goal && (frames % 3 === 0 || (wet === rainy && omen === omenGoal && haze === dusty))) light(); }
    if (blow !== windy) blow = windy > blow ? Math.min(windy, blow + dt / 3) : Math.max(windy, blow - dt / 3);
    wetU.on.value = wet; driftU.on.value = blow * (1 + haze * .9); rain.visible = wet > 0; drift.visible = blow > 0; wetU.center.value.copy(controls.target); if (gfx.weather && !gfx.motion) wind.value += dt;
    if (hour !== goal) { hour = goal > hour ? Math.min(goal, hour + dt / 2.5) : Math.max(goal, hour - dt / 2.5); light(); }
    if (goTo) { step.copy(goTo).sub(controls.target).setY(0).multiplyScalar(Math.min(1, dt * 7)); controls.target.add(step); camera.position.add(step); if (step.length() < .002) goTo = null; }
    if (film) pacing.set(0, 0, 0); else if (stride.x || stride.y || pacing.lengthSq() > 1e-4) {
      // The further away the camera, the longer the steps. It starts and stops softly.
      camera.getWorldDirection(ahead).setY(0).normalize(); across.set(-ahead.z, 0, ahead.x);
      step.copy(across).multiplyScalar(stride.x).addScaledVector(ahead, stride.y).normalize().multiplyScalar(3 + camera.position.distanceTo(controls.target) * .33);
      pacing.lerp(step, 1 - Math.exp(-real * 11)); step.copy(pacing).multiplyScalar(real); controls.target.add(step); camera.position.add(step); wake();
    }
    // At the edge of the map the camera stops together with what it looks at, instead of tilting.
    step.copy(controls.target); controls.target.x = THREE.MathUtils.clamp(controls.target.x, -20, 20); controls.target.z = THREE.MathUtils.clamp(controls.target.z, -10, 11);
    if (!film) { controls.target.y = 0; camera.position.x += controls.target.x - step.x; camera.position.z += controls.target.z - step.z; }
    controls.update();
    const w = time.value, p = villages[0].cloth.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(w * 5 - p.getX(i) * 11) * .16 * p.getX(i));
    p.needsUpdate = true;
    if (razed) { const k = razed.t = Math.min(1, razed.t + dt / 1.1), h = razed.v.hall; h.rotation.set(k * k * -.1, 0, k * k * .2); h.position.y = -.62 * k * k + Math.sin(k * 40) * .03 * (1 - k); redrawShadow = 2; if (k === 1) razed = null; else wake(); }
    flames.forEach((f, i) => { f.scale.set(1, 1 + Math.sin(w * 13 + i * 2) * .22, 1); });
    if (gfx.motion) clouds.forEach((c) => { c.position.x += dt * .35; if (c.position.x > 58) c.position.x = -58; });
    ring.material.opacity = .75 + Math.sin(w * 5) * .2;
    marks.material.opacity = .6 + Math.sin(w * 4) * .06;
    // While the sun moves, a few times a second is enough.
    if (redrawShadow > 0 && (hour === goal || frames % 8 === 0)) { redrawShadow--; renderer.shadowMap.needsUpdate = true; }
    if (hour !== goal || fogMoves || film || goTo || intro < 1 || shake > 0) wake();
    if (resized) fit();
    stepFog(dt); camera.updateMatrixWorld(); moved = !seenFrom.equals(camera.matrixWorld); seenFrom.copy(camera.matrixWorld);
    for (const f of onFrame) f(dt, w);
    shake = Math.max(0, shake - dt * 1.6);
    jolt.set(Math.sin(w * 71), Math.sin(w * 57), 0).multiplyScalar(shake * shake * .5);
    camera.position.add(jolt); draw(); camera.position.sub(jolt);
    // On a slow graphics card, trade sharpness for smooth motion.
    const due = held ? .045 : .026;
    slow = now < settled ? 0 : raw > due ? slow + Math.min(4, raw / due) : Math.max(0, slow - 1);
    const least = Math.min(best(), .65);
    if (slow > 24 && quality > least) { quality = Math.max(least, quality - .15); slow = 0; resize(); }
    else if (slow > 40) { slow = 0; onSlow?.(); }
  });
  return {
    /// Called when even a blurrier picture is too slow.
    set onSlow(f) { onSlow = f; }, setGraphics, get gfx() { return gfx; }, info: renderer.info, parts: { renderer, composer, scene, camera, bloom, sheets, draw }, get battle() { return landId; },
    scene, build, mark, point, pick, place, setOccupied, setGold, setTiles, setSeen, setHall(level, i = 0) { const v = villages[i]; if (v.level === level) return; v.level = level; v.hall.scale.setScalar(1 + (level - 1) * .13); v.panes.scale.copy(v.hall.scale); redrawShadow = 3; },
    /// The hall of one side comes down; building the next match raises it again.
    raze(i) { const v = villages[i]; razed = { v, t: 0 }; v.panes.visible = v.cloth.visible = false; },
    setGate(color) { gateGlow.color.set(color).multiplyScalar(1.7); },
    /// The fog lifts from this cell outwards.
    set home(cell) { heart = cell; }, get dark() { return skyU.night.value; }, onFrame, solid: still,
    setHour(h, now) { goal = h; if (now) { hour = h; light(); } },
    /// Walks over the map until told (0, 0): `x` to the right, `y` away from the viewer.
    walk(x, y) { if (x || y) stop(); stride.x = x; stride.y = y; wake(); },
    focus(i) { if (film) return; intro = 1; goTo = place(i); },
    /// Leans in on a cell for a moment; false when the player turned that off. `onFilm` hears it start and end.
    film: shootFilm, set onFilm(f) { onFilm = f; }, cut: stop, get filming() { return !!film && !film.over; },
    /// Time runs at `speed` for some real seconds.
    slow(speed, seconds) { if (gfx.moments) { pace = speed; paceFor = seconds; } },
    /// The river covers the bridges.
    setFlood(on) { sinkGoal = on ? .42 : 0; },
    /// 'clear', 'rain', 'leaves', 'dust' or 'storm'; `now` skips the change.
    setWeather(kind, now) { sky = kind; if (kind === 'dust' || kind === 'leaves' || kind === 'storm') driftU.dust.value = kind === 'leaves' ? 0 : 1; if (now) { haze = gfx.weather && kind === 'storm' ? 1 : 0; wet = gfx.weather && kind === 'rain' ? 1 : 0; blow = 0; light(); } },
    get weather() { return sky; },
    setOmen(on, now) { omenGoal = on ? 1 : 0; if (now) { omen = omenGoal; light(); } },
    flyIn() { film = null; intro = 0; controls.target.set(-1, 0, 2.6); },
    /// Straight to a cell, for a change of player.
    jump(i) { film = null; intro = 1; const p = place(i); const d = camera.position.clone().sub(controls.target); controls.target.set(p.x, 0, p.z); camera.position.copy(controls.target).add(d); goTo = p; },
    overview() { film = null; intro = 1; camera.position.copy(to); controls.target.set(-1, 0, 2.6); },
    /// Something is going on: draw at full speed for the next second.
    wake, get moved() { return moved; },
    shadows() { redrawShadow = Math.max(redrawShadow, 2); },
    shake(n) { shake = Math.min(1, shake + n); },
    toScreen(v) { hit.copy(v).project(camera); return [(hit.x + 1) / 2 * innerWidth, (1 - hit.y) / 2 * innerHeight]; },
    get frames() { return frames; }, get quality() { return quality; },
  };
}
