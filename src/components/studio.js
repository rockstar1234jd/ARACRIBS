import * as THREE from 'three';

// Dimensions in inches. Keep the door pivot on the left edge of the front panel.
export function studio(canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const light = new THREE.DirectionalLight(0xfff5d6, 3);
  light.position.set(5, 9, 6);
  scene.add(new THREE.HemisphereLight(0xeeffff, 0x86928f, 1.7), light);
  const root = new THREE.Group();
  scene.add(root);
  let key, panel, depth, width;
  function create(style, layer) {
    root.traverse((node) => {
      node.geometry?.dispose();
      node.material?.dispose();
    });
    root.clear();
    const [w, h, d] = { arboreal: [6, 8, 6], slider: [8, 6, 6], cuboid: [9, 6, 7] }[style];
    width = w;
    depth = d;
    function mesh(parent, geometry, color, x, y, z, options = {}) {
      const obj = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...options }),
      );
      obj.position.set(x, y, z);
      parent.add(obj);
      return obj;
    }
    function sheet(parent, x, y, z, a, b, c) {
      const box = mesh(parent, new THREE.BoxGeometry(a, b, c), 0xaceee9, x, y, z, {
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
      });
      box.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(box.geometry),
          new THREE.LineBasicMaterial({ color: 0xdcfff9, transparent: true, opacity: 0.85 }),
        ),
      );
    }
    function sphere(color, x, y, z, a, b, c) {
      const ball = mesh(root, new THREE.SphereGeometry(1, 14, 10), color, x, y, z);
      ball.scale.set(a, b, c);
      return ball;
    }
    sheet(root, 0, -h / 2, 0, w, 0.1, d);
    sheet(root, 0, 0, -d / 2, w, h, 0.1);
    for (const side of [-1, 1]) {
      sheet(root, (side * w) / 2, 0, 0, 0.1, h, d);
      // Circular cross-ventilation cutout outlines on each side.
      for (let row = 0; row < 3; row++)
        for (let i = -4; i <= 4; i++) {
          mesh(
            root,
            new THREE.TorusGeometry(0.09, 0.018, 5, 12),
            0xadd5cc,
            side * (w / 2 + 0.055),
            h / 2 - 0.58 - row * 0.34,
            i * 0.48,
          ).rotation.y = Math.PI / 2;
        }
    }
    panel = new THREE.Group();
    root.add(panel);
    if (style === 'arboreal') {
      sheet(root, 0, h / 2, 0, w, 0.12, d);
      sheet(root, 0, 1 - h / 2, d / 2, w, 2, 0.1);
      panel.position.set(-w / 2, 1, d / 2);
      sheet(panel, w / 2, 0, 0, w, h - 2, 0.12);
      for (const y of [-1, 1])
        mesh(
          panel,
          new THREE.CylinderGeometry(0.16, 0.16, 0.12),
          0xc4ced0,
          w - 0.32,
          y * 2.6,
          0.05,
        ).rotation.x = Math.PI / 2;
    } else {
      sheet(root, 0, 0, d / 2, w, h, 0.1);
      panel.position.y = h / 2;
      sheet(panel, 0, 0, 0, w, 0.12, d);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          mesh(
            panel,
            new THREE.CylinderGeometry(0.16, 0.16, 0.13),
            0xc4ced0,
            x * (w / 2 - 0.32),
            0,
            z * (d / 2 - 0.32),
          );
    }
    if (layer === 'bare') return;
    const floor = -h / 2 + 1.2;
    mesh(root, new THREE.BoxGeometry(w - 0.15, 1.15, d - 0.15), 0x543322, 0, floor - 0.6, 0);
    const bark = mesh(
      root,
      new THREE.CylinderGeometry(0.52, 0.85, h * 0.72, 10),
      0x78533a,
      -0.8,
      floor + h * 0.31,
      -1,
    );
    bark.rotation.z = -0.32;
    for (let i = 0; i < 46; i++) {
      const x = Math.sin(i * 2.4) * (w * 0.41),
        z = Math.cos(i * 3.1) * (d * 0.39);
      sphere(i % 3 ? 0x724626 : 0x39251a, x, floor, z, 0.26, 0.11, 0.22);
    }
    if (layer === 'bioactive') {
      for (let i = 0; i < 22; i++) {
        const phase = i * 2.4;
        const leaf = sphere(
          i % 2 ? 0x648b2e : 0x90b549,
          i % 3 ? -1.7 : 1.6,
          floor + 0.65 + (i % 4) * 0.14,
          i % 3 ? 0.35 : -1,
          0.27,
          0.9,
          0.13,
        );
        leaf.rotation.set(Math.sin(phase), phase, Math.cos(phase));
      }
      sphere(0x271815, 0.7, floor + 0.36, 1, 0.4, 0.29, 0.43);
      sphere(0x372219, 0.7, floor + 0.34, 1.43, 0.33, 0.25, 0.31);
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const knee = new THREE.Vector3(0.7 + side * 0.63, floor + 0.6, 0.45 + i * 0.53);
          const leg = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.7, floor + 0.31, 1 + i * 0.12),
            knee,
            new THREE.Vector3(0.7 + side * 1.05, floor + 0.06, 0.25 + i * 0.67),
          ]);
          mesh(root, new THREE.TubeGeometry(leg, 8, 0.055, 6, false), 0x221612, 0, 0, 0);
          sphere(0xdf7424, ...knee.toArray(), 0.09, 0.09, 0.09);
        }
    }
  }
  let lastSize = '';
  return (state) => {
    const current = state.style + state.layer;
    if (current !== key) {
      create(state.style, state.layer);
      key = current;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (lastSize !== w + 'x' + h) {
      lastSize = w + 'x' + h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const fraction = state.lidOpenPercent / 100;
    if (state.style === 'arboreal') panel.rotation.y = -1.6 * fraction;
    else if (state.style === 'slider') panel.position.x = fraction * width * 0.85;
    else panel.position.y = 3 + fraction * 2;
    camera.position.z = (22 + (state.style === 'cuboid' ? 0 : 7 * fraction)) / Math.min(1, camera.aspect);
    root.rotation.set((-state.rotX * Math.PI) / 180, (state.rotY * Math.PI) / 180, 0, 'YXZ');
    root.position.x = state.style === 'slider' ? -Math.cos(root.rotation.y) * width * fraction * 0.35 : 0;
    renderer.render(scene, camera);
  };
}
