import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const actionButtons = [...document.querySelectorAll('[data-move]')];
const quietMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 35);
const actor = new THREE.Group();
scene.add(actor);

async function start() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.prepend(renderer.domElement);

  camera.position.set(.12, 1.15, 3.65);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 1, 0);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.minDistance = 2.3;
  orbit.maxDistance = 8;
  orbit.maxPolarAngle = Math.PI * .52;
  orbit.update();
  orbit.saveState();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(-3, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 512 : 1024);
  Object.assign(key.shadow.camera, { left:-2.4, right:2.4, top:2.6, bottom:-2.6, near:.2, far:12 });
  key.shadow.normalBias = .025;
  key.shadow.radius = 3;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.5);
  rim.position.set(2, 3, -4);
  scene.add(rim);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.22, .14, 64),
    new THREE.MeshStandardMaterial({ color: 0x294c38, roughness: .75 }),
  );
  platform.position.y = -.07;
  platform.receiveShadow = true;
  scene.add(platform);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ opacity: .36 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.145;
  floor.receiveShadow = true;
  scene.add(floor);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = stage;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 43 : 37;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const { scene: model } = await new GLTFLoader().loadAsync('/yupbro.glb');
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -bounds.min.y, -center.z);
  actor.add(model);
  const surfaces = [];
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry;
    const positions = geometry.attributes.position;
    positions.setUsage(THREE.DynamicDrawUsage);
    geometry.computeVertexNormals();
    geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Approximate reference palette in normalized model coordinates.
    const colors = new Float32Array(positions.count * 3);
    const p = new THREE.Vector3(), c = new THREE.Color();
    const size = bounds.getSize(new THREE.Vector3());
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions,i);
      const y = (p.y - bounds.min.y) / size.y;
      const x = (p.x - center.x) / size.x;
      const z = (p.z - center.z) / size.z;
      let hex = 0x171c35;
      if (y < .105) hex = 0xf0e9df;
      else if (y > .835 || (y > .805 && Math.abs(x) < .075)) {
        hex = 0xc18c70;
        if (y > .955) hex = 0x171414;
        else if (y > .889 && y < .913 && z > .13 && Math.abs(x) < .095) hex = 0x121217;
        else if (y > .855 && y < .867 && z > .16 && Math.abs(x) < .035) hex = 0x805044;
      } else if (Math.abs(x) > .36 && y > .43 && y < .72) hex = 0xb98260;
      else if (y > .47 && y < .78 && z > .06 && Math.abs(x) < .13 && Math.abs(x) > .035 && y > .64 + Math.abs(x)*.5) hex = 0xcda34c;
      else if (y > .12 && y < .48 && Math.abs(x) > .15 && Math.abs(x) < .18) hex = 0xcda34c;
      c.setHex(hex);
      colors.set([c.r,c.g,c.b],i*3);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    mesh.material = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});

    surfaces.push({ geometry, positions, rest: positions.array.slice() });
  });

  document.querySelector('#reset').onclick = () => {
    orbit.enableDamping = false;
    orbit.update();
    orbit.reset();
    orbit.enableDamping = true;
  };
  document.querySelector('#left').onclick = () => rotate(-.25);
  document.querySelector('#right').onclick = () => rotate(.25);
  document.querySelector('#in').onclick = () => zoom(.85);
  document.querySelector('#out').onclick = () => zoom(1.18);

  function rotate(radians) {
    camera.position.sub(orbit.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, radians).add(orbit.target);
    orbit.update();
  }

  function zoom(factor) {
    const offset = camera.position.clone().sub(orbit.target);
    const distance = THREE.MathUtils.clamp(offset.length() * factor, orbit.minDistance, orbit.maxDistance);
    camera.position.copy(orbit.target).add(offset.setLength(distance));
    orbit.update();
  }

  const durations = { idle: Infinity, shock: 1.55, laugh: 2.55, dance: 6.4, sing: 3.2 };
  let move = 'idle';
  let moveStart = performance.now();
  let lastFrame = 0;
  let audio;
  let voice;

  async function choose(next) {
    voice?.disconnect();
    voice = undefined;
    move = next;
    moveStart = performance.now();
    status.hidden = true;
    for (const button of actionButtons) button.setAttribute('aria-pressed', button.dataset.move === move);
    if (next !== 'sing') return;
    try {
      audio ??= new AudioContext();
      const startTime = moveStart;
      await audio.resume();
      if (move !== 'sing' || startTime !== moveStart) return;
      voice = sing(audio);
    } catch {
      status.textContent = 'Audio is unavailable. The singing animation is playing.';
      status.hidden = false;
    }
  }

  for (const button of actionButtons) button.onclick = () => choose(button.dataset.move);
  status.hidden = true;
  stage.dataset.ready = 'true';

  function frame(now) {
    if (now - lastFrame < (mobile ? 30 : 15) || document.hidden) return;
    lastFrame = now;
    const time = now / 1000;
    const elapsed = (now - moveStart) / 1000;
    if (elapsed >= durations[move]) choose('idle');
    const blend = Math.min(elapsed / .18, (durations[move] - elapsed) / .28);
    const envelope = quietMotion.matches ? 0 : THREE.MathUtils.smoothstep(blend, 0, 1);
    const pose = getPose(move, elapsed);
    const idle = quietMotion.matches ? 0 : Math.sin(time * 2.5);

    actor.position.set(pose.side * envelope, pose.lift * envelope, 0);
    actor.rotation.y = pose.turn * envelope;
    for (const { geometry, positions, rest } of surfaces) {
      for (let i = 0; i < rest.length; i += 3) {
        const height = (rest[i + 1] - bounds.min.y) / (bounds.max.y - bounds.min.y);
        const bend = height * height;
        positions.array[i] = rest[i] + bend * (.027 * idle + pose.lean * envelope);
        positions.array[i + 1] = rest[i + 1] + height * (.016 * idle + pose.stretch * envelope);
        positions.array[i + 2] = rest[i + 2] + bend * pose.forward * envelope;
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
    }
    orbit.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
}

function getPose(move, t) {
  const beat = Math.sin(t * Math.PI * 2.5);
  switch (move) {
    case 'shock': {
      const recoil = Math.exp(-t * 3) * Math.sin(t * 17);
      return { side:0, lift:.36 * Math.max(0, recoil), turn:.14 * recoil, lean:-.25 * recoil, stretch:.48 * recoil, forward:-.42 * recoil };
    }
    case 'laugh': {
      const chuckle = Math.sin(t * 21);
      return { side:0, lift:.07 * Math.max(0, chuckle), turn:.06 * beat, lean:.08 * beat, stretch:-.11 + .09 * chuckle, forward:.21 + .08 * chuckle };
    }
    case 'dance':
      return { side:.25 * beat, lift:.16 * Math.abs(beat), turn:.55 * Math.sin(t * 3.93), lean:.29 * beat, stretch:.11 * Math.cos(t * 15.7), forward:.08 * Math.cos(t * 7.85) };
    case 'sing':
      return { side:.05 * beat, lift:.045 * Math.abs(beat), turn:.18 * Math.sin(t * 3.2), lean:.1 * beat, stretch:.11 + .065 * Math.sin(t * 17.5), forward:-.09 * Math.abs(beat) };
    default:
      return { side:0, lift:0, turn:0, lean:0, stretch:0, forward:0 };
  }
}

function sing(audio) {
  const bus = audio.createGain();
  bus.gain.value = .24;
  bus.connect(audio.destination);
  const phrase = [261.63, 329.63, 392, 440, 392, 329.63, 349.23, 261.63];
  for (const [i, frequency] of phrase.entries()) {
    const start = audio.currentTime + .035 + i * .36;
    const osc = audio.createOscillator();
    const vowel = audio.createBiquadFilter();
    const volume = audio.createGain();
    const vibrato = audio.createOscillator();
    const depth = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;
    vibrato.frequency.value = 5.6;
    depth.gain.value = 24;
    vibrato.connect(depth).connect(osc.detune);
    vowel.type = 'bandpass';
    vowel.frequency.value = i % 2 ? 940 : 690;
    vowel.Q.value = 1.5;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(.34, start + .045);
    volume.gain.linearRampToValueAtTime(.19, start + .2);
    volume.gain.linearRampToValueAtTime(0, start + .33);
    osc.connect(vowel).connect(volume).connect(bus);
    osc.start(start);
    vibrato.start(start);
    osc.stop(start + .34);
    vibrato.stop(start + .34);
  }
  return bus;
}

for (const button of actionButtons) button.disabled = true;
start().then(() => {
  for (const button of actionButtons) button.disabled = false;
}).catch(error => {
  console.error(error);
  status.textContent = 'YupBro could not load. Refresh the page or try a browser with WebGL 2.';
});
