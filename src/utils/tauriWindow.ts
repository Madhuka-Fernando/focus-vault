"use client";

export const MINI_BAR_WIDTH = 350;
export const MINI_BAR_HEIGHT = 194;
export const DEFAULT_FULL_WIDTH = 1120;
export const DEFAULT_FULL_HEIGHT = 760;

const SAVED_WINDOW_SIZE_KEY = "focusvault-full-window-size";

interface WindowDimensions {
  width: number;
  height: number;
}

/**
 * Returns true when running inside the native Tauri v2 desktop webview.
 */
export function isTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return "__TAURI_INTERNALS__" in window || "__TAURI__" in window;
}

/**
 * Shrinks the native Tauri desktop window to Mini-Bar mode and enables `alwaysOnTop(true)`.
 * Saves the previous full workspace dimensions in `sessionStorage` so `Expand` restores them.
 */
export async function enterMiniBarWindow(
  exactHeight: number = MINI_BAR_HEIGHT
): Promise<boolean> {
  if (!isTauriRuntime()) return false;

  try {
    const [{ getCurrentWindow }, { LogicalSize }] = await Promise.all([
      import("@tauri-apps/api/window"),
      import("@tauri-apps/api/dpi"),
    ]);

    const appWindow = getCurrentWindow();

    try {
      const [physicalSize, scaleFactor] = await Promise.all([
        appWindow.innerSize(),
        appWindow.scaleFactor(),
      ]);
      const logical = physicalSize.toLogical(scaleFactor);

      // Only save full-mode dimensions (avoid overwriting with Mini-Bar dimensions on reload)
      if (logical.width > 420 && logical.height > 320) {
        const snapshot: WindowDimensions = {
          width: Math.round(logical.width),
          height: Math.round(logical.height),
        };
        window.sessionStorage.setItem(
          SAVED_WINDOW_SIZE_KEY,
          JSON.stringify(snapshot)
        );
      }
    } catch {
      // Non-fatal if reading innerSize fails
    }

    const targetHeight = Math.max(160, Math.ceil(exactHeight));
    await appWindow.setMinSize(new LogicalSize(300, 160));
    await appWindow.setSize(new LogicalSize(MINI_BAR_WIDTH, targetHeight));
    await appWindow.setAlwaysOnTop(true);
    await appWindow.setFocus();
    return true;
  } catch (err) {
    console.warn("Tauri window Mini-Bar resize skipped:", err);
    return false;
  }
}

/**
 * Tightens the Tauri Mini-Bar `LogicalSize` height to match the exact rendered DOM height
 * of the Mini-Bar container (compensating automatically if any OS includes titlebar chrome).
 */
export async function fitMiniBarToContentHeight(
  contentHeight: number
): Promise<void> {
  if (!isTauriRuntime() || contentHeight <= 0) return;

  try {
    const [{ getCurrentWindow }, { LogicalSize }] = await Promise.all([
      import("@tauri-apps/api/window"),
      import("@tauri-apps/api/dpi"),
    ]);

    const appWindow = getCurrentWindow();
    const desired = Math.max(160, Math.ceil(contentHeight));

    await appWindow.setMinSize(new LogicalSize(300, 160));
    await appWindow.setSize(new LogicalSize(MINI_BAR_WIDTH, desired));

    // Wait one frame and compensate if the OS deducted titlebar chrome from innerHeight
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => resolve())
    );
    const chromeDelta = desired - window.innerHeight;
    if (Math.abs(chromeDelta) > 1 && chromeDelta > 0 && chromeDelta < 80) {
      await appWindow.setSize(
        new LogicalSize(MINI_BAR_WIDTH, Math.ceil(desired + chromeDelta))
      );
    }
  } catch {
    // Ignore if outside Tauri
  }
}

/**
 * Disables `alwaysOnTop` and restores the full desktop workspace window dimensions.
 */
export async function restoreFullWorkspaceWindow(
  onlyIfMini = false
): Promise<boolean> {
  if (!isTauriRuntime()) return false;

  try {
    const [{ getCurrentWindow }, { LogicalSize }] = await Promise.all([
      import("@tauri-apps/api/window"),
      import("@tauri-apps/api/dpi"),
    ]);

    const appWindow = getCurrentWindow();

    if (onlyIfMini) {
      const [physicalSize, scaleFactor] = await Promise.all([
        appWindow.innerSize(),
        appWindow.scaleFactor(),
      ]);
      const logical = physicalSize.toLogical(scaleFactor);
      if (logical.width > 420 && logical.height > 320) {
        return false;
      }
    }

    let target: WindowDimensions = {
      width: DEFAULT_FULL_WIDTH,
      height: DEFAULT_FULL_HEIGHT,
    };

    try {
      const raw = window.sessionStorage.getItem(SAVED_WINDOW_SIZE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WindowDimensions>;
        if (
          typeof parsed.width === "number" &&
          parsed.width >= 600 &&
          typeof parsed.height === "number" &&
          parsed.height >= 480
        ) {
          target = { width: parsed.width, height: parsed.height };
        }
      }
    } catch {
      // Fallback to default full dimensions
    }

    await appWindow.setAlwaysOnTop(false);
    await appWindow.setSize(new LogicalSize(target.width, target.height));
    await appWindow.setMinSize(new LogicalSize(360, 480));
    await appWindow.setFocus();
    return true;
  } catch (err) {
    console.warn("Tauri window full restore skipped:", err);
    return false;
  }
}
