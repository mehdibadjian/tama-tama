// 3D stop-motion clay Tama pet scene built with claymation.
// Client-only module (imported dynamically inside useEffect).

import type { SceneContext, SceneLive, SceneModule } from 'claymation';
import { sticker } from 'claymation';
import { getAccessoryItem, getThemeItem } from '@/lib/gamification-catalog';
import type { ClayAccessoryId, ClayThemeId } from '@/lib/gamification-types';

export type TamaAct = 'idle' | 'hop' | 'wave' | 'dance' | 'eat' | 'nap' | 'giggle' | 'cheer';

export interface TamaPetSceneOptions {
  colorHex: number;
  accessory: ClayAccessoryId;
  theme: ClayThemeId;
  compact?: boolean;
}

export interface TamaPetSceneLive extends SceneLive {
  triggerAct(act: TamaAct): void;
  setLook(nx: number, ny: number): void;
}

const ACT_DURATIONS: Record<TamaAct, number> = {
  idle: 0,
  hop: 0.9,
  wave: 1.5,
  dance: 1.8,
  eat: 1.5,
  nap: 2.8,
  giggle: 1.1,
  cheer: 1.4,
};

export function createTamaPetScene(opts: TamaPetSceneOptions): SceneModule {
  const theme = getThemeItem(opts.theme);
  const accItem = getAccessoryItem(opts.accessory);

  return {
    meta: {
      size: [640, 640],
      fps: 12,
      seconds: 6,
      loop: true,
      still: 0.8,
      light: theme.light,
      set: {
        backdrop: theme.backdropHex,
        floor: theme.floorHex,
        size: 8,
        pool: 0.16,
        shadowSize: 3.4,
        lampSize: 0.1,
      },
      lens: {
        focus: 0.48,
        band: 0.34,
        blur: opts.compact ? 0.8 : 1.4,
        vignette: 0.08,
        grain: 0.025,
      },
    },

    build(ctx: SceneContext): TamaPetSceneLive {
      const { THREE, kit, scene, camera, aspect } = ctx;
      const { sd, op, piece, eye, clay, squash, ease } = kit;

      const view = (a: number) => {
        kit.frame(camera, a, {
          target: [0, opts.compact ? 0.78 : 0.84, 0],
          dir: [0, 0.28, 1],
          tallDir: [0, 0.34, 1],
          width: opts.compact ? 2.55 : 2.95,
          height: opts.compact ? 2.4 : 2.65,
          tallWidth: opts.compact ? 2.45 : 2.75,
          tallHeight: opts.compact ? 2.55 : 2.75,
          fov: 32,
          tallFov: 36,
        });
      };
      view(aspect);

      // Ground cushion disc with soft clay rim
      const mat = piece(
        sd.cylinder(0, 0.055, 0, 1.18, 0.055, 0.045),
        [-1.28, -0.02, -1.28, 1.28, 0.14, 1.28],
        opts.theme === 'starlight' ? 0x4b5c8a : opts.theme === 'golden' ? 0xf5d4aa : 0xa6dfb4,
        { seed: 3, lumps: 0.4, dents: 1, detail: 40 },
      );
      scene.add(mat);

      // Tiny decorative pebbles and flowers on the cushion
      const pebblePositions: [number, number, number, number][] = [
        [-0.86, 0.1, 0.35, 0xded4c3],
        [0.88, 0.09, -0.18, 0xd4c8b6],
        [0.74, 0.09, 0.48, 0xf6c6d4],
      ];
      pebblePositions.forEach(([x, y, z, col], i) => {
        const p = piece(
          sd.ellipsoid(0, 0.04, 0, 0.11, 0.055, 0.09),
          [-0.14, -0.02, -0.12, 0.14, 0.12, 0.12],
          col,
          { seed: 21 + i, lumps: 0.6, dents: 0, detail: 44 },
        );
        p.position.set(x, y, z);
        scene.add(p);
      });

      const root = new THREE.Group();
      root.position.y = 0.09;
      scene.add(root);

      const petGroup = new THREE.Group();
      root.add(petGroup);

      // Cracked white eggshell cup grounded snugly on the disc
      const shellOuter = sd.ellipsoid(0, 0.48, 0, 0.72, 0.56, 0.68);
      const shellInner = sd.ellipsoid(0, 0.58, 0, 0.6, 0.48, 0.56);
      const zigzag = (x: number, y: number, z: number) => {
        const ang = Math.atan2(x, z);
        const tooth = Math.abs((((ang / (Math.PI * 2)) * 8 + 0.5) % 1 + 1) % 1 - 0.5) * 2;
        return y - (0.37 + tooth * 0.17);
      };
      const shellShape = op.carve(0.02, op.intersect(shellOuter, zigzag), shellInner);
      const shellMesh = piece(
        shellShape,
        [-0.82, -0.04, -0.78, 0.82, 0.65, 0.78],
        0xfaf7f2,
        { seed: 11, lumps: 0.45, dents: 2, detail: 52 },
      );
      petGroup.add(shellMesh);

      // Plump clay Tama body nestled inside the eggshell
      const bodyShape = op.blend(
        0.1,
        sd.ellipsoid(0, 0.82, 0, 0.58, 0.54, 0.54),
        sd.ellipsoid(-0.22, 0.74, 0.12, 0.36, 0.32, 0.36),
        sd.ellipsoid(0.22, 0.74, 0.12, 0.36, 0.32, 0.36),
      );
      const bodyMesh = piece(
        bodyShape,
        [-0.68, 0.22, -0.62, 0.68, 1.44, 0.62],
        opts.colorHex,
        { seed: 15, lumps: 0.55, dents: 2, detail: 54 },
      );
      petGroup.add(bodyMesh);

      // Glossy bead eyes
      const eyesGroup = new THREE.Group();
      petGroup.add(eyesGroup);
      const leftEye = eye(0.088, { pupilSize: 0.56 });
      leftEye.position.set(-0.21, 0.92, 0.47);
      const rightEye = eye(0.088, { pupilSize: 0.56 });
      rightEye.position.set(0.21, 0.92, 0.47);
      eyesGroup.add(leftEye, rightEye);

      // Sleepy closed-eyelid arcs (shown during nap & blink)
      const lidsGroup = new THREE.Group();
      lidsGroup.visible = false;
      const lidMat = clay(0x334155, { detail: 0.4, prints: 0, shine: 0.35 });
      for (const s of [-1, 1]) {
        const lid = new THREE.Mesh(
          new THREE.TorusGeometry(0.072, 0.02, 8, 16, Math.PI),
          lidMat,
        );
        lid.position.set(s * 0.21, 0.93, 0.515);
        lid.rotation.z = Math.PI;
        lidsGroup.add(lid);
      }
      petGroup.add(lidsGroup);

      // Rosy blush cheeks
      const blushMat = clay(0xf06588, { detail: 0.2, prints: 0, shine: 0.25 });
      for (const s of [-1, 1]) {
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), blushMat);
        blush.scale.set(1.3, 0.72, 0.42);
        blush.position.set(s * 0.34, 0.79, 0.43);
        blush.rotation.y = s * 0.42;
        petGroup.add(blush);
      }

      // Sculpted clay smile coil
      const smile = piece(
        sd.coil(
          [
            [-0.1, 0.81, 0.51],
            [-0.04, 0.765, 0.54],
            [0, 0.755, 0.545],
            [0.04, 0.765, 0.54],
            [0.1, 0.81, 0.51],
          ],
          0.024,
        ),
        [-0.16, 0.7, 0.46, 0.16, 0.86, 0.6],
        0x334155,
        { seed: 31, lumps: 0.2, dents: 0, detail: 90, floor: null as unknown as number },
      );
      petGroup.add(smile);

      // Happy open mouth (visible on cheer / eat / giggle)
      const openMouth = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 14, 12),
        clay(0x334155, { detail: 0.1, prints: 0, shine: 0.4 }),
      );
      openMouth.scale.set(1.15, 0.9, 0.45);
      openMouth.position.set(0, 0.765, 0.525);
      openMouth.visible = false;
      petGroup.add(openMouth);

      // Stubby clay arms pivoting at shoulders
      const makeArm = (side: -1 | 1) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.53, 0.72, 0.08);
        const armMesh = piece(
          sd.capsule([0, 0, 0], [side * 0.22, -0.05, 0.1], 0.105, 0.09),
          side < 0
            ? [-0.36, -0.19, -0.15, 0.14, 0.15, 0.26]
            : [-0.14, -0.19, -0.15, 0.36, 0.15, 0.26],
          opts.colorHex,
          { seed: side < 0 ? 41 : 42, lumps: 0.35, dents: 0, detail: 60, floor: null as unknown as number },
        );
        pivot.add(armMesh);
        return pivot;
      };
      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);
      petGroup.add(leftArm, rightArm);

      // Equipped 3D clay accessory using claymation's sticker builder
      if (accItem.stickerName) {
        const acc = sticker(accItem.stickerName, { seed: 7 });
        switch (accItem.id) {
          case 'crown':
            acc.scale.setScalar(0.58);
            acc.position.set(0, 1.32, 0.02);
            acc.rotation.z = -0.08;
            break;
          case 'party':
            acc.scale.setScalar(0.56);
            acc.position.set(0.06, 1.3, 0.02);
            acc.rotation.z = -0.18;
            break;
          case 'tophat':
            acc.scale.setScalar(0.68);
            acc.position.set(-0.04, 1.29, 0.02);
            acc.rotation.z = 0.08;
            break;
          case 'bunny':
            acc.scale.setScalar(0.76);
            acc.position.set(0, 1.22, -0.02);
            break;
          case 'glasses':
          case 'shades':
            acc.scale.setScalar(0.72);
            acc.position.set(0, 0.92, 0.52);
            break;
          case 'bow':
            acc.scale.setScalar(0.42);
            acc.position.set(0, 0.57, 0.59);
            break;
          case 'tie':
            acc.scale.setScalar(0.46);
            acc.position.set(0, 0.61, 0.62);
            break;
          case 'flower':
            acc.scale.setScalar(0.32);
            acc.position.set(-0.34, 1.18, 0.34);
            acc.rotation.z = 0.32;
            break;
          case 'star':
          case 'heart':
            acc.scale.setScalar(0.34);
            acc.position.set(0, 0.56, 0.64);
            break;
          default:
            break;
        }
        petGroup.add(acc);
      }

      // Floating clay sparkles
      const sparkleColor = opts.theme === 'starlight' ? 0xfcd34d : 0xa855f7;
      const sparkles = [
        { pos: [-0.88, 1.48, -0.15] as [number, number, number], s: 0.14, phase: 0 },
        { pos: [0.92, 1.56, -0.1] as [number, number, number], s: 0.12, phase: 2.1 },
        { pos: [0.84, 1.05, 0.18] as [number, number, number], s: 0.085, phase: 4.2 },
      ].map(({ pos, s, phase }, i) => {
        const star = sticker('star', { color: sparkleColor, seed: 60 + i });
        star.scale.setScalar(s * 2.1);
        star.position.set(...pos);
        star.userData = { baseY: pos[1], phase };
        scene.add(star);
        return star;
      });

      // Small clay apple treat prop for 'eat' act
      const treatProp = new THREE.Group();
      const apple = piece(
        sd.sphere(0, 0.14, 0, 0.14),
        [-0.18, -0.02, -0.18, 0.18, 0.32, 0.18],
        0xe85d5d,
        { seed: 77, lumps: 0.5, dents: 0, detail: 56, floor: null as unknown as number },
      );
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        clay(0x52a354, { detail: 0.2, prints: 0 }),
      );
      leaf.scale.set(1.4, 0.5, 0.7);
      leaf.position.set(0.06, 0.29, 0);
      leaf.rotation.z = 0.5;
      treatProp.add(apple, leaf);
      treatProp.visible = false;
      scene.add(treatProp);

      // Tiny clay sleep bubbles for 'nap' act
      const zzzBubbles = [0, 1].map(i => {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.06 + i * 0.028, 12, 10),
          clay(0xe0f2fe, { detail: 0.15, prints: 0, shine: 0.5 }),
        );
        b.visible = false;
        scene.add(b);
        return b;
      });

      // Act state
      let activeAct: TamaAct = 'idle';
      let actStart = 0;
      let latestT = 0;
      let lookTargetX = 0;
      let lookTargetY = 0;

      const setEyesClosed = (closed: boolean) => {
        eyesGroup.visible = !closed;
        lidsGroup.visible = closed;
      };

      const setMouthOpen = (open: boolean) => {
        smile.visible = !open;
        openMouth.visible = open;
      };

      const api: TamaPetSceneLive = {
        triggerAct(act: TamaAct) {
          activeAct = act;
          actStart = latestT;
        },
        setLook(nx: number, ny: number) {
          lookTargetX = Math.max(-1, Math.min(1, nx));
          lookTargetY = Math.max(-1, Math.min(1, ny));
        },
        resize(a: number) {
          view(a);
        },
        update(t: number, frame: number) {
          latestT = t;
          // Handle wrapped loop time gracefully
          let elapsed = t - actStart;
          if (elapsed < 0) {
            actStart = t;
            elapsed = 0;
          }
          if (activeAct !== 'idle' && elapsed > ACT_DURATIONS[activeAct]) {
            activeAct = 'idle';
          }

          // Reset transforms
          petGroup.position.set(0, 0, 0);
          petGroup.rotation.set(0, 0, 0);
          squash(petGroup, 1);
          leftArm.rotation.set(0, 0, 0);
          rightArm.rotation.set(0, 0, 0);
          treatProp.visible = false;
          zzzBubbles.forEach(b => { b.visible = false; });
          setMouthOpen(false);

          // Gentle idle blink every ~4s
          const blink = activeAct === 'idle' && frame % 48 >= 46;
          setEyesClosed(blink);

          // Look pupils toward cursor
          for (const e of [leftEye, rightEye]) {
            e.rotation.y = lookTargetX * 0.28;
            e.rotation.x = -lookTargetY * 0.18;
          }

          if (activeAct === 'idle') {
            const bob = Math.sin(t * ((Math.PI * 2) / 3)) * 0.032;
            const breath = 1 + Math.sin(t * ((Math.PI * 2) / 3)) * 0.025;
            petGroup.position.y = Math.max(0, bob);
            squash(petGroup, breath);
            leftArm.rotation.z = 0.08 * Math.sin(t * 2.1);
            rightArm.rotation.z = -0.08 * Math.sin(t * 2.1);
          } else if (activeAct === 'hop') {
            const p = elapsed / ACT_DURATIONS.hop;
            if (p < 0.2) {
              squash(petGroup, 1 - 0.22 * (p / 0.2));
            } else if (p < 0.78) {
              const air = (p - 0.2) / 0.58;
              petGroup.position.y = Math.sin(air * Math.PI) * 0.58;
              squash(petGroup, 1 + 0.16 * Math.sin(air * Math.PI));
              leftArm.rotation.z = -0.9 * Math.sin(air * Math.PI);
              rightArm.rotation.z = 0.9 * Math.sin(air * Math.PI);
              setMouthOpen(true);
            } else {
              const land = (p - 0.78) / 0.22;
              squash(petGroup, 1 - 0.22 * (1 - land) * Math.cos(land * Math.PI));
            }
          } else if (activeAct === 'wave') {
            const p = elapsed / ACT_DURATIONS.wave;
            rightArm.rotation.z = 0.95 + Math.sin(p * Math.PI * 6) * 0.45;
            petGroup.rotation.z = Math.sin(p * Math.PI * 2) * 0.07;
            squash(petGroup, 1 + 0.05 * Math.sin(p * Math.PI * 4));
            setMouthOpen(p > 0.15 && p < 0.85);
          } else if (activeAct === 'dance') {
            const p = elapsed / ACT_DURATIONS.dance;
            const beat = Math.sin(p * Math.PI * 6);
            petGroup.rotation.z = beat * 0.16;
            petGroup.position.y = Math.abs(beat) * 0.14;
            squash(petGroup, 0.94 + Math.abs(beat) * 0.14);
            leftArm.rotation.z = -0.45 - beat * 0.55;
            rightArm.rotation.z = 0.45 - beat * 0.55;
            setMouthOpen(true);
          } else if (activeAct === 'eat') {
            const p = elapsed / ACT_DURATIONS.eat;
            treatProp.visible = p < 0.65;
            if (p < 0.65) {
              const k = p / 0.65;
              treatProp.position.set(0.5 * (1 - k), 0.82 + Math.sin(k * Math.PI) * 0.25, 0.64);
              treatProp.scale.setScalar(1 - Math.max(0, k - 0.55) * 1.9);
            }
            const chomp = Math.abs(Math.sin(p * Math.PI * 7));
            squash(petGroup, 0.92 + chomp * 0.13);
            setMouthOpen(chomp > 0.45);
            if (p > 0.7) {
              petGroup.position.y = Math.sin(((p - 0.7) / 0.3) * Math.PI) * 0.22;
            }
          } else if (activeAct === 'nap') {
            const p = elapsed / ACT_DURATIONS.nap;
            setEyesClosed(true);
            const slow = Math.sin(p * Math.PI * 2);
            squash(petGroup, 0.9 + slow * 0.045);
            petGroup.rotation.z = 0.1 * ease.inOut(Math.min(1, p * 3));
            zzzBubbles.forEach((b, i) => {
              b.visible = true;
              const phase = (p * 1.6 + i * 0.5) % 1;
              b.position.set(0.45 + phase * 0.26, 1.15 + phase * 0.55, 0.25);
              b.scale.setScalar(0.6 + phase * 0.75);
            });
          } else if (activeAct === 'giggle') {
            const p = elapsed / ACT_DURATIONS.giggle;
            petGroup.rotation.z = Math.sin(p * Math.PI * 10) * 0.11;
            petGroup.rotation.y = Math.sin(p * Math.PI * 8) * 0.1;
            squash(petGroup, 0.94 + Math.abs(Math.sin(p * Math.PI * 8)) * 0.12);
            setEyesClosed(true);
            setMouthOpen(true);
          } else if (activeAct === 'cheer') {
            const p = elapsed / ACT_DURATIONS.cheer;
            const hopWave = Math.abs(Math.sin(p * Math.PI * 2));
            petGroup.position.y = hopWave * 0.48;
            squash(petGroup, 0.95 + hopWave * 0.14);
            leftArm.rotation.z = -1.05;
            rightArm.rotation.z = 1.05;
            setMouthOpen(true);
          }

          // Gently bob floating sparkles
          sparkles.forEach((s, i) => {
            const base = s.userData.baseY as number;
            const phase = s.userData.phase as number;
            s.position.y = base + Math.sin(t * ((Math.PI * 2) / 6) + phase) * 0.09;
            s.rotation.y = Math.sin(t * ((Math.PI * 2) / 6) + phase + i) * 0.4;
          });
        },
      };

      return api;
    },
  };
}
