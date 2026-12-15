import {
  BoxGeometry, BufferGeometry, Color, DirectionalLight, EdgesGeometry, Euler, Fog,
  Float32BufferAttribute, GridHelper, HemisphereLight, InstancedMesh, LineBasicMaterial,
  LineSegments, MathUtils, Matrix4, MeshLambertMaterial, OrthographicCamera,
  Quaternion, Scene, Vector3, WebGLRenderer,
} from 'three';
import model from './model.json';

export type Inspection = 'before' | 'after' | null;
const wood = ['#b48761', '#d2a372', '#e3b989', '#e5c595', '#d9a270'];
const PILE = 3;
const JOIST = 2;
const GIRDER = 1;
const initialAngle = -Math.PI / 4;
const overviewElevation = .46;
const inspectionElevation = .67;
const distance = 35000;

// Coordinates in the exported model are in mm. Keep a single box and a single
// line batch per layer/material, including the two rotated interior partitions.
function makeBatch(cube: BoxGeometry, edges: EdgesGeometry, rows: number[][], layer: number, flag: number) {
  const mesh = new InstancedMesh(cube, new MeshLambertMaterial(), rows.length);
  const lines = new LineSegments(
    new BufferGeometry(),
    new LineBasicMaterial({ color: '#171a22', transparent: true, opacity: .46 }),
  );
  const vertices: number[] = [];
  const edge = edges.getAttribute('position');
  const matrix = new Matrix4();
  const point = new Vector3();
  rows.forEach(([x, y, z, w, h, d, rx, , ry = 0], i) => {
    matrix.compose(
      new Vector3(x - 5300, y, z - 6100),
      new Quaternion().setFromEuler(new Euler(rx, ry, 0)),
      new Vector3(w, h, d),
    );
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new Color().setScalar(.9 + (i * 13 % 17) / 100));
    for (let j = 0; j < edge.count; j++) {
      point.fromBufferAttribute(edge, j).applyMatrix4(matrix);
      vertices.push(point.x, point.y, point.z);
    }
  });
  lines.geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  return {
    mesh, lines,
    show(stage: number, mode: Inspection) {
      mesh.visible = lines.visible = mode
        ? layer <= 3 && !(flag === GIRDER && mode === 'before')
        : layer <= stage;
      const base = flag === PILE ? '#8496a7' : wood[layer];
      const highlight = flag === GIRDER ? '#ff8b38' : flag === JOIST ? '#41e6df' : '#62758a';
      mesh.material.color.set(mode ? highlight : base);
      mesh.material.emissive.set(mode && flag === JOIST ? '#0b6d74' : mode && flag === GIRDER ? '#9d4107' : 0);
    },
    dispose() {
      mesh.dispose();
      mesh.material.dispose();
      lines.geometry.dispose();
      lines.material.dispose();
    },
  };
}

export function createFrameScene(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  onTiltChange: (tilted: boolean) => void,
) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new Scene();
  // Give the rear posts a depth cue in the otherwise parallel projection.
  scene.fog = new Fog('#17283d', distance - 3500, distance + 20500);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 100, 80000);
  const grid = new GridHelper(48000, 48, '#507087', '#38536d');
  grid.material.transparent = true;
  grid.material.opacity = .42;
  const sun = new DirectionalLight('#fff0d6', 2.45);
  sun.position.set(-5, 9, 3);
  scene.add(grid, sun, new HemisphereLight('#fff9ec', '#b7c8e8', 1.8));

  const cube = new BoxGeometry();
  const edges = new EdgesGeometry(cube);
  const batches = model.layers.flatMap((rows, layer) => {
    const flags = new Set(rows.map(row => row[7]));
    return [...flags].map(flag => makeBatch(cube, edges, rows.filter(row => row[7] === flag), layer, flag));
  });
  edges.dispose();
  batches.forEach(({ mesh, lines }) => scene.add(mesh, lines));

  // Sweep the complete assembly around the vertical axis once. At each
  // height only the outermost vertex can limit the view during a turn.
  const radii = new Map<number, number>();
  for (const { lines } of batches) {
    const positions = lines.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const height = positions.getY(i);
      const radius = Math.hypot(positions.getX(i), positions.getZ(i));
      radii.set(height, Math.max(radius, radii.get(height) ?? 0));
    }
  }
  const halfWidth = Math.max(...radii.values());
  const bottom = Math.min(...radii.keys()), top = Math.max(...radii.keys());
  grid.position.y = bottom;
  const pivot = new Vector3(0, (bottom + top) / 2, 0);
  function verticalExtent(tilt: number) {
    const sin = Math.sin(tilt), cos = Math.cos(tilt);
    let extent = 0;
    for (const [height, radius] of radii) {
      extent = Math.max(extent, Math.abs(height - pivot.y) * cos + radius * sin);
    }
    return extent;
  }
  let mode: Inspection = null;
  let angle = initialAngle, elevation = 0, zoom = 1;
  let assemblyView = { angle, elevation, zoom };
  let pending = 0;
  function draw() {
    pending = 0;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const aspect = w / h;
    // At zero pitch the screen Y coordinate depends only on world Y, even
    // when the ridge recedes from the viewer. Keep this orbit exactly level.
    const radius = distance * Math.cos(elevation);
    camera.position.set(radius * Math.sin(angle), distance * Math.sin(elevation), radius * Math.cos(angle)).add(pivot);
    camera.lookAt(pivot);

    // Neither azimuth nor the selected layer changes the projected scale.
    const half = 1.06 * Math.max(verticalExtent(elevation), halfWidth / aspect) / zoom;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  let tilted = false;
  function schedule() {
    if (tilted !== (elevation > 0)) {
      tilted = elevation > 0;
      onTiltChange(tilted);
    }
    if (!pending) pending = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    schedule();
  });
  observer.observe(canvas);
  function reset() {
    angle = mode ? -1.05 : initialAngle;
    elevation = mode ? inspectionElevation : 0;
    zoom = 1;
    schedule();
  }
  return {
    reset,
    toggleTilt() {
      elevation = elevation > 0 ? 0 : (mode ? inspectionElevation : overviewElevation);
      schedule();
    },
    front() {
      angle = elevation = 0;
      zoom = 1;
      schedule();
    },
    show(stage: number, next: Inspection) {
      if (!mode && next) assemblyView = { angle, elevation, zoom };
      if (mode && !next) ({ angle, elevation, zoom } = assemblyView);
      const entering = !mode && next;
      mode = next;
      if (entering) reset();
      batches.forEach(batch => batch.show(stage, mode));
      schedule();
    },
    move(horizontal: number, vertical: number, scale = 1) {
      angle += horizontal;
      elevation = MathUtils.clamp(elevation + vertical, 0, Math.PI / 2 - .01);
      zoom = MathUtils.clamp(zoom * scale, .7, 3);
      schedule();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(pending);
      batches.forEach(batch => batch.dispose());
      cube.dispose();
      grid.dispose();
      renderer.dispose();
    },
  };
}
