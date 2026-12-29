// 3D stop-motion snowy slope scene for Clay Snow Slide (client-only).

import type * as THREE from 'three';
import type { SceneContext, SceneLive, SceneModule } from 'claymation';
import { sticker } from 'claymation';
import {
  SEG,
  SnowSlideGame,
  speedAt,
  type ObstacleKind,
} from '@/lib/games/snow-slide-logic';

export interface SnowSlideSceneLive extends SceneLive {
  game: SnowSlideGame;
  press(cmd: 'jump'): boolean;
  restart(seed?: number): void;
}

const SKY = 0xd3e4ee;
const SLOPE = -0.15;

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function createSnowSlideScene(opts: {
  colorHex: number;
  seed?: number;
}): SceneModule {
  const seed0 = opts.seed ?? 7;

  return {
    meta: {
      size: [1280, 720],
      fps: 12,
      seconds: 120,
      loop: false,
      still: 0,
      light: [0xfff6ec, 2.2, [-2.5, 4.5, 3.0], 0xe4eefa, 0xc8d4e2, 1.5, 0xe8f0ff, 0.9, 1.0],
      set: {
        backdrop: SKY,
        size: 8,
        sweep: false,
        shadowSize: 6.5,
      },
      lens: {
        focus: 0.45,
        band: 0.28,
        blur: 1.5,
        vignette: 0.14,
        grain: 0.025,
      },
    },

    build(ctx: SceneContext): SnowSlideSceneLive {
      const { THREE, kit, scene, camera, set, aspect } = ctx;
      const { sd, op, piece, eye, clay, squash } = kit;

      set.backdrop.visible = false;
      scene.background = new THREE.Color(SKY);
      const sceneFog = new THREE.Fog(SKY, 14, 28);
      scene.fog = sceneFog;

      const world = new THREE.Group();
      world.rotation.z = SLOPE;
      scene.add(world);

      // Snow hill strip profile
      const prof: [number, number][] = [
        [-6.5, -2.2],
        [-5.5, -0.7],
        [-3.6, -0.32],
        [-2.0, -0.14],
        [-1.3, 0.01],
        [0, 0],
        [2.2, 0.02],
        [4.5, 0.08],
        [4.5, -1.2],
      ];
      const snowMat = clay(0xf4f7fb, { scale: 2, detail: 0.8, prints: 0.25, shine: 0.28, wax: 0.55, vertexColors: true });
      const makeHillSeg = (k: number) => {
        const g = kit.strip(prof, SEG, { start: k * SEG, seed: 3, lumps: 0.05, size: 0.55, spacing: 0.12, shade: 0.1 });
        const mesh = new THREE.Mesh(g, snowMat);
        mesh.rotation.y = Math.PI / 2;
        mesh.receiveShadow = true;
        return mesh;
      };

      // Cloned obstacle prototypes
      const snowCap = (base: (x: number, y: number, z: number) => number, y0: number) =>
        op.skin(base, (_x, y) => y0 - y, 0.035, 0.03);

      const rockF = op.blend(0.08, sd.ellipsoid(0, 0.16, 0, 0.3, 0.22, 0.26), sd.ellipsoid(0.12, 0.1, 0.08, 0.2, 0.14, 0.18));
      const rock = new THREE.Group();
      rock.add(
        piece(op.intersect(rockF, sd.box(0, 0.3, 0, 0.5, 0.3, 0.5, 0.01)), [-0.34, -0.02, -0.3, 0.36, 0.4, 0.32], 0x706b68, { seed: 10, lumps: 1.1, dents: 2, detail: 44 }),
        piece(snowCap(rockF, 0.26), [-0.3, 0.2, -0.28, 0.32, 0.42, 0.3], 0xf6f8fa, { seed: 11, lumps: 0.5, dents: 0, detail: 50, floor: null as unknown as number }),
      );
      const bigrock = rock.clone();
      bigrock.scale.set(1.32, 1.28, 1.32);

      const log = new THREE.Group();
      const logF = op.move(op.rotateX(sd.cylinder(0, 0, 0, 0.19, 0.58, 0.06), Math.PI / 2), 0, 0.17, 0);
      log.add(
        piece(logF, [-0.24, -0.02, -0.64, 0.24, 0.4, 0.64], 0x734f34, { seed: 12, lumps: 0.8, dents: 2, detail: 44 }),
        piece(snowCap(logF, 0.27), [-0.22, 0.2, -0.62, 0.22, 0.42, 0.62], 0xf6f8fa, { seed: 13, lumps: 0.5, dents: 0, detail: 50, floor: null as unknown as number }),
      );

      const KIND_MAP: Record<ObstacleKind, typeof rock> = { rock, bigrock, log };

      // Collectible golden clay star prototype
      const starProto = sticker('star', { color: 0xfbbf24, seed: 22 });
      starProto.scale.setScalar(0.5);

      // Snow-dusted pine tree prototypes
      const makePine = (h: number, col: number, s: number) => {
        const g = new THREE.Group();
        const crown = op.blend(
          0.06,
          sd.cone(0, h * 0.2, 0, h * 0.32, 0.02, h * 0.38),
          sd.cone(0, h * 0.45, 0, h * 0.25, 0.02, h * 0.36),
          sd.cone(0, h * 0.7, 0, h * 0.18, 0.02, h * 0.32),
        );
        g.add(
          piece(crown, [-h * 0.38, h * 0.12, -h * 0.36, h * 0.38, h * 1.06, h * 0.36], col, { seed: s, lumps: 1.2, dents: 2, detail: 30, floor: null as unknown as number }),
          piece(sd.capsule([0, 0, 0], [0, h * 0.28, 0], h * 0.05), [-h * 0.09, -0.02, -h * 0.09, h * 0.09, h * 0.34, h * 0.09], 0x7a5a42, { seed: s + 1, detail: 32 }),
        );
        return g;
      };
      const pines = [makePine(1.5, 0x5c806c, 30), makePine(1.85, 0x517362, 34)];

      // Far parallax hills
      const farHills = [
        [-4, -11, 4.5, 0xdbe7f0],
        [5, -13, 5.2, 0xd6e4ee],
        [15, -12, 4.6, 0xdde9f1],
        [25, -13, 5.2, 0xd6e4ee],
      ].map(([x, z, r, c]) => {
        const h = new THREE.Mesh(
          new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          clay(c, { detail: 0.2, prints: 0, wax: 0.25 }),
        );
        h.position.set(x, -3.5, z);
        h.userData = { x0: x };
        scene.add(h);
        return h;
      });

      // Player: belly-sliding Clay Tama facing +x
      const player = new THREE.Group();
      const bodyWrap = new THREE.Group();
      player.add(bodyWrap);

      const tamaBody = piece(
        op.blend(
          0.1,
          sd.ellipsoid(0, 0.26, 0, 0.38, 0.23, 0.28),
          sd.ellipsoid(0.28, 0.34, 0, 0.22, 0.21, 0.22),
        ),
        [-0.44, 0, -0.34, 0.56, 0.62, 0.34],
        opts.colorHex,
        { seed: 44, lumps: 0.55, dents: 1, detail: 48 },
      );
      bodyWrap.add(tamaBody);

      // Cute white scarf / shell edge on tummy
      const tummy = piece(
        sd.ellipsoid(-0.04, 0.14, 0, 0.34, 0.12, 0.26),
        [-0.4, 0, -0.29, 0.32, 0.28, 0.29],
        0xfaf7f2,
        { seed: 45, lumps: 0.3, dents: 0, detail: 42 },
      );
      bodyWrap.add(tummy);

      for (const s of [-1, 1]) {
        const e = eye(0.052, { pupilSize: 0.6 });
        e.position.set(0.42, 0.41, s * 0.11);
        e.lookAt(1.5, 0.41, s * 0.35);
        bodyWrap.add(e);
        const cheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 8, 8),
          clay(0xf06588, { detail: 0.1, prints: 0 }),
        );
        cheek.position.set(0.41, 0.33, s * 0.16);
        bodyWrap.add(cheek);
      }

      const armProto = piece(
        sd.capsule([0, 0, 0], [-0.24, 0, 0], 0.06, 0.04),
        [-0.3, -0.08, -0.08, 0.08, 0.08, 0.08],
        opts.colorHex,
        { seed: 47, dents: 0, detail: 44, floor: null as unknown as number },
      );
      const arms = [-1, 1].map(s => {
        const g = new THREE.Group();
        const a = armProto.clone();
        g.add(a);
        g.position.set(0.12, 0.28, s * 0.24);
        bodyWrap.add(g);
        return g;
      });
      world.add(player);

      // Snow spray puffs
      const sprayMat = clay(0xffffff, { detail: 0.5, prints: 0, shine: 0.2 });
      const sprays = Array.from({ length: 5 }, () => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), sprayMat);
        p.castShadow = false;
        world.add(p);
        return p;
      });

      // Falling snowflakes on twos
      const flakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      const flakes = Array.from({ length: 36 }, (_, i) => {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), flakeMat);
        f.userData = { u: hash(i, 1), z: -2.2 + hash(i, 2) * 3.8, off: hash(i, 3) };
        scene.add(f);
        return f;
      });

      let game = new SnowSlideGame(seed0);
      let t0 = 0;
      let lastT = 0;
      const segGroups = new Map<number, { group: THREE.Group; stars: { mesh: THREE.Object3D; idx: number }[] }>();

      const makeSegGroup = (k: number) => {
        const s = game.seg(k);
        const g = new THREE.Group();
        g.add(makeHillSeg(k));

        for (const o of s.obstacles) {
          const m = KIND_MAP[o.kind].clone();
          m.position.set(o.x, 0, 0);
          m.rotation.y = o.kind === 'log' ? 0 : o.spin;
          g.add(m);
        }

        const stars: { mesh: THREE.Object3D; idx: number }[] = [];
        s.stars.forEach((star, idx) => {
          const m = starProto.clone();
          m.position.set(star.x, star.y, 0);
          g.add(m);
          stars.push({ mesh: m, idx });
        });

        for (let i = 0; i < 2; i++) {
          const tree = pines[Math.floor(hash(k, i + 5) * pines.length)].clone();
          tree.position.set(k * SEG + hash(k, i + 11) * SEG, -0.1, -1.8 - hash(k, i + 19) * 2.0);
          tree.scale.setScalar(0.85 + hash(k, i + 23) * 0.45);
          g.add(tree);
        }

        world.add(g);
        segGroups.set(k, { group: g, stars });
      };

      const keepSegs = (x: number) => {
        const cur = Math.floor(x / SEG);
        for (let k = cur - 1; k <= cur + 3; k++) {
          if (k >= 0 && !segGroups.has(k)) makeSegGroup(k);
        }
        for (const [k, entry] of segGroups) {
          if (k < cur - 1 || k > cur + 3) {
            world.remove(entry.group);
            segGroups.delete(k);
          }
        }
      };

      let aspectNow = aspect;
      const follow = (px: number, a: number) => {
        const worldPos = new THREE.Vector3(px + (a < 1 ? 1.8 : 2.6), 0.35, 0);
        worldPos.applyAxisAngle(new THREE.Vector3(0, 0, 1), SLOPE);
        const dist = kit.frame(camera, a, {
          target: [worldPos.x, worldPos.y, worldPos.z],
          dir: [0.35, 1.35, 5.2],
          tallDir: [-4.6, 2.2, 2.1],
          width: a >= 1 ? 10.6 : 6.2,
          height: 5.4,
          tallWidth: 4.8,
          tallHeight: 5.6,
          fov: 32,
          tallFov: 46,
        });
        sceneFog.near = dist + 2.5;
        sceneFog.far = dist + 14;
        set.root.position.set(worldPos.x, worldPos.y, 0);
      };

      keepSegs(0);
      follow(0, aspectNow);

      const api: SnowSlideSceneLive = {
        get game() {
          return game;
        },
        press(cmd: 'jump') {
          return game.input(cmd, Math.max(0, lastT - t0));
        },
        restart(seed = Math.floor(Math.random() * 1e6)) {
          for (const entry of segGroups.values()) world.remove(entry.group);
          segGroups.clear();
          game = new SnowSlideGame(seed);
          t0 = lastT;
          player.rotation.set(0, 0, 0);
          keepSegs(0);
          follow(0, aspectNow);
        },
        resize(a: number) {
          aspectNow = a;
          follow(game.x(Math.max(0, lastT - t0)), a);
        },
        update: (t: number) => updateScene(t),
      };

      const updateScene = (t: number) => {
        lastT = t;
        const gt = Math.max(0, t - t0);
        game.step(gt);
        const pose = game.pose(gt);
        keepSegs(pose.x);

        player.position.set(pose.x, pose.y, 0);
        if (game.state === 'over' && game.overAt != null) {
          const k = Math.min(1, (gt - game.overAt) / 0.45);
          player.rotation.z = -0.9 * k;
          player.position.y = Math.sin(k * Math.PI) * 0.25;
        } else {
          player.rotation.z = pose.air > 0 ? Math.sin(pose.air * Math.PI) * 0.25 : 0;
        }
        squash(bodyWrap, pose.s);
        arms.forEach((a, i) => {
          a.rotation.y = (i === 0 ? 1 : -1) * (0.2 + Math.sin(gt * 9) * 0.25);
        });

        // Animate stars and hide collected ones
        for (const [k, entry] of segGroups) {
          const segData = game.seg(k);
          entry.stars.forEach(({ mesh, idx }) => {
            const starData = segData.stars[idx];
            mesh.visible = !starData.got;
            if (!starData.got) {
              mesh.rotation.y = gt * 2.4 + idx;
              mesh.position.y = starData.y + Math.sin(gt * 3.5 + idx) * 0.08;
            }
          });
        }

        // Trailing snow spray puffs
        const speed = speedAt(game.play(gt));
        sprays.forEach((p, i) => {
          const show = game.state === 'playing' && pose.air === 0;
          p.visible = show;
          if (show) {
            const age = (gt * 2.4 + i / sprays.length) % 1;
            p.position.set(pose.x - 0.35 - age * (0.55 + speed * 0.08), 0.1 + Math.sin(age * Math.PI) * 0.22, (i - 2) * 0.08);
            p.scale.setScalar((1 - age) * 1.15);
          }
        });

        // Snowfall
        flakes.forEach((f, i) => {
          const u = f.userData.u as number;
          const off = f.userData.off as number;
          const fallY = 3.6 - ((gt * 0.55 + off) % 1) * 5.2;
          const driftX = pose.x + (u - 0.5) * 12;
          f.position.set(driftX, fallY + pose.x * Math.sin(SLOPE) * 0.5, (f.userData.z as number) + Math.sin(gt + i) * 0.1);
        });

        farHills.forEach(h => {
          const x0 = h.userData.x0 as number;
          h.position.x = pose.x * 0.85 + x0;
        });

        follow(pose.x, aspectNow);
      };

      updateScene(0);
      return api;
    },
  };
}
