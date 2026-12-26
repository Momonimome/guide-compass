import * as THREE from 'three';
import { breathe } from '../lib/frame';

interface Light {
  /** Width and height in mm. */
  size: [number, number];
  position: [number, number, number];
  brightness: number;
}

/**
 * A photographer's studio: a black room holding a few glowing panels, all aimed at the
 * Compass. Metal shows only what it reflects, so these panels are what gives it form.
 */
const KEY: Light[] = [
  { size: [420, 300], position: [-300, 350, 300], brightness: 6 },
  // A tall strip behind the right shoulder: the long highlight down the case's edge.
  { size: [60, 600], position: [350, 0, -150], brightness: 9 },
  // Its quieter twin on the left, so the dark side still parts from the black page.
  { size: [40, 520], position: [-380, 40, -170], brightness: 3.5 },
];

/**
 * Broad, dim panels that put a soft gradient on faces turned to the camera. The crystal goes
 * without them: on its dome their edges would read as bands across the dial.
 */
const FILL: Light[] = [
  { size: [500, 500], position: [0, -300, 300], brightness: 0.6 },
  { size: [1600, 700], position: [0, 420, 1000], brightness: 1.4 },
  // Two tall windows, seen in the lid: one when it is closed, the other when it stands open.
  { size: [170, 620], position: [-430, 20, 400], brightness: 3.4 },
  { size: [150, 620], position: [430, 60, 300], brightness: 1.6 },
];

/** The studio as environment maps: one with every light, and one with the key lights only. */
export interface Studio {
  full: THREE.Texture;
  keyOnly: THREE.Texture;
}

/** Bakes the studio. Both maps share one generator, whose shaders are slow to compile. */
export async function buildStudio(renderer: THREE.WebGLRenderer): Promise<Studio> {
  const generator = new THREE.PMREMGenerator(renderer);
  const bake = (lights: Light[]) => {
    const room = buildRoom(lights);
    const { texture } = generator.fromScene(room.scene, 0, 1, 5000);
    room.dispose();
    return texture;
  };
  const full = bake([...KEY, ...FILL]);
  await breathe();
  const keyOnly = bake(KEY);
  generator.dispose();
  return { full, keyOnly };
}

function buildRoom(lights: Light[]) {
  const scene = new THREE.Scene();
  const box = new THREE.BoxGeometry(2400, 2400, 2400);
  const panel = new THREE.PlaneGeometry(1, 1);
  const walls = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide });
  const materials = [walls];
  scene.add(new THREE.Mesh(box, walls));

  for (const { size, position, brightness } of lights) {
    const glow = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    glow.color.setScalar(brightness);
    const mesh = new THREE.Mesh(panel, glow);
    mesh.scale.set(size[0], size[1], 1);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    materials.push(glow);
  }
  const dispose = () => {
    for (const item of [box, panel, ...materials]) item.dispose();
  };
  return { scene, dispose };
}
