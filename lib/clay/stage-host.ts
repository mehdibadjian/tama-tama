// Shared helpers for safely mounting, disposing, and storing state for claymation stages.

export function safeStorageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be full or blocked in private browsing.
  }
}

interface DisposableLike {
  dispose?: () => void;
}

interface MaterialLike extends DisposableLike {
  [key: string]: unknown;
  uniforms?: Record<string, { value?: unknown }>;
}

interface Object3DLike {
  geometry?: DisposableLike;
  material?: MaterialLike | MaterialLike[];
  isInstancedMesh?: boolean;
  dispose?: () => void;
  traverse?: (cb: (o: Object3DLike) => void) => void;
}

interface MountedStageLike {
  dispose?: () => void;
  lens?: { composer?: DisposableLike } | null;
  scene?: Object3DLike;
}

export function disposeMountedStage(stage: MountedStageLike | null | undefined): void {
  if (!stage) return;

  try {
    const geometries = new Set<DisposableLike>();
    const materials = new Set<MaterialLike>();
    const textures = new Set<DisposableLike>();

    stage.scene?.traverse?.(obj => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          if (m) materials.add(m);
        }
      }
      if (obj.isInstancedMesh && typeof obj.dispose === 'function') {
        try {
          obj.dispose();
        } catch {
          // ignore
        }
      }
    });

    for (const m of materials) {
      for (const val of Object.values(m)) {
        if (val && typeof val === 'object' && 'isTexture' in val && (val as { isTexture?: boolean }).isTexture) {
          textures.add(val as DisposableLike);
        }
      }
      if (m.uniforms) {
        for (const u of Object.values(m.uniforms)) {
          const val = u?.value;
          if (val && typeof val === 'object' && 'isTexture' in val && (val as { isTexture?: boolean }).isTexture) {
            textures.add(val as DisposableLike);
          }
        }
      }
    }

    for (const t of textures) {
      try { t.dispose?.(); } catch { /* ignore */ }
    }
    for (const g of geometries) {
      try { g.dispose?.(); } catch { /* ignore */ }
    }
    for (const m of materials) {
      try { m.dispose?.(); } catch { /* ignore */ }
    }
  } catch {
    // ignore scene traversal errors during teardown
  }

  try {
    stage.lens?.composer?.dispose?.();
  } catch {
    // ignore
  }

  try {
    stage.dispose?.();
  } catch {
    // ignore
  }
}
