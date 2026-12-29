// 3D stop-motion clay pond scene for Tama Pad Hop (client-only).

import type * as THREE from 'three';
import type { SceneContext, SceneLive, SceneModule } from 'claymation';
import { sticker } from 'claymation';
import type { ClayAccessoryId } from '@/lib/gamification-types';
import {
  EDGE,
  PAD_R,
  PadHopGame,
  ROW,
  padX,
  type HopCmd,
} from '@/lib/games/pad-hop-logic';

export interface PadHopSceneLive extends SceneLive {
  game: PadHopGame;
  press(cmd: HopCmd): boolean;
  restart(seed?: number): void;
}

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function createPadHopScene(opts: {
  colorHex: number;
  accessory?: ClayAccessoryId;
  seed?: number;
}): SceneModule {
  const seed0 = opts.seed ?? 42;

  return {
    meta: {
      size: [1280, 720],
      fps: 12,
      seconds: 60,
      loop: false,
      still: 0,
      light: 'studio',
      set: {
        backdrop: 0xbfe3d6,
        size: 16,
        shadowSize: 6.5,
        lampSize: 0.1,
      },
      lens: {
        focus: 0.45,
        band: 0.28,
        blur: 0,
        vignette: 0.14,
        grain: 0.02,
      },
    },

    build(ctx: SceneContext): PadHopSceneLive {
      const { THREE, kit, scene, camera, set, aspect } = ctx;
      const { sd, op, piece, eye, clay, squash, ease } = kit;

      const POND_COLOR = 0x83cbb8;
      set.backdrop.visible = false;
      scene.background = new THREE.Color(0xbfe3d6);
      const sceneFog = new THREE.Fog(0xbfe3d6, 12, 24);
      scene.fog = sceneFog;

      // Clay pond water sheet traveling with the camera
      const waterMat = clay(POND_COLOR, { scale: 2.0, detail: 0.4, prints: 0, shine: 0.4, wax: 0.6 });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.02;
      water.receiveShadow = true;
      scene.add(water);

      // Sculpted reusable lily pad prototypes (3 slight variants)
      const padColors = [0x58a85c, 0x67b862, 0x4d9957];
      const padProtos = padColors.map((col, idx) => {
        const notch = sd.capsule([0, 0.05, 0.14], [0, 0.05, PAD_R + 0.12], 0.02, 0.15);
        const disc = sd.cylinder(0, 0.05, 0, PAD_R, 0.05, 0.028);
        return piece(
          op.carve(0.02, disc, notch),
          [-PAD_R - 0.08, -0.02, -PAD_R - 0.08, PAD_R + 0.08, 0.14, PAD_R + 0.08],
          col,
          { seed: 100 + idx, lumps: 0.7, dents: 1, detail: 34 },
        );
      });

      // Tiny pink lotus bud prototype
      const budProto = piece(
        sd.drop(0, 0.04, 0, 0.12, 0.02, 0.22),
        [-0.16, -0.02, -0.16, 0.16, 0.3, 0.16],
        0xf79eb8,
        { seed: 120, lumps: 0.4, dents: 0, detail: 50, floor: null as unknown as number },
      );

      // Grassy bank slab prototype & reusable side bank geometry
      const bankMat = clay(0x91cc72, { scale: 2, detail: 0.5, prints: 0, shine: 0.2 });
      const bankProto = new THREE.Mesh(new THREE.BoxGeometry(EDGE * 2 + 5.2, 0.34, ROW * 0.94), bankMat);
      bankProto.position.y = 0.08;
      bankProto.receiveShadow = true;
      bankProto.castShadow = false;
      const sideBankGeo = new THREE.BoxGeometry(2.6, 0.42, ROW * 1.02);

      // Side bank reeds prototype
      const reedProto = piece(
        sd.capsule([0, 0, 0], [0.06, 0.75, 0.04], 0.04, 0.03),
        [-0.12, -0.02, -0.12, 0.16, 0.82, 0.12],
        0x5a8d4f,
        { seed: 130, lumps: 0.6, dents: 0, detail: 48 },
      );

      // Decorative pebbles
      const pebbleProto = piece(
        sd.ellipsoid(0, 0.05, 0, 0.14, 0.07, 0.11),
        [-0.18, -0.02, -0.15, 0.18, 0.15, 0.15],
        0xd6ccbc,
        { seed: 140, lumps: 0.7, dents: 0, detail: 40 },
      );

      // Player: sculpted Clay Tama!
      const player = new THREE.Group();
      const bodyWrap = new THREE.Group();
      player.add(bodyWrap);

      const tamaBody = piece(
        op.blend(
          0.08,
          sd.ellipsoid(0, 0.34, 0, 0.3, 0.29, 0.28),
          sd.ellipsoid(0, 0.16, 0, 0.32, 0.16, 0.3),
        ),
        [-0.38, -0.02, -0.36, 0.38, 0.7, 0.36],
        opts.colorHex,
        { seed: 155, lumps: 0.5, dents: 1, detail: 48 },
      );
      bodyWrap.add(tamaBody);

      // Little white eggshell belt around bottom
      const shellRing = piece(
        sd.cylinder(0, 0.09, 0, 0.325, 0.085, 0.045),
        [-0.38, -0.02, -0.38, 0.38, 0.22, 0.38],
        0xfaf7f2,
        { seed: 156, lumps: 0.4, dents: 0, detail: 44 },
      );
      bodyWrap.add(shellRing);

      // Eyes facing +z (yaw=PI turns to face -z when hopping forward!)
      for (const s of [-1, 1]) {
        const e = eye(0.055, { pupilSize: 0.58 });
        e.position.set(s * 0.11, 0.41, 0.24);
        bodyWrap.add(e);
        const cheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 10, 8),
          clay(0xf06588, { detail: 0.2, prints: 0 }),
        );
        cheek.scale.set(1.2, 0.65, 0.4);
        cheek.position.set(s * 0.19, 0.33, 0.22);
        bodyWrap.add(cheek);
      }

      // Optional tiny head/neck accessory
      if (opts.accessory && opts.accessory !== 'none') {
        if (opts.accessory === 'crown' || opts.accessory === 'party' || opts.accessory === 'tophat' || opts.accessory === 'bunny') {
          const acc = sticker(opts.accessory, { seed: 7 });
          acc.scale.setScalar(opts.accessory === 'bunny' ? 0.38 : 0.32);
          acc.position.set(0, 0.62, 0);
          bodyWrap.add(acc);
        } else if (opts.accessory === 'bow' || opts.accessory === 'tie') {
          const acc = sticker(opts.accessory, { seed: 7 });
          acc.scale.setScalar(0.24);
          acc.position.set(0, 0.2, 0.31);
          bodyWrap.add(acc);
        }
      }
      scene.add(player);

      // Splash ripple ring & droplets
      const ringMat = clay(0xffffff, { detail: 0.3, prints: 0, shine: 0.4 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 8, 20), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.visible = false;
      scene.add(ring);

      const drops = Array.from({ length: 6 }, () => {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), ringMat);
        d.visible = false;
        scene.add(d);
        return d;
      });

      // Row mesh management
      let game = new PadHopGame(seed0);
      let t0 = 0;
      let lastT = 0;
      const rowGroups = new Map<number, THREE.Group>();

      const makeRowGroup = (i: number) => {
        const data = game.row(i);
        const g = new THREE.Group();
        g.position.z = -i * ROW;
        g.userData.pads = [] as THREE.Object3D[];

        if (data.bank) {
          g.add(bankProto.clone());
          for (const s of [-1, 1]) {
            const p = pebbleProto.clone();
            p.position.set(s * (1.8 + hash(i, s + 3) * 1.4), 0.25, (hash(i, s + 9) - 0.5) * 0.5);
            p.rotation.y = hash(i, s + 11) * Math.PI;
            g.add(p);
          }
        } else {
          data.pads.forEach((pad, idx) => {
            const holder = new THREE.Group();
            const mesh = padProtos[pad.kind % padProtos.length].clone();
            mesh.scale.setScalar(pad.radius / PAD_R);
            mesh.rotation.y = pad.spin;
            holder.add(mesh);
            if (idx === 0 && hash(i, 33) < 0.35) {
              const bud = budProto.clone();
              bud.position.set(-pad.radius * 0.35, 0.08, -pad.radius * 0.25);
              holder.add(bud);
            }
            holder.position.y = 0.05;
            g.add(holder);
            (g.userData.pads as THREE.Object3D[]).push(holder);
          });
        }

        // Side banks framing the pond edges
        for (const s of [-1, 1]) {
          const side = new THREE.Mesh(sideBankGeo, bankMat);
          side.position.set(s * (EDGE + 1.55), 0.08, 0);
          side.receiveShadow = true;
          g.add(side);
          if (hash(i, s + 21) < 0.72) {
            const r = reedProto.clone();
            r.position.set(s * (EDGE + 0.72 + hash(i, s + 4) * 0.9), 0.28, (hash(i, s + 7) - 0.5) * 0.6);
            r.rotation.y = hash(i, s + 13) * Math.PI;
            r.scale.setScalar(0.8 + hash(i, s + 19) * 0.4);
            g.add(r);
          }
        }

        scene.add(g);
        rowGroups.set(i, g);
      };

      const keepRows = (centre: number) => {
        for (let i = centre - 2; i <= centre + 8; i++) {
          if (i >= -1 && !rowGroups.has(i)) makeRowGroup(i);
        }
        for (const [i, g] of rowGroups) {
          if (i < centre - 2 || i > centre + 8) {
            scene.remove(g);
            rowGroups.delete(i);
          }
        }
      };

      let camZ = -1.6;
      let aspectNow = aspect;

      const follow = (a: number) => {
        const dist = kit.frame(camera, a, {
          target: [0, 0.2, camZ],
          dir: [0, 5.2, 6.2],
          tallDir: [0, 7.2, 5.0],
          width: a >= 1 ? 10.4 : 8.6,
          height: 6.4,
          fov: 32,
          tallFov: 44,
        });
        sceneFog.near = dist + 2.5;
        sceneFog.far = dist + 10;
        set.root.position.z = camZ;
        water.position.z = camZ - 3;
      };
      follow(aspectNow);
      keepRows(0);

      const api: PadHopSceneLive = {
        get game() {
          return game;
        },
        press(cmd: HopCmd) {
          return game.input(cmd, Math.max(0, lastT - t0));
        },
        restart(seed = Math.floor(Math.random() * 1e6)) {
          for (const g of rowGroups.values()) scene.remove(g);
          rowGroups.clear();
          game = new PadHopGame(seed);
          t0 = lastT;
          camZ = -1.6;
          player.rotation.set(0, Math.PI, 0);
          player.visible = true;
          ring.visible = false;
          drops.forEach(d => { d.visible = false; });
          keepRows(0);
        },
        resize(a: number) {
          aspectNow = a;
          follow(a);
        },
        update: (t: number) => updateScene(t),
      };

      const updateScene = (t: number) => {
        lastT = t;
        const gt = Math.max(0, t - t0);
        game.step(gt);
        const pose = game.pose(gt);
        const currentRow = Math.round(-pose.z / ROW);
        keepRows(currentRow);

        for (const [i, g] of rowGroups) {
          const data = game.row(i);
          const list = g.userData.pads as THREE.Object3D[];
          list.forEach((p, idx) => {
            p.position.x = padX(data, data.pads[idx], gt);
            p.rotation.z = 0.025 * Math.sin(gt * 2.2 + i + idx);
          });
        }

        const rz = -pose.z / ROW;
        const ra = Math.max(0, Math.floor(rz));
        const groundOf = (r: number) => (game.row(r).bank ? 0.25 : 0.14);
        const ground = groundOf(ra) + (groundOf(ra + 1) - groundOf(ra)) * Math.max(0, Math.min(1, rz - ra));

        player.position.set(pose.x, ground + pose.y - pose.sink * 0.55, pose.z);
        player.rotation.set(pose.air > 0 && pose.air < 1 ? -(pose.air - 0.5) * 0.45 : 0, pose.yaw, 0);
        const breath = pose.air === 0 && game.state !== 'over' ? 1 + 0.03 * Math.sin(gt * 3.1) : 1;
        squash(bodyWrap, pose.s * breath);
        player.visible = pose.sink < 1;

        if (game.state === 'over' && game.cause === 'reeds' && game.overAt != null) {
          const k = Math.min(1, (gt - game.overAt) / 0.45);
          player.rotation.z = Math.sign(pose.x || 1) * -1.2 * ease.back(k);
        }

        // Splash / land ripples
        const splashTime =
          game.state === 'over' && game.cause === 'splash' && game.overAt != null
            ? gt - game.overAt
            : 99;
        const landRing = pose.air === 0 && pose.since < 0.45 && game.state !== 'over';
        ring.visible = (splashTime >= 0 && splashTime < 0.65) || landRing;
        if (ring.visible) {
          const age = splashTime < 0.65 ? splashTime : pose.since;
          const s = 0.35 + age * 1.5;
          ring.scale.set(s, s, 1);
          ring.position.set(pose.x, 0.09, pose.z);
        }

        drops.forEach((d, k) => {
          const show = splashTime >= 0 && splashTime < 0.52;
          d.visible = show;
          if (show) {
            const a = (k / drops.length) * Math.PI * 2;
            d.position.set(
              pose.x + Math.cos(a) * splashTime * 0.9,
              0.1 + 2.3 * splashTime - 4.7 * splashTime * splashTime,
              pose.z + Math.sin(a) * splashTime * 0.9,
            );
          }
        });

        camZ += (pose.z - 1.75 - camZ) * 0.34;
        follow(aspectNow);
      };

      updateScene(0);
      return api;
    },
  };
}
