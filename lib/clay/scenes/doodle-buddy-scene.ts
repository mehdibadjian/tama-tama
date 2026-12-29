// 3D living clay doodle scene for Clay Doodle Buddy (client-only).

import type { Doodle, SceneContext, SceneLive, SceneModule } from 'claymation';
import { alive, doodle, fitting } from 'claymation';
import type {
  DoodleActName,
  DoodleStickerName,
  DoodleStroke,
} from '@/lib/games/doodle-storage';

export interface DoodleBuddySceneLive extends SceneLive {
  playAct(name: DoodleActName): void;
  addSticker(name: DoodleStickerName): void;
  clearStickers(): void;
  nudge(): void;
}

export function createDoodleBuddyScene(opts: {
  strokes: DoodleStroke[];
  initialStickers?: DoodleStickerName[];
  seed?: number;
}): SceneModule {
  const seed = opts.seed ?? 3;

  return {
    meta: {
      size: [720, 720],
      fps: 12,
      seconds: 24,
      loop: true,
      still: 0,
      light: [0xfff3e8, 2.8, [-3.0, 4.0, 2.5], 0xfffaf4, 0xf0cfb6, 1.2, 0xfff0e4, 0.8, 1.0],
      set: {
        backdrop: 0xf3ecdf,
        size: 14,
        pool: 0.2,
        lampSize: 0.11,
        shadowSize: 4.0,
      },
      lens: {
        vignette: 0.06,
        grain: 0.02,
        blur: 0,
      },
    },

    build(ctx: SceneContext): DoodleBuddySceneLive {
      const { kit, scene, camera, aspect } = ctx;

      const view = (a: number) => {
        kit.frame(camera, a, {
          target: [0, 0.92, 0],
          dir: [0, 0.2, 1],
          tallDir: [0, 0.22, 1],
          width: a < 1 ? 2.5 : 3.0,
          height: a < 1 ? 3.0 : 2.7,
          fov: 30,
          tallFov: 34,
        });
      };
      view(aspect);

      const d: Doodle = doodle(opts.strokes, { seed });
      scene.add(d.group);

      const stickOne = (name: DoodleStickerName) => {
        const fit = fitting(d, name);
        d.stick({ sticker: name, ...fit });
      };

      for (const s of opts.initialStickers ?? []) {
        stickOne(s);
      }

      const life = alive(d, { seed, calm: false });
      life.play('born');

      const tapCycle: DoodleActName[] = ['giggle', 'hop', 'wave', 'dance', 'amazed'];
      let tapIdx = 0;

      return {
        playAct(name: DoodleActName) {
          life.play(name);
        },
        addSticker(name: DoodleStickerName) {
          stickOne(name);
          life.play('amazed');
        },
        clearStickers() {
          while (d.stuck.length > 0) {
            const last = d.stuck[d.stuck.length - 1];
            d.unstick(last);
          }
          life.play('hop');
        },
        nudge() {
          const next = tapCycle[tapIdx % tapCycle.length];
          tapIdx += 1;
          life.play(next);
        },
        resize(a: number) {
          view(a);
        },
        update() {
          life.step();
        },
      };
    },
  };
}
