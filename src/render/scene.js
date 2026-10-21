import { PerspectiveCamera, Scene } from '../gpu/graph.js';
import { createRenderer } from '../gpu/renderer.js';
import { buildEnvironment, buildLights } from './environment.js';
import { createRain } from './rain.js';
import { THEME } from './theme.js';

/**
 * Renderer, camera, fog, backdrop — and the one studio's worth of light in
 * here, which exists for the egg alone. Everything else is a line or a black
 * fill and would look the same in the dark.
 */
export function createScene(canvas) {
  /** Lite (the TV default; `?full` turns it off): a set lower height, no
   *  multisampling, and the browser scales the picture up. */
  const q = new URLSearchParams(location.search);
  const tv = q.has('tv') || /FireTVApp|AFT/.test(navigator.userAgent);
  const lite = q.has('lite') || (tv && !q.has('full'));
  const liteHeight = Number(q.get('height')) || 640;
  const renderer = createRenderer(canvas, { clearColor: THEME.void, antialias: !lite });
  const pixelRatio = () => (lite
    ? Math.min(devicePixelRatio, 2, liteHeight / Math.max(1, canvas.clientHeight || innerHeight))
    : Math.min(devicePixelRatio, 2));
  renderer.setPixelRatio(pixelRatio());

  const scene = new Scene();
  scene.fog = { color: THEME.void, near: 26, far: 108 };

  /** 52°, not the 64° this started on: a wide lens stretches whatever sits
   *  away from the middle of the frame, and what sits there is the egg. */
  const camera = new PerspectiveCamera(52, 1, 0.1, 260);
  camera.position.set(0, 3.2, -8.4);

  const studio = buildLights(scene);
  buildEnvironment(scene);

  const rain = createRain();
  if (rain) {
    scene.background = rain.texture;
    scene.backgroundIntensity = 0.32;
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    /** A tall window needs a taller lens, or the course shrinks to a thread. */
    camera.fov = camera.aspect < 1 ? 64 : 52;
    camera.updateProjectionMatrix();
  }

  resize();
  addEventListener('resize', resize);

  return {
    renderer,
    scene,
    camera,
    studio,
    resize,
    tick(dt) { rain?.update(dt); },
    render() { renderer.render(scene, camera); },
  };
}
