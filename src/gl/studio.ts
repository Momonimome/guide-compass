import * as THREE from 'three';

/**
 * A small studio built in code: a black box holding emissive rectangles,
 * baked with PMREMGenerator into scene.environment. No HDRI file.
 * Units are millimetres.
 */
export function buildStudio(renderer: THREE.WebGLRenderer, opts: { fills?: boolean } = {}): THREE.Texture {
  const fills = opts.fills ?? true;
  const scene = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];

  const boxGeo = new THREE.BoxGeometry(2400, 2400, 2400);
  const boxMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
  scene.add(new THREE.Mesh(boxGeo, boxMat));
  disposables.push(boxGeo, boxMat);

  const rect = (w: number, h: number, pos: [number, number, number], intensity: number) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
    disposables.push(geo, mat);
  };
  rect(400, 300, [-300, 350, 300], 6); // key softbox
  rect(60, 600, [350, 0, -150], 9); // strip light: the long highlight down the case edge
  // The fill card and scrim light the metal. The crystal gets a studio without them:
  // on its dome the card's hard top edge reads as a band across the dial.
  if (fills) rect(500, 500, [0, -300, 300], 0.6); // fill card
  if (fills) rect(1600, 700, [0, 420, 1000], 1.4); // big front scrim above the lens: a soft sheen on faces turned to camera

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0, 1, 5000);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return rt.texture;
}
