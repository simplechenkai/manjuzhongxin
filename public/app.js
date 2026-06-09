const app = document.querySelector("#app");
const uiThemeStorageKey = "manju:ui-theme";

function readUiThemePreference() {
  try {
    localStorage.removeItem(uiThemeStorageKey);
  } catch {
  }
  return "light";
}

let uiTheme = readUiThemePreference();

function applyUiTheme(theme = uiTheme, { persist = false } = {}) {
  uiTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = uiTheme;
  if (persist) {
    try {
      localStorage.setItem(uiThemeStorageKey, uiTheme);
    } catch {
      // Ignore storage failures; the in-page theme still changes.
    }
  }
}

applyUiTheme(uiTheme);

let state = null;
let authMode = "login";
let authMeta = { hasUsers: true, allowRegistration: true, registrationMode: "open" };
let currentView = "home";
let activeProjectId = "";
let activeEpisodeId = "";
let activeFullscreenWindowId = "";
let newlyCreatedProjectId = "";
let projectTab = "segments";
let settingsSection = "api";
let episodeMode = "image";
let assetFilter = "role";
let pickerTab = "project";
let selectedAssetIds = [];
let assetPickerTargetCacheId = "";
let selectedLibraryAssetIds = [];
let assetSelectionMode = false;
let expandedAssetStackIds = [];
let episodeAssetsOnly = false;
let assetSearch = "";
let publicAssetSearch = "";
let assetStatusFilter = "all";
let assetSort = "updatedDesc";
let episodeSort = "nameAsc";
let modal = null;
let routeSyncPaused = false;
let addWindowMenuOpen = false;
let outputResultFilter = "all";
let generationPreviewByWindow = {};
let generationStatePollTimer = null;
let generationStatePollInFlight = false;
let apiMonitorOpen = false;
let apiPendingRequests = [];
let oneClickAssetTypes = ["role"];
let generatingAssetIds = new Set();
let assetGenerationCooldownTimers = {};
let settingsMenuOpen = false;
let previewScrollAnimations = new WeakMap();
let scriptAnnotationPopover = null;
let scriptAnnotationContextMenu = null;
let scriptSelectionFrame = null;
let scriptAnnotationPointerInside = false;
let lastScriptAnnotationContext = null;
let stashContextMenu = null;
let stashInsertPoint = null;
let stashPointerDrag = null;
let stashPanDrag = null;
let stashMinimapDrag = null;
let stashMarqueeDrag = null;
let stashExternalDrag = null;
let stashSpaceActive = false;
let stashSelectedByCache = {};
let stashHistoryByCache = {};
let stashRedoByCache = {};
let stashClipboardItems = [];
let stashSyncTimers = {};
let stashLegacyMigrationDone = false;
let workspaceSyncTimers = {};
let workspaceLegacyMigrationDone = false;
let canvasViewportSyncTimer = null;
let canvasViewportLoadedKey = "";
let sourceCanvasPanState = null;
let sourceCanvasNodeDrag = null;
let sourceCanvasSelectionDrag = null;
let sourceCanvasMinimapDrag = null;
let sourceCanvasResizeDrag = null;
let sourceCanvasConnecting = null;
let sourceCanvasConnectionMenu = null;
let sourceCanvasContextMenu = null;
let sourceCanvasClipboard = null;
let sourceCanvasFrame = null;
let sourceCanvasNextViewport = null;
let sourceCanvasHistoryByKey = {};
let sourceCanvasRedoByKey = {};
let sourceCanvasSelectedByKey = {};
let sourceCanvasSelectedConnectionByKey = {};
let sourceCanvasSpacePressed = false;
let stashView = { x: 0, y: 0 };
let stashScale = 1;
let stashViewInitialized = false;
let stashMinimapVisible = false;
let stashZoomVisible = false;
let stashMinimapTimer = null;
let stashZoomTimer = null;
let stashZoomHoverTimer = null;
let imageEditorDrag = null;
const imageEditorImageCache = new Map();
let windowContextMenu = null;
let projectContextMenu = null;
let assetImageContextMenu = null;
let assetDetailAutosaveTimer = null;
let suppressProjectTileClickUntil = 0;
let deleteProjectTimer = null;
let workspacePointerDrag = null;
let suppressNextWindowTabClick = false;
let suppressNextWindowControlClick = null;
let workspaceDragGhost = null;
let workspaceInsertPreview = null;
let workspaceDockPreview = null;
let workspaceDockHover = null;
let workspaceDockHoverTimer = null;
let workspaceDockResize = null;
let restoreAnimationFrom = null;
let renderWindowTypeCounters = {};
const generationPreviewTimeoutMs = 15 * 60 * 1000;

const assetLabels = {
  role: "角色",
  scene: "场景",
  prop: "道具",
  guide: "引导图",
  script: "剧本文档",
  file: "项目文件",
  generated: "生成图片",
  history: "历史上传素材"
};

const assetTypeFilters = { all: "全部", ...assetLabels };
const assetStatusLabels = {
  all: "全部状态",
  ready: "有图",
  missing: "缺图",
  public: "公共",
  unused: "未使用",
  favorite: "收藏"
};
const assetSortLabels = {
  updatedDesc: "最近更新",
  nameAsc: "名称 A-Z",
  typeAsc: "类型",
  missingFirst: "缺图优先",
  usageDesc: "使用最多"
};
const episodeSortLabels = {
  nameAsc: "按名称",
  createdDesc: "创建时间新到旧",
  createdAsc: "创建时间旧到新"
};
const imageModelOptions = [
  "gpt-image-2",
  "gpt-image-2-vip",
  "nano-banana",
  "nano-banana-fast",
  "nano-banana-2",
  "nano-banana-2-cl",
  "nano-banana-2-4k-cl",
  "nano-banana-pro",
  "nano-banana-pro-cl",
  "nano-banana-pro-vip",
  "nano-banana-pro-4k-vip"
];
const languageModelOptions = [
  "deepseek-v4-flash",
  "deepseek-v4-pro",
  "gpt-5.5",
  "gpt-5.4",
  "gemini-3.5-flash",
  "gemini-3.1-pro",
  "gemini-3.1-flash-lite",
  "gemini-3-pro",
  "gemini-3-flash",
  "gemini-2.5-pro",
  "gemini-2.5-flash"
];
const imageAspectOptions = ["auto", "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9", "9:21", "1:2", "2:1", "1:4", "4:1", "1:8", "8:1"];

const stashZoomLevels = [
  { value: 1, label: "大", title: "大" },
  { value: 0.75, label: "中", title: "中" },
  { value: 0.35, label: "小", title: "小 35%" }
];
const canvasMinScale = 0.05;
const canvasMaxScale = 5;
const canvasBackgroundModes = ["lines", "dots", "blank"];

const workspaceDockSides = new Set(["left", "right"]);
const workspaceDockHoverDelay = 500;
const workspaceDockEdgeSize = 72;
const workspaceDockDefaultWidth = 360;
const workspaceDockMinWidth = 280;
const workspaceDockMaxWidth = 820;

const navItems = [
  ["home", "首页"],
  ["projects", "项目管理"],
  ["public", "公共资产库"],
  ["tools", "工具"]
];

const generationWindowDefaults = ["assistant", "script", "image", "text", "output"];
const generationWindowTypes = ["assistant", "script", "image", "text", "output", "role", "stash", "editor", "assets"];
const addableGenerationWindows = ["assistant", "script", "text", "image", "assets", "output", "role", "stash", "editor"];
const windowControlActions = new Set([
  "close-window",
  "minimize-window",
  "restore-window",
  "undock-window",
  "toggle-window-fullscreen",
  "toggle-window-wide",
  "toggle-window-short"
]);
const generationWindowMeta = {
  assistant: ["AI 助手", "AI"],
  script: ["剧本", "Script"],
  image: ["图片生成", "Image"],
  text: ["文本生成", "Text"],
  output: ["生成结果", "Output"],
  role: ["角色生成器", "Role"],
  stash: ["暂存面板", "Stash"],
  editor: ["图片编辑", "Edit"],
  assets: ["资产库", "Assets"]
};

function renderWindowIcon(type, className = "window-type-icon") {
  return `<span class="${className} type-${type}" aria-hidden="true"></span>`;
}

function generationLayoutKey() {
  return `manju:generation-windows:${activeProjectId}:${activeEpisodeId}`;
}

function workspaceKey(projectId = activeProjectId, episodeId = activeEpisodeId) {
  if (!projectId || !episodeId) return "";
  return `${projectId}:${episodeId}`;
}

function workspaceApiPathFor(projectId, episodeId) {
  return `/api/workspaces/${encodeURIComponent(projectId)}/${encodeURIComponent(episodeId)}`;
}

function createGenerationWindow(type, options = {}) {
  const slot = Number.isInteger(options.slot) ? options.slot : 0;
  return {
    id: `${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    types: [type],
    active: type,
    slots: { [type]: slot },
    wide: false,
    short: false,
    dock: "",
    dockWidth: workspaceDockDefaultWidth,
    minimized: false,
    fullscreen: false
  };
}

function defaultGenerationLayout() {
  return { columns: 3, windows: generationWindowDefaults.map((type) => createGenerationWindow(type)) };
}

function renderColumnIcon(count) {
  return `<span class="column-icon column-icon-${count}" aria-hidden="true">${Array.from({ length: count }, () => "<i></i>").join("")}</span>`;
}

function renderWorkspaceColumnSwitch(columns) {
  return `
    <div class="workspace-column-switch" role="group" aria-label="窗口列数">
      ${[2, 3, 4].map((count) => `<button class="${columns === count ? "active" : ""}" data-action="workspace-columns" data-columns="${count}" title="${count}列" aria-label="${count}列">${renderColumnIcon(count)}</button>`).join("")}
    </div>
  `;
}

function renderWorkspaceHeaderControls(layout) {
  return `
    <div class="workspace-header-controls">
      ${renderWorkspaceColumnSwitch(layout.columns)}
      <div class="add-window">
        <button class="nav-icon-button add-window-button" data-action="toggle-add-window" title="添加窗口" aria-label="添加窗口"><span class="nav-icon add-window-icon" aria-hidden="true"></span><span class="sr-only">添加窗口</span></button>
        ${addWindowMenuOpen ? `<div class="add-window-menu">
          ${addableGenerationWindows.map((type) => `<button data-action="add-window" data-type="${type}">${generationWindowMeta[type][0]}</button>`).join("")}
        </div>` : ""}
      </div>
    </div>
  `;
}

function normalizeGenerationLayout(layout) {
  if (Array.isArray(layout)) {
    const counters = {};
    return {
      columns: 3,
      windows: layout
        .filter((type) => generationWindowTypes.includes(type))
        .map((type) => {
          const slot = counters[type] || 0;
          counters[type] = slot + 1;
          return createGenerationWindow(type, { slot });
        })
    };
  }
  const base = defaultGenerationLayout();
  const columns = [2, 3, 4].includes(Number(layout?.columns)) ? Number(layout.columns) : 3;
  const usedSlots = {};
  const occupiedDocks = {};
  const windows = Array.isArray(layout?.windows)
    ? layout.windows
        .map((item) => {
          const types = [...new Set((item.types || [item.type]).filter((type) => generationWindowTypes.includes(type)))];
          if (!types.length) return null;
          const slots = {};
          types.forEach((type) => {
            usedSlots[type] ||= new Set();
            const rawSlot = item.slots && Number.isInteger(item.slots[type]) ? item.slots[type] : null;
            let slot = rawSlot;
            if (slot === null || usedSlots[type].has(slot)) {
              slot = 0;
              while (usedSlots[type].has(slot)) slot += 1;
            }
            usedSlots[type].add(slot);
            slots[type] = slot;
          });
          const dock = workspaceDockSides.has(item.dock) && !occupiedDocks[item.dock] ? item.dock : "";
          if (dock) occupiedDocks[dock] = item.id || true;
          return {
            id: item.id || createGenerationWindow(types[0]).id,
            types,
            active: types.includes(item.active) ? item.active : types[0],
            slots,
            wide: Boolean(item.wide),
            short: Boolean(item.short),
            dock,
            dockWidth: normalizeWorkspaceDockWidth(item.dockWidth),
            minimized: Boolean(item.minimized),
            fullscreen: Boolean(item.fullscreen)
          };
        })
        .filter(Boolean)
    : [];
  if (!Array.isArray(layout?.windows)) return base;
  if (!windows.some((item) => item.types.includes("script"))) {
    windows.splice(Math.min(1, windows.length), 0, createGenerationWindow("script", { slot: 0 }));
  }
  return { columns, windows };
}

function getGenerationLayout() {
  const layout = state?.workspaces?.[workspaceKey()]?.layout;
  if (layout) return normalizeGenerationLayout(layout);
  try {
    return normalizeGenerationLayout(JSON.parse(localStorage.getItem(generationLayoutKey()) || "null"));
  } catch {
    return defaultGenerationLayout();
  }
}

function setGenerationLayout(layout) {
  state ||= {};
  state.workspaces ||= {};
  const key = workspaceKey();
  if (!key) return;
  const next = normalizeGenerationLayout(layout);
  state.workspaces[key] = { ...(state.workspaces[key] || {}), layout: next };
  scheduleWorkspaceSync(key);
}

function windowSlotFor(item, type = item?.active) {
  return item?.slots && Number.isInteger(item.slots[type]) ? item.slots[type] : 0;
}

function windowCacheId(type, slot = 0) {
  return `${type}:${slot}`;
}

function nextGenerationWindowSlot(layout, type) {
  const used = new Set();
  (layout?.windows || []).forEach((item) => {
    if (!item.types?.includes(type)) return;
    used.add(windowSlotFor(item, type));
  });
  let slot = 0;
  while (used.has(slot)) slot += 1;
  return slot;
}

function nextSlotsForTypes(layout, types) {
  return Object.fromEntries(types.map((type) => [type, nextGenerationWindowSlot(layout, type)]));
}

function normalizeWorkspaceDockWidth(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return workspaceDockDefaultWidth;
  const width = numeric > 0 && numeric < 1 ? numeric * window.innerWidth : numeric;
  return Math.round(Math.max(workspaceDockMinWidth, Math.min(workspaceDockMaxWidth, width)));
}

function clampWorkspaceDockWidth(width) {
  const viewportMax = Math.max(240, Math.floor(window.innerWidth * 0.5));
  const min = Math.min(workspaceDockMinWidth, viewportMax);
  return Math.round(Math.max(min, Math.min(viewportMax, Number(width) || workspaceDockDefaultWidth)));
}

function clearWindowDock(item) {
  return { ...item, dock: "", dockWidth: normalizeWorkspaceDockWidth(item.dockWidth) };
}

function dockWindowInLayout(layout, windowId, side) {
  if (!workspaceDockSides.has(side)) return layout;
  return {
    ...layout,
    windows: layout.windows.map((item) => {
      if (item.id === windowId) {
        return {
          ...item,
          dock: side,
          dockWidth: clampWorkspaceDockWidth(item.dockWidth || workspaceDockDefaultWidth),
          wide: false,
          minimized: false,
          fullscreen: false
        };
      }
      if (item.dock === side) return clearWindowDock(item);
      return item;
    })
  };
}

function undockWindowInLayout(layout, windowId) {
  return {
    ...layout,
    windows: layout.windows.map((item) => item.id === windowId ? clearWindowDock(item) : item)
  };
}

function updateDockWidthInLayout(layout, side, width) {
  if (!workspaceDockSides.has(side)) return layout;
  const nextWidth = clampWorkspaceDockWidth(width);
  return {
    ...layout,
    windows: layout.windows.map((item) => item.dock === side ? { ...item, dockWidth: nextWidth } : item)
  };
}

function defaultStashCacheId() {
  return "stash:0";
}

function episodeCanvasCacheId() {
  return "canvas:0";
}

function canvasWorkspaceDraftKey() {
  const key = workspaceKey();
  return key ? `${key}:${episodeCanvasCacheId()}` : "";
}

function normalizeCanvasViewport(viewport, fallback = { x: 0, y: 0, k: 1 }) {
  if (!viewport || typeof viewport !== "object") return fallback;
  const base = fallback || { x: 0, y: 0, k: 1 };
  const x = Number(viewport.x);
  const y = Number(viewport.y);
  const k = Number(viewport.k);
  return {
    x: Number.isFinite(x) ? x : base.x,
    y: Number.isFinite(y) ? y : base.y,
    k: Math.max(canvasMinScale, Math.min(canvasMaxScale, Number.isFinite(k) ? k : base.k))
  };
}

function getEpisodeCanvasDraft() {
  return getWindowDraft(episodeCanvasCacheId());
}

function episodeCanvasBackgroundMode() {
  const mode = getEpisodeCanvasDraft().canvasBackgroundMode;
  return canvasBackgroundModes.includes(mode) ? mode : "lines";
}

function episodeCanvasMinimapOpen() {
  return getEpisodeCanvasDraft().canvasMinimapOpen !== false;
}

function loadEpisodeCanvasViewport() {
  const key = canvasWorkspaceDraftKey();
  if (!key || canvasViewportLoadedKey === key) return;
  const viewport = normalizeCanvasViewport(getEpisodeCanvasDraft().canvasViewport, null);
  if (viewport) {
    stashView = { x: viewport.x, y: viewport.y };
    stashScale = viewport.k;
    stashViewInitialized = true;
  } else {
    stashView = { x: 0, y: 0 };
    stashScale = 1;
    stashViewInitialized = false;
  }
  canvasViewportLoadedKey = key;
}

function scheduleEpisodeCanvasViewportSync() {
  if (currentView !== "episode" || episodeMode !== "canvas") return;
  clearTimeout(canvasViewportSyncTimer);
  canvasViewportSyncTimer = setTimeout(() => {
    setWindowDraft(episodeCanvasCacheId(), {
      canvasViewport: { x: Math.round(stashView.x), y: Math.round(stashView.y), k: Number(stashScale.toFixed(4)) }
    });
  }, 180);
}

function stashKey(cacheId = defaultStashCacheId()) {
  return `${activeProjectId}:${activeEpisodeId}:${cacheId || defaultStashCacheId()}`;
}

function getStashSelection(cacheId = defaultStashCacheId()) {
  return stashSelectedByCache[cacheId] || [];
}

function setStashSelection(cacheId, ids) {
  stashSelectedByCache[cacheId || defaultStashCacheId()] = [...new Set(ids)];
}

function stashCacheFromNode(node) {
  return node?.closest?.(".stash-panel")?.dataset.stashCache || stashContextMenu?.cacheId || defaultStashCacheId();
}

function getStashItems(cacheId = defaultStashCacheId()) {
  return cloneStashItems(state?.stashes?.[stashKey(cacheId)] || []);
}

function cloneStashItems(items) {
  return JSON.parse(JSON.stringify(items || []));
}

function pushStashHistory(cacheId = defaultStashCacheId()) {
  const key = cacheId || defaultStashCacheId();
  const current = cloneStashItems(getStashItems(key));
  const stack = stashHistoryByCache[key] || [];
  if (stack.length && JSON.stringify(stack[stack.length - 1]) === JSON.stringify(current)) return;
  stashHistoryByCache[key] = [...stack.slice(-39), current];
  stashRedoByCache[key] = [];
}

function setStashItems(items, cacheId = defaultStashCacheId(), options = {}) {
  const key = cacheId || defaultStashCacheId();
  if (options.history !== false) pushStashHistory(key);
  state ||= {};
  state.stashes ||= {};
  state.stashes[stashKey(key)] = cloneStashItems(items);
  setStashSelection(key, getStashSelection(key).filter((id) => items.some((item) => item.id === id)));
  if (options.sync !== false) scheduleStashSync(key);
}

function stashApiPath(cacheId = defaultStashCacheId()) {
  return stashApiPathFor(activeProjectId, activeEpisodeId, cacheId);
}

function scheduleStashSync(cacheId = defaultStashCacheId()) {
  const key = cacheId || defaultStashCacheId();
  clearTimeout(stashSyncTimers[key]);
  stashSyncTimers[key] = setTimeout(async () => {
    try {
      await api(stashApiPath(key), { method: "PATCH", body: { items: getStashItems(key) } });
    } catch (error) {
      toast(`暂存保存失败：${error.message}`);
    }
  }, 180);
}

function scheduleWorkspaceSync(key = workspaceKey()) {
  if (!key || key.includes("undefined")) return;
  clearTimeout(workspaceSyncTimers[key]);
  workspaceSyncTimers[key] = setTimeout(async () => {
    const [projectId, episodeId] = key.split(":");
    const workspace = state?.workspaces?.[key] || {};
    try {
      await api(workspaceApiPathFor(projectId, episodeId), {
        method: "PATCH",
        body: {
          layout: workspace.layout || null,
          drafts: workspace.drafts || {},
          assetDefaults: workspace.assetDefaults || {}
        }
      });
    } catch (error) {
      toast(`工作区保存失败：${error.message}`);
    }
  }, 240);
}

function createStashItem(type, data = {}) {
  return {
    id: `stash_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    x: data.x ?? 80,
    y: data.y ?? 80,
    w: data.w ?? (type === "text" ? 220 : 132),
    h: data.h ?? (type === "text" ? 120 : 132),
    text: data.text || "",
    src: data.src || "",
    assetId: data.assetId || "",
    title: data.title || "",
    items: data.items || []
  };
}

function loadImageNaturalSize(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve({
      width: image.naturalWidth || image.width || 0,
      height: image.naturalHeight || image.height || 0
    });
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function stashImageDisplaySize(width, height) {
  const naturalWidth = Math.max(1, Number(width) || 1);
  const naturalHeight = Math.max(1, Number(height) || 1);
  let w = naturalWidth;
  let h = naturalHeight;
  const maxLong = 180;
  const minShort = 54;
  const hardLong = 240;
  const longSide = Math.max(w, h);
  if (longSide > maxLong) {
    const scale = maxLong / longSide;
    w *= scale;
    h *= scale;
  }
  const shortSide = Math.min(w, h);
  if (shortSide < minShort) {
    const scale = minShort / shortSide;
    w *= scale;
    h *= scale;
  }
  const finalLong = Math.max(w, h);
  if (finalLong > hardLong) {
    const scale = hardLong / finalLong;
    w *= scale;
    h *= scale;
  }
  return {
    w: Math.max(1, Math.round(w)),
    h: Math.max(1, Math.round(h))
  };
}

async function createStashImageData(data = {}) {
  if (data.w && data.h) return data;
  const natural = await loadImageNaturalSize(data.src);
  if (!natural?.width || !natural?.height) return data;
  return { ...data, ...stashImageDisplaySize(natural.width, natural.height) };
}

async function addStashImageItem(data = {}, cacheId = defaultStashCacheId()) {
  return addStashItem("image", await createStashImageData(data), cacheId);
}

function addStashItem(type, data = {}, cacheId = defaultStashCacheId()) {
  const items = getStashItems(cacheId);
  const item = createStashItem(type, data);
  items.push(item);
  setStashItems(items, cacheId);
  return item;
}

function updateStashItem(id, patch, cacheId = defaultStashCacheId()) {
  setStashItems(getStashItems(cacheId).map((item) => item.id === id ? { ...item, ...patch } : item), cacheId);
}

function closeContextMenus() {
  scriptAnnotationContextMenu = null;
  stashContextMenu = null;
  windowContextMenu = null;
  projectContextMenu = null;
  assetImageContextMenu = null;
  document.querySelector(".script-annotation-context-menu")?.remove();
  document.querySelector(".stash-menu")?.remove();
  document.querySelector(".window-context-menu")?.remove();
  document.querySelector(".asset-image-context-menu")?.remove();
  document.querySelector(".project-context-menu-backdrop")?.remove();
  document.querySelector(".project-context-menu")?.remove();
}

function closeFloatingMenus() {
  closeContextMenus();
  addWindowMenuOpen = false;
  settingsMenuOpen = false;
  document.querySelector(".add-window-menu")?.remove();
  document.querySelector(".settings-menu-popover")?.remove();
}

function closestActionTarget(event, selector = "[data-action]") {
  const source = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
  return source?.closest?.(selector) || null;
}

function projectMenuTargetFromEvent(event) {
  const directTarget = closestActionTarget(event, ".project-context-menu [data-project-menu-action]");
  if (directTarget) return directTarget;
  if (!projectContextMenu) return null;
  const x = event.clientX;
  const y = event.clientY;
  return [...document.querySelectorAll(".project-context-menu [data-project-menu-action]")].find((button) => {
    const rect = button.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }) || null;
}

function windowDraftKey(cacheId) {
  return `manju:window-draft:${activeProjectId}:${activeEpisodeId}:${cacheId}`;
}

function getWindowDraft(cacheId, fallbackId = "") {
  const drafts = state?.workspaces?.[workspaceKey()]?.drafts || {};
  const draft = drafts[cacheId] || {};
  if (Object.keys(draft).length || !fallbackId) return draft;
  if (drafts[fallbackId]) return drafts[fallbackId];
  try {
    const legacyDraft = JSON.parse(localStorage.getItem(windowDraftKey(cacheId)) || "{}");
    if (Object.keys(legacyDraft).length || !fallbackId) return legacyDraft;
    return JSON.parse(localStorage.getItem(windowDraftKey(fallbackId)) || "{}");
  } catch {
    return {};
  }
}

function setWindowDraft(cacheId, patch) {
  if (!cacheId) return;
  state ||= {};
  state.workspaces ||= {};
  const key = workspaceKey();
  if (!key) return;
  const workspace = state.workspaces[key] || {};
  const drafts = { ...(workspace.drafts || {}) };
  drafts[cacheId] = { ...(drafts[cacheId] || {}), ...patch };
  state.workspaces[key] = { ...workspace, drafts };
  scheduleWorkspaceSync(key);
}

function setEpisodeAssetDefault(assetId, url) {
  const key = workspaceKey();
  if (!key || !assetId || !url) return;
  state ||= {};
  state.workspaces ||= {};
  const workspace = state.workspaces[key] || {};
  state.workspaces[key] = {
    ...workspace,
    assetDefaults: { ...(workspace.assetDefaults || {}), [assetId]: url }
  };
  scheduleWorkspaceSync(key);
}

function episodeAssetDefaultUrl(assetId) {
  return state?.workspaces?.[workspaceKey()]?.assetDefaults?.[assetId] || "";
}

function clearWindowDraft() {
  // Window drafts are intentionally preserved by slot.
}

function newAssistantConversation(data = {}) {
  const createdAt = data.createdAt || nowClientTime();
  return {
    id: data.id || `conversation_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    title: String(data.title || ""),
    mode: data.mode === "agent" ? "agent" : "chat",
    input: String(data.input || ""),
    messages: Array.isArray(data.messages) ? data.messages : [],
    status: data.status || "",
    createdAt,
    updatedAt: data.updatedAt || createdAt
  };
}

function assistantConversationLabel(conversation, index) {
  const title = String(conversation?.title || "").trim();
  if (title) return title;
  const firstUser = (conversation?.messages || []).find((message) => message.role === "user" && String(message.content || "").trim());
  const compact = String(firstUser?.content || "").replace(/\s+/g, " ").trim();
  if (compact) return compact.length > 18 ? `${compact.slice(0, 18)}...` : compact;
  return `对话 ${index + 1}`;
}

function normalizeAssistantDraftData(draft = {}) {
  const model = draft.model || state?.settings?.languageModel || "gemini-3.1-pro";
  let conversations = Array.isArray(draft.assistantConversations)
    ? draft.assistantConversations.map((conversation) => newAssistantConversation(conversation))
    : [];
  if (!conversations.length) {
    conversations = [newAssistantConversation({
      id: draft.assistantConversationId || "conversation_default",
      mode: draft.assistantMode,
      input: draft.assistantInput || "",
      messages: Array.isArray(draft.assistantMessages) ? draft.assistantMessages : [],
      status: draft.assistantStatus || ""
    })];
  }
  const conversationId = conversations.some((conversation) => conversation.id === draft.assistantConversationId)
    ? draft.assistantConversationId
    : conversations[0].id;
  return { model, conversationId, conversations };
}

function activeAssistantConversation(data) {
  return data.conversations.find((conversation) => conversation.id === data.conversationId) || data.conversations[0];
}

function assistantStoragePatch(data) {
  const active = activeAssistantConversation(data) || newAssistantConversation();
  return {
    model: data.model,
    assistantConversationId: active.id,
    assistantConversations: data.conversations,
    assistantMode: active.mode,
    assistantInput: active.input,
    assistantMessages: active.messages,
    assistantStatus: active.status
  };
}

function setAssistantConversationDraft(cacheId, patch = {}, options = {}) {
  const data = normalizeAssistantDraftData(getWindowDraft(cacheId));
  const conversationId = options.conversationId || data.conversationId;
  const nowTime = nowClientTime();
  const conversations = data.conversations.map((conversation) => conversation.id === conversationId
    ? { ...conversation, ...patch, updatedAt: nowTime }
    : conversation);
  setWindowDraft(cacheId, assistantStoragePatch({
    model: options.model || data.model,
    conversationId,
    conversations
  }));
}

function switchAssistantConversation(cacheId, conversationId) {
  const data = normalizeAssistantDraftData(getWindowDraft(cacheId));
  if (!data.conversations.some((conversation) => conversation.id === conversationId)) return;
  setWindowDraft(cacheId, assistantStoragePatch({ ...data, conversationId }));
}

function addAssistantConversation(cacheId, model = "") {
  const data = normalizeAssistantDraftData(getWindowDraft(cacheId));
  const conversation = newAssistantConversation({ mode: "chat" });
  setWindowDraft(cacheId, assistantStoragePatch({
    model: model || data.model,
    conversationId: conversation.id,
    conversations: [...data.conversations, conversation]
  }));
  return conversation.id;
}

function emptyAssistantDraft(model = "") {
  const conversation = newAssistantConversation({ mode: "chat" });
  return assistantStoragePatch({
    model: model || state?.settings?.languageModel || "gemini-3.1-pro",
    conversationId: conversation.id,
    conversations: [conversation]
  });
}

function windowTypeSuffix(slot = 0) {
  return slot === 0 ? "" : ` - ${slot}`;
}

function dragGhostLabel(drag) {
  if (!drag) return "";
  if (drag.label) return drag.label;
  if (drag.kind === "tab") return generationWindowMeta[drag.type]?.[0] || "窗口标签";
  const item = getGenerationLayout().windows.find((windowItem) => windowItem.id === drag.windowId);
  const active = item?.active || item?.types?.[0];
  return generationWindowMeta[active]?.[0] || "工作窗口";
}

function showWorkspaceDragGhost(drag, event) {
  if (!workspaceDragGhost) {
    workspaceDragGhost = document.createElement("div");
    document.body.appendChild(workspaceDragGhost);
  }
  workspaceDragGhost.className = `workspace-drag-ghost ${drag.kind}`;
  workspaceDragGhost.textContent = dragGhostLabel(drag);
  workspaceDragGhost.style.transform = `translate3d(${event.clientX + 16}px, ${event.clientY + 16}px, 0)`;
}

function removeWorkspaceDragGhost() {
  workspaceDragGhost?.remove();
  workspaceDragGhost = null;
}

function removeWorkspaceInsertPreview() {
  workspaceInsertPreview?.remove();
  workspaceInsertPreview = null;
}

function workspaceDockSideFromPoint(x) {
  const edgeSize = Math.min(108, Math.max(workspaceDockEdgeSize, window.innerWidth * 0.055));
  if (x <= edgeSize) return "left";
  if (x >= window.innerWidth - edgeSize) return "right";
  return "";
}

function showWorkspaceDockPreview(side, ready = false) {
  if (!workspaceDockSides.has(side)) return;
  if (!workspaceDockPreview) {
    workspaceDockPreview = document.createElement("div");
    document.body.appendChild(workspaceDockPreview);
  }
  workspaceDockPreview.className = `workspace-dock-preview ${side} ${ready ? "ready" : "pending"}`;
  workspaceDockPreview.innerHTML = `<strong>${side === "left" ? "左侧吸附" : "右侧吸附"}</strong><span>${ready ? "松手吸附到页面边缘" : "停留 0.5 秒"}</span>`;
}

function clearWorkspaceDockPreview() {
  clearTimeout(workspaceDockHoverTimer);
  workspaceDockHoverTimer = null;
  workspaceDockHover = null;
  workspaceDockPreview?.remove();
  workspaceDockPreview = null;
}

function updateWorkspaceDockHover(drag, event) {
  if (drag.kind !== "window") {
    clearWorkspaceDockPreview();
    return;
  }
  const side = workspaceDockSideFromPoint(event.clientX);
  if (!side) {
    clearWorkspaceDockPreview();
    return;
  }
  if (workspaceDockHover?.side === side && workspaceDockHover?.windowId === drag.windowId) {
    showWorkspaceDockPreview(side, Boolean(workspaceDockHover.ready));
    return;
  }
  clearWorkspaceDockPreview();
  workspaceDockHover = { side, windowId: drag.windowId, ready: false };
  showWorkspaceDockPreview(side, false);
  workspaceDockHoverTimer = setTimeout(() => {
    if (!workspaceDockHover || workspaceDockHover.side !== side || workspaceDockHover.windowId !== drag.windowId) return;
    workspaceDockHover.ready = true;
    showWorkspaceDockPreview(side, true);
  }, workspaceDockHoverDelay);
}

function activeWorkspaceDockSideForDrag(drag) {
  if (!drag || drag.kind !== "window") return "";
  if (!workspaceDockHover?.ready) return "";
  if (workspaceDockHover.windowId !== drag.windowId) return "";
  return workspaceDockHover.side || "";
}

function windowInsertTargetFromPoint(x, y, sourceId = "") {
  const windows = [...document.querySelectorAll(".workspace-window")].filter((node) => node.dataset.window !== sourceId);
  if (!windows.length) return null;
  let best = windows[0];
  let bestDistance = Infinity;
  windows.forEach((node) => {
    const rect = node.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distance = Math.hypot(x - centerX, y - centerY);
    if (distance < bestDistance) {
      best = node;
      bestDistance = distance;
    }
  });
  if (!best) return null;
  const rect = best.getBoundingClientRect();
  const relX = (x - rect.left) / Math.max(1, rect.width);
  const relY = (y - rect.top) / Math.max(1, rect.height);
  const edgeDistances = [
    ["left", relX],
    ["right", 1 - relX],
    ["top", relY],
    ["bottom", 1 - relY]
  ];
  edgeDistances.sort((a, b) => a[1] - b[1]);
  const side = edgeDistances[0][0];
  return { node: best, side, before: side === "left" || side === "top", rect };
}

function showWorkspaceInsertPreview(target) {
  if (!target?.node) return;
  if (!workspaceInsertPreview) {
    workspaceInsertPreview = document.createElement("div");
    workspaceInsertPreview.className = "workspace-insert-preview";
    document.body.appendChild(workspaceInsertPreview);
  }
  const rect = target.rect || target.node.getBoundingClientRect();
  const vertical = target.side === "left" || target.side === "right";
  workspaceInsertPreview.classList.toggle("vertical", vertical);
  workspaceInsertPreview.classList.toggle("horizontal", !vertical);
  if (vertical) {
    const left = target.side === "left" ? rect.left : rect.right;
    workspaceInsertPreview.style.left = `${left - 4}px`;
    workspaceInsertPreview.style.top = `${rect.top}px`;
    workspaceInsertPreview.style.width = `8px`;
    workspaceInsertPreview.style.height = `${rect.height}px`;
  } else {
    const top = target.side === "top" ? rect.top : rect.bottom;
    workspaceInsertPreview.style.left = `${rect.left}px`;
    workspaceInsertPreview.style.top = `${top - 4}px`;
    workspaceInsertPreview.style.width = `${rect.width}px`;
    workspaceInsertPreview.style.height = `8px`;
  }
}

function splitWindowTab(layout, windowId, type) {
  const index = layout.windows.findIndex((item) => item.id === windowId);
  if (index < 0) return null;
  const source = layout.windows[index];
  if (!source.types.includes(type)) return null;
  const detached = { ...createGenerationWindow(type, { slot: windowSlotFor(source, type) }), wide: false, short: false };
  if (source.types.length === 1) {
    return { detached, windows: layout.windows.filter((_, itemIndex) => itemIndex !== index), index };
  }
  const remainingTypes = source.types.filter((itemType) => itemType !== type);
  const nextSource = {
    ...source,
    types: remainingTypes,
    active: source.active === type ? remainingTypes[0] : source.active
  };
  const windows = [...layout.windows];
  windows[index] = nextSource;
  return { detached, windows, index };
}

function moveWindowInLayout(layout, from, to, shouldMerge) {
  if (!from || !to || from === to) return layout;
  const source = layout.windows.find((item) => item.id === from);
  if (!source) return layout;
  const moving = clearWindowDock(source);
  if (shouldMerge) {
    return {
      ...layout,
      windows: layout.windows
        .filter((item) => item.id !== from)
        .map((item) => item.id === to ? {
          ...item,
          types: [...new Set([...item.types, ...moving.types])],
          slots: { ...(item.slots || {}), ...(moving.slots || {}) },
          active: item.active,
          wide: item.wide || moving.wide,
          short: item.short && moving.short
        } : item)
    };
  }
  const next = layout.windows.filter((item) => item.id !== from);
  const toIndex = next.findIndex((item) => item.id === to);
  next.splice(toIndex < 0 ? next.length : toIndex, 0, moving);
  return { ...layout, windows: next };
}

function insertWindowInLayout(layout, from, to, before = true) {
  if (!from || !to || from === to) return layout;
  const source = layout.windows.find((item) => item.id === from);
  const moving = source ? clearWindowDock(source) : null;
  if (!moving) return layout;
  const next = layout.windows.filter((item) => item.id !== from);
  const toIndex = next.findIndex((item) => item.id === to);
  if (toIndex < 0) return layout;
  next.splice(before ? toIndex : toIndex + 1, 0, moving);
  return { ...layout, windows: next };
}

function insertBeforeFromTarget(target) {
  return target?.side === "left" || target?.side === "top";
}

function insertDetachedTabInLayout(layout, sourceWindowId, type, to, before = true) {
  const split = splitWindowTab(layout, sourceWindowId, type);
  if (!split) return layout;
  const windows = [...split.windows];
  const toIndex = windows.findIndex((item) => item.id === to);
  const insertIndex = toIndex >= 0 ? (before ? toIndex : toIndex + 1) : Math.min(split.index + 1, windows.length);
  windows.splice(insertIndex, 0, split.detached);
  return { ...layout, windows };
}

function dropWindowTabInLayout(layout, sourceWindowId, type, targetWindowId, shouldMerge, insertAfterSource = true) {
  const split = splitWindowTab(layout, sourceWindowId, type);
  if (!split) return layout;
  if (shouldMerge && targetWindowId && targetWindowId !== sourceWindowId) {
    return {
      ...layout,
      windows: split.windows.map((item) => item.id === targetWindowId ? {
        ...item,
        types: [...new Set([...item.types, type])],
        slots: { ...(item.slots || {}), [type]: windowSlotFor(split.detached, type) },
        active: type
      } : item)
    };
  }
  const windows = [...split.windows];
  const targetIndex = targetWindowId ? windows.findIndex((item) => item.id === targetWindowId) : -1;
  const insertIndex = targetIndex >= 0 ? targetIndex : (insertAfterSource ? Math.min(split.index + 1, windows.length) : windows.length);
  windows.splice(insertIndex, 0, split.detached);
  return { ...layout, windows };
}

function cleanPathPart(value) {
  return encodeURIComponent(String(value || ""));
}

function readPathPart(value) {
  return decodeURIComponent(String(value || ""));
}

function applyRouteFromLocation() {
  const parts = location.pathname.split("/").filter(Boolean).map(readPathPart);
  modal = null;
  if (!parts.length) {
    currentView = "home";
    return;
  }
  if (parts[0] === "projects" && !parts[1]) {
    currentView = "projects";
    return;
  }
  if (parts[0] === "projects" && parts[1]) {
    activeProjectId = parts[1];
    currentView = "project";
    projectTab = "segments";
    if (parts[2] === "assets") {
      projectTab = "assets";
      if (parts[3] && assetTypeFilters[parts[3]]) assetFilter = parts[3];
      return;
    }
    if (parts[2] === "episodes" && parts[3]) {
      activeEpisodeId = parts[3];
      currentView = "episode";
      if (parts[4] === "fullscreen") {
        activeFullscreenWindowId = parts[5] || "";
        episodeMode = "image";
        return;
      }
      activeFullscreenWindowId = "";
      episodeMode = ["image", "video", "canvas"].includes(parts[4]) ? parts[4] : "image";
      return;
    }
    return;
  }
  if (parts[0] === "public-assets") {
    currentView = "public";
    if (parts[1] && assetTypeFilters[parts[1]]) assetFilter = parts[1];
    return;
  }
  if (parts[0] === "tools") {
    currentView = "tools";
    return;
  }
  if (parts[0] === "settings") {
    currentView = "settings";
    settingsSection = parts[1] === "prompts" ? "prompts" : "api";
    return;
  }
  currentView = "home";
}

function pathForCurrentView() {
  if (currentView === "projects") return "/projects";
  if (currentView === "project") {
    if (!activeProjectId) return "/projects";
    return projectTab === "assets"
      ? `/projects/${cleanPathPart(activeProjectId)}/assets/${cleanPathPart(assetFilter)}`
      : `/projects/${cleanPathPart(activeProjectId)}/episodes`;
  }
  if (currentView === "episode") {
    if (!activeProjectId || !activeEpisodeId) return activeProjectId ? `/projects/${cleanPathPart(activeProjectId)}/episodes` : "/projects";
    if (activeFullscreenWindowId) return `/projects/${cleanPathPart(activeProjectId)}/episodes/${cleanPathPart(activeEpisodeId)}/fullscreen/${cleanPathPart(activeFullscreenWindowId)}`;
    return `/projects/${cleanPathPart(activeProjectId)}/episodes/${cleanPathPart(activeEpisodeId)}/${episodeMode}`;
  }
  if (currentView === "public") return `/public-assets/${cleanPathPart(assetFilter)}`;
  if (currentView === "tools") return "/tools";
  if (currentView === "settings") return `/settings/${settingsSection === "prompts" ? "prompts" : "api"}`;
  return "/";
}

function syncRoute({ replace = false } = {}) {
  if (routeSyncPaused) return;
  const path = pathForCurrentView();
  if (location.pathname === path) return;
  history[replace ? "replaceState" : "pushState"]({}, "", path);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
    body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body
  });
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(data.error || data || "请求失败");
    error.status = response.status;
    error.data = data;
    error.path = path;
    throw error;
  }
  return data;
}

function assistantErrorMessage(error) {
  const message = String(error?.message || "");
  if (error?.status === 404 || /^not found$/i.test(message.trim())) {
    return "AI 助手接口未接上：当前后端服务没有加载 /api/ai-assistant，请重启本地服务后再试。";
  }
  if (error?.status === 401) return "登录已失效，请刷新页面后重新登录。";
  return `处理失败：${message || "请求失败"}`;
}

function parseSseBlock(block) {
  const event = { type: "message", data: "" };
  block.split(/\r?\n/).forEach((line) => {
    if (!line || line.startsWith(":")) return;
    if (line.startsWith("event:")) event.type = line.slice(6).trim() || "message";
    if (line.startsWith("data:")) event.data += `${event.data ? "\n" : ""}${line.slice(5).trimStart()}`;
  });
  if (!event.data) return { type: event.type, data: {} };
  try {
    return { type: event.type, data: JSON.parse(event.data) };
  } catch {
    return { type: event.type, data: { content: event.data } };
  }
}

async function streamAssistantApi(body, handlers = {}) {
  const response = await fetch("/api/ai-assistant/stream", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!response.ok || !response.body) {
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await response.json().catch(() => ({})) : await response.text();
    const error = new Error(data.error || data || "请求失败");
    error.status = response.status;
    throw error;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const flushBlocks = async () => {
    const blocks = buffer.split(/\n\n|\r\n\r\n/);
    buffer = blocks.pop() || "";
    for (const block of blocks) {
      if (!block.trim()) continue;
      const event = parseSseBlock(block);
      if (event.type === "delta") await handlers.onDelta?.(event.data.content || "");
      if (event.type === "actions") await handlers.onActions?.(event.data.actions || []);
      if (event.type === "done") await handlers.onDone?.(event.data);
      if (event.type === "error") {
        const error = new Error(event.data.message || "请求失败");
        error.status = event.data.status || 502;
        throw error;
      }
    }
  };
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    await flushBlocks();
  }
  buffer += decoder.decode();
  buffer += "\n\n";
  await flushBlocks();
}

async function loadAuthStatus() {
  try {
    authMeta = await api("/api/auth/status");
  } catch {
    authMeta = { hasUsers: true, allowRegistration: false, registrationMode: "open" };
  }
  return authMeta;
}

async function loadState() {
  try {
    state = await api("/api/state");
    authMode = "login";
    applyRouteFromLocation();
    if (!activeProjectId && state.projects[0]) activeProjectId = state.projects[0].id;
    normalizeSelection();
    await migrateLegacyWorkspacesToDb();
    await migrateLegacyStashesToDb();
    syncRoute({ replace: true });
    render();
  } catch (error) {
    state = null;
    await loadAuthStatus();
    renderLogin(error.message === "未登录" ? "" : error.message);
  }
}

function normalizeSelection() {
  const project = getProject() || state?.projects[0];
  activeProjectId = project?.id || "";
  if (!project) return;
  if (!project.episodes.some((episode) => episode.id === activeEpisodeId)) activeEpisodeId = project.episodes[0]?.id || "";
}

function getProject() {
  return state?.projects.find((project) => project.id === activeProjectId);
}

function getEpisode() {
  return getProject()?.episodes.find((episode) => episode.id === activeEpisodeId);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeCssValue(value) {
  return String(value ?? "").replace(/["\\]/g, "\\$&");
}

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatElapsedTime(value) {
  const startedAt = Date.parse(value || "");
  if (!Number.isFinite(startedAt)) return "";
  const elapsedMs = Math.max(0, Date.now() - startedAt);
  const minutes = Math.floor(elapsedMs / 60000);
  if (minutes < 1) return "已等待不到 1 分钟";
  if (minutes < 60) return `已等待 ${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return `已等待 ${hours} 小时${restMinutes ? ` ${restMinutes} 分钟` : ""}`;
}

function nowClientTime() {
  return new Date().toISOString();
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.append(node);
  setTimeout(() => node.remove(), 2800);
}

function parseLegacyStashKey(key) {
  const parts = String(key || "").split(":");
  if (parts[0] !== "manju" || parts[1] !== "stash" || parts.length < 4) return null;
  return {
    projectId: parts[2],
    episodeId: parts[3],
    cacheId: parts.slice(4).join(":") || defaultStashCacheId()
  };
}

function parseLegacyGenerationLayoutKey(key) {
  const parts = String(key || "").split(":");
  if (parts[0] !== "manju" || parts[1] !== "generation-windows" || parts.length !== 4) return null;
  return { projectId: parts[2], episodeId: parts[3] };
}

function parseLegacyWindowDraftKey(key) {
  const parts = String(key || "").split(":");
  if (parts[0] !== "manju" || parts[1] !== "window-draft" || parts.length < 5) return null;
  return {
    projectId: parts[2],
    episodeId: parts[3],
    cacheId: parts.slice(4).join(":")
  };
}

function projectHasEpisode(projectId, episodeId) {
  const project = state?.projects?.find((item) => item.id === projectId);
  return Boolean(project?.episodes?.some((episode) => episode.id === episodeId));
}

function stashApiPathFor(projectId, episodeId, cacheId = defaultStashCacheId()) {
  return `/api/stashes/${encodeURIComponent(projectId)}/${encodeURIComponent(episodeId)}/${encodeURIComponent(cacheId || defaultStashCacheId())}`;
}

async function migrateLegacyWorkspacesToDb() {
  if (workspaceLegacyMigrationDone || !state) return;
  workspaceLegacyMigrationDone = true;
  const grouped = {};
  const removeKeys = [];
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith("manju:generation-windows:") && !key?.startsWith("manju:window-draft:")) continue;
      if (key.startsWith("manju:generation-windows:")) {
        const parsed = parseLegacyGenerationLayoutKey(key);
        if (!parsed) continue;
        if (!projectHasEpisode(parsed.projectId, parsed.episodeId)) {
          removeKeys.push(key);
          continue;
        }
        const dbKey = workspaceKey(parsed.projectId, parsed.episodeId);
        grouped[dbKey] ||= { projectId: parsed.projectId, episodeId: parsed.episodeId, drafts: {} };
        grouped[dbKey].layout = normalizeGenerationLayout(JSON.parse(localStorage.getItem(key) || "null"));
        removeKeys.push(key);
      }
      if (key.startsWith("manju:window-draft:")) {
        const parsed = parseLegacyWindowDraftKey(key);
        if (!parsed) continue;
        if (!projectHasEpisode(parsed.projectId, parsed.episodeId)) {
          removeKeys.push(key);
          continue;
        }
        const draft = JSON.parse(localStorage.getItem(key) || "{}");
        const dbKey = workspaceKey(parsed.projectId, parsed.episodeId);
        grouped[dbKey] ||= { projectId: parsed.projectId, episodeId: parsed.episodeId, drafts: {} };
        grouped[dbKey].drafts[parsed.cacheId] = draft;
        removeKeys.push(key);
      }
    }
  } catch (error) {
    console.warn("工作区迁移扫描失败", error);
    return;
  }
  for (const [dbKey, payload] of Object.entries(grouped)) {
    try {
      const current = state.workspaces?.[dbKey] || {};
      const workspace = {
        ...current,
        layout: current.layout || payload.layout,
        drafts: { ...(current.drafts || {}), ...(payload.drafts || {}) }
      };
      state.workspaces ||= {};
      state.workspaces[dbKey] = workspace;
      await api(workspaceApiPathFor(payload.projectId, payload.episodeId), {
        method: "PATCH",
        body: { layout: workspace.layout || null, drafts: workspace.drafts || {} }
      });
    } catch (error) {
      console.warn("工作区迁移失败", dbKey, error);
      removeKeys.length = 0;
    }
  }
  removeKeys.forEach((key) => localStorage.removeItem(key));
}

async function migrateLegacyStashesToDb() {
  if (stashLegacyMigrationDone || !state) return;
  stashLegacyMigrationDone = true;
  const keys = [];
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("manju:stash:")) keys.push(key);
    }
  } catch {
    return;
  }
  for (const key of keys) {
    const parsed = parseLegacyStashKey(key);
    if (!parsed) continue;
    if (!projectHasEpisode(parsed.projectId, parsed.episodeId)) {
      localStorage.removeItem(key);
      continue;
    }
    try {
      const raw = localStorage.getItem(key);
      const legacyItems = JSON.parse(raw || "[]");
      if (!Array.isArray(legacyItems) || !legacyItems.length) {
        localStorage.removeItem(key);
        continue;
      }
      const normalized = [];
      for (const item of legacyItems) normalized.push(await normalizeStashMedia(item));
      const dbKey = `${parsed.projectId}:${parsed.episodeId}:${parsed.cacheId}`;
      const current = cloneStashItems(state.stashes?.[dbKey] || []);
      const existingIds = new Set(current.map((item) => item.id));
      const merged = [...current, ...normalized.filter((item) => !existingIds.has(item.id))];
      state.stashes ||= {};
      state.stashes[dbKey] = merged;
      await api(stashApiPathFor(parsed.projectId, parsed.episodeId, parsed.cacheId), { method: "PATCH", body: { items: merged } });
      localStorage.removeItem(key);
    } catch (error) {
      console.warn("暂存迁移失败", key, error);
    }
  }
}

function renderLogin(error = "") {
  const canRegister = authMeta.allowRegistration || !authMeta.hasUsers;
  const isRegister = authMode === "register" && canRegister;
  app.innerHTML = `
    <main class="login-screen">
      <form class="login-panel" data-action="${isRegister ? "register" : "login"}">
        <div class="login-logo">Offtime</div>
        <div class="auth-tabs">
          <button type="button" class="${!isRegister ? "active" : ""}" data-action="show-login">登录</button>
          <button type="button" class="${isRegister ? "active" : ""}" data-action="show-register" ${canRegister ? "" : "disabled"}>注册</button>
        </div>
        <p>${isRegister ? "创建一个可追踪资产和操作记录的团队账号。" : "默认管理员账号 admin，初始密码 manju。"}</p>
        <input name="username" placeholder="账号" autocomplete="username" value="${isRegister ? "" : "admin"}" />
        ${isRegister ? `<input name="displayName" placeholder="显示名称" autocomplete="name" />` : ""}
        <input name="password" type="password" placeholder="密码" autocomplete="${isRegister ? "new-password" : "current-password"}" />
        ${isRegister ? `<input name="confirmPassword" type="password" placeholder="再次输入密码" autocomplete="new-password" />` : ""}
        ${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
        <button class="primary-button">${isRegister ? "注册并进入" : "登录"}</button>
        ${!canRegister ? `<div class="login-note">当前未开放新用户注册</div>` : ""}
      </form>
    </main>
  `;
}

function render() {
  if (!state) return;
  captureAssetDetailBasicDraft();
  syncRoute();
  app.innerHTML = `
    <main class="stage">
      ${renderChrome()}
      ${renderCurrentView()}
    </main>
	    ${renderScriptAnnotationContextMenu()}
	    ${renderProjectContextMenu()}
	    ${modal ? renderModal() : ""}
	    ${renderAssetImageContextMenu()}
	  `;
	  requestAnimationFrame(() => {
	    applyStashView();
	    applySourceCanvasAfterRender();
	    applyImageEditors();
    applyStashImageAspectRatios();
    mountScriptAnnotationPopover();
    if (newlyCreatedProjectId && currentView === "projects") {
      const tile = document.querySelector(`[data-project-tile="${escapeCssValue(newlyCreatedProjectId)}"]`);
	      tile?.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
	    }
	  });
  syncGenerationStatePolling();
}

function smoothRender() {
  animateWorkspaceRender(render);
}

function animateWorkspaceRender(update) {
  const before = new Map([...document.querySelectorAll(".workspace-window")].map((node) => [node.dataset.window, node.getBoundingClientRect()]));
  update();
  requestAnimationFrame(() => {
    document.querySelectorAll(".workspace-window").forEach((node) => {
      const first = before.get(node.dataset.window);
      const last = node.getBoundingClientRect();
      if (!first) {
        const restoreRect = restoreAnimationFrom?.id === node.dataset.window ? restoreAnimationFrom.rect : null;
        if (restoreRect) {
          const fromX = restoreRect.left + restoreRect.width / 2 - (last.left + last.width / 2);
          const fromY = restoreRect.top + restoreRect.height / 2 - (last.top + last.height / 2);
          const fromScaleX = Math.max(0.16, restoreRect.width / Math.max(last.width, 1));
          const fromScaleY = Math.max(0.1, restoreRect.height / Math.max(last.height, 1));
          node.animate(
            [
              { opacity: 0.45, transform: `translate(${fromX}px, ${fromY}px) scale(${fromScaleX}, ${fromScaleY})` },
              { opacity: 1, transform: "translate(0, 0) scale(1)" }
            ],
            { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }
          );
          return;
        }
        node.animate([{ opacity: 0, transform: "scale(0.985)" }, { opacity: 1, transform: "scale(1)" }], { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" });
        return;
      }
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.classList.add("window-layout-shift");
      node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
      setTimeout(() => node.classList.remove("window-layout-shift"), 340);
    });
    restoreAnimationFrom = null;
  });
}

function handleWindowControlAction(action, target) {
  const windowId = target.dataset.windowId;
  const layout = getGenerationLayout();
  if (!windowId) return false;
  if (action === "close-window") {
    const windows = layout.windows.filter((item) => item.id !== windowId);
    clearWindowDraft(windowId);
    if (activeFullscreenWindowId === windowId) activeFullscreenWindowId = "";
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    toast("窗口已关闭");
    smoothRender();
    return true;
  }
  if (action === "minimize-window") {
    const windows = layout.windows.map((item) => item.id === windowId ? { ...item, minimized: true, fullscreen: false } : item);
    if (activeFullscreenWindowId === windowId) activeFullscreenWindowId = "";
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    smoothRender();
    return true;
  }
  if (action === "restore-window") {
    const rect = target.getBoundingClientRect();
    restoreAnimationFrom = { id: windowId, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height } };
    activeFullscreenWindowId = "";
    const windows = layout.windows.map((item) => item.id === windowId ? { ...item, minimized: false } : item);
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    smoothRender();
    return true;
  }
  if (action === "undock-window") {
    setGenerationLayout(undockWindowInLayout(layout, windowId));
    closeContextMenus();
    toast("已取消侧边吸附");
    smoothRender();
    return true;
  }
  if (action === "toggle-window-fullscreen") {
    activeFullscreenWindowId = activeFullscreenWindowId === windowId ? "" : windowId;
    const windows = layout.windows.map((item) => item.id === windowId
      ? { ...item, fullscreen: false, minimized: false }
      : { ...item, fullscreen: false });
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    smoothRender();
    return true;
  }
  if (action === "toggle-window-wide") {
    const windows = layout.windows.map((item) => item.id === windowId ? { ...item, wide: !item.wide } : item);
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    smoothRender();
    return true;
  }
  if (action === "toggle-window-short") {
    const windows = layout.windows.map((item) => item.id === windowId ? { ...item, short: !item.short } : item);
    setGenerationLayout({ ...layout, windows });
    closeContextMenus();
    smoothRender();
    return true;
  }
  return false;
}

async function handleProjectMenuAction(action, target) {
  if (action === "open-project") {
    closeContextMenus();
    activeProjectId = target.dataset.id;
    currentView = "project";
    projectTab = "segments";
    normalizeSelection();
    render();
    return true;
  }
  if (action === "rename-project") {
    const id = target.dataset.id || activeProjectId;
    const project = state.projects.find((item) => item.id === id);
    if (!project) return true;
    modal = { type: "rename-project", projectId: project.id };
    closeContextMenus();
    render();
    return true;
  }
  if (action === "edit-project") {
    modal = { type: "edit-project", projectId: target.dataset.id || activeProjectId };
    closeContextMenus();
    render();
    return true;
  }
  if (action === "project-cost") {
    modal = { type: "project-cost", projectId: target.dataset.id || activeProjectId };
    closeContextMenus();
    render();
    return true;
  }
  if (action === "confirm-delete-project") {
    modal = { type: "delete-project-confirm", projectId: target.dataset.id || activeProjectId, startedAt: Date.now() };
    closeContextMenus();
    clearInterval(deleteProjectTimer);
    deleteProjectTimer = setInterval(() => {
      if (modal?.type !== "delete-project-confirm") return clearInterval(deleteProjectTimer);
      render();
      if (Date.now() - modal.startedAt >= 5200) clearInterval(deleteProjectTimer);
    }, 1000);
    render();
    return true;
  }
  return false;
}

function currentUserName() {
  return state?.authUser?.displayName || state?.authUser?.username || state?.settings?.userName || "用户";
}

function renderThemeToggleButton(className = "") {
  const label = uiTheme === "light" ? "夜间" : "日间";
  const title = uiTheme === "light" ? "切换到夜间模式" : "切换到日间模式";
  const iconClass = uiTheme === "light" ? "theme-moon" : "theme-sun";
  const classes = ["nav-icon-button", "theme-toggle-button", iconClass, className].filter(Boolean).join(" ");
  return `<button class="${classes}" data-action="toggle-theme" title="${title}" aria-label="${title}"><span class="nav-icon theme-icon" aria-hidden="true"></span><span class="sr-only">${label}</span></button>`;
}

function renderSettingsMenuTrigger(className = "") {
  const classes = ["nav-icon-button", "settings-icon-button", className].filter(Boolean).join(" ");
  return `
    <div class="settings-menu-wrap">
      <button class="${classes} ${settingsMenuOpen ? "menu-open" : ""}" data-action="toggle-settings-menu" title="设置" aria-label="设置" aria-expanded="${settingsMenuOpen ? "true" : "false"}">
        <span class="nav-icon settings-icon" aria-hidden="true"></span><span class="sr-only">设置</span>
      </button>
      <button class="user-name-button settings-user-trigger" data-action="toggle-settings-menu">${escapeHtml(currentUserName())}</button>
      ${settingsMenuOpen ? `
        <div class="settings-menu-popover">
          <button type="button" data-action="open-account-info">账号信息</button>
          <button type="button" data-action="open-api-settings">API接口设置</button>
          <button type="button" data-action="open-blackbox-prompts">黑盒提示词设置</button>
          <button type="button" class="danger" data-action="logout">退出登录</button>
        </div>
      ` : ""}
    </div>
  `;
}

function startApiMonitorRequest(data = {}) {
  const request = {
    id: `api_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    projectId: data.projectId || activeProjectId,
    endpoint: data.endpoint || "",
    method: data.method || "POST",
    type: data.type || "api",
    title: data.title || "API 请求",
    model: data.model || "",
    prompt: data.prompt || "",
    startedAt: nowClientTime()
  };
  apiPendingRequests = [request, ...apiPendingRequests].slice(0, 20);
  return request.id;
}

function finishApiMonitorRequest(id) {
  if (!id) return;
  apiPendingRequests = apiPendingRequests.filter((item) => item.id !== id);
}

function projectPendingApiRequests(projectId = activeProjectId) {
  return apiPendingRequests.filter((item) => item.projectId === projectId);
}

function apiRecordTitle(record = {}) {
  return record.title || record.taskType || ({ image: "图片生成", text: "文本生成", video: "视频生成" }[generationRecordType(record)] || "API 调用");
}

function apiRecordEndpoint(record = {}) {
  const type = generationRecordType(record);
  if (String(record.title || "").startsWith("一键资产：")) return "/api/projects/:id/assets/one-click";
  if (type === "text") return "/api/text-generate";
  if (type === "video") return "/api/video-generate";
  return "/api/image-generate";
}

function sortedApiRecords(project = getProject()) {
  return [...(project?.generationRecords || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

function renderApiRecordRow(record, { compact = false, projectId = activeProjectId } = {}) {
  const statusClass = resultStatusClass(record);
  const status = record.status || record.providerStatus || "已记录";
  const title = apiRecordTitle(record);
  const endpoint = apiRecordEndpoint(record);
  const prompt = record.prompt || record.content || record.error || "";
  return `
    <article class="api-record-row ${statusClass}">
      <div>
        <strong>${escapeHtml(title)}</strong>
        <span>${escapeHtml(endpoint)} · ${escapeHtml(record.model || "未记录模型")}</span>
        ${compact || !prompt ? "" : `<p>${escapeHtml(String(prompt).slice(0, 180))}</p>`}
      </div>
      <div>
        <em>${escapeHtml(status)}</em>
        <small>${escapeHtml(formatTime(record.createdAt))}</small>
      </div>
      ${compact ? "" : `<button type="button" data-action="open-result-detail" data-project-id="${escapeHtml(projectId)}" data-record-id="${escapeHtml(record.id || "")}">详情</button>`}
    </article>
  `;
}

function renderApiPendingRow(item) {
  return `
    <article class="api-pending-row">
      ${renderDreamLoader()}
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.method)} ${escapeHtml(item.endpoint)} · ${escapeHtml(item.model || "未指定模型")}</span>
        <small>${escapeHtml(formatTime(item.startedAt))}</small>
      </div>
    </article>
  `;
}

function renderApiMonitor(project) {
  const pending = projectPendingApiRequests(project?.id || activeProjectId);
  const recent = sortedApiRecords(project).slice(0, 10);
  const previews = globalPendingVisualGenerations(project?.id || activeProjectId);
  const badgeCount = pending.length + previews.length;
  return `
    <div class="api-monitor-wrap">
      <button class="nav-icon-button api-monitor-button ${apiMonitorOpen ? "active" : ""}" data-action="toggle-api-monitor" title="API 调用记录" aria-label="API 调用记录">
        <span class="nav-icon api-monitor-icon" aria-hidden="true"></span>
        ${badgeCount ? `<i>${badgeCount}</i>` : ""}
      </button>
      ${apiMonitorOpen ? renderApiMonitorPopover(pending, recent, previews) : ""}
    </div>
  `;
}

function renderApiMonitorPopover(pending, recent, previews = []) {
  const waitingCount = pending.length + previews.length;
  return `
    <section class="api-monitor-popover">
      <header>
        <strong>API 状态</strong>
        <span>${waitingCount ? `${waitingCount} 等待中` : "无等待请求"}</span>
      </header>
      ${previews.length ? `
        <div class="api-monitor-section">
          <h3>生成预览</h3>
          <div class="global-generation-preview-list">
            ${previews.slice(0, 4).map(renderGlobalGenerationPreviewCard).join("")}
          </div>
        </div>
      ` : ""}
      <div class="api-monitor-section">
        <h3>等待结果</h3>
        ${pending.length ? pending.map(renderApiPendingRow).join("") : `<p>当前没有已发送待返回的请求。</p>`}
      </div>
      <div class="api-monitor-section">
        <h3>最近 10 条</h3>
        ${recent.length ? recent.map((record) => renderApiRecordRow(record, { compact: true })).join("") : `<p>暂无成功或失败记录。</p>`}
      </div>
      <button class="outline-pill" data-action="open-api-records">查看全部 API 记录</button>
    </section>
  `;
}

function renderApiRecordsModal() {
  const project = state.projects.find((item) => item.id === (modal.projectId || activeProjectId)) || getProject();
  if (!project) return empty("项目不存在");
  const pending = projectPendingApiRequests(project.id);
  const records = sortedApiRecords(project);
  const failed = records.filter((record) => resultStatusClass(record) === "failed").length;
  const running = records.filter((record) => resultStatusClass(record) === "running").length;
  return `
    <section class="api-records-modal-body">
      <div class="api-records-summary">
        <article><span>等待中</span><strong>${pending.length}</strong></article>
        <article><span>全部记录</span><strong>${records.length}</strong></article>
        <article><span>生成中</span><strong>${running}</strong></article>
        <article><span>失败</span><strong>${failed}</strong></article>
      </div>
      ${pending.length ? `
        <section class="api-records-section">
          <h3>等待结果</h3>
          <div class="api-records-list">${pending.map(renderApiPendingRow).join("")}</div>
        </section>
      ` : ""}
      <section class="api-records-section">
        <h3>全部 API 记录</h3>
        <div class="api-records-list">
          ${records.length ? records.map((record) => renderApiRecordRow(record, { projectId: project.id })).join("") : empty("暂无 API 记录")}
        </div>
      </section>
    </section>
  `;
}

function renderEpisodeHeaderNav() {
  const canvasActive = episodeMode === "canvas";
  return `
    <nav class="episode-header-nav" aria-label="剧集导航">
      <button class="${canvasActive ? "" : "active"}" data-action="episode-mode" data-mode="image">工作区</button>
      <button class="${canvasActive ? "active" : ""}" data-action="episode-mode" data-mode="canvas">画布</button>
    </nav>
  `;
}

function renderChrome() {
  if (["project", "episode"].includes(currentView)) return "";
  return `
    <header class="global-nav">
      <nav>
        ${navItems.map(([view, label]) => `<button class="${currentView === view ? "active" : ""}" data-action="nav" data-view="${view}">${label}</button>`).join("")}
      </nav>
      <div class="global-account">
        ${renderThemeToggleButton("text-button")}
        ${renderSettingsMenuTrigger("text-button")}
      </div>
    </header>
  `;
}

function renderCurrentView() {
  if (currentView === "home") return renderHome();
  if (currentView === "projects") return renderProjects();
  if (currentView === "project") return renderProject();
  if (currentView === "episode") return renderEpisodeGeneration();
  if (currentView === "public") return renderPublicAssets();
  if (currentView === "tools") return renderTools();
  if (currentView === "settings") return renderSettings();
  return renderHome();
}

function renderHome() {
  return `
    <section class="home-layout">
      <div class="home-logo" aria-hidden="true"></div>
      <h1>Offtime</h1>
      <button class="outline-pill" data-action="nav" data-view="projects">进入项目</button>
    </section>
  `;
}

function renderProjects() {
  return `
    <section class="folder-page">
      <button class="create-tile" data-action="open-create-project">+</button>
      ${state.projects.map(renderFolderProject).join("")}
    </section>
  `;
}

function renderFolderProject(project) {
  const isNew = project.id === newlyCreatedProjectId;
  return `
    <article class="folder-tile ${isNew ? "folder-tile-new" : ""}" data-project-tile="${project.id}" data-action="open-project" data-id="${project.id}">
      <div class="folder-icon"><span></span></div>
      <strong>${escapeHtml(project.name)}</strong>
    </article>
  `;
}

function renderProjectContextMenu() {
  if (!projectContextMenu) return "";
  const project = state.projects.find((item) => item.id === projectContextMenu.projectId);
  if (!project) return "";
  return `
    <div class="project-context-menu-backdrop" aria-hidden="true"></div>
    <div class="project-context-menu" role="menu" style="left:${projectContextMenu.x}px;top:${projectContextMenu.y}px">
      <button type="button" role="menuitem" data-project-menu-action="open-project" data-id="${project.id}">打开</button>
      <button type="button" role="menuitem" data-project-menu-action="rename-project" data-id="${project.id}">重命名</button>
      <button type="button" role="menuitem" data-project-menu-action="edit-project" data-id="${project.id}">编辑</button>
      <button type="button" role="menuitem" data-project-menu-action="project-cost" data-id="${project.id}">积分消耗</button>
      <button type="button" role="menuitem" class="danger" data-project-menu-action="confirm-delete-project" data-id="${project.id}">删除</button>
    </div>
  `;
}

function renderAssetImageContextMenu() {
  if (!assetImageContextMenu) return "";
  const { x, y, url, history } = assetImageContextMenu;
  if (!url) return "";
  const left = Math.max(8, Math.min(Number(x || 8), window.innerWidth - 168));
  const top = Math.max(8, Math.min(Number(y || 8), window.innerHeight - 190));
  return `
    <div class="asset-image-context-menu" role="menu" style="left:${left}px;top:${top}px">
      <button type="button" role="menuitem" data-action="download-context-asset-image">下载图片</button>
      ${history ? `<button type="button" role="menuitem" data-action="restore-asset-history-image">恢复到形象</button>` : `<button type="button" role="menuitem" data-action="remove-context-asset-image">移除形象</button>`}
      <button type="button" role="menuitem" data-action="compliance-context-asset-image">合规检验</button>
      <button type="button" role="menuitem" class="danger" data-action="delete-context-asset-image">删除图片</button>
    </div>
  `;
}

function renderProjectHeader(project, episode = null, headerControls = "", dockContent = "") {
  return `
    <header class="project-header ${episode ? "episode-header" : ""} ${headerControls || dockContent ? "has-workspace-controls" : ""}">
      <div class="left-title">
        <button class="back-button" data-action="${episode ? "back-project" : "back-projects"}">&lt;</button>
        <strong>${episode ? `${escapeHtml(project.name)} - ${escapeHtml(episode.name)}` : escapeHtml(project.name)}</strong>
      </div>
      ${headerControls || dockContent ? `<div class="project-header-dock">${dockContent || ""}</div>` : ""}
      <div class="project-header-actions">
        ${episode ? renderEpisodeHeaderNav() : ""}
        ${headerControls ? `<div class="project-header-workspace">${headerControls}</div>` : ""}
	        <div class="user-tools">
	          <div class="account-actions">
	            ${renderApiMonitor(project)}
	            ${renderThemeToggleButton()}
	            ${renderSettingsMenuTrigger()}
	          </div>
        </div>
      </div>
    </header>
  `;
}

function renderProjectTabs() {
  return `
    <div class="project-tab-row">
      <div class="project-tabs">
        <button class="${projectTab === "segments" ? "active" : ""}" data-action="project-tab" data-tab="segments">剧集管理</button>
        <button class="${projectTab === "assets" ? "active" : ""}" data-action="project-tab" data-tab="assets">资产管理</button>
      </div>
    </div>
  `;
}

const naturalNameCollator = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" });

function chineseEpisodeNumber(value) {
  const raw = String(value || "").trim();
  if (/^\d+$/.test(raw)) return Number(raw);
  const digitMap = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const unitMap = { 十: 10, 百: 100, 千: 1000, 万: 10000 };
  let total = 0;
  let section = 0;
  let number = 0;
  for (const char of raw) {
    if (digitMap[char] !== undefined) {
      number = digitMap[char];
      continue;
    }
    const unit = unitMap[char];
    if (!unit) continue;
    if (unit === 10000) {
      section = (section + number) * unit;
      total += section;
      section = 0;
    } else {
      section += (number || 1) * unit;
    }
    number = 0;
  }
  const result = total + section + number;
  return result || null;
}

function episodeNameIndex(name = "") {
  const match = String(name).match(/第\s*([0-9零一二两三四五六七八九十百千万]+)\s*集/);
  return match ? chineseEpisodeNumber(match[1]) : null;
}

function compareEpisodeNames(a, b) {
  const indexA = episodeNameIndex(a?.name);
  const indexB = episodeNameIndex(b?.name);
  if (indexA !== null && indexB !== null && indexA !== indexB) return indexA - indexB;
  if (indexA !== null && indexB === null) return -1;
  if (indexA === null && indexB !== null) return 1;
  return naturalNameCollator.compare(String(a?.name || ""), String(b?.name || ""));
}

function sortEpisodes(episodes = [], sort = episodeSort) {
  return [...episodes].sort((a, b) => {
    if (sort === "createdDesc") {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0) || compareEpisodeNames(a, b);
    }
    if (sort === "createdAsc") {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0) || compareEpisodeNames(a, b);
    }
    return compareEpisodeNames(a, b);
  });
}

function renderSegmentHeaderControls() {
  return `
    <div class="segment-header-tools">
      <select data-action="episode-sort" aria-label="剧集排序">
        ${Object.entries(episodeSortLabels).map(([key, label]) => `<option value="${key}" ${episodeSort === key ? "selected" : ""}>${label}</option>`).join("")}
      </select>
      <button class="segment-new-button" data-action="open-create-episode">新建</button>
    </div>
  `;
}

function renderProject() {
  const project = getProject();
  if (!project) return empty("暂无项目");
  return `
    ${renderProjectHeader(project)}
    ${renderProjectTabs()}
    ${projectTab === "segments" ? renderSegmentManagement(project) : renderAssetManagement(project)}
  `;
}

function renderSegmentManagement(project) {
  const episodes = sortEpisodes(project.episodes || []);
  return `
    ${renderSegmentHeaderControls()}
    <section class="episode-grid-strict">
      ${episodes.map(renderEpisodeCard).join("") || empty("暂无剧集，点击上方新建。")}
    </section>
    ${renderProjectFileShelf(project)}
  `;
}

function renderCreateEpisodeTile() {
  return `
    <article class="strict-card episode-card create-episode-card" data-action="open-create-episode">
      <div class="create-episode-plus">+</div>
    </article>
  `;
}

function renderEpisodeCard(episode) {
  return `
    <article class="strict-card episode-card" data-action="open-episode" data-id="${episode.id}">
      <header><strong>${escapeHtml(episode.name)}</strong><button data-action="open-episode" data-id="${episode.id}" title="进入剧集">进入</button></header>
      <div class="blank-preview"></div>
    </article>
  `;
}

function projectSharedFiles(project) {
  const script = (project.assets || []).find((asset) => asset.type === "script");
  return script ? [script] : [];
}

function projectHasScript(project) {
  return Boolean(projectSharedFiles(project).length);
}

function projectFileLabel(asset) {
  const mimeType = String(asset.mimeType || "");
  const name = asset.fileName || asset.name || "";
  if (asset.imageUrl || mimeType.startsWith("image/")) return "img";
  if (mimeType.includes("word") || /\.docx?$/i.test(name)) return "doc";
  if (mimeType.includes("text") || /\.txt$/i.test(name)) return "txt";
  return "doc";
}

function projectFileIconTitle(asset) {
  return ({ img: "图", doc: "DOC", txt: "TXT" }[projectFileLabel(asset)] || "DOC");
}

function renderProjectFileShelf(project) {
  const files = projectSharedFiles(project);
  const hasScript = Boolean(files.length);
  return `
    <section class="project-file-shelf" data-project-file-drop>
      ${files.map(renderProjectFileTile).join("")}
      ${hasScript ? "" : `<label class="project-file-tile add-file-tile script-upload-tile" title="上传剧本">
        <input class="project-shared-file-input" data-action="project-shared-file-input" type="file" accept=".doc,.docx,.txt,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
        <span>+</span>
        <strong>上传剧本</strong>
      </label>`}
    </section>
  `;
}

function renderProjectFileTile(asset) {
  const kind = projectFileLabel(asset);
  return `
    <button class="project-file-tile" data-action="open-project-file-preview" data-project-file-id="${asset.id}" title="${escapeHtml(asset.name)}">
      <span class="file-icon file-icon-${kind}">
        ${asset.imageUrl ? `<img src="${escapeHtml(asset.imageUrl)}" alt="" />` : `<em>${projectFileIconTitle(asset)}</em>`}
      </span>
      <strong>${escapeHtml(asset.name)}</strong>
    </button>
  `;
}

function renderAssetManagement(project) {
  const usageMap = buildAssetUsageMap(project);
  const assets = filterAssets(project.assets, assetFilter, assetSearch, { status: assetStatusFilter, sort: assetSort, usageMap });
  selectedLibraryAssetIds = selectedLibraryAssetIds.filter((id) => project.assets.some((asset) => asset.id === id));
  return `
    <section class="asset-management-page ${assetSelectionMode ? "selecting" : ""}" data-asset-drop data-upload-type="${escapeHtml(assetUploadTypeFromFilter())}">
      <div class="asset-library-console">
        <section class="asset-toolbar">
          <div class="asset-tabs" role="group" aria-label="资产类型">
            ${Object.entries(assetTypeFilters).map(([type, label]) => `<button class="${assetFilter === type ? "active" : ""}" data-action="asset-filter" data-type="${type}">${label}</button>`).join("")}
          </div>
          <div class="asset-tools">
            <input class="asset-search-field" placeholder="搜索名称 / 标签 / 描述" data-action="asset-search" value="${escapeHtml(assetSearch)}" />
            <select data-action="asset-status-filter">${Object.entries(assetStatusLabels).map(([key, label]) => `<option value="${key}" ${assetStatusFilter === key ? "selected" : ""}>${label}</option>`).join("")}</select>
            <select data-action="asset-sort">${Object.entries(assetSortLabels).map(([key, label]) => `<option value="${key}" ${assetSort === key ? "selected" : ""}>${label}</option>`).join("")}</select>
            <button class="outline-pill" data-action="open-one-click-assets">一键资产</button>
            <button class="primary-button" data-action="open-create-asset">新建资产</button>
          </div>
        </section>
      </div>
      ${renderAssetBulkBar(project, assets)}
      <section class="asset-results-bar">
        <div>
          <strong>${escapeHtml(assetTypeFilters[assetFilter] || "资产")}</strong>
          <span>当前 ${assets.length} · ${escapeHtml(assetSortLabels[assetSort] || "最近更新")}</span>
        </div>
        <span>${escapeHtml(assetStatusLabels[assetStatusFilter] || "全部状态")}</span>
      </section>
      <section class="asset-grid-strict asset-library-grid">
        ${assets.map((asset) => renderAssetCard(asset, project.id, usageMap[asset.id])).join("") || empty("没有符合条件的资产")}
      </section>
      <div class="asset-drop-overlay"><strong>释放以上传资产</strong><span>将按文件名创建资产卡片</span></div>
    </section>
    ${renderProjectFileShelf(project)}
  `;
}

function assetUploadTypeFromFilter() {
  return assetFilter !== "all" && assetLabels[assetFilter] ? assetFilter : "history";
}

function renderAssetBulkBar(project, visibleAssets) {
  const visibleIds = visibleAssets.map((asset) => asset.id);
  const selectedVisible = selectedLibraryAssetIds.filter((id) => visibleIds.includes(id));
  const allVisibleSelected = visibleIds.length && selectedVisible.length === visibleIds.length;
  if (!assetSelectionMode) {
    return `
      <section class="asset-bulk-bar asset-selection-closed">
        <button class="asset-select-mode-button" data-action="open-asset-selection">选择</button>
      </section>
    `;
  }
  return `
    <section class="asset-bulk-bar asset-selection-open ${selectedLibraryAssetIds.length ? "active" : ""}">
      <div class="asset-bulk-status">
        <strong>已选 ${selectedLibraryAssetIds.length}</strong>
        <span>当前 ${visibleAssets.length} 个资产可选择</span>
      </div>
      <div class="asset-bulk-actions">
        <button class="outline-pill danger-action" data-action="bulk-delete-assets" ${selectedLibraryAssetIds.length ? "" : "disabled"}>删除</button>
        <button class="outline-pill" data-action="bulk-merge-assets" ${selectedLibraryAssetIds.length > 1 ? "" : "disabled"}>合并</button>
        <button class="outline-pill" data-action="bulk-favorite-assets" ${selectedLibraryAssetIds.length ? "" : "disabled"}>收藏</button>
        <button class="outline-pill" data-action="bulk-compliance-assets" ${selectedLibraryAssetIds.length ? "" : "disabled"}>合规检验</button>
        <button class="outline-pill" data-action="bulk-publish-assets" ${selectedLibraryAssetIds.length ? "" : "disabled"}>同步公共资产库</button>
        <button class="outline-pill" data-action="${allVisibleSelected ? "clear-visible-assets" : "select-visible-assets"}">${allVisibleSelected ? "取消当前" : "全选当前"}</button>
        <button class="outline-pill quiet-action" data-action="close-asset-selection">完成</button>
      </div>
    </section>
  `;
}

function renderAssetCard(asset, projectId, usage = createAssetUsage()) {
  const selected = selectedLibraryAssetIds.includes(asset.id);
  const images = assetImages(asset);
  const cover = images[0];
  const status = cover ? "有图" : "缺图";
  const stacked = images.length > 1;
  const description = asset.description || asset.note || "";
  return `
    <article class="strict-card asset-card asset-card-rich ${selected ? "selected" : ""} ${cover ? "ready" : "missing"} ${stacked ? "stacked" : ""}">
      <button class="asset-select" data-action="toggle-library-asset" data-id="${asset.id}" title="选择用于批量管理">${selected ? "✓" : ""}</button>
      <div class="asset-image" data-action="open-asset-detail" data-project="${projectId}" data-id="${asset.id}">
        ${cover ? `<img src="${escapeHtml(cover.url)}" alt="${escapeHtml(asset.name)}" />${stacked ? `<span class="asset-stack-count">${images.length}</span>` : ""}` : `<span class="asset-image-placeholder">待上传</span>`}
        <span class="asset-status-badge ${cover ? "ok" : "warn"}">${status}</span>
      </div>
      <div class="asset-card-body" data-action="open-asset-detail" data-project="${projectId}" data-id="${asset.id}">
        <div class="asset-card-title">
          <strong>${escapeHtml(asset.name)}</strong>
          <span>${escapeHtml(assetLabels[asset.type] || asset.type)}</span>
        </div>
        ${description ? `<p>${escapeHtml(description)}</p>` : ""}
        <div class="asset-card-meta">
          <span>引用 ${usage.total || 0}</span>
          ${asset.isPublic ? `<span>公共</span>` : ""}
          ${asset.favorite ? `<span>收藏</span>` : ""}
          ${usage.required ? `<span>需求 ${usage.required}</span>` : ""}
        </div>
        ${asset.tags?.length ? `<div class="asset-tag-row">${asset.tags.slice(0, 3).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
      </div>
    </article>
  `;
}

function renderAssetLibraryWindowBody(project) {
  const usageMap = buildAssetUsageMap(project);
  const neededIds = episodeNeededAssetIds(project);
  const baseAssets = episodeAssetsOnly ? (project.assets || []).filter((asset) => neededIds.has(asset.id)) : project.assets || [];
  const assets = filterAssets(baseAssets, assetFilter, assetSearch, { status: assetStatusFilter, sort: assetSort, usageMap });
  const ready = assets.filter((asset) => assetImages(asset).length).length;
  return `
    <section class="asset-window-panel">
      <header class="asset-window-toolbar">
        <div class="asset-window-tabs">
          ${Object.entries(assetTypeFilters).map(([type, label]) => `<button class="${assetFilter === type ? "active" : ""}" data-action="asset-filter" data-type="${type}">${label}</button>`).join("")}
        </div>
        <div class="asset-window-tools">
          <input placeholder="搜索资产" data-action="asset-search" value="${escapeHtml(assetSearch)}" />
          <select data-action="asset-status-filter">${Object.entries(assetStatusLabels).map(([key, label]) => `<option value="${key}" ${assetStatusFilter === key ? "selected" : ""}>${label}</option>`).join("")}</select>
          <select data-action="asset-sort">${Object.entries(assetSortLabels).map(([key, label]) => `<option value="${key}" ${assetSort === key ? "selected" : ""}>${label}</option>`).join("")}</select>
          <button type="button" class="${episodeAssetsOnly ? "active" : ""}" data-action="toggle-episode-assets-only">${episodeAssetsOnly ? "显示全部" : "仅本集需要"}</button>
          <button type="button" data-action="select-episode-assets">勾选本集</button>
          <button type="button" data-action="open-create-asset">新建</button>
        </div>
      </header>
      <div class="asset-window-summary">
        <span>当前 ${assets.length}</span>
        <span>有图 ${ready}</span>
        <span>本集需要 ${neededIds.size}</span>
        <span>管理已选 ${selectedLibraryAssetIds.length}</span>
      </div>
      <div class="asset-window-grid">
        ${assets.map((asset) => renderAssetWindowCard(asset, project.id, usageMap[asset.id])).join("") || `<div class="asset-window-empty">没有符合条件的资产</div>`}
      </div>
    </section>
  `;
}

function renderAssetWindowCard(asset, projectId, usage = createAssetUsage()) {
  const selected = selectedLibraryAssetIds.includes(asset.id);
  const images = assetImages(asset);
  const cover = assetEpisodeImage(asset);
  const defaultUrl = episodeAssetDefaultUrl(asset.id);
  const stacked = images.length > 1;
  const expanded = isStackExpanded(asset.id);
  const draggable = Boolean(cover?.url);
  return `
    <article class="asset-window-card ${selected ? "selected" : ""} ${cover ? "ready" : "missing"} ${stacked ? "stacked" : ""} ${expanded ? "expanded" : ""}" ${draggable ? `draggable="true" data-asset-drag="${escapeHtml(projectId)}:${escapeHtml(asset.id)}:${encodeURIComponent(cover.url)}"` : ""}>
      <button type="button" class="asset-window-select" data-action="toggle-library-asset" data-id="${escapeHtml(asset.id)}" title="选择用于批量管理">${selected ? "✓" : ""}</button>
      <div class="asset-window-image" data-action="open-asset-detail" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}">
        ${cover ? `<img src="${escapeHtml(cover.url)}" alt="${escapeHtml(asset.name)}" />${stacked ? `<span class="asset-stack-count">${images.length}</span>` : ""}${defaultUrl ? `<span class="asset-default-badge">本集</span>` : ""}` : `<span>待上传</span>`}
      </div>
      <footer>
        <button type="button" data-action="open-asset-detail" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}">
          <strong>${escapeHtml(asset.name)}</strong>
          <span>${escapeHtml(assetLabels[asset.type] || asset.type)} · 引用 ${usage?.total || 0}</span>
        </button>
        <div class="asset-window-actions">
          <button type="button" data-action="add-asset-image-reference" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(cover?.url || "")}" ${cover ? "" : "disabled"}>引用</button>
          <button type="button" data-action="asset-to-stash" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(cover?.url || "")}" ${cover ? "" : "disabled"}>暂存</button>
          ${stacked ? `<button type="button" data-action="toggle-asset-stack" data-id="${escapeHtml(asset.id)}">${expanded ? "收起" : "展开"}</button>` : ""}
        </div>
      </footer>
      ${expanded ? renderAssetImageStack(asset, images) : ""}
    </article>
  `;
}

function renderAssetImageStack(asset, images = assetImages(asset)) {
  const defaultUrl = episodeAssetDefaultUrl(asset.id);
  return `
    <div class="asset-image-stack">
      ${images.map((image, index) => `
        <article class="${defaultUrl === image.url ? "default" : ""}">
          <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.title || asset.name)}" />
          <span>${escapeHtml(image.title || `图 ${index + 1}`)}</span>
          <div>
            <button type="button" data-action="add-asset-image-reference" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">引用</button>
            <button type="button" data-action="set-episode-asset-default" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">本集默认</button>
            <button type="button" data-action="asset-image-to-stash" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">暂存</button>
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderEpisodeGeneration() {
  const project = getProject();
  const episode = getEpisode();
  if (!project || !episode) return empty("暂无剧集");
  if (episodeMode === "canvas") return renderEpisodeCanvas(project, episode);
  const assetsWithImages = getSelectedAssets(project).slice(0, 6);
  const layout = getGenerationLayout();
  const minimizedWindows = layout.windows.filter((item) => item.minimized);
  const visibleWindows = layout.windows.filter((item) => !item.minimized);
  const leftDockWindow = visibleWindows.find((item) => item.dock === "left");
  const rightDockWindow = visibleWindows.find((item) => item.dock === "right");
  const mainWindows = visibleWindows.filter((item) => !item.dock);
  renderWindowTypeCounters = {};
  const fullscreenWindow = activeFullscreenWindowId ? layout.windows.find((item) => item.id === activeFullscreenWindowId && !item.minimized) : null;
  if (activeFullscreenWindowId && !fullscreenWindow) activeFullscreenWindowId = "";
  if (fullscreenWindow) {
    return `
      ${renderProjectHeader(project, episode)}
      <section class="single-window-page">
        ${renderFullscreenWindow(fullscreenWindow, project, assetsWithImages)}
      </section>
      ${windowContextMenu ? renderWindowContextMenu(layout) : ""}
    `;
  }
  return `
    ${renderProjectHeader(project, episode, renderWorkspaceHeaderControls(layout), renderMinimizedDock(minimizedWindows))}
    <section class="workspace-layout-shell ${leftDockWindow ? "has-left-dock" : ""} ${rightDockWindow ? "has-right-dock" : ""}">
      ${leftDockWindow ? renderWorkspaceDock("left", leftDockWindow, project, assetsWithImages) : ""}
      <section class="snap-workspace workspace-main" style="--workspace-columns: ${layout.columns};">
        ${mainWindows.map((item) => renderGenerationWindowItem(item, project, assetsWithImages)).join("")}
      </section>
      ${rightDockWindow ? renderWorkspaceDock("right", rightDockWindow, project, assetsWithImages) : ""}
    </section>
    ${windowContextMenu ? renderWindowContextMenu(layout) : ""}
  `;
}

function renderEpisodeCanvas(project, episode) {
  const canvas = getSourceCanvasProject();
  return `
    ${renderProjectHeader(project, episode)}
    <section class="episode-canvas-page">
      <div class="source-infinite-canvas" data-source-canvas="true" data-background-mode="${escapeHtml(canvas.backgroundMode)}">
        <div class="source-canvas-grid" aria-hidden="true"></div>
        <div class="source-canvas-layer" tabindex="0" style="transform:${sourceCanvasTransform(canvas.viewport)};">
          ${renderSourceCanvasConnections(canvas)}
          ${canvas.nodes.map(renderSourceCanvasNode).join("")}
        </div>
        <div class="source-selection-box" hidden></div>
      </div>
      ${canvas.minimapOpen ? renderSourceCanvasMinimap(canvas) : ""}
      ${renderSourceCanvasToolbar(canvas)}
      ${renderSourceCanvasZoomControls(canvas)}
      ${renderSourceCanvasConnectionMenu()}
      ${renderSourceCanvasContextMenu()}
    </section>
  `;
}

function sourceCanvasKey() {
  return canvasWorkspaceDraftKey();
}

function sourceCanvasTransform(viewport) {
  return `translate(${Math.round(viewport.x)}px, ${Math.round(viewport.y)}px) scale(${viewport.k})`;
}

function sourceCanvasDefaultViewport() {
  return { x: 0, y: 0, k: 1 };
}

function normalizeSourceCanvasNode(node = {}) {
  const type = ["text", "image", "video", "audio", "config"].includes(node.type) ? node.type : "text";
  const spec = sourceCanvasNodeSpec(type);
  const position = node.position && typeof node.position === "object" ? node.position : {};
  return {
    id: String(node.id || `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`),
    type,
    title: String(node.title || spec.title),
    position: {
      x: Number.isFinite(Number(position.x)) ? Number(position.x) : 0,
      y: Number.isFinite(Number(position.y)) ? Number(position.y) : 0
    },
    width: Math.max(160, Number(node.width) || spec.width),
    height: Math.max(96, Number(node.height) || spec.height),
    metadata: node.metadata && typeof node.metadata === "object" ? { ...node.metadata } : { ...spec.metadata }
  };
}

function normalizeSourceCanvasConnection(connection = {}, nodes = getSourceCanvasProject().nodes) {
  const fromNodeId = String(connection.fromNodeId || "");
  const toNodeId = String(connection.toNodeId || "");
  if (!fromNodeId || !toNodeId || fromNodeId === toNodeId) return null;
  const from = nodes.find((node) => node.id === fromNodeId);
  const to = nodes.find((node) => node.id === toNodeId);
  if (!from || !to || (from.type === "config" && to.type === "config")) return null;
  return {
    id: String(connection.id || `conn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`),
    fromNodeId,
    toNodeId
  };
}

function normalizeSourceCanvasConnections(connections = [], nodes = getSourceCanvasProject().nodes) {
  const seen = new Set();
  return (Array.isArray(connections) ? connections : [])
    .map((connection) => normalizeSourceCanvasConnection(connection, nodes))
    .filter(Boolean)
    .filter((connection) => {
      const key = `${connection.fromNodeId}:${connection.toNodeId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function sourceCanvasNodeSpec(type) {
  const specs = {
    image: { width: 340, height: 240, title: "New Generation", metadata: { content: "", status: "idle" } },
    text: { width: 340, height: 240, title: "Note", metadata: { content: "", status: "idle", fontSize: 14 } },
    config: { width: 340, height: 240, title: "生成配置", metadata: { content: "", status: "idle", generationMode: "image" } },
    video: { width: 420, height: 236, title: "Video", metadata: { content: "", status: "idle" } },
    audio: { width: 340, height: 120, title: "Audio", metadata: { content: "", status: "idle" } }
  };
  return specs[type] || specs.text;
}

function getSourceCanvasProject() {
  const draft = getEpisodeCanvasDraft();
  const nodes = Array.isArray(draft.canvasNodes) ? draft.canvasNodes.map(normalizeSourceCanvasNode) : [];
  return {
    nodes,
    connections: normalizeSourceCanvasConnections(draft.canvasConnections, nodes),
    viewport: normalizeCanvasViewport(draft.canvasViewport, sourceCanvasDefaultViewport()),
    backgroundMode: canvasBackgroundModes.includes(draft.canvasBackgroundMode) ? draft.canvasBackgroundMode : "lines",
    minimapOpen: draft.canvasMinimapOpen !== false,
    showImageInfo: Boolean(draft.canvasShowImageInfo)
  };
}

function setSourceCanvasProjectPatch(patch = {}, options = {}) {
  setWindowDraft(episodeCanvasCacheId(), patch);
  if (options.render) render();
}

function pushSourceCanvasHistory() {
  const key = sourceCanvasKey();
  if (!key) return;
  const canvas = getSourceCanvasProject();
  const snapshot = { nodes: canvas.nodes, connections: canvas.connections, backgroundMode: canvas.backgroundMode, showImageInfo: canvas.showImageInfo };
  const stack = sourceCanvasHistoryByKey[key] || [];
  if (stack.length && JSON.stringify(stack[stack.length - 1]) === JSON.stringify(snapshot)) return;
  sourceCanvasHistoryByKey[key] = [...stack.slice(-39), snapshot];
  sourceCanvasRedoByKey[key] = [];
}

function setSourceCanvasNodes(nodes, options = {}) {
  if (options.history !== false) pushSourceCanvasHistory();
  const normalizedNodes = nodes.map(normalizeSourceCanvasNode);
  setSourceCanvasProjectPatch({
    canvasNodes: normalizedNodes,
    canvasConnections: normalizeSourceCanvasConnections(getSourceCanvasProject().connections, normalizedNodes)
  }, options);
}

function setSourceCanvasConnections(connections, options = {}) {
  if (options.history !== false) pushSourceCanvasHistory();
  setSourceCanvasProjectPatch({ canvasConnections: normalizeSourceCanvasConnections(connections, getSourceCanvasProject().nodes) }, options);
}

function setSourceCanvasViewport(viewport, options = {}) {
  const next = normalizeCanvasViewport(viewport, sourceCanvasDefaultViewport());
  setWindowDraft(episodeCanvasCacheId(), { canvasViewport: next });
  applySourceCanvasViewport(next);
  if (options.render) render();
}

function sourceCanvasVisibleCenter() {
  const root = document.querySelector(".source-infinite-canvas");
  const viewport = getSourceCanvasProject().viewport;
  const rect = root?.getBoundingClientRect();
  if (!rect) return { x: 0, y: 0 };
  return {
    x: Math.round((rect.width / 2 - viewport.x) / viewport.k),
    y: Math.round((rect.height / 2 - viewport.y) / viewport.k)
  };
}

function createSourceCanvasNode(type, position = sourceCanvasVisibleCenter(), data = {}) {
  const spec = sourceCanvasNodeSpec(type);
  return normalizeSourceCanvasNode({
    id: `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    title: data.title || spec.title,
    position,
    width: data.width || spec.width,
    height: data.height || spec.height,
    metadata: { ...spec.metadata, ...(data.metadata || {}) }
  });
}

function sourceCanvasTypeLabel(type) {
  return ({ image: "图片", text: "文本", config: "生成配置", video: "视频", audio: "音频" }[type] || type);
}

function sourceCanvasMediaExtension(node) {
  const mime = node.metadata?.mimeType || "";
  if (node.type === "video") return mime.includes("webm") ? "webm" : "mp4";
  if (node.type === "audio") {
    if (mime.includes("wav")) return "wav";
    if (mime.includes("opus")) return "opus";
    if (mime.includes("aac")) return "aac";
    if (mime.includes("flac")) return "flac";
    return "mp3";
  }
  const content = node.metadata?.content || "";
  return content.match(/^data:image[/]([^;]+)/)?.[1] || content.match(/image[/]([^;]+)/)?.[1] || "png";
}

function renderSourceCanvasConnections(canvas) {
  const nodeMap = new Map(canvas.nodes.map((node) => [node.id, node]));
  return `
    <svg class="source-canvas-connections" aria-hidden="true">
      ${canvas.connections.map((connection) => {
        const from = nodeMap.get(connection.fromNodeId);
        const to = nodeMap.get(connection.toNodeId);
        if (!from || !to) return "";
        return renderSourceCanvasConnectionPath(connection, from, to, connection.id === getSourceCanvasSelectedConnection());
      }).join("")}
      <path class="source-active-connection" hidden fill="none" stroke-dasharray="5 5"></path>
    </svg>
  `;
}

function sourceCanvasConnectionPathD(from, to) {
  const startX = from.position.x + from.width;
  const startY = from.position.y + from.height / 2;
  const endX = to.position.x;
  const endY = to.position.y + to.height / 2;
  const dx = Math.abs(endX - startX);
  const curvature = Math.max(dx * 0.5, 50);
  return `M ${startX} ${startY} C ${startX + curvature} ${startY}, ${endX - curvature} ${endY}, ${endX} ${endY}`;
}

function renderSourceCanvasConnectionPath(connection, from, to, active = false) {
  const d = sourceCanvasConnectionPathD(from, to);
  return `
    <g class="source-connection-group ${active ? "active" : ""}">
      <path class="source-connection-hit" data-connection-id="${escapeHtml(connection.id)}" d="${escapeHtml(d)}"></path>
      <path class="source-connection-path" d="${escapeHtml(d)}"></path>
    </g>
  `;
}

function renderSourceCanvasNode(node) {
  const selected = getSourceCanvasSelection().includes(node.id);
  const connected = getSourceCanvasProject().connections.some((connection) => connection.fromNodeId === node.id || connection.toNodeId === node.id);
  const style = `transform:translate(${Math.round(node.position.x)}px, ${Math.round(node.position.y)}px);width:${Math.round(node.width)}px;height:${Math.round(node.height)}px;`;
  return `
    <article class="source-canvas-node type-${escapeHtml(node.type)} ${selected ? "selected" : ""} ${connected ? "related" : ""}" data-node-id="${escapeHtml(node.id)}" style="${style}">
      ${renderSourceNodeHoverToolbar(node)}
      <div class="source-canvas-node-shell">
        <header>
          <strong title="${escapeHtml(node.title)}">${escapeHtml(node.title)}</strong>
          <span>${escapeHtml(sourceCanvasTypeLabel(node.type))}</span>
        </header>
        <div class="source-canvas-node-body">${renderSourceCanvasNodeBody(node)}</div>
        ${getSourceCanvasProject().showImageInfo && node.type === "image" && node.metadata?.content ? renderSourceCanvasImageInfo(node) : ""}
        ${["top-left", "top-right", "bottom-left", "bottom-right"].map((corner) => `<button class="source-resize-handle ${corner}" data-source-resize="${corner}" title="调整大小" aria-label="调整大小"></button>`).join("")}
      </div>
      <button class="source-connection-handle target" data-source-connect="target" title="连接到此节点" aria-label="连接到此节点"></button>
      ${node.type === "config" ? "" : `<button class="source-connection-handle source" data-source-connect="source" title="从此节点连接" aria-label="从此节点连接"></button>`}
    </article>
  `;
}

function renderSourceCanvasNodeBody(node) {
  if (node.metadata?.status === "loading") return `<div class="source-node-loading"><i></i><span>生成中</span></div>`;
  if (node.metadata?.status === "error") {
    return `<div class="source-node-error"><p>${escapeHtml(node.metadata.errorDetails || "生成失败")}</p><button data-action="source-node-retry" data-node-id="${escapeHtml(node.id)}">重试</button></div>`;
  }
  if (node.type === "image") {
    if (!node.metadata?.content) return `<div class="source-node-empty"><span class="canvas-tool-icon icon-image"></span><em>空图片节点</em><button data-action="source-node-upload" data-node-id="${escapeHtml(node.id)}">上传图片</button></div>`;
    return `<img src="${escapeHtml(node.metadata.content)}" alt="${escapeHtml(node.title)}" draggable="false" class="${node.metadata?.freeResize ? "free-resize" : ""}" />`;
  }
  if (node.type === "video") {
    if (!node.metadata?.content) return `<div class="source-node-empty"><span class="canvas-tool-icon icon-video"></span><em>空视频节点</em><button data-action="source-node-upload" data-node-id="${escapeHtml(node.id)}">上传视频</button></div>`;
    return `<video src="${escapeHtml(node.metadata.content)}" controls data-canvas-no-zoom></video>`;
  }
  if (node.type === "audio") {
    if (!node.metadata?.content) return `<div class="source-node-empty"><span class="canvas-tool-icon icon-audio"></span><em>空音频节点</em><button data-action="source-node-upload" data-node-id="${escapeHtml(node.id)}">上传音频</button></div>`;
    return `<div class="source-audio-content"><strong>${escapeHtml(node.title || "音频")}</strong><audio src="${escapeHtml(node.metadata.content)}" controls data-canvas-no-zoom></audio></div>`;
  }
  if (node.type === "config") return renderSourceCanvasConfigPanel(node);
  return `
    <button type="button" class="source-text-generate" data-action="source-node-generate-image" data-node-id="${escapeHtml(node.id)}" title="用文本生图"><span class="canvas-tool-icon icon-image"></span>生图</button>
    <div class="source-canvas-node-text" contenteditable="false" data-source-text-content="${escapeHtml(node.id)}" style="font-size:${Math.max(10, Math.min(48, Number(node.metadata?.fontSize) || 14))}px">${escapeHtml(node.metadata?.content || "")}</div>
  `;
}

function renderSourceCanvasConfigPanel(node) {
  const mode = ["text", "image", "video", "audio"].includes(node.metadata?.generationMode) ? node.metadata.generationMode : "image";
  return `
    <div class="source-config-panel" data-canvas-no-zoom>
      <label>模式<select data-action="source-node-config-field" data-node-id="${escapeHtml(node.id)}" data-field="generationMode">
        ${["text", "image", "video", "audio"].map((item) => `<option value="${item}" ${mode === item ? "selected" : ""}>${escapeHtml(sourceCanvasTypeLabel(item === "image" ? "image" : item === "video" ? "video" : item === "audio" ? "audio" : "text"))}</option>`).join("")}
      </select></label>
      <label>模型<input data-action="source-node-config-field" data-node-id="${escapeHtml(node.id)}" data-field="model" value="${escapeHtml(node.metadata?.model || "")}" placeholder="model" /></label>
      <label>尺寸<input data-action="source-node-config-field" data-node-id="${escapeHtml(node.id)}" data-field="size" value="${escapeHtml(node.metadata?.size || "")}" placeholder="1024x1024" /></label>
      <label>数量<input data-action="source-node-config-field" data-node-id="${escapeHtml(node.id)}" data-field="count" type="number" min="1" max="15" value="${escapeHtml(node.metadata?.count || 1)}" /></label>
      <textarea data-action="source-node-config-field" data-node-id="${escapeHtml(node.id)}" data-field="composerContent" placeholder="输入提示词，支持引用连接到此节点的内容">${escapeHtml(node.metadata?.composerContent || node.metadata?.prompt || "")}</textarea>
      <button data-action="source-node-run-config" data-node-id="${escapeHtml(node.id)}">生成</button>
    </div>
  `;
}

function renderSourceCanvasImageInfo(node) {
  const width = Math.round(node.metadata?.naturalWidth || node.width);
  const height = Math.round(node.metadata?.naturalHeight || node.height);
  const size = node.metadata?.bytes ? ` · ${formatBytes(node.metadata.bytes)}` : "";
  return `<span class="source-image-info">${width} x ${height}${escapeHtml(size)}</span>`;
}

function renderSourceNodeHoverToolbar(node) {
  const hasMedia = Boolean(node.metadata?.content) && ["image", "video", "audio"].includes(node.type);
  return `
    <div class="source-node-hover-toolbar" data-canvas-no-zoom>
      <button data-action="source-node-info" data-node-id="${escapeHtml(node.id)}" title="查看节点信息" aria-label="查看节点信息"><span class="canvas-tool-icon icon-info"></span></button>
      ${node.type === "text" ? `<button data-action="source-node-edit-text" data-node-id="${escapeHtml(node.id)}" title="编辑文本" aria-label="编辑文本"><span class="canvas-tool-icon icon-pencil"></span></button>` : ""}
      ${node.type === "text" ? `<button data-action="source-node-font-dec" data-node-id="${escapeHtml(node.id)}" title="减小字号" aria-label="减小字号"><span class="canvas-tool-icon icon-minus"></span></button><button data-action="source-node-font-inc" data-node-id="${escapeHtml(node.id)}" title="增大字号" aria-label="增大字号"><span class="canvas-tool-icon icon-plus-small"></span></button>` : ""}
      ${["image", "video", "audio"].includes(node.type) ? `<button data-action="source-node-upload" data-node-id="${escapeHtml(node.id)}" title="${hasMedia ? "替换素材" : "上传素材"}" aria-label="上传素材"><span class="canvas-tool-icon icon-upload"></span></button>` : ""}
      ${hasMedia ? `<button data-action="source-node-preview" data-node-id="${escapeHtml(node.id)}" title="预览" aria-label="预览"><span class="canvas-tool-icon icon-focus"></span></button><button data-action="source-node-download" data-node-id="${escapeHtml(node.id)}" title="下载" aria-label="下载"><span class="canvas-tool-icon icon-download"></span></button>` : ""}
      ${node.type === "image" && hasMedia ? `<button data-action="source-node-free-resize" data-node-id="${escapeHtml(node.id)}" title="自由拉伸" aria-label="自由拉伸" class="${node.metadata?.freeResize ? "active" : ""}"><span class="canvas-tool-icon icon-aspect"></span></button>` : ""}
      <button data-action="source-node-duplicate" data-node-id="${escapeHtml(node.id)}" title="复制一份" aria-label="复制一份"><span class="canvas-tool-icon icon-copy"></span></button>
      <button data-action="source-node-delete" data-node-id="${escapeHtml(node.id)}" title="删除" aria-label="删除" class="danger"><span class="canvas-tool-icon icon-trash"></span></button>
    </div>
  `;
}

function getSourceCanvasSelection() {
  const key = sourceCanvasKey();
  return key ? (sourceCanvasSelectedByKey[key] || []) : [];
}

function setSourceCanvasSelection(ids = []) {
  const key = sourceCanvasKey();
  if (!key) return;
  sourceCanvasSelectedByKey[key] = [...new Set(ids)];
  sourceCanvasSelectedConnectionByKey[key] = "";
}

function getSourceCanvasSelectedConnection() {
  const key = sourceCanvasKey();
  return key ? (sourceCanvasSelectedConnectionByKey[key] || "") : "";
}

function setSourceCanvasSelectedConnection(id = "") {
  const key = sourceCanvasKey();
  if (!key) return;
  sourceCanvasSelectedConnectionByKey[key] = id;
  if (id) sourceCanvasSelectedByKey[key] = [];
}

function renderSourceCanvasToolbar(canvas) {
  const key = sourceCanvasKey();
  const selectedCount = getSourceCanvasSelection().length;
  const canUndo = Boolean(sourceCanvasHistoryByKey[key]?.length);
  const canRedo = Boolean(sourceCanvasRedoByKey[key]?.length);
  return `
    <div class="source-canvas-toolbar" data-canvas-no-zoom>
      <button data-action="source-canvas-deselect" title="移动/选择" aria-label="移动/选择" class="${selectedCount ? "" : "active"}"><span class="canvas-tool-icon icon-hand" aria-hidden="true"></span></button>
      <button data-action="source-canvas-undo" title="撤销" aria-label="撤销" ${canUndo ? "" : "disabled"}><span class="canvas-tool-icon icon-undo" aria-hidden="true"></span></button>
      <button data-action="source-canvas-redo" title="重做" aria-label="重做" ${canRedo ? "" : "disabled"}><span class="canvas-tool-icon icon-redo" aria-hidden="true"></span></button>
      <i></i>
      <button data-action="source-canvas-add-node" data-type="text" title="文本" aria-label="文本"><span class="canvas-tool-icon icon-text" aria-hidden="true"></span></button>
      <button data-action="source-canvas-add-node" data-type="image" title="图片" aria-label="图片"><span class="canvas-tool-icon icon-image" aria-hidden="true"></span></button>
      <button data-action="source-canvas-add-node" data-type="video" title="视频" aria-label="视频"><span class="canvas-tool-icon icon-video" aria-hidden="true"></span></button>
      <button data-action="source-canvas-add-node" data-type="audio" title="音频" aria-label="音频"><span class="canvas-tool-icon icon-audio" aria-hidden="true"></span></button>
      <button data-action="source-canvas-add-node" data-type="config" title="生成配置" aria-label="生成配置"><span class="canvas-tool-icon icon-config" aria-hidden="true"></span></button>
      <button data-action="source-canvas-upload-image" title="上传素材" aria-label="上传素材"><span class="canvas-tool-icon icon-upload" aria-hidden="true"></span></button>
      <i></i>
      <button data-action="source-canvas-export" title="导出画布" aria-label="导出画布"><span class="canvas-tool-icon icon-download" aria-hidden="true"></span></button>
      <button data-action="source-canvas-import" title="导入画布" aria-label="导入画布"><span class="canvas-tool-icon icon-import" aria-hidden="true"></span></button>
      <button data-action="source-canvas-toggle-info" title="图片信息" aria-label="图片信息" class="${canvas.showImageInfo ? "active" : ""}"><span class="canvas-tool-icon icon-info" aria-hidden="true"></span></button>
      <i></i>
      <button data-action="source-canvas-delete-selected" title="删除选中" aria-label="删除选中" ${selectedCount ? "" : "disabled"} class="danger"><span class="canvas-tool-icon icon-trash" aria-hidden="true"></span></button>
      <button data-action="source-canvas-clear" title="清空画布" aria-label="清空画布" class="danger"><span class="canvas-tool-icon icon-eraser" aria-hidden="true"></span></button>
      <i></i>
      <div class="source-canvas-background-switch" role="group" aria-label="网格样式">
        ${canvasBackgroundModes.map((mode) => `<button class="${canvas.backgroundMode === mode ? "active" : ""}" data-action="source-canvas-background" data-mode="${mode}" title="${mode === "lines" ? "线网格" : mode === "dots" ? "点网格" : "空白"}" aria-label="${mode === "lines" ? "线网格" : mode === "dots" ? "点网格" : "空白"}"><span class="canvas-tool-icon icon-bg-${mode}" aria-hidden="true"></span></button>`).join("")}
      </div>
    </div>
  `;
}

function renderSourceCanvasZoomControls(canvas) {
  return `
    <div class="source-canvas-zoom-controls" data-canvas-no-zoom>
      <button data-action="source-canvas-toggle-minimap" class="${canvas.minimapOpen ? "active" : ""}" title="小地图" aria-label="小地图"><span class="canvas-tool-icon icon-compass" aria-hidden="true"></span></button>
      <button data-action="source-canvas-reset-view" title="重置视图" aria-label="重置视图"><span class="canvas-tool-icon icon-focus" aria-hidden="true"></span></button>
      <input data-action="source-canvas-zoom-range" type="range" min="5" max="500" step="1" value="${Math.round(canvas.viewport.k * 100)}" aria-label="放大/缩小画布" />
      <span>${Math.round(canvas.viewport.k * 100)}%</span>
    </div>
  `;
}

function renderSourceCanvasMinimap(canvas) {
  return `
    <div class="source-canvas-minimap" data-source-minimap="true" data-canvas-no-zoom>
      ${canvas.nodes.map((node) => `<i class="type-${escapeHtml(node.type)}" data-minimap-node-id="${escapeHtml(node.id)}"></i>`).join("")}
      <span></span>
    </div>
  `;
}

function renderSourceCanvasConnectionMenu() {
  if (!sourceCanvasConnectionMenu) return "";
  const types = [
    ["text", "文本生成", "脚本、提示词、文案"],
    ["image", "图片生成", "图片节点"],
    ["video", "视频生成", "视频节点"],
    ["audio", "音频参考", "音频节点"],
    ["config", "配置节点", "模型、尺寸、数量"]
  ];
  return `
    <div class="source-connection-create-menu" data-canvas-no-zoom style="left:${Math.round(sourceCanvasConnectionMenu.x)}px;top:${Math.round(sourceCanvasConnectionMenu.y)}px">
      <header><span>引用该节点生成</span><button data-action="source-close-connection-menu" aria-label="关闭">×</button></header>
      ${types.map(([type, title, desc]) => `
        <button data-action="source-create-connected-node" data-type="${type}">
          <span class="canvas-tool-icon icon-${type === "text" ? "text" : type === "config" ? "config" : type}" aria-hidden="true"></span>
          <strong>${escapeHtml(title)}</strong>
          <em>${escapeHtml(desc)}</em>
        </button>
      `).join("")}
    </div>
  `;
}

function renderSourceCanvasContextMenu() {
  if (!sourceCanvasContextMenu) return "";
  const isNode = sourceCanvasContextMenu.type === "node";
  return `
    <div class="source-canvas-context-menu" data-canvas-no-zoom style="left:${Math.round(sourceCanvasContextMenu.x)}px;top:${Math.round(sourceCanvasContextMenu.y)}px">
      ${isNode ? `<button data-action="source-context-duplicate"><span class="canvas-tool-icon icon-copy"></span>Duplicate</button>` : ""}
      <button data-action="source-context-delete" class="danger"><span class="canvas-tool-icon icon-trash"></span>Delete</button>
    </div>
  `;
}

function renderSourceCanvasInfoModal() {
  const node = getSourceCanvasProject().nodes.find((item) => item.id === modal?.nodeId);
  if (!node) return `<div class="source-info-empty">节点不存在</div>`;
  const json = JSON.stringify({ ...node, metadata: { ...(node.metadata || {}), content: node.metadata?.content ? "[media url]" : node.metadata?.content } }, null, 2);
  return `
    <section class="source-node-info-modal">
      <div class="source-info-grid">
        <span>ID</span><strong>${escapeHtml(node.id)}</strong>
        <span>类型</span><strong>${escapeHtml(sourceCanvasTypeLabel(node.type))}</strong>
        <span>尺寸</span><strong>${Math.round(node.width)} x ${Math.round(node.height)}</strong>
        <span>位置</span><strong>${Math.round(node.position.x)}, ${Math.round(node.position.y)}</strong>
        <span>状态</span><strong>${escapeHtml(node.metadata?.status || "idle")}</strong>
        ${node.metadata?.bytes ? `<span>大小</span><strong>${escapeHtml(formatBytes(node.metadata.bytes))}</strong>` : ""}
        ${node.metadata?.prompt ? `<span>提示词</span><strong>${escapeHtml(node.metadata.prompt)}</strong>` : ""}
      </div>
      <pre>${escapeHtml(json)}</pre>
    </section>
  `;
}

function renderSourceCanvasPreviewModal() {
  const node = getSourceCanvasProject().nodes.find((item) => item.id === modal?.nodeId);
  if (!node?.metadata?.content) return `<div class="source-info-empty">没有可预览的内容</div>`;
  if (node.type === "video") return `<video class="source-preview-media" src="${escapeHtml(node.metadata.content)}" controls autoplay></video>`;
  if (node.type === "audio") return `<div class="source-preview-audio"><strong>${escapeHtml(node.title)}</strong><audio src="${escapeHtml(node.metadata.content)}" controls autoplay></audio></div>`;
  return `<img class="source-preview-media" src="${escapeHtml(node.metadata.content)}" alt="${escapeHtml(node.title)}" />`;
}

function applySourceCanvasAfterRender() {
  const root = document.querySelector(".source-infinite-canvas");
  if (!root) return;
  const canvas = getSourceCanvasProject();
  if (!getEpisodeCanvasDraft().canvasViewport) {
    const rect = root.getBoundingClientRect();
    canvas.viewport = { x: rect.width / 2, y: rect.height / 2, k: 1 };
    setWindowDraft(episodeCanvasCacheId(), { canvasViewport: canvas.viewport });
  }
  applySourceCanvasViewport(canvas.viewport);
  if (!sourceCanvasConnecting) clearSourceActiveConnection();
}

function applySourceCanvasViewport(viewport = getSourceCanvasProject().viewport) {
  const root = document.querySelector(".source-infinite-canvas");
  const layer = root?.querySelector(".source-canvas-layer");
  const grid = root?.querySelector(".source-canvas-grid");
  if (!root || !layer || !grid) return;
  layer.style.transform = sourceCanvasTransform(viewport);
  const gridSize = 48 * viewport.k;
  const x = viewport.x % gridSize;
  const y = viewport.y % gridSize;
  const dotSize = viewport.k < 0.12 ? 0.8 : 1.15;
  const mode = root.dataset.backgroundMode || "lines";
  grid.style.backgroundImage = mode === "blank"
    ? "none"
    : mode === "dots"
      ? `radial-gradient(circle, rgba(245,245,244,.24) ${dotSize}px, transparent ${dotSize + 0.2}px)`
      : "linear-gradient(rgba(245,245,244,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(245,245,244,.10) 1px, transparent 1px)";
  grid.style.backgroundSize = `${gridSize}px ${gridSize}px`;
  grid.style.backgroundPosition = `${x}px ${y}px`;
  const range = document.querySelector(".source-canvas-zoom-controls input");
  const percent = document.querySelector(".source-canvas-zoom-controls > span");
  if (range) range.value = String(Math.round(viewport.k * 100));
  if (percent) percent.textContent = `${Math.round(viewport.k * 100)}%`;
  applySourceCanvasMinimap();
}

function sourceCanvasMinimapMetrics(canvas = getSourceCanvasProject()) {
  const width = 240;
  const height = 160;
  if (!canvas.nodes.length) {
    return { worldBounds: { x: -500, y: -500, w: 1000, h: 1000 }, scale: 0.16, offset: { x: 40, y: 0 }, width, height };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  canvas.nodes.forEach((node) => {
    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + node.width);
    maxY = Math.max(maxY, node.position.y + node.height);
  });
  minX -= 500;
  minY -= 500;
  maxX += 500;
  maxY += 500;
  const boundsWidth = maxX - minX;
  const boundsHeight = maxY - minY;
  const scale = Math.min(width / boundsWidth, height / boundsHeight);
  const mapContentW = boundsWidth * scale;
  const mapContentH = boundsHeight * scale;
  return {
    worldBounds: { x: minX, y: minY, w: boundsWidth, h: boundsHeight },
    scale,
    offset: { x: (width - mapContentW) / 2, y: (height - mapContentH) / 2 },
    width,
    height
  };
}

function sourceCanvasToMinimap(worldX, worldY, metrics) {
  return {
    x: (worldX - metrics.worldBounds.x) * metrics.scale + metrics.offset.x,
    y: (worldY - metrics.worldBounds.y) * metrics.scale + metrics.offset.y
  };
}

function sourceCanvasToWorld(minimapX, minimapY, metrics) {
  return {
    x: (minimapX - metrics.offset.x) / metrics.scale + metrics.worldBounds.x,
    y: (minimapY - metrics.offset.y) / metrics.scale + metrics.worldBounds.y
  };
}

function applySourceCanvasMinimap() {
  const minimap = document.querySelector(".source-canvas-minimap");
  const root = document.querySelector(".source-infinite-canvas");
  if (!minimap || !root) return;
  const canvas = getSourceCanvasProject();
  const metrics = sourceCanvasMinimapMetrics(canvas);
  canvas.nodes.forEach((node) => {
    const marker = minimap.querySelector(`[data-minimap-node-id="${escapeCssValue(node.id)}"]`);
    if (!marker) return;
    const pos = sourceCanvasToMinimap(node.position.x, node.position.y, metrics);
    marker.style.left = `${pos.x}px`;
    marker.style.top = `${pos.y}px`;
    marker.style.width = `${Math.max(node.width * metrics.scale, 2)}px`;
    marker.style.height = `${Math.max(node.height * metrics.scale, 2)}px`;
  });
  const viewportRect = minimap.querySelector("span");
  if (!viewportRect) return;
  const rect = root.getBoundingClientRect();
  const viewport = canvas.viewport;
  const vx = -viewport.x / viewport.k;
  const vy = -viewport.y / viewport.k;
  const vw = rect.width / viewport.k;
  const vh = rect.height / viewport.k;
  const p1 = sourceCanvasToMinimap(vx, vy, metrics);
  const bottomRight = sourceCanvasToMinimap(vx + vw, vy + vh, metrics);
  viewportRect.style.left = `${p1.x}px`;
  viewportRect.style.top = `${p1.y}px`;
  viewportRect.style.width = `${Math.max(bottomRight.x - p1.x, 4)}px`;
  viewportRect.style.height = `${Math.max(bottomRight.y - p1.y, 4)}px`;
}

function sourceCanvasPointFromEvent(event) {
  const root = document.querySelector(".source-infinite-canvas");
  const viewport = getSourceCanvasProject().viewport;
  const rect = root?.getBoundingClientRect();
  if (!rect) return { x: 0, y: 0 };
  return {
    x: (event.clientX - rect.left - viewport.x) / viewport.k,
    y: (event.clientY - rect.top - viewport.y) / viewport.k
  };
}

function scheduleSourceCanvasViewport(nextViewport) {
  sourceCanvasNextViewport = normalizeCanvasViewport(nextViewport, sourceCanvasDefaultViewport());
  if (sourceCanvasFrame) return;
  sourceCanvasFrame = requestAnimationFrame(() => {
    sourceCanvasFrame = null;
    if (!sourceCanvasNextViewport) return;
    setSourceCanvasViewport(sourceCanvasNextViewport);
    sourceCanvasNextViewport = null;
  });
}

function sourceCanvasSetZoom(nextScale, anchor = {}) {
  const root = anchor.wrap || document.querySelector(".source-infinite-canvas");
  const rect = root?.getBoundingClientRect();
  if (!root || !rect) return;
  const viewport = getSourceCanvasProject().viewport;
  const newScale = Math.min(Math.max(nextScale, 0.05), 5);
  const mouseX = Number.isFinite(anchor.x) ? anchor.x - rect.left : rect.width / 2;
  const mouseY = Number.isFinite(anchor.y) ? anchor.y - rect.top : rect.height / 2;
  const worldX = (mouseX - viewport.x) / viewport.k;
  const worldY = (mouseY - viewport.y) / viewport.k;
  setSourceCanvasViewport({
    x: mouseX - worldX * newScale,
    y: mouseY - worldY * newScale,
    k: newScale
  });
}

function handleSourceCanvasWheel(event) {
  const root = event.target.closest?.(".source-infinite-canvas");
  if (!root) return false;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("[data-canvas-no-zoom],.ant-modal,.ant-popover,.ant-dropdown,.ant-select-dropdown,.ant-picker-dropdown")) return true;
  event.preventDefault();
  const viewport = getSourceCanvasProject().viewport;
  const delta = -event.deltaY;
  const factor = Math.pow(1.1, delta / 100);
  sourceCanvasSetZoom(viewport.k * factor, { x: event.clientX, y: event.clientY, wrap: root });
  return true;
}

function sourceCanvasNodeRect(node) {
  return {
    x: node.position.x,
    y: node.position.y,
    w: node.width,
    h: node.height
  };
}

function sourceCanvasRectsIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function sourceCanvasApplySelectionDom(ids = getSourceCanvasSelection()) {
  const selected = new Set(ids);
  document.querySelectorAll(".source-canvas-node[data-node-id]").forEach((node) => {
    node.classList.toggle("selected", selected.has(node.dataset.nodeId));
  });
}

function sourceCanvasSelectionRect(drag = sourceCanvasSelectionDrag) {
  if (!drag) return { x: 0, y: 0, w: 0, h: 0 };
  return {
    x: Math.min(drag.startWorldX, drag.currentWorldX),
    y: Math.min(drag.startWorldY, drag.currentWorldY),
    w: Math.abs(drag.currentWorldX - drag.startWorldX),
    h: Math.abs(drag.currentWorldY - drag.startWorldY)
  };
}

function updateSourceCanvasSelectionBox() {
  const root = document.querySelector(".source-infinite-canvas");
  const box = root?.querySelector(".source-selection-box");
  if (!root || !box || !sourceCanvasSelectionDrag) return;
  const viewport = getSourceCanvasProject().viewport;
  const rect = sourceCanvasSelectionRect();
  box.hidden = false;
  box.style.left = `${rect.x * viewport.k + viewport.x}px`;
  box.style.top = `${rect.y * viewport.k + viewport.y}px`;
  box.style.width = `${rect.w * viewport.k}px`;
  box.style.height = `${rect.h * viewport.k}px`;
}

function clearSourceCanvasSelectionBox() {
  const box = document.querySelector(".source-selection-box");
  if (!box) return;
  box.hidden = true;
  box.style.left = "";
  box.style.top = "";
  box.style.width = "";
  box.style.height = "";
}

function handleSourceCanvasPointerDown(event) {
  const minimap = event.target.closest?.(".source-canvas-minimap");
  if (minimap) {
    event.preventDefault();
    sourceCanvasMinimapDrag = { minimap };
    updateSourceCanvasViewportFromMinimapEvent(event, minimap);
    minimap.setPointerCapture?.(event.pointerId);
    return true;
  }

  const root = event.target.closest?.(".source-infinite-canvas");
  if (!root) return false;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("[data-canvas-no-zoom]")) return true;
  if ((sourceCanvasContextMenu || sourceCanvasConnectionMenu) && !target?.closest(".source-canvas-context-menu, .source-connection-create-menu")) {
    sourceCanvasContextMenu = null;
    sourceCanvasConnectionMenu = null;
    render();
    event.preventDefault();
    return true;
  }
  closeContextMenus();
  root.querySelector(".source-canvas-layer")?.focus?.({ preventScroll: true });

  const connectionPath = target?.closest(".source-connection-hit");
  if (connectionPath) {
    setSourceCanvasSelectedConnection(connectionPath.dataset.connectionId || "");
    sourceCanvasContextMenu = null;
    sourceCanvasConnectionMenu = null;
    render();
    event.preventDefault();
    return true;
  }

  const connectHandle = target?.closest("[data-source-connect]");
  if (connectHandle && event.button === 0) {
    const nodeElement = connectHandle.closest("[data-node-id]");
    if (!nodeElement) return true;
    sourceCanvasConnecting = { nodeId: nodeElement.dataset.nodeId, handleType: connectHandle.dataset.sourceConnect || "source" };
    sourceCanvasConnectionMenu = null;
    sourceCanvasContextMenu = null;
    setSourceCanvasSelection([nodeElement.dataset.nodeId]);
    setSourceCanvasSelectedConnection("");
    updateSourceActiveConnection(event);
    connectHandle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return true;
  }

  const resizeHandle = target?.closest("[data-source-resize]");
  if (resizeHandle && event.button === 0) {
    const nodeElement = resizeHandle.closest("[data-node-id]");
    const canvas = getSourceCanvasProject();
    const node = canvas.nodes.find((item) => item.id === nodeElement?.dataset.nodeId);
    if (!node) return true;
    sourceCanvasResizeDrag = {
      nodeId: node.id,
      corner: resizeHandle.dataset.sourceResize,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: node.position.x,
      startTop: node.position.y,
      startWidth: node.width,
      startHeight: node.height,
      keepRatio: (node.type === "image" && !node.metadata?.freeResize) || node.type === "video",
      ratio: (node.metadata?.naturalWidth || node.width) / Math.max(1, node.metadata?.naturalHeight || node.height),
      scale: canvas.viewport.k
    };
    pushSourceCanvasHistory();
    resizeHandle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return true;
  }

  const nodeElement = target?.closest("[data-node-id]");
  const isBackgroundClick = !nodeElement;
  const canvas = getSourceCanvasProject();

  if (nodeElement && event.button === 0 && !target?.closest("[contenteditable='true'], input, textarea, select, video, audio")) {
    const nodeId = nodeElement.dataset.nodeId;
    const selected = getSourceCanvasSelection();
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const nextSelected = selected.includes(nodeId) ? selected : additive ? [...selected, nodeId] : [nodeId];
    setSourceCanvasSelection(nextSelected);
    sourceCanvasApplySelectionDom(nextSelected);
    const movingIds = nextSelected.includes(nodeId) ? nextSelected : [nodeId];
    sourceCanvasNodeDrag = {
      nodeId,
      movingIds,
      startX: event.clientX,
      startY: event.clientY,
      scale: canvas.viewport.k,
      hasMoved: false,
      selectionChanged: JSON.stringify(selected) !== JSON.stringify(nextSelected),
      startNodes: Object.fromEntries(canvas.nodes.filter((node) => movingIds.includes(node.id)).map((node) => [node.id, { x: node.position.x, y: node.position.y }]))
    };
    nodeElement.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return true;
  }

  if (event.button === 0 && (event.ctrlKey || event.metaKey) && isBackgroundClick) {
    event.preventDefault();
    root.setPointerCapture?.(event.pointerId);
    const point = sourceCanvasPointFromEvent(event);
    sourceCanvasSelectionDrag = {
      startWorldX: point.x,
      startWorldY: point.y,
      currentWorldX: point.x,
      currentWorldY: point.y,
      additive: event.shiftKey,
      initialSelectedNodeIds: getSourceCanvasSelection()
    };
    if (!event.shiftKey) {
      setSourceCanvasSelection([]);
      sourceCanvasApplySelectionDom([]);
    }
    updateSourceCanvasSelectionBox();
    return true;
  }

  if (event.button === 1 || (event.button === 0 && !sourceCanvasSpacePressed && isBackgroundClick)) {
    event.preventDefault();
    root.setPointerCapture?.(event.pointerId);
    sourceCanvasPanState = {
      isPanning: true,
      root,
      startX: event.clientX,
      startY: event.clientY,
      initialX: canvas.viewport.x,
      initialY: canvas.viewport.y,
      hasMoved: false
    };
    root.classList.add("panning");
    document.body.style.cursor = "grabbing";
    return true;
  }

  if (event.button === 0 && sourceCanvasSpacePressed && isBackgroundClick) {
    event.preventDefault();
    return true;
  }

  return false;
}

function handleSourceCanvasPointerMove(event) {
  if (sourceCanvasMinimapDrag) {
    updateSourceCanvasViewportFromMinimapEvent(event, sourceCanvasMinimapDrag.minimap);
    event.preventDefault();
    return true;
  }

  if (sourceCanvasConnecting) {
    if (event.buttons === 0) return handleSourceCanvasPointerUp(event);
    updateSourceActiveConnection(event);
    event.preventDefault();
    return true;
  }

  if (sourceCanvasResizeDrag) {
    const drag = sourceCanvasResizeDrag;
    const dx = (event.clientX - drag.startX) / drag.scale;
    const dy = (event.clientY - drag.startY) / drag.scale;
    const minWidth = 160;
    const minHeight = 96;
    const fromLeft = drag.corner.includes("left");
    const fromTop = drag.corner.includes("top");
    const startRight = drag.startLeft + drag.startWidth;
    const startBottom = drag.startTop + drag.startHeight;
    let width = Math.max(minWidth, drag.startWidth + (fromLeft ? -dx : dx));
    let height = Math.max(minHeight, drag.startHeight + (fromTop ? -dy : dy));
    if (drag.keepRatio) {
      if (Math.abs(dx) >= Math.abs(dy)) height = width / drag.ratio;
      else width = height * drag.ratio;
      if (height < minHeight) {
        height = minHeight;
        width = height * drag.ratio;
      }
      if (width < minWidth) {
        width = minWidth;
        height = width / drag.ratio;
      }
    }
    const next = {
      width: Math.round(width),
      height: Math.round(height),
      position: {
        x: Math.round(fromLeft ? startRight - width : drag.startLeft),
        y: Math.round(fromTop ? startBottom - height : drag.startTop)
      }
    };
    const nodeElement = document.querySelector(`.source-canvas-node[data-node-id="${escapeCssValue(drag.nodeId)}"]`);
    if (nodeElement) {
      nodeElement.style.width = `${next.width}px`;
      nodeElement.style.height = `${next.height}px`;
      nodeElement.style.transform = `translate(${next.position.x}px, ${next.position.y}px)`;
    }
    sourceCanvasResizeDrag.next = next;
    event.preventDefault();
    return true;
  }

  if (sourceCanvasPanState?.isPanning) {
    const dx = event.clientX - sourceCanvasPanState.startX;
    const dy = event.clientY - sourceCanvasPanState.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) sourceCanvasPanState.hasMoved = true;
    scheduleSourceCanvasViewport({
      x: sourceCanvasPanState.initialX + dx,
      y: sourceCanvasPanState.initialY + dy,
      k: getSourceCanvasProject().viewport.k
    });
    event.preventDefault();
    return true;
  }

  if (sourceCanvasSelectionDrag) {
    const point = sourceCanvasPointFromEvent(event);
    sourceCanvasSelectionDrag.currentWorldX = point.x;
    sourceCanvasSelectionDrag.currentWorldY = point.y;
    updateSourceCanvasSelectionBox();
    const rect = sourceCanvasSelectionRect();
    const hitIds = getSourceCanvasProject().nodes.filter((node) => sourceCanvasRectsIntersect(sourceCanvasNodeRect(node), rect)).map((node) => node.id);
    const selected = sourceCanvasSelectionDrag.additive ? [...new Set([...sourceCanvasSelectionDrag.initialSelectedNodeIds, ...hitIds])] : hitIds;
    setSourceCanvasSelection(selected);
    sourceCanvasApplySelectionDom(selected);
    event.preventDefault();
    return true;
  }

  if (sourceCanvasNodeDrag) {
    const dx = (event.clientX - sourceCanvasNodeDrag.startX) / sourceCanvasNodeDrag.scale;
    const dy = (event.clientY - sourceCanvasNodeDrag.startY) / sourceCanvasNodeDrag.scale;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) sourceCanvasNodeDrag.hasMoved = true;
    Object.entries(sourceCanvasNodeDrag.startNodes).forEach(([id, position]) => {
      const node = document.querySelector(`.source-canvas-node[data-node-id="${escapeCssValue(id)}"]`);
      if (node) node.style.transform = `translate(${Math.round(position.x + dx)}px, ${Math.round(position.y + dy)}px)`;
    });
    event.preventDefault();
    return true;
  }

  return false;
}

function handleSourceCanvasPointerUp(event) {
  if (sourceCanvasMinimapDrag) {
    sourceCanvasMinimapDrag = null;
    event.preventDefault();
    return true;
  }

  if (sourceCanvasConnecting) {
    const connecting = sourceCanvasConnecting;
    const target = sourceCanvasConnectionTargetAtPoint(event, connecting);
    if (target.nodeId) {
      sourceCanvasConnectNodes(connecting, target.nodeId);
      clearSourceActiveConnection();
      render();
    } else if (target.isNearNode) {
      clearSourceActiveConnection();
    } else {
      const root = document.querySelector(".source-infinite-canvas");
      const rect = root?.getBoundingClientRect();
      const world = sourceCanvasPointFromEvent(event);
      sourceCanvasConnectionMenu = {
        connection: connecting,
        world,
        x: rect ? event.clientX - rect.left : event.clientX,
        y: rect ? event.clientY - rect.top : event.clientY
      };
      clearSourceActiveConnection();
      render();
    }
    event.preventDefault();
    return true;
  }

  if (sourceCanvasResizeDrag) {
    const drag = sourceCanvasResizeDrag;
    sourceCanvasResizeDrag = null;
    if (drag.next) {
      setSourceCanvasNodes(getSourceCanvasProject().nodes.map((node) => node.id === drag.nodeId ? { ...node, width: drag.next.width, height: drag.next.height, position: drag.next.position } : node), { history: false });
      render();
    }
    event.preventDefault();
    return true;
  }

  if (sourceCanvasPanState?.isPanning) {
    const shouldDeselect = !sourceCanvasPanState.hasMoved;
    sourceCanvasPanState.root?.classList.remove("panning");
    sourceCanvasPanState = null;
    document.body.style.cursor = "default";
    if (shouldDeselect) {
      setSourceCanvasSelection([]);
      setSourceCanvasSelectedConnection("");
      render();
    }
    event.preventDefault();
    return true;
  }

  if (sourceCanvasSelectionDrag) {
    sourceCanvasSelectionDrag = null;
    clearSourceCanvasSelectionBox();
    render();
    event.preventDefault();
    return true;
  }

  if (sourceCanvasNodeDrag) {
    const drag = sourceCanvasNodeDrag;
    sourceCanvasNodeDrag = null;
    if (drag.hasMoved) {
      const dx = (event.clientX - drag.startX) / drag.scale;
      const dy = (event.clientY - drag.startY) / drag.scale;
      const nodes = getSourceCanvasProject().nodes.map((node) => {
        const start = drag.startNodes[node.id];
        if (!start) return node;
        return { ...node, position: { x: Math.round(start.x + dx), y: Math.round(start.y + dy) } };
      });
      setSourceCanvasNodes(nodes);
      render();
    } else if (drag.selectionChanged) {
      render();
    }
    event.preventDefault();
    return true;
  }

  return false;
}

function clearSourceCanvasPointerState() {
  sourceCanvasPanState?.root?.classList.remove("panning");
  sourceCanvasPanState = null;
  sourceCanvasNodeDrag = null;
  sourceCanvasSelectionDrag = null;
  sourceCanvasMinimapDrag = null;
  sourceCanvasResizeDrag = null;
  clearSourceActiveConnection();
  clearSourceCanvasSelectionBox();
  document.body.style.cursor = "default";
}

function updateSourceCanvasViewportFromMinimapEvent(event, minimap) {
  const root = document.querySelector(".source-infinite-canvas");
  const rootRect = root?.getBoundingClientRect();
  const rect = minimap?.getBoundingClientRect();
  if (!rootRect || !rect) return;
  const canvas = getSourceCanvasProject();
  const metrics = sourceCanvasMinimapMetrics(canvas);
  const world = sourceCanvasToWorld(event.clientX - rect.left, event.clientY - rect.top, metrics);
  setSourceCanvasViewport({
    x: rootRect.width / 2 - world.x * canvas.viewport.k,
    y: rootRect.height / 2 - world.y * canvas.viewport.k,
    k: canvas.viewport.k
  });
}

function sourceCanvasFitNodeSize(width, height, maxWidth = 640, maxHeight = 640) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const scale = Math.min(1, maxWidth / w, maxHeight / h);
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

function sourceCanvasGetImageSize(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth || image.width, height: image.naturalHeight || image.height });
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function sourceCanvasNormalizeConnection(firstNodeId, secondNodeId, firstHandleType = "source") {
  const nodes = getSourceCanvasProject().nodes;
  const first = nodes.find((node) => node.id === firstNodeId);
  const second = nodes.find((node) => node.id === secondNodeId);
  if (!first || !second || first.id === second.id) return null;
  if (first.type === "config" && second.type === "config") return null;
  if (second.type === "config") return { fromNodeId: first.id, toNodeId: second.id };
  if (first.type === "config" && firstHandleType === "target") return { fromNodeId: second.id, toNodeId: first.id };
  if (first.type === "config") return { fromNodeId: first.id, toNodeId: second.id };
  return { fromNodeId: first.id, toNodeId: second.id };
}

function sourceCanvasConnectionTargetAtPoint(event, connecting = sourceCanvasConnecting) {
  if (!connecting) return { nodeId: "", isNearNode: false };
  const world = sourceCanvasPointFromEvent(event);
  const scale = Math.max(getSourceCanvasProject().viewport.k, 0.05);
  const padding = 32 / scale;
  const handleRadius = 40 / scale;
  let bestNodeId = "";
  let bestPriority = Infinity;
  let isNearNode = false;
  getSourceCanvasProject().nodes.slice().reverse().forEach((node) => {
    const anchor = {
      x: connecting.handleType === "source" ? node.position.x : node.position.x + node.width,
      y: node.position.y + node.height / 2
    };
    const dx = world.x - anchor.x;
    const dy = world.y - anchor.y;
    const hitsHandle = dx * dx + dy * dy <= handleRadius * handleRadius;
    const hitsInside = world.x >= node.position.x && world.x <= node.position.x + node.width && world.y >= node.position.y && world.y <= node.position.y + node.height;
    const hitsExpanded = world.x >= node.position.x - padding && world.x <= node.position.x + node.width + padding && world.y >= node.position.y - padding && world.y <= node.position.y + node.height + padding;
    if (!hitsHandle && !hitsInside && !hitsExpanded) return;
    isNearNode = true;
    if (node.id === connecting.nodeId || !sourceCanvasNormalizeConnection(connecting.nodeId, node.id, connecting.handleType)) return;
    const priority = hitsInside ? 0 : hitsHandle ? 1 : 2;
    if (priority < bestPriority) {
      bestPriority = priority;
      bestNodeId = node.id;
    }
  });
  return { nodeId: bestNodeId, isNearNode };
}

function sourceCanvasConnectNodes(fromHandle, targetNodeId) {
  const normalized = sourceCanvasNormalizeConnection(fromHandle.nodeId, targetNodeId, fromHandle.handleType);
  if (!normalized) return false;
  const canvas = getSourceCanvasProject();
  const exists = canvas.connections.some((connection) => connection.fromNodeId === normalized.fromNodeId && connection.toNodeId === normalized.toNodeId);
  if (!exists) {
    setSourceCanvasConnections([...canvas.connections, { id: `conn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, ...normalized }]);
  }
  return true;
}

function updateSourceActiveConnection(event) {
  const path = document.querySelector(".source-active-connection");
  if (!path || !sourceCanvasConnecting) return;
  const canvas = getSourceCanvasProject();
  const node = canvas.nodes.find((item) => item.id === sourceCanvasConnecting.nodeId);
  if (!node) return;
  const target = sourceCanvasConnectionTargetAtPoint(event, sourceCanvasConnecting);
  const targetNode = canvas.nodes.find((item) => item.id === target.nodeId);
  const mouseWorld = sourceCanvasPointFromEvent(event);
  const startX = sourceCanvasConnecting.handleType === "source" ? node.position.x + node.width : mouseWorld.x;
  const startY = sourceCanvasConnecting.handleType === "source" ? node.position.y + node.height / 2 : mouseWorld.y;
  const endX = sourceCanvasConnecting.handleType === "source" ? mouseWorld.x : node.position.x;
  const endY = sourceCanvasConnecting.handleType === "source" ? mouseWorld.y : node.position.y + node.height / 2;
  const snappedStartX = sourceCanvasConnecting.handleType === "target" && targetNode ? targetNode.position.x + targetNode.width : startX;
  const snappedStartY = sourceCanvasConnecting.handleType === "target" && targetNode ? targetNode.position.y + targetNode.height / 2 : startY;
  const snappedEndX = sourceCanvasConnecting.handleType === "source" && targetNode ? targetNode.position.x : endX;
  const snappedEndY = sourceCanvasConnecting.handleType === "source" && targetNode ? targetNode.position.y + targetNode.height / 2 : endY;
  const distance = Math.abs(snappedEndX - snappedStartX);
  path.setAttribute("d", `M ${snappedStartX} ${snappedStartY} C ${snappedStartX + distance * 0.5} ${snappedStartY}, ${snappedEndX - distance * 0.5} ${snappedEndY}, ${snappedEndX} ${snappedEndY}`);
  path.hidden = false;
  document.querySelectorAll(".source-canvas-node.connection-target").forEach((node) => node.classList.remove("connection-target"));
  if (targetNode) document.querySelector(`.source-canvas-node[data-node-id="${escapeCssValue(targetNode.id)}"]`)?.classList.add("connection-target");
}

function clearSourceActiveConnection() {
  sourceCanvasConnecting = null;
  const path = document.querySelector(".source-active-connection");
  if (path) {
    path.hidden = true;
    path.removeAttribute("d");
  }
  document.querySelectorAll(".source-canvas-node.connection-target").forEach((node) => node.classList.remove("connection-target"));
}

function duplicateSourceCanvasNodes(ids = getSourceCanvasSelection()) {
  const selected = new Set(ids);
  const canvas = getSourceCanvasProject();
  const copied = canvas.nodes.filter((node) => selected.has(node.id));
  if (!copied.length) return false;
  const idMap = new Map();
  const nextNodes = copied.map((node, index) => {
    const id = `${node.type}_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 7)}`;
    idMap.set(node.id, id);
    return normalizeSourceCanvasNode({
      ...node,
      id,
      title: node.title.endsWith(" Copy") ? node.title : `${node.title} Copy`,
      position: { x: node.position.x + 36, y: node.position.y + 36 },
      metadata: node.metadata ? { ...node.metadata } : {}
    });
  });
  const nextConnections = canvas.connections.flatMap((connection, index) => {
    const fromNodeId = idMap.get(connection.fromNodeId);
    const toNodeId = idMap.get(connection.toNodeId);
    if (!fromNodeId || !toNodeId) return [];
    return [{ id: `conn_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 7)}`, fromNodeId, toNodeId }];
  });
  setSourceCanvasNodes([...canvas.nodes, ...nextNodes]);
  setSourceCanvasConnections([...canvas.connections, ...nextConnections], { history: false });
  setSourceCanvasSelection(nextNodes.map((node) => node.id));
  render();
  return true;
}

function copySelectedSourceCanvas() {
  const selected = new Set(getSourceCanvasSelection());
  if (!selected.size) return false;
  const canvas = getSourceCanvasProject();
  const nodes = canvas.nodes.filter((node) => selected.has(node.id)).map((node) => ({ ...node, position: { ...node.position }, metadata: node.metadata ? { ...node.metadata } : {} }));
  if (!nodes.length) return false;
  sourceCanvasClipboard = {
    nodes,
    connections: canvas.connections.filter((connection) => selected.has(connection.fromNodeId) && selected.has(connection.toNodeId)).map((connection) => ({ ...connection }))
  };
  return true;
}

function pasteSourceCanvasClipboard() {
  if (!sourceCanvasClipboard?.nodes?.length) return false;
  const canvas = getSourceCanvasProject();
  const center = sourceCanvasVisibleCenter();
  const bounds = sourceCanvasClipboard.nodes.reduce((acc, node) => ({
    left: Math.min(acc.left, node.position.x),
    top: Math.min(acc.top, node.position.y),
    right: Math.max(acc.right, node.position.x + node.width),
    bottom: Math.max(acc.bottom, node.position.y + node.height)
  }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
  const dx = center.x - (bounds.left + bounds.right) / 2;
  const dy = center.y - (bounds.top + bounds.bottom) / 2;
  const idMap = new Map();
  const nodes = sourceCanvasClipboard.nodes.map((node, index) => {
    const id = `${node.type}_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 7)}`;
    idMap.set(node.id, id);
    return normalizeSourceCanvasNode({
      ...node,
      id,
      title: node.title.endsWith(" Copy") ? node.title : `${node.title} Copy`,
      position: { x: node.position.x + dx, y: node.position.y + dy },
      metadata: node.metadata ? { ...node.metadata } : {}
    });
  });
  const connections = sourceCanvasClipboard.connections.flatMap((connection, index) => {
    const fromNodeId = idMap.get(connection.fromNodeId);
    const toNodeId = idMap.get(connection.toNodeId);
    if (!fromNodeId || !toNodeId) return [];
    return [{ id: `conn_${Date.now().toString(36)}_${index}_${Math.random().toString(36).slice(2, 7)}`, fromNodeId, toNodeId }];
  });
  setSourceCanvasNodes([...canvas.nodes, ...nodes]);
  setSourceCanvasConnections([...canvas.connections, ...connections], { history: false });
  setSourceCanvasSelection(nodes.map((node) => node.id));
  render();
  return true;
}

async function pasteSourceCanvasSystemClipboard() {
  if (!navigator.clipboard) return false;
  try {
    if (navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      const imageItem = items.find((item) => item.types.some((type) => type.startsWith("image/")));
      if (imageItem) {
        const imageType = imageItem.types.find((type) => type.startsWith("image/"));
        const blob = await imageItem.getType(imageType);
        const file = new File([blob], "clipboard-image.png", { type: imageType });
        const node = await createSourceNodeFromFile(file, sourceCanvasVisibleCenter());
        if (!node) return false;
        setSourceCanvasNodes([...getSourceCanvasProject().nodes, node]);
        setSourceCanvasSelection([node.id]);
        render();
        toast("已从剪贴板添加图片");
        return true;
      }
    }
    const text = await navigator.clipboard.readText();
    if (text?.trim()) {
      const node = createSourceCanvasNode("text", sourceCanvasVisibleCenter(), {
        title: text.trim().slice(0, 32) || "剪贴板文本",
        metadata: { content: text.trim(), status: "success", fontSize: 14 }
      });
      setSourceCanvasNodes([...getSourceCanvasProject().nodes, node]);
      setSourceCanvasSelection([node.id]);
      render();
      toast("已从剪贴板添加文本");
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function downloadSourceCanvasNode(node) {
  if (!node?.metadata?.content) return false;
  const link = document.createElement("a");
  link.href = node.metadata.content;
  link.download = `canvas-${node.type}-${node.id}.${sourceCanvasMediaExtension(node)}`;
  document.body.append(link);
  link.click();
  link.remove();
  return true;
}

async function createSourceNodeFromFile(file, position = sourceCanvasVisibleCenter(), targetNodeId = "") {
  if (!file) return null;
  const isVideo = file.type.startsWith("video/");
  const isAudio = file.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(file.name || "");
  const type = isVideo ? "video" : isAudio ? "audio" : "image";
  const upload = await uploadFileMeta(file);
  const url = upload.url || "";
  let size = sourceCanvasNodeSpec(type);
  let natural = {};
  if (type === "image") {
    const imageSize = await sourceCanvasGetImageSize(url);
    if (imageSize) {
      size = sourceCanvasFitNodeSize(imageSize.width, imageSize.height);
      natural = { naturalWidth: imageSize.width, naturalHeight: imageSize.height };
    }
  }
  const metadata = {
    content: url,
    status: "success",
    bytes: upload.size || file.size || 0,
    mimeType: upload.mimeType || file.type || "",
    storageKey: upload.path || "",
    ...natural
  };
  if (targetNodeId) {
    const canvas = getSourceCanvasProject();
    setSourceCanvasNodes(canvas.nodes.map((node) => node.id === targetNodeId ? normalizeSourceCanvasNode({
      ...node,
      type,
      title: file.name || sourceCanvasNodeSpec(type).title,
      width: size.width,
      height: size.height,
      position: { x: node.position.x + node.width / 2 - size.width / 2, y: node.position.y + node.height / 2 - size.height / 2 },
      metadata: { ...(node.metadata || {}), ...metadata, freeResize: false }
    }) : node));
    setSourceCanvasSelection([targetNodeId]);
    return getSourceCanvasProject().nodes.find((node) => node.id === targetNodeId) || null;
  }
  return createSourceCanvasNode(type, position, {
    title: file.name || sourceCanvasNodeSpec(type).title,
    width: size.width,
    height: size.height,
    metadata
  });
}

function sourceCanvasExportProject() {
  const canvas = getSourceCanvasProject();
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    nodes: canvas.nodes,
    connections: canvas.connections,
    viewport: canvas.viewport,
    backgroundMode: canvas.backgroundMode,
    showImageInfo: canvas.showImageInfo
  };
  downloadTextFile(`canvas-${activeEpisodeId || "episode"}.json`, JSON.stringify(payload, null, 2));
}

async function sourceCanvasImportProject(file) {
  if (!file) return false;
  const data = JSON.parse(await file.text());
  const nodes = Array.isArray(data.nodes) ? data.nodes.map(normalizeSourceCanvasNode) : [];
  const connections = normalizeSourceCanvasConnections(data.connections, nodes);
  pushSourceCanvasHistory();
  setSourceCanvasProjectPatch({
    canvasNodes: nodes,
    canvasConnections: connections,
    canvasViewport: normalizeCanvasViewport(data.viewport, sourceCanvasDefaultViewport()),
    canvasBackgroundMode: canvasBackgroundModes.includes(data.backgroundMode) ? data.backgroundMode : "lines",
    canvasShowImageInfo: Boolean(data.showImageInfo)
  }, { render: true });
  setSourceCanvasSelection([]);
  return true;
}

function undoSourceCanvas() {
  const key = sourceCanvasKey();
  const stack = sourceCanvasHistoryByKey[key] || [];
  if (!stack.length) return false;
  const canvas = getSourceCanvasProject();
  const previous = stack[stack.length - 1];
  sourceCanvasHistoryByKey[key] = stack.slice(0, -1);
  sourceCanvasRedoByKey[key] = [...(sourceCanvasRedoByKey[key] || []), { nodes: canvas.nodes, connections: canvas.connections, backgroundMode: canvas.backgroundMode, showImageInfo: canvas.showImageInfo }];
  setSourceCanvasSelection([]);
  setSourceCanvasProjectPatch({ canvasNodes: previous.nodes, canvasConnections: previous.connections || [], canvasBackgroundMode: previous.backgroundMode, canvasShowImageInfo: Boolean(previous.showImageInfo) }, { render: true });
  return true;
}

function redoSourceCanvas() {
  const key = sourceCanvasKey();
  const stack = sourceCanvasRedoByKey[key] || [];
  if (!stack.length) return false;
  const canvas = getSourceCanvasProject();
  const next = stack[stack.length - 1];
  sourceCanvasRedoByKey[key] = stack.slice(0, -1);
  sourceCanvasHistoryByKey[key] = [...(sourceCanvasHistoryByKey[key] || []), { nodes: canvas.nodes, connections: canvas.connections, backgroundMode: canvas.backgroundMode, showImageInfo: canvas.showImageInfo }];
  setSourceCanvasSelection([]);
  setSourceCanvasProjectPatch({ canvasNodes: next.nodes, canvasConnections: next.connections || [], canvasBackgroundMode: next.backgroundMode, canvasShowImageInfo: Boolean(next.showImageInfo) }, { render: true });
  return true;
}

function deleteSelectedSourceCanvas() {
  const selected = new Set(getSourceCanvasSelection());
  if (!selected.size) return false;
  const canvas = getSourceCanvasProject();
  setSourceCanvasNodes(canvas.nodes.filter((node) => !selected.has(node.id)));
  setSourceCanvasConnections(canvas.connections.filter((connection) => !selected.has(connection.fromNodeId) && !selected.has(connection.toNodeId)), { history: false });
  setSourceCanvasSelection([]);
  render();
  return true;
}

function renderEpisodeCanvasToolbar(cacheId) {
  const selectedCount = getStashSelection(cacheId).length;
  const canUndo = Boolean(stashHistoryByCache[cacheId]?.length);
  const canRedo = Boolean(stashRedoByCache[cacheId]?.length);
  const backgroundMode = episodeCanvasBackgroundMode();
  return `
    <div class="canvas-main-toolbar" data-canvas-toolbar data-cache-id="${escapeHtml(cacheId)}">
      <button class="canvas-tool-button" data-action="canvas-deselect" data-cache-id="${escapeHtml(cacheId)}" title="移动/选择" aria-label="移动/选择"><span class="canvas-tool-icon icon-hand" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="canvas-undo" data-cache-id="${escapeHtml(cacheId)}" title="撤销" aria-label="撤销" ${canUndo ? "" : "disabled"}><span class="canvas-tool-icon icon-undo" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="canvas-redo" data-cache-id="${escapeHtml(cacheId)}" title="重做" aria-label="重做" ${canRedo ? "" : "disabled"}><span class="canvas-tool-icon icon-redo" aria-hidden="true"></span></button>
      <i class="canvas-tool-divider" aria-hidden="true"></i>
      <button class="canvas-tool-button" data-action="stash-add-text" data-cache-id="${escapeHtml(cacheId)}" title="文本" aria-label="文本"><span class="canvas-tool-icon icon-text" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="stash-upload-local" data-cache-id="${escapeHtml(cacheId)}" title="上传图片" aria-label="上传图片"><span class="canvas-tool-icon icon-upload" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="stash-open-assets" data-cache-id="${escapeHtml(cacheId)}" title="资产库" aria-label="资产库"><span class="canvas-tool-icon icon-library" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="stash-auto-arrange" data-cache-id="${escapeHtml(cacheId)}" title="自动整理" aria-label="自动整理"><span class="canvas-tool-icon icon-arrange" aria-hidden="true"></span></button>
      <i class="canvas-tool-divider" aria-hidden="true"></i>
      <button class="canvas-tool-button danger" data-action="stash-remove-selected" data-cache-id="${escapeHtml(cacheId)}" title="删除选中" aria-label="删除选中" ${selectedCount ? "" : "disabled"}><span class="canvas-tool-icon icon-trash" aria-hidden="true"></span></button>
      <button class="canvas-tool-button danger" data-action="stash-clear" data-cache-id="${escapeHtml(cacheId)}" title="清空画布" aria-label="清空画布"><span class="canvas-tool-icon icon-eraser" aria-hidden="true"></span></button>
      <i class="canvas-tool-divider" aria-hidden="true"></i>
      <div class="canvas-background-switch" role="group" aria-label="网格样式">
        ${canvasBackgroundModes.map((mode) => `<button class="${backgroundMode === mode ? "active" : ""}" data-action="canvas-background-mode" data-mode="${mode}" title="${mode === "lines" ? "线网格" : mode === "dots" ? "点网格" : "空白"}" aria-label="${mode === "lines" ? "线网格" : mode === "dots" ? "点网格" : "空白"}"><span class="canvas-tool-icon icon-bg-${mode}" aria-hidden="true"></span></button>`).join("")}
      </div>
    </div>
  `;
}

function renderEpisodeCanvasZoomDock(cacheId) {
  return `
    <div class="canvas-zoom-dock" data-cache-id="${escapeHtml(cacheId)}">
      <button class="canvas-tool-button ${episodeCanvasMinimapOpen() ? "active" : ""}" data-action="canvas-toggle-minimap" data-cache-id="${escapeHtml(cacheId)}" title="小地图" aria-label="小地图"><span class="canvas-tool-icon icon-compass" aria-hidden="true"></span></button>
      <button class="canvas-tool-button" data-action="canvas-reset-view" data-cache-id="${escapeHtml(cacheId)}" title="重置视图" aria-label="重置视图"><span class="canvas-tool-icon icon-focus" aria-hidden="true"></span></button>
      <input class="canvas-zoom-range" data-action="canvas-zoom-range" data-cache-id="${escapeHtml(cacheId)}" type="range" min="5" max="500" step="1" value="${Math.round(stashScale * 100)}" aria-label="放大/缩小画布" />
      <span class="canvas-zoom-percent">${Math.round(stashScale * 100)}%</span>
    </div>
  `;
}

function renderMinimizedDock(windows = []) {
  if (!windows.length) return "";
  return `<div class="minimized-dock" aria-label="已收起窗口">${windows.map((item) => renderMinimizedWindow(item)).join("")}</div>`;
}

function renderWorkspaceDock(side, item, project, assetsWithImages) {
  const label = side === "left" ? "左侧吸附栏" : "右侧吸附栏";
  const width = clampWorkspaceDockWidth(item.dockWidth || workspaceDockDefaultWidth);
  return `
    <aside class="workspace-side-dock ${side}" style="--dock-width:${width}px;" data-workspace-dock="${side}" aria-label="${label}">
      ${side === "right" ? `<div class="workspace-dock-resizer ${side}" data-dock-resize="${side}" title="拖动调整吸附栏宽度"></div>` : ""}
      ${renderGenerationWindowItem(item, project, assetsWithImages)}
      ${side === "left" ? `<div class="workspace-dock-resizer ${side}" data-dock-resize="${side}" title="拖动调整吸附栏宽度"></div>` : ""}
    </aside>
  `;
}

function renderMinimizedWindow(item) {
  const active = item.types.includes(item.active) ? item.active : item.types[0];
  const [title] = generationWindowMeta[active];
  const slot = windowSlotFor(item, active);
  const displayTitle = `${title}${windowTypeSuffix(slot)}`;
  return `<button class="minimized-window-chip type-${active}" data-action="restore-window" data-window-id="${item.id}" aria-label="恢复 ${escapeHtml(displayTitle)}">${renderWindowIcon(active, "window-dock-icon")}<span class="minimized-window-label">${escapeHtml(displayTitle)}</span></button>`;
}

function renderGenerationWindowItem(item, project, assetsWithImages) {
  const active = item.types.includes(item.active) ? item.active : item.types[0];
  const [title, eyebrow] = generationWindowMeta[active];
  const slot = windowSlotFor(item, active);
  const suffix = windowTypeSuffix(slot);
  const displayTitle = `${title}${suffix}`;
  const body = renderWindowBody(active, project, assetsWithImages, windowCacheId(active, slot), item.id);
  return renderWindow(item, displayTitle, eyebrow, body, suffix);
}

function renderFullscreenWindow(item, project, assetsWithImages) {
  const active = item.types.includes(item.active) ? item.active : item.types[0];
  const slot = windowSlotFor(item, active);
  const body = renderWindowBody(active, project, assetsWithImages, windowCacheId(active, slot), item.id);
  return `
    <section class="single-window-surface type-${active}" data-window="${item.id}">
      <button class="single-window-collapse" type="button" title="收起窗口" data-action="minimize-window" data-window-id="${item.id}">
        ${renderWindowIcon(active, "window-dock-icon")}
      </button>
      ${body}
    </section>
  `;
}

function renderWindow(item, title, eyebrow, body, suffix) {
  const active = item.types.includes(item.active) ? item.active : item.types[0];
  const classes = [
    "workspace-window",
    item.wide ? "wide" : "",
    item.short ? "short" : "",
    item.dock ? `docked dock-${item.dock}` : ""
  ].filter(Boolean).join(" ");
  return `
    <section class="${classes}" data-window="${item.id}">
      <header class="window-head" data-drag-window="${item.id}">
        <div class="window-title-group">
          <div class="window-title-row">
            ${renderWindowIcon(active)}
            <div>
              <span class="eyebrow">${eyebrow}</span>
              <h2>${title}</h2>
            </div>
          </div>
          ${item.types.length > 1 ? `<nav class="window-tabs">${item.types.map((type) => `<button class="${item.active === type ? "active" : ""}" data-action="window-tab" data-drag-tab="${item.id}:${type}" data-window-id="${item.id}" data-type="${type}">${renderWindowIcon(type, "window-tab-icon")}${generationWindowMeta[type][0]}${windowTypeSuffix(windowSlotFor(item, type))}</button>`).join("")}</nav>` : ""}
        </div>
        <div class="window-tools">
          ${item.dock ? `<button class="window-undock-button" type="button" title="取消吸附" data-action="undock-window" data-window-id="${item.id}">↩</button>` : ""}
          <button class="window-size-button ${item.wide ? "active" : ""}" type="button" title="${item.wide ? "恢复一格宽度" : "扩大到两格宽"}" data-action="toggle-window-wide" data-window-id="${item.id}">↔</button>
          <button class="window-fullscreen-button ${item.fullscreen ? "active" : ""}" type="button" title="${item.fullscreen ? "退出全屏" : "全屏窗口"}" data-action="toggle-window-fullscreen" data-window-id="${item.id}">⛶</button>
          <button class="window-minimize-button" type="button" title="收起窗口" data-action="minimize-window" data-window-id="${item.id}">−</button>
        </div>
      </header>
      ${body}
    </section>
  `;
}

function renderWindowContextMenu(layout) {
  const item = layout.windows.find((windowItem) => windowItem.id === windowContextMenu.id);
  if (!item) return "";
  return `
    <div class="window-context-menu" style="left:${windowContextMenu.x}px;top:${windowContextMenu.y}px;">
      <button data-action="duplicate-window" data-window-id="${item.id}">复制窗口</button>
      <button data-action="merge-window" data-window-id="${item.id}">合并下一个窗口</button>
      ${item.types.length > 1 ? `<button data-action="split-window" data-window-id="${item.id}">拆分为独立窗口</button>` : ""}
      <button data-action="minimize-window" data-window-id="${item.id}">收起窗口</button>
      <button data-action="toggle-window-fullscreen" data-window-id="${item.id}">${item.fullscreen ? "退出全屏" : "全屏窗口"}</button>
      <button data-action="close-window" data-window-id="${item.id}">关闭窗口</button>
      <hr />
      ${item.dock ? `<button data-action="undock-window" data-window-id="${item.id}">取消侧边吸附</button>` : ""}
      <button data-action="toggle-window-wide" data-window-id="${item.id}">${item.wide ? "恢复一格宽度" : "扩大到两格宽"}</button>
      <button data-action="toggle-window-short" data-window-id="${item.id}">${item.short ? "恢复标准高度" : "缩小为半高"}</button>
    </div>
  `;
}

function renderWindowBody(type, project, assetsWithImages, cacheId, fallbackWindowId = "") {
  if (type === "assistant") return renderAssistantWindowBody(project, cacheId, fallbackWindowId);
  if (type === "script") return renderScriptWindowBody(project);
  if (type === "image") return renderImageGenerationBody(project, assetsWithImages, cacheId, fallbackWindowId);
  if (type === "text") return renderTextGenerationBody(cacheId, fallbackWindowId);
  if (type === "output") return renderOutputBody(project);
  if (type === "role") return renderRoleGeneratorBody(project, assetsWithImages, cacheId, fallbackWindowId);
  if (type === "stash") return renderStashBody(project, cacheId);
  if (type === "editor") return renderImageEditorBody(project, assetsWithImages, cacheId, fallbackWindowId);
  if (type === "assets") return renderAssetLibraryWindowBody(project);
  return "";
}

function assistantDraft(cacheId, fallbackWindowId = "") {
  const draft = getWindowDraft(cacheId, fallbackWindowId);
  const data = normalizeAssistantDraftData(draft);
  const active = activeAssistantConversation(data);
  return {
    mode: active.mode,
    model: data.model,
    messages: active.messages,
    input: active.input,
    status: active.status,
    conversationId: active.id,
    conversations: data.conversations
  };
}

function renderAssistantWindowBody(project, cacheId, fallbackWindowId = "") {
  const draft = assistantDraft(cacheId, fallbackWindowId);
  const hasMessages = draft.messages.length > 0;
  const activeConversationIndex = Math.max(0, draft.conversations.findIndex((conversation) => conversation.id === draft.conversationId));
  const activeConversation = draft.conversations[activeConversationIndex] || draft.conversations[0];
  return `
    <form class="assistant-panel window-form" data-action="assistant-message" data-window-id="${escapeHtml(cacheId)}" data-layout-window-id="${escapeHtml(fallbackWindowId)}">
      <div class="assistant-session-bar">
        <div class="assistant-session-title">
          <strong>${draft.mode === "agent" ? "Agent" : "Chat"}</strong>
          <span>${escapeHtml(assistantConversationLabel(activeConversation, activeConversationIndex))}</span>
        </div>
        <label class="assistant-conversation-menu" title="切换对话">
          <select data-action="assistant-conversation-select" data-cache-id="${escapeHtml(cacheId)}" aria-label="切换对话">
            ${draft.conversations.map((conversation, index) => `<option value="${escapeHtml(conversation.id)}" ${conversation.id === draft.conversationId ? "selected" : ""}>${escapeHtml(assistantConversationLabel(conversation, index))}</option>`).join("")}
            <option value="__new__">+ 新对话</option>
          </select>
        </label>
      </div>
      <div class="assistant-thread" aria-live="polite">
        ${hasMessages ? draft.messages.map((message) => renderAssistantMessage(message)).join("") : renderAssistantWelcome(project)}
        ${draft.status === "running" ? `<article class="assistant-message assistant running"><span class="assistant-avatar">AI</span><div class="assistant-bubble"><strong>${draft.mode === "agent" ? "Agent 执行中" : "思考中"}</strong><div class="assistant-thinking"><i></i><i></i><i></i></div></div></article>` : ""}
      </div>
      <div class="assistant-compose">
        <textarea class="assistant-input" name="message" placeholder="输入消息...（Enter 发送，Shift+Enter 换行，/ 引用提示词，@ 引用节点）">${escapeHtml(draft.input)}</textarea>
        <div class="assistant-compose-bar">
          <button type="button" class="assistant-plus" data-action="assistant-quick-fill" data-text="帮我分析当前项目并指出下一步优先做什么">+</button>
          <div class="assistant-mode-switch" role="group" aria-label="AI 模式">
            <button type="button" class="${draft.mode === "chat" ? "active" : ""}" data-action="assistant-mode" data-cache-id="${escapeHtml(cacheId)}" data-mode="chat">Chat</button>
            <button type="button" class="${draft.mode === "agent" ? "active" : ""}" data-action="assistant-mode" data-cache-id="${escapeHtml(cacheId)}" data-mode="agent">Agent</button>
          </div>
          <button type="button" class="assistant-tools" data-action="assistant-quick-fill" data-text="Agent：打开资产库并分析缺图资产">⌘</button>
          <label class="assistant-model-select">
            <select name="model">${languageModelOptions.map((option) => `<option ${draft.model === option ? "selected" : ""}>${option}</option>`).join("")}</select>
          </label>
          <button class="assistant-send" ${draft.status === "running" ? "disabled" : ""} aria-label="发送">➤</button>
        </div>
      </div>
    </form>
  `;
}

function renderAssistantWelcome(project) {
  const chips = [
    ["优化提示词", "优化一条适合当前剧集的图片生成提示词"],
    ["构思创意", "基于当前项目构思三个画面创意"],
    ["分析资产", "Agent：分析当前资产库，告诉我缺什么"],
    ["解答功能", "这个网站的生成结果和资产库怎么配合使用？"],
    ["制作提示词", "Agent：为当前剧集制作图片生成提示词并写入图片窗口"]
  ];
  return `
    <section class="assistant-welcome">
      <p>你好</p>
      <h3>需要我为你做些什么？</h3>
      <span>${escapeHtml(project?.name || "当前项目")}</span>
      <div class="assistant-suggestion-grid">
        ${chips.map(([label, text]) => `<button type="button" data-action="assistant-quick-fill" data-text="${escapeHtml(text)}">${label}</button>`).join("")}
      </div>
    </section>
  `;
}

function renderAssistantMessage(message = {}) {
  const role = message.role === "user" ? "user" : "assistant";
  const content = escapeHtml(message.content || "");
  const actions = Array.isArray(message.actions) ? message.actions : [];
  return `
    <article class="assistant-message ${role}">
      <span class="assistant-avatar">${role === "user" ? "你" : "AI"}</span>
      <div class="assistant-bubble">
        <p>${content.replace(/\n/g, "<br>")}</p>
        ${actions.length ? `<div class="assistant-action-log">
          ${actions.map((action) => `<div><code>${escapeHtml(action.command || action.kind || "action")}</code><span>${escapeHtml(action.label || action.result || "")}</span></div>`).join("")}
        </div>` : ""}
        ${message.createdAt ? `<time>${escapeHtml(formatTime(message.createdAt))}</time>` : ""}
      </div>
    </article>
  `;
}

function renderScriptWindowBody(project) {
  const episode = getEpisode() || project?.episodes?.[0];
  const script = episodeScriptText(episode);
  const annotationContext = scriptAnnotationContextForEpisode(project, episode);
  const annotations = annotationContext.annotations;
  const sourceAsset = annotationContext.asset;
  const annotationSourceAttrs = sourceAsset ? `data-script-annotation-source data-project-id="${escapeHtml(project.id)}" data-asset-id="${escapeHtml(sourceAsset.id)}" data-section-index="${Number(annotationContext.sectionIndex || 0)}" data-section-title="${escapeHtml(episode?.sourceSectionTitle || episode?.name || "")}"` : "";
  return `
    <section class="script-window-panel">
      <header class="script-window-head">
        <div>
          <span>当前剧集</span>
          <strong>${escapeHtml(episode?.name || "未选择剧集")}</strong>
        </div>
        <div class="script-window-actions">
          <small>${escapeHtml(sourceAsset?.name || "只读剧本")}${annotations.length ? ` · ${annotations.length} 条批注` : ""}</small>
          ${sourceAsset ? `<button type="button" data-action="toggle-script-annotation-mode">批注</button>` : ""}
        </div>
      </header>
      <details class="script-window-directory">
        <summary>展开目录 <em>${project?.episodes?.length || 0}</em></summary>
        <nav>
          ${(project?.episodes || []).map((item) => `<button class="${item.id === episode?.id ? "active" : ""}" data-action="open-episode" data-id="${escapeHtml(item.id)}">${escapeHtml(item.name)}</button>`).join("") || `<span>暂无剧集</span>`}
        </nav>
      </details>
      <article class="script-window-reader" ${annotationSourceAttrs}>
        ${script ? `<pre>${renderAnnotatedText(script, annotations, { assetId: sourceAsset?.id || "" })}</pre>` : empty("当前集数还没有剧本。")}
      </article>
    </section>
  `;
}

function defaultImageEditorDraft() {
  return {
    sourceUrl: "",
    sourceTitle: "",
    mode: "select",
    crop: { x: 0.08, y: 0.08, w: 0.84, h: 0.84 },
    selection: { x: 0.18, y: 0.18, w: 0.36, h: 0.36 },
    gridRows: 2,
    gridCols: 2,
    selectedCells: [],
    layers: [],
    activeLayerId: "",
    annotations: [],
    outputs: [],
    filters: { invert: false, grayscale: false },
    brushColor: "#ff4d5f",
    brushSize: 8
  };
}

function clamp01(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}

function normalizeRect(rect, minSize = 0.01) {
  const x1 = clamp01(Math.min(rect.x, rect.x + rect.w));
  const y1 = clamp01(Math.min(rect.y, rect.y + rect.h));
  const x2 = clamp01(Math.max(rect.x, rect.x + rect.w));
  const y2 = clamp01(Math.max(rect.y, rect.y + rect.h));
  const w = Math.min(1, Math.max(minSize, x2 - x1));
  const h = Math.min(1, Math.max(minSize, y2 - y1));
  return {
    x: Math.min(x1, 1 - w),
    y: Math.min(y1, 1 - h),
    w,
    h
  };
}

function normalizeLayerRect(rect, minSize = 0.02) {
  const next = normalizeRect(rect || { x: 0.18, y: 0.18, w: 0.34, h: 0.34 }, minSize);
  return {
    ...next,
    x: Math.max(0, Math.min(1 - next.w, next.x)),
    y: Math.max(0, Math.min(1 - next.h, next.y))
  };
}

function createImageEditorLayer(url, title = "贴图图层", rect = null) {
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 7)}`;
  return {
    id: `layer_${stamp}`,
    title,
    url,
    ...normalizeLayerRect(rect || { x: 0.22, y: 0.22, w: 0.34, h: 0.34 }),
    opacity: 1,
    visible: true
  };
}

function normalizeImageEditorDraft(draft = {}) {
  const base = defaultImageEditorDraft();
  const rows = Math.max(1, Math.min(4, Number(draft.gridRows || base.gridRows)));
  const cols = Math.max(1, Math.min(4, Number(draft.gridCols || base.gridCols)));
  const total = rows * cols;
  const layers = Array.isArray(draft.layers)
    ? draft.layers
        .filter((layer) => layer?.url)
        .slice(-40)
        .map((layer, index) => {
          const rect = normalizeLayerRect(layer, 0.01);
          return {
            id: String(layer.id || `layer_${index}_${Date.now().toString(36)}`),
            title: String(layer.title || `图层 ${index + 1}`),
            url: String(layer.url),
            x: rect.x,
            y: rect.y,
            w: rect.w,
            h: rect.h,
            opacity: Math.max(0.05, Math.min(1, Number(layer.opacity ?? 1))),
            visible: layer.visible !== false
          };
        })
    : [];
  const activeLayerId = layers.some((layer) => layer.id === draft.activeLayerId) ? draft.activeLayerId : (layers[layers.length - 1]?.id || "");
  return {
    ...base,
    ...draft,
    mode: ["select", "crop", "grid", "brush", "box"].includes(draft.mode) ? draft.mode : base.mode,
    crop: normalizeRect(draft.crop || base.crop, 0.02),
    selection: normalizeRect(draft.selection || base.selection, 0.01),
    gridRows: total < 2 ? 1 : rows,
    gridCols: total < 2 ? 2 : cols,
    selectedCells: Array.isArray(draft.selectedCells) ? draft.selectedCells.map(String) : [],
    layers,
    activeLayerId,
    annotations: Array.isArray(draft.annotations) ? draft.annotations.slice(0, 120) : [],
    outputs: Array.isArray(draft.outputs)
      ? draft.outputs
          .filter((item) => item?.url)
          .slice(-80)
          .map((item) => ({
            id: String(item.id || `out_${Date.now().toString(36)}`),
            title: String(item.title || "输出图片"),
            url: String(item.url),
            createdAt: item.createdAt || nowClientTime()
          }))
      : [],
    filters: {
      invert: Boolean(draft.filters?.invert),
      grayscale: Boolean(draft.filters?.grayscale)
    },
    brushColor: draft.brushColor || base.brushColor,
    brushSize: Math.max(1, Math.min(36, Number(draft.brushSize || base.brushSize)))
  };
}

function getImageEditorDraft(cacheId, fallbackWindowId = "") {
  return normalizeImageEditorDraft(getWindowDraft(cacheId, fallbackWindowId).editor || getWindowDraft(cacheId, fallbackWindowId));
}

function setImageEditorDraft(cacheId, patch, options = {}) {
  const current = getImageEditorDraft(cacheId);
  const next = normalizeImageEditorDraft({ ...current, ...patch });
  setWindowDraft(cacheId, { editor: next });
  if (options.render) render();
  else requestAnimationFrame(applyImageEditors);
  return next;
}

function editorCellId(row, col) {
  return `${row}:${col}`;
}

function loadEditorImage(src) {
  if (!src) return Promise.reject(new Error("未选择图片"));
  if (!imageEditorImageCache.has(src)) {
    imageEditorImageCache.set(src, new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("图片加载失败"));
      image.src = src;
    }));
  }
  return imageEditorImageCache.get(src);
}

function editorFilterValue(draft) {
  const filters = [];
  if (draft.filters?.grayscale) filters.push("grayscale(1)");
  if (draft.filters?.invert) filters.push("invert(1)");
  return filters.join(" ") || "none";
}

function editorCropRect(draft) {
  return normalizeRect(draft.crop || defaultImageEditorDraft().crop, 0.02);
}

function editorSelectionRect(draft) {
  return normalizeRect(draft.selection || defaultImageEditorDraft().selection, 0.01);
}

function editorPlacementRect(draft) {
  return editorSelectionRect(draft);
}

function activeEditorLayer(draft) {
  return (draft.layers || []).find((layer) => layer.id === draft.activeLayerId) || null;
}

function editorLayerAtPoint(draft, point) {
  const layers = draft.layers || [];
  for (let index = layers.length - 1; index >= 0; index -= 1) {
    const layer = layers[index];
    if (!layer.visible) continue;
    if (point.x >= layer.x && point.x <= layer.x + layer.w && point.y >= layer.y && point.y <= layer.y + layer.h) return layer;
  }
  return null;
}

function editorCellRect(draft, cellId) {
  const [row, col] = String(cellId || "").split(":").map((value) => Number(value));
  const rows = Math.max(1, Number(draft.gridRows || 2));
  const cols = Math.max(1, Number(draft.gridCols || 2));
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || col < 0 || row >= rows || col >= cols) return null;
  const crop = editorCropRect(draft);
  return {
    x: crop.x + (crop.w / cols) * col,
    y: crop.y + (crop.h / rows) * row,
    w: crop.w / cols,
    h: crop.h / rows
  };
}

function editorCellAtPoint(draft, point) {
  const crop = editorCropRect(draft);
  if (point.x < crop.x || point.x > crop.x + crop.w || point.y < crop.y || point.y > crop.y + crop.h) return "";
  const rows = Math.max(1, Number(draft.gridRows || 2));
  const cols = Math.max(1, Number(draft.gridCols || 2));
  const col = Math.min(cols - 1, Math.max(0, Math.floor(((point.x - crop.x) / crop.w) * cols)));
  const row = Math.min(rows - 1, Math.max(0, Math.floor(((point.y - crop.y) / crop.h) * rows)));
  return editorCellId(row, col);
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp01((event.clientX - rect.left) / Math.max(1, rect.width)),
    y: clamp01((event.clientY - rect.top) / Math.max(1, rect.height))
  };
}

async function drawEditorLayers(ctx, draft, width, height, sourceRect = null) {
  const rect = sourceRect || { x: 0, y: 0, w: 1, h: 1 };
  const mapX = (value) => ((value - rect.x) / rect.w) * width;
  const mapY = (value) => ((value - rect.y) / rect.h) * height;
  for (const layer of draft.layers || []) {
    if (!layer.visible || !layer.url) continue;
    try {
      const image = await loadEditorImage(layer.url);
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, Number(layer.opacity ?? 1)));
      ctx.drawImage(image, mapX(layer.x), mapY(layer.y), (layer.w / rect.w) * width, (layer.h / rect.h) * height);
      ctx.restore();
    } catch {
      // Keep a broken overlay from blocking the whole editor canvas.
    }
  }
}

function drawEditorAnnotations(ctx, draft, width, height, sourceRect = null) {
  const rect = sourceRect || { x: 0, y: 0, w: 1, h: 1 };
  const mapX = (value) => ((value - rect.x) / rect.w) * width;
  const mapY = (value) => ((value - rect.y) / rect.h) * height;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  (draft.annotations || []).forEach((annotation) => {
    ctx.strokeStyle = annotation.color || draft.brushColor || "#ff4d5f";
    ctx.lineWidth = Math.max(1, Number(annotation.size || draft.brushSize || 6));
    if (annotation.type === "brush" && annotation.points?.length > 1) {
      ctx.beginPath();
      annotation.points.forEach((point, index) => {
        const x = mapX(point.x);
        const y = mapY(point.y);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    if (annotation.type === "box") {
      const box = normalizeRect(annotation, 0.001);
      ctx.strokeRect(mapX(box.x), mapY(box.y), (box.w / rect.w) * width, (box.h / rect.h) * height);
    }
  });
  ctx.restore();
}

function drawEditorOverlay(ctx, draft, width, height) {
  const crop = editorCropRect(draft);
  const x = crop.x * width;
  const y = crop.y * height;
  const w = crop.w * width;
  const h = crop.h * height;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.fillRect(0, 0, width, y);
  ctx.fillRect(0, y + h, width, height - y - h);
  ctx.fillRect(0, y, x, h);
  ctx.fillRect(x + w, y, width - x - w, h);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = Math.max(2, width / 700);
  ctx.strokeRect(x, y, w, h);

  const rows = Math.max(1, Number(draft.gridRows || 2));
  const cols = Math.max(1, Number(draft.gridCols || 2));
  ctx.strokeStyle = "rgba(110, 168, 255, 0.82)";
  ctx.lineWidth = Math.max(1, width / 1000);
  for (let row = 1; row < rows; row += 1) {
    const yy = y + (h / rows) * row;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
  }
  for (let col = 1; col < cols; col += 1) {
    const xx = x + (w / cols) * col;
    ctx.beginPath();
    ctx.moveTo(xx, y);
    ctx.lineTo(xx, y + h);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(110, 168, 255, 0.26)";
  (draft.selectedCells || []).forEach((cellId) => {
    const cell = editorCellRect(draft, cellId);
    if (!cell) return;
    ctx.fillRect(cell.x * width, cell.y * height, cell.w * width, cell.h * height);
  });
  const selection = editorSelectionRect(draft);
  ctx.setLineDash([10, 7]);
  ctx.lineWidth = Math.max(2, width / 800);
  ctx.strokeStyle = "rgba(70, 211, 139, 0.95)";
  ctx.fillStyle = "rgba(70, 211, 139, 0.13)";
  ctx.fillRect(selection.x * width, selection.y * height, selection.w * width, selection.h * height);
  ctx.strokeRect(selection.x * width, selection.y * height, selection.w * width, selection.h * height);
  ctx.setLineDash([]);
  const layer = activeEditorLayer(draft);
  if (layer && layer.visible) {
    ctx.lineWidth = Math.max(2, width / 700);
    ctx.strokeStyle = "rgba(255, 218, 102, 0.96)";
    ctx.strokeRect(layer.x * width, layer.y * height, layer.w * width, layer.h * height);
  }
  ctx.restore();
}

async function drawEditorCanvas(canvas, draft) {
  const image = await loadEditorImage(draft.sourceUrl);
  const maxSide = 1800;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  const width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.filter = editorFilterValue(draft);
  ctx.drawImage(image, 0, 0, width, height);
  ctx.restore();
  await drawEditorLayers(ctx, draft, width, height);
  drawEditorAnnotations(ctx, draft, width, height);
  drawEditorOverlay(ctx, draft, width, height);
}

function applyImageEditors() {
  document.querySelectorAll(".image-editor-canvas[data-editor-cache]").forEach((canvas) => {
    const cacheId = canvas.dataset.editorCache;
    const draft = getImageEditorDraft(cacheId);
    if (!draft.sourceUrl) return;
    drawEditorCanvas(canvas, draft).catch(() => {
      const ctx = canvas.getContext("2d");
      canvas.width = 640;
      canvas.height = 360;
      ctx.fillStyle = "#151821";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ff6f86";
      ctx.font = "18px sans-serif";
      ctx.fillText("图片加载失败", 24, 42);
    });
  });
}

function updateStashImageAspectRatioForNode(node, img) {
  if (!node || !img?.naturalWidth || !img?.naturalHeight) return;
  const cacheId = stashCacheFromNode(node);
  const itemId = node.dataset.stashId;
  const item = findStashItem(itemId, cacheId);
  if (!item || item.type !== "image") return;
  const size = stashImageDisplaySize(img.naturalWidth, img.naturalHeight);
  if (Math.abs((item.w || 0) - size.w) <= 2 && Math.abs((item.h || 0) - size.h) <= 2) return;
  node.style.width = `${size.w}px`;
  node.style.height = `${size.h}px`;
  setStashItems(getStashItems(cacheId).map((candidate) => (
    candidate.id === itemId ? { ...candidate, ...size } : candidate
  )), cacheId, { history: false });
}

function applyStashImageAspectRatios() {
  document.querySelectorAll(".stash-item.image[data-stash-id] img").forEach((img) => {
    const node = img.closest(".stash-item.image[data-stash-id]");
    const apply = () => updateStashImageAspectRatioForNode(node, img);
    if (img.complete && img.naturalWidth) apply();
    else img.addEventListener("load", apply, { once: true });
  });
}

function renderAssetReference(project, assetsWithImages, cacheId = "", draft = {}) {
  const assetRefs = windowReferenceAssetImageRefs(project, draft);
  const pastedImages = normalizeWindowReferenceImages(draft.referenceImages);
  const total = assetRefs.length + pastedImages.length;
  return `
    <section class="selected-assets">
      <div class="selected-assets-head">
        <strong>参考资产</strong>
        <span>${total ? `${total} 张会随请求发送` : "可选择、拖入或粘贴图片"}</span>
      </div>
      <div class="thumb-row">
        ${assetRefs.map((ref) => {
          const asset = assetsByIds([ref.assetId], project)[0];
          return `
          <article class="asset-thumb reference-thumb" data-action="open-asset-detail" data-project="${project.id}" data-id="${escapeHtml(ref.assetId)}" title="${escapeHtml(asset?.name || ref.title)}">
            <img src="${escapeHtml(ref.url)}" alt="${escapeHtml(asset?.name || ref.title)}" loading="lazy" onerror="this.closest('.asset-thumb')?.classList.add('image-missing'); this.remove();" />
            <span>${escapeHtml(asset?.name || ref.title)}</span>
            ${cacheId ? `<button type="button" class="reference-remove" data-action="remove-reference-asset-image" data-cache-id="${escapeHtml(cacheId)}" data-id="${escapeHtml(ref.assetId)}" data-url="${escapeHtml(ref.url)}" title="删除这张参考图">×</button>` : ""}
          </article>
        `;
        }).join("")}
        ${pastedImages.map((image, index) => `
          <article class="asset-thumb reference-thumb" title="${escapeHtml(image.title)}">
            <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.title)}" loading="lazy" onerror="this.closest('.asset-thumb')?.classList.add('image-missing'); this.remove();" />
            <span>${escapeHtml(image.title || `贴图 ${index + 1}`)}</span>
            ${cacheId ? `<button type="button" class="reference-remove" data-action="remove-reference-image" data-cache-id="${escapeHtml(cacheId)}" data-url="${escapeHtml(image.url)}" title="删除参考图">×</button>` : ""}
          </article>
        `).join("")}
        <button type="button" class="asset-thumb add" data-action="open-asset-picker" data-cache-id="${escapeHtml(cacheId)}" title="选择资产">+</button>
      </div>
    </section>
  `;
}

function renderEditorLayerPanel(draft, cacheId) {
  const activeId = draft.activeLayerId || "";
  return `
    <section class="editor-layer-panel">
      <header>
        <strong>图层</strong>
        <span>${draft.layers.length ? `${draft.layers.length} 层` : "贴图会放入当前选区"}</span>
      </header>
      <div class="editor-layer-actions">
        <button type="button" data-action="editor-upload-layer" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl ? "" : "disabled"}>添加贴图</button>
        <button type="button" data-action="editor-fit-layer-selection" data-cache-id="${escapeHtml(cacheId)}" ${activeId ? "" : "disabled"}>贴到选区</button>
      </div>
      <div class="editor-layer-list">
        ${draft.layers.map((layer, index) => `
          <article class="editor-layer-item ${activeId === layer.id ? "active" : ""}" data-action="editor-select-layer" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}">
            <img src="${escapeHtml(layer.url)}" alt="${escapeHtml(layer.title)}" />
            <div>
              <strong>${escapeHtml(layer.title)}</strong>
              <label>透明度<input type="range" min="0.05" max="1" step="0.05" value="${escapeHtml(layer.opacity)}" data-action="editor-layer-opacity" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}" /></label>
            </div>
            <footer>
              <button type="button" data-action="editor-toggle-layer" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}">${layer.visible ? "显" : "隐"}</button>
              <button type="button" data-action="editor-layer-up" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}" ${index === draft.layers.length - 1 ? "disabled" : ""}>上</button>
              <button type="button" data-action="editor-layer-down" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}" ${index === 0 ? "disabled" : ""}>下</button>
              <button type="button" data-action="editor-remove-layer" data-cache-id="${escapeHtml(cacheId)}" data-layer-id="${escapeHtml(layer.id)}">删</button>
            </footer>
          </article>
        `).join("") || `<div class="editor-layer-empty">先拖入、粘贴或上传贴图</div>`}
      </div>
    </section>
  `;
}

function renderImageEditorBody(project, assetsWithImages, cacheId, fallbackWindowId = "") {
  const draft = getImageEditorDraft(cacheId, fallbackWindowId);
  const rows = draft.gridRows || 2;
  const cols = draft.gridCols || 2;
  const sourceAssets = assetsWithImages.filter((asset) => assetEpisodeImage(asset));
  return `
    <section class="image-editor-panel" data-editor-cache="${escapeHtml(cacheId)}">
      <div class="image-editor-sidebar">
        <div class="editor-source-card">
          <div>
            <strong>${draft.sourceTitle ? escapeHtml(draft.sourceTitle) : "未载入图片"}</strong>
            <span>${draft.sourceUrl ? "编辑源已就绪" : "上传、选择资产或拖入图片"}</span>
          </div>
          <div class="editor-button-row compact">
            <button type="button" data-action="editor-upload-source" data-cache-id="${escapeHtml(cacheId)}">上传</button>
            <button type="button" data-action="editor-upload-layer" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl ? "" : "disabled"}>贴图</button>
            <button type="button" data-action="open-asset-picker">资产</button>
            <button type="button" data-action="editor-use-selected-source" data-cache-id="${escapeHtml(cacheId)}" ${sourceAssets.length ? "" : "disabled"}>用已选</button>
            <button type="button" data-action="editor-reset" data-cache-id="${escapeHtml(cacheId)}">重置</button>
          </div>
        </div>
        <div class="editor-mode-grid">
          ${[
            ["select", "选区"],
            ["crop", "裁切"],
            ["grid", "宫格"],
            ["brush", "标记"],
            ["box", "框选"]
          ].map(([mode, label]) => `<button type="button" class="${draft.mode === mode ? "active" : ""}" data-action="editor-mode" data-cache-id="${escapeHtml(cacheId)}" data-mode="${mode}">${label}</button>`).join("")}
        </div>
        <div class="editor-control-grid">
          <label>行<select data-action="editor-grid-rows" data-cache-id="${escapeHtml(cacheId)}">${[1, 2, 3, 4].map((value) => `<option value="${value}" ${rows === value ? "selected" : ""}>${value}</option>`).join("")}</select></label>
          <label>列<select data-action="editor-grid-cols" data-cache-id="${escapeHtml(cacheId)}">${[1, 2, 3, 4].map((value) => `<option value="${value}" ${cols === value ? "selected" : ""}>${value}</option>`).join("")}</select></label>
          <label>颜色<input type="color" data-action="editor-brush-color" data-cache-id="${escapeHtml(cacheId)}" value="${escapeHtml(draft.brushColor)}" /></label>
          <label>笔粗<input type="range" min="2" max="28" data-action="editor-brush-size" data-cache-id="${escapeHtml(cacheId)}" value="${escapeHtml(draft.brushSize)}" /></label>
        </div>
        <div class="editor-button-row wrap">
          <button type="button" class="${draft.filters.invert ? "active" : ""}" data-action="editor-toggle-filter" data-filter="invert" data-cache-id="${escapeHtml(cacheId)}">反转</button>
          <button type="button" class="${draft.filters.grayscale ? "active" : ""}" data-action="editor-toggle-filter" data-filter="grayscale" data-cache-id="${escapeHtml(cacheId)}">去色</button>
          <button type="button" data-action="editor-selection-to-crop" data-cache-id="${escapeHtml(cacheId)}">选区设裁切</button>
          <button type="button" data-action="editor-select-all-cells" data-cache-id="${escapeHtml(cacheId)}">全选宫格</button>
          <button type="button" data-action="editor-clear-cells" data-cache-id="${escapeHtml(cacheId)}">清选择</button>
          <button type="button" data-action="editor-clear-annotations" data-cache-id="${escapeHtml(cacheId)}">清标记</button>
        </div>
        <div class="editor-button-row wrap">
          <button type="button" class="primary-mini" data-action="editor-extract-crop" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl ? "" : "disabled"}>输出裁切</button>
          <button type="button" class="primary-mini" data-action="editor-extract-selection" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl ? "" : "disabled"}>输出选区</button>
          <button type="button" class="primary-mini" data-action="editor-extract-grid" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl && draft.selectedCells.length ? "" : "disabled"}>输出宫格 ${draft.selectedCells.length || ""}</button>
        </div>
        ${renderEditorLayerPanel(draft, cacheId)}
        <div class="editor-source-strip">
          ${sourceAssets.slice(0, 8).map((asset) => {
            const image = assetEpisodeImage(asset);
            return `
            <button type="button" data-action="editor-use-source" data-cache-id="${escapeHtml(cacheId)}" data-url="${escapeHtml(image.url)}" data-title="${escapeHtml(asset.name)}">
              <img src="${escapeHtml(image.url)}" alt="${escapeHtml(asset.name)}" />
              <span>${escapeHtml(asset.name)}</span>
            </button>
          `;
          }).join("") || `<span>可先在资产选择器里选择图片</span>`}
        </div>
        <p class="editor-footnote">宫格支持 2-16 格；在宫格模式点击单元格可多选。</p>
      </div>
      <div class="image-editor-workbench">
        <div class="image-editor-stage ${draft.sourceUrl ? "" : "empty"}">
          ${draft.sourceUrl ? `
            <canvas class="image-editor-canvas" data-editor-cache="${escapeHtml(cacheId)}" tabindex="0" aria-label="图片编辑画布"></canvas>
          ` : `
            <button type="button" class="editor-empty" data-action="editor-upload-source" data-cache-id="${escapeHtml(cacheId)}">
              <strong>载入图片</strong>
              <span>上传、选择资产，或从暂存面板拖入图片</span>
            </button>
          `}
        </div>
        ${renderEditorOutputTray(draft, cacheId)}
      </div>
    </section>
  `;
}

function renderEditorOutputTray(draft, cacheId) {
  const outputs = draft.outputs || [];
  return `
    <div class="editor-output-tray">
      <header>
        <strong>输出</strong>
        <span>${outputs.length ? `${outputs.length} 张，可拖拽、再编辑、入库` : "提取后会暂存在这里"}</span>
      </header>
      <div class="editor-output-list">
        ${outputs.map((item) => `
          <article class="editor-output-card" draggable="true" data-editor-output-drag="${escapeHtml(cacheId)}:${escapeHtml(item.id)}">
            <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" />
            <div>
              <strong>${escapeHtml(item.title)}</strong>
              <span>${escapeHtml(formatTime(item.createdAt))}</span>
            </div>
            <footer>
              <button type="button" data-action="editor-output-edit" data-cache-id="${escapeHtml(cacheId)}" data-output-id="${escapeHtml(item.id)}">再编辑</button>
              <button type="button" data-action="editor-output-stash" data-cache-id="${escapeHtml(cacheId)}" data-output-id="${escapeHtml(item.id)}">暂存</button>
              <button type="button" data-action="editor-output-asset" data-cache-id="${escapeHtml(cacheId)}" data-output-id="${escapeHtml(item.id)}">入库</button>
              <button type="button" data-action="editor-output-remove" data-cache-id="${escapeHtml(cacheId)}" data-output-id="${escapeHtml(item.id)}">删除</button>
            </footer>
          </article>
        `).join("") || `<button type="button" class="editor-output-empty" data-action="editor-extract-crop" data-cache-id="${escapeHtml(cacheId)}" ${draft.sourceUrl ? "" : "disabled"}>输出裁切后可在这里拖拽使用</button>`}
      </div>
    </div>
  `;
}

function renderImageGenerationBody(project, assetsWithImages, cacheId, fallbackWindowId = "") {
  const draft = getWindowDraft(cacheId, fallbackWindowId);
  const apiReady = Boolean(state.settings.apiKey);
  const pending = generationStatusForWindow(cacheId) === "pending";
  const referenceCount = windowReferenceAssetImageRefs(project, draft).length + normalizeWindowReferenceImages(draft.referenceImages).length;
  return `
    <form class="window-form generation-workbench type-image" data-action="image-generate" data-window-id="${cacheId}">
      <div class="generation-compose">
        <div class="generation-prompt-panel generation-composer-card">
          <div class="generation-composer-head">
            <span>描述画面</span>
            ${renderPresetBar("image")}
          </div>
          <textarea class="generation-prompt-input" name="prompt" placeholder="输入描述（Enter 发送，Shift+Enter 换行，/ 引用提示词，@ 引用节点）">${escapeHtml(draft.prompt || "")}</textarea>
          <div class="generation-composer-foot">
            <div class="generation-param-strip">
              ${renderImageParams(project, draft)}
            </div>
            <button class="generation-action-chip" ${pending ? "disabled" : ""}>${pending ? "生成中" : "生成图片"}</button>
          </div>
          <div class="generation-hint ${apiReady ? "ready" : "warning"}">
            <span></span>${apiReady ? `API 已配置 · ${referenceCount} 张参考图会随请求发送` : "请先在设置中保存 API Key"}
          </div>
        </div>
      </div>
	      ${renderAssetReference(project, assetsWithImages, cacheId, draft)}
	      ${renderGenerationLiveResult("image", cacheId, project)}
	      ${renderGenerationHistory("image", cacheId, project)}
	    </form>
	  `;
}

function renderTextGenerationBody(cacheId, fallbackWindowId = "") {
  const draft = getWindowDraft(cacheId, fallbackWindowId);
  const taskType = draft.taskType || "提示词润色";
  const model = draft.model || state.settings.languageModel || "gemini-3.1-pro";
  const pending = generationStatusForWindow(cacheId) === "pending";
  return `
    <form class="window-form compact generation-workbench type-text" data-action="text-generate" data-window-id="${cacheId}">
      <div class="generation-compose">
        <div class="generation-prompt-panel">
          <div class="block-title"><strong>文本任务</strong><span>${escapeHtml(taskType)}</span></div>
          <textarea name="prompt" placeholder="输入要处理的文本或生成要求">${escapeHtml(draft.prompt || "")}</textarea>
          <div class="generation-hint ${state.settings.apiKey ? "ready" : "warning"}">${state.settings.apiKey ? "OpenAI 兼容 Chat API 已配置" : "请先在设置中保存 API Key"}</div>
        </div>
        <div class="generation-param-panel">
          <label>任务类型<select name="taskType">${["提示词润色", "分镜描述", "角色设定", "场景设定"].map((option) => `<option ${taskType === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>
          <label>模型<select name="model">${languageModelOptions.map((option) => `<option ${model === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>
          <div class="generation-submit-row"><span>输出：文本记录</span><button class="generate-button" ${pending ? "disabled" : ""}>${pending ? "生成中" : "生成文本"}</button></div>
        </div>
      </div>
      ${renderAssetReference(getProject(), getSelectedAssets(getProject()).slice(0, 6), cacheId, draft)}
      ${renderGenerationLiveResult("text", cacheId, getProject())}
    </form>
  `;
}

function renderRoleGeneratorBody(project, assetsWithImages, cacheId, fallbackWindowId = "") {
  const draft = getWindowDraft(cacheId, fallbackWindowId);
  const model = draft.model || state.settings.languageModel || "gemini-3.1-pro";
  return `
    <form class="window-form compact" data-action="text-generate" data-window-id="${cacheId}">
      <input type="hidden" name="taskType" value="角色设定" />
      <div class="block-title"><strong>角色设定</strong><span>${escapeHtml(project.style || state.settings.defaultStyle || "默认风格")}</span></div>
      <label>角色名<input name="roleName" placeholder="输入角色名" value="${escapeHtml(draft.roleName || "")}" /></label>
      <textarea name="prompt" placeholder="输入角色身份、性格、年龄、服装、表情、动作和一致性要求">${escapeHtml(draft.prompt || "")}</textarea>
      ${renderAssetReference(project, assetsWithImages, cacheId, draft)}
      <label>模型<select name="model">${languageModelOptions.map((option) => `<option ${model === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>
      <div class="generation-submit-row"><span>输出：角色设定文本</span><button class="generate-button">生成角色</button></div>
    </form>
  `;
}

function renderOutputBody(project) {
  const failedCount = project.generationRecords.filter((record) => String(record.status || record.providerStatus || "").includes("失败") || record.providerStatus === "failed").length;
  const runningCount = project.generationRecords.filter((record) => String(record.status || record.providerStatus || "").includes("生成中") || record.providerStatus === "running").length;
  return `
    <div class="results-count">${project.generationRecords.length}</div>
    <div class="result-summary">
      <span>总数 ${project.generationRecords.length}</span>
      <span>生成中 ${runningCount}</span>
      <span>失败 ${failedCount}</span>
    </div>
    <nav class="result-filter">
      ${[
        ["all", "全部"],
        ["image", "图片"],
        ["video", "视频"],
        ["text", "文本"]
      ].map(([type, label]) => `<button class="${outputResultFilter === type ? "active" : ""}" data-action="result-filter" data-type="${type}">${label}</button>`).join("")}
    </nav>
    ${renderGenerationResults(project)}
  `;
}

function resultStatusClass(record) {
  const status = String(record.status || record.providerStatus || "");
  if (status.includes("失败") || status.includes("failed")) return "failed";
  if (status.includes("违规") || status.includes("violation")) return "failed";
  if (status.includes("生成中") || status.includes("running")) return "running";
  return "succeeded";
}

function generationRecordType(record) {
  const type = String(record?.type || "");
  if (type.includes("video")) return "video";
  if (type.includes("text")) return "text";
  return "image";
}

function isVisualGenerationType(type) {
  return type === "image" || type === "video";
}

function isRunningGenerationRecord(record) {
  return resultStatusClass(record) === "running";
}

function generationRecordTargetsAsset(record, assetId) {
  if (!record || !assetId) return false;
  if (record.targetAssetId === assetId) return true;
  const ids = Array.isArray(record.assetIds) ? record.assetIds.map(String) : stringList(record.assetIds);
  return ids.includes(assetId);
}

function runningVisualGenerationRecords(project, typeFilter = "all") {
  return (project?.generationRecords || [])
    .filter((record) => isRunningGenerationRecord(record))
    .filter((record) => isVisualGenerationType(generationRecordType(record)))
    .filter((record) => typeFilter === "all" || generationRecordType(record) === typeFilter);
}

function failedVisualGenerationRecords(project, typeFilter = "all") {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return (project?.generationRecords || [])
    .filter((record) => resultStatusClass(record) === "failed")
    .filter((record) => isVisualGenerationType(generationRecordType(record)))
    .filter((record) => typeFilter === "all" || generationRecordType(record) === typeFilter)
    .filter((record) => !resultUrls(record).length && Date.parse(record.failedAt || record.updatedAt || record.createdAt || "") >= cutoff);
}

function hasRunningVisualGenerations() {
  return Boolean(state?.projects?.some((project) => runningVisualGenerationRecords(project).length));
}

function hasPendingVisualGenerationPreviews() {
  return Object.values(generationPreviewByWindow)
    .some((live) => live?.status === "pending" && isVisualGenerationType(live.type));
}

function expireStaleGenerationPreviews() {
  const cutoff = Date.now() - generationPreviewTimeoutMs;
  let changed = false;
  Object.values(generationPreviewByWindow).forEach((live) => {
    const startedAt = Date.parse(live?.startedAt || "");
    if (live?.status !== "pending" || !Number.isFinite(startedAt) || startedAt >= cutoff) return;
    live.status = "failed";
    live.error = live.error || "图片生成等待超过 15 分钟，已自动标记为失败。";
    changed = true;
  });
  return changed;
}

function generationPreviewTargetsAsset(live, projectId, assetId) {
  if (!live || !assetId || live.status !== "pending" || !isVisualGenerationType(live.type)) return false;
  return live.targetAssetId === assetId && (!live.projectId || live.projectId === projectId);
}

function generationPreviewClientId(item) {
  return String(item?.clientPreviewId || item?.cacheId || item?.id || "");
}

function pendingAssetGenerations(projectId, project, asset) {
  const liveItems = Object.entries(generationPreviewByWindow)
    .filter(([, item]) => generationPreviewTargetsAsset(item, projectId, asset?.id))
    .map(([cacheId, live]) => ({
      type: live.type,
      title: live.title || live.prompt || "资产生成",
      prompt: live.prompt || "",
      startedAt: live.startedAt,
      cacheId,
      clientPreviewId: generationPreviewClientId({ ...live, cacheId }),
      source: "live"
    }));
  const livePreviewIds = new Set(liveItems.map((item) => item.clientPreviewId).filter(Boolean));
  const recordItems = runningVisualGenerationRecords(project)
    .filter((item) => generationRecordTargetsAsset(item, asset?.id))
    .map((record) => ({
      type: generationRecordType(record),
      title: record.title || "资产生成",
      prompt: record.prompt || "",
      startedAt: record.createdAt,
      recordId: record.id,
      clientPreviewId: generationPreviewClientId(record),
      source: "record",
      status: "pending"
    }))
    .filter((record) => !record.clientPreviewId || !livePreviewIds.has(record.clientPreviewId));
  const failedItems = failedVisualGenerationRecords(project)
    .filter((item) => generationRecordTargetsAsset(item, asset?.id))
    .map((record) => ({
      type: generationRecordType(record),
      title: record.title || "资产生成",
      prompt: record.error || record.prompt || "生成失败",
      startedAt: record.failedAt || record.updatedAt || record.createdAt,
      recordId: record.id,
      clientPreviewId: generationPreviewClientId(record),
      source: "record",
      status: "failed"
    }));
  return [...liveItems.map((item) => ({ ...item, status: "pending" })), ...recordItems, ...failedItems]
    .sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0));
}

function syncGenerationStatePolling() {
  expireStaleGenerationPreviews();
  const shouldPoll = Boolean(state && (hasRunningVisualGenerations() || hasPendingVisualGenerationPreviews()));
  if (!shouldPoll) {
    if (generationStatePollTimer) clearInterval(generationStatePollTimer);
    generationStatePollTimer = null;
    return;
  }
  if (generationStatePollTimer) return;
  generationStatePollTimer = setInterval(async () => {
    if (generationStatePollInFlight || !state) return;
    generationStatePollInFlight = true;
    try {
      expireStaleGenerationPreviews();
      state = await api("/api/state");
      normalizeSelection();
      render();
    } catch {
      // Keep the visible waiting preview; the next tick can recover.
    } finally {
      generationStatePollInFlight = false;
      if (!hasRunningVisualGenerations() && !hasPendingVisualGenerationPreviews()) {
        clearInterval(generationStatePollTimer);
        generationStatePollTimer = null;
      }
    }
  }, 2500);
}

function latestGenerationRecord(project, type) {
  return (project?.generationRecords || []).find((record) => generationRecordType(record) === type) || null;
}

function generationHistoryRecords(project, type) {
  return (project?.generationRecords || [])
    .filter((record) => generationRecordType(record) === type);
}

function generationStatusForWindow(cacheId) {
  return generationPreviewByWindow[cacheId]?.status || "";
}

function renderDreamLoader() {
  return `
    <div class="dream-loader" aria-hidden="true">
      <span></span>
      <i></i>
    </div>
  `;
}

function renderPendingGenerationVisual(type) {
  return `
    <div class="generation-pending-visual type-${escapeHtml(type)}">
      ${renderDreamLoader()}
      <span class="sr-only">等待生成结果</span>
    </div>
  `;
}

function renderFailedGenerationVisual(type) {
  return `
    <div class="generation-pending-visual failed type-${escapeHtml(type)}">
      <strong>!</strong>
      <span class="sr-only">生成失败</span>
    </div>
  `;
}

function renderGenerationMediaPreview(type, url, title, options = {}) {
  if (!url) return "";
  if (type === "video") {
    const controls = options.controls ? " controls" : "";
    const autoplay = options.autoplay ? " autoplay" : "";
    return `<video src="${escapeHtml(url)}" title="${escapeHtml(title)}"${controls}${autoplay} muted playsinline preload="metadata"></video>`;
  }
  return `<img src="${escapeHtml(url)}" alt="${escapeHtml(title)}" loading="${options.eager ? "eager" : "lazy"}" onerror="this.closest('.result-thumb-card')?.classList.add('image-missing'); this.remove();" />`;
}

function renderGenerationLiveVisual(type, record) {
  const previewUrl = record?.imageUrl || record?.resultUrls?.[0] || "";
  if (previewUrl) {
    return renderGenerationMediaPreview(type, previewUrl, record.title || "生成结果", { controls: type === "video", eager: true });
  }
  if (type === "text") {
    const content = String(record?.content || record?.error || record?.prompt || "文本结果");
    return `<div class="generation-text-preview">${escapeHtml(content)}</div>`;
  }
  if (resultStatusClass(record) === "running") return renderPendingGenerationVisual(type);
  return `<span>${type === "video" ? "视频" : "图片"}</span>`;
}

function resultUrls(record) {
  const urls = Array.isArray(record?.resultUrls) ? record.resultUrls.filter(Boolean) : [];
  if (record?.imageUrl && !urls.includes(record.imageUrl)) urls.unshift(record.imageUrl);
  return urls;
}

function resultDragPayload(record, index = 0) {
  return `${record.id}:${index}`;
}

function resultFromDragPayload(payload) {
  const match = String(payload || "").match(/^result:([^:]+):(-?\d+)$/);
  if (!match) return null;
  const [, recordId, rawIndex] = match;
  const record = getProject()?.generationRecords?.find((item) => item.id === recordId);
  if (!record) return null;
  const index = Number(rawIndex || 0);
  const urls = resultUrls(record);
  const url = urls[index] || urls[0] || "";
  const type = generationRecordType(record);
  const title = record.title || (type === "text" ? "文本结果" : type === "video" ? "视频结果" : "生成图片");
  if (url) return { type: "image", src: url, title, record };
  if (record.content || record.prompt || title) return { type: "text", text: record.content || record.prompt || title, title, record };
  return null;
}

function assetFromDragPayload(payload) {
  const match = String(payload || "").match(/^asset:([^:]+):([^:]+)(?::(.+))?$/);
  if (!match) return null;
  const [, projectId, assetId, encodedUrl] = match;
  const project = state?.projects?.find((item) => item.id === projectId) || getProject();
  const asset = project?.assets?.find((item) => item.id === assetId);
  const url = encodedUrl ? decodeURIComponent(encodedUrl) : "";
  const image = assetImages(asset).find((item) => item.url === url) || assetEpisodeImage(asset);
  return asset ? { project, asset, image } : null;
}

function stashItemFromAsset(asset, image = assetEpisodeImage(asset)) {
  if (!asset?.id || !image?.url) return null;
  return {
    id: asset.id,
    type: "image",
    assetId: asset.id,
    src: image.url,
    title: asset.name || image.title || "资产图片"
  };
}

function renderResultThumb(record, index = 0, options = {}) {
  const type = generationRecordType(record);
  const urls = resultUrls(record);
  const url = urls[index] || "";
  const statusClass = resultStatusClass(record);
  const title = record.title || (type === "text" ? "文本结果" : type === "video" ? "视频结果" : "生成图片");
  const label = urls.length > 1 ? `${index + 1}/${urls.length}` : (record.status || record.providerStatus || title);
  const content = record.content || record.error || record.prompt || title;
  const draggable = url || content;
  const actionAttr = `data-action="open-result-detail" data-record-id="${escapeHtml(record.id)}" data-result-index="${index}"`;
  const waitingVisual = isVisualGenerationType(type) && statusClass === "running" && !url;
  return `
    <article class="result-thumb-card ${statusClass} type-${type} ${waitingVisual ? "pending-preview" : ""} ${options.compact ? "compact" : ""}"
      ${draggable ? `draggable="true" data-result-drag="${escapeHtml(resultDragPayload(record, index))}"` : ""}
      ${actionAttr}
      title="${escapeHtml(title)}">
      ${url ? renderGenerationMediaPreview(type, url, title) : waitingVisual ? renderPendingGenerationVisual(type) : `<div class="result-thumb-text">${escapeHtml(content)}</div>`}
      <span>${escapeHtml(label)}</span>
    </article>
  `;
}

function renderResultThumbItems(records, options = {}) {
  const thumbs = [];
  (records || []).forEach((record) => {
    const urls = resultUrls(record);
    if (urls.length) urls.forEach((_, index) => thumbs.push(renderResultThumb(record, index, options)));
    else thumbs.push(renderResultThumb(record, 0, options));
  });
  return thumbs.join("");
}

function renderPendingResultThumb(type, live = {}) {
  const title = live.prompt || (type === "video" ? "视频生成" : "图片生成");
  return `
    <article class="result-thumb-card running type-${escapeHtml(type)} pending-preview" title="${escapeHtml(title)}">
      ${renderPendingGenerationVisual(type)}
      <span>生成中</span>
    </article>
  `;
}

function renderResultThumbGrid(records, options = {}) {
  return `<div class="result-thumb-grid ${options.compact ? "compact" : ""}">${renderResultThumbItems(records, options)}</div>`;
}

function pendingVisualGenerations(typeFilter = "all") {
  return Object.values(generationPreviewByWindow)
    .filter((live) => live?.status === "pending" && isVisualGenerationType(live.type))
    .filter((live) => typeFilter === "all" || live.type === typeFilter);
}

function renderGenerationHistory(type, cacheId, project) {
  const live = generationPreviewByWindow[cacheId];
  const records = generationHistoryRecords(project, type);
  const pending = live?.status === "pending";
  const failed = live?.status === "failed" && live.error;
  const statusText = pending
    ? "生成中"
    : failed
      ? "上次请求失败"
      : records.length
        ? `共 ${records.length} 条`
	        : "暂无记录";
  const pendingThumb = pending && isVisualGenerationType(type) ? renderPendingResultThumb(type, live) : "";
  const resultThumbs = renderResultThumbItems(records);
  return `
    <section class="generation-history-panel type-${type}" aria-live="polite">
      <header class="generation-live-head">
        <strong>历史生成记录</strong>
        <span>${escapeHtml(statusText)}</span>
      </header>
      ${pending ? `<div class="generation-history-status pending">${renderDreamLoader()}<span>${escapeHtml(live.prompt || "正在向模型提交任务，请稍候。")}</span></div>` : ""}
      ${failed ? `<div class="generation-history-status failed"><span>${escapeHtml(live.error)}</span></div>` : ""}
      ${pendingThumb || resultThumbs ? `<div class="result-thumb-grid">${pendingThumb}${resultThumbs}</div>` : `<div class="generation-history-empty">生成后会在这里显示全部历史记录</div>`}
    </section>
  `;
}

function renderGenerationLiveResult(type, cacheId, project) {
  const live = generationPreviewByWindow[cacheId];
  const record = live?.recordId
    ? (project?.generationRecords || []).find((item) => item.id === live.recordId)
    : null;
  const fallbackRecord = !live ? latestGenerationRecord(project, type) : null;
  const currentRecord = record || fallbackRecord;

  if (live?.status === "pending") {
    return `
      <section class="generation-live-result pending type-${type}" aria-live="polite">
        <div class="generation-live-visual">${renderDreamLoader()}</div>
        <div class="generation-live-copy">
          <span>最近一次生成</span>
          <strong>绘梦中···</strong>
          <p>${escapeHtml(live.prompt || "正在向模型提交任务，请稍候。")}</p>
          <div class="generation-live-meta">
            ${live.model ? `<em>${escapeHtml(live.model)}</em>` : ""}
            <em>${escapeHtml(formatTime(live.startedAt))}</em>
          </div>
        </div>
      </section>
    `;
  }

  if (live?.status === "failed" && !currentRecord) {
    return `
      <section class="generation-live-result failed type-${type}" aria-live="polite">
        <div class="generation-live-visual"><span>失败</span></div>
        <div class="generation-live-copy">
          <span>最近一次生成</span>
          <strong>生成失败</strong>
          <p>${escapeHtml(live.error || "请求失败，请检查参数或 API Key。")}</p>
          <div class="generation-live-meta">
            ${live.model ? `<em>${escapeHtml(live.model)}</em>` : ""}
            <em>${escapeHtml(formatTime(live.startedAt))}</em>
          </div>
        </div>
      </section>
    `;
  }

  if (!currentRecord) return "";

  const statusClass = resultStatusClass(currentRecord);
  return `
    <section class="generation-live-result thumbnails ${statusClass} type-${type}" aria-live="polite">
      <header class="generation-live-head">
        <strong>最近一次生成</strong>
        <span>${escapeHtml(currentRecord.status || currentRecord.providerStatus || "已记录")} · ${escapeHtml(formatTime(currentRecord.createdAt))}</span>
      </header>
      ${renderResultThumbGrid([currentRecord], { compact: true })}
    </section>
  `;
}

function renderStashBody(project, cacheId = defaultStashCacheId(), options = {}) {
  const items = getStashItems(cacheId);
  const panelClass = ["stash-panel", options.className || ""].filter(Boolean).join(" ");
  const emptyHtml = options.emptyHtml ?? renderStashEmpty();
  const minimapVisible = options.minimapVisible ?? stashMinimapVisible;
  const zoomVisible = options.zoomVisible ?? stashZoomVisible;
  const backgroundMode = canvasBackgroundModes.includes(options.backgroundMode) ? options.backgroundMode : "lines";
  return `
    <div class="${panelClass}" data-stash-cache="${escapeHtml(cacheId)}" ${options.infinite ? `data-infinite-canvas="true"` : ""}>
      <div class="stash-canvas-wrap ${minimapVisible ? "stash-minimap-visible" : ""} ${zoomVisible ? "stash-zoom-visible" : ""}" data-canvas-background="${escapeHtml(backgroundMode)}">
        <input class="stash-file-input" type="file" accept="image/*" multiple />
        ${options.infinite ? `<div class="canvas-grid-layer" aria-hidden="true"></div>` : ""}
        <div class="stash-canvas" tabindex="0" data-action="focus-stash" style="transform:translate(${stashView.x}px, ${stashView.y}px) scale(${stashScale});">
          ${items.length ? items.map((item) => renderStashItem(item, cacheId)).join("") : emptyHtml}
        </div>
        <div class="stash-zoom-hotspot" aria-hidden="true"></div>
        <div class="stash-zoom-controls">
          ${stashZoomLevels.map((level) => `
            <button class="stash-zoom-btn ${stashScale === level.value ? "active" : ""}" data-action="stash-zoom-level" data-scale="${level.value}" title="${level.title}">
              ${level.label}
            </button>
          `).join("")}
        </div>
        <div class="stash-minimap ${options.infinite ? "canvas-mini-map" : ""}" data-action="stash-minimap" title="点击移动画布视野">
          ${options.infinite ? items.map((item) => `<i class="stash-minimap-node type-${escapeHtml(item.type || "text")}" data-minimap-stash-id="${escapeHtml(item.id)}"></i>`).join("") : ""}
          <span></span>
        </div>
      </div>
      ${stashContextMenu?.cacheId === cacheId ? renderStashMenu() : ""}
    </div>
  `;
}

function renderStashEmpty() {
  return `
    <div class="stash-empty">
      <strong>暂存面板</strong>
      <span>暂无暂存素材</span>
    </div>
  `;
}

function renderStashItem(item, cacheId = defaultStashCacheId()) {
  const style = `left:${item.x}px;top:${item.y}px;width:${item.w}px;height:${item.h}px;`;
  const selected = getStashSelection(cacheId).includes(item.id) ? " selected" : "";
  const handle = `<button class="stash-move-handle" type="button" title="在画布内移动" data-stash-move="${item.id}">↕</button>`;
  if (item.type === "image") {
    return `
      <div class="stash-item image${selected}" data-stash-id="${item.id}" style="${style}" title="${escapeHtml(item.title || "暂存图片")}">
        ${handle}
        <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title || "暂存图片")}" />
      </div>
    `;
  }
  if (item.type === "stack") {
    return `
      <div class="stash-item stack${selected}" data-stash-id="${item.id}" style="${style}" title="${escapeHtml(item.title || "叠放素材")}">
        ${handle}
        <div class="stack-preview">
          ${(item.items || []).slice(0, 5).map((child, index) => renderStackChild(child, index)).join("")}
          <span>${item.items?.length || 0}</span>
        </div>
      </div>
    `;
  }
  return `
    <div class="stash-item text${selected}" data-stash-id="${item.id}" style="${style}">
      ${handle}
      <div class="stash-text" contenteditable="false">${escapeHtml(item.text || "")}</div>
    </div>
  `;
}

function renderStackChild(child, index) {
  const style = `--stack-index:${index};`;
  if (child.type === "image" && child.src) {
    return `<div class="stack-child image" style="${style}"><img src="${escapeHtml(child.src)}" alt="${escapeHtml(child.title || "素材")}" /></div>`;
  }
  return `<div class="stack-child text" style="${style}">${escapeHtml(child.text || child.title || "文字")}</div>`;
}

function renderStashMenu() {
  const cacheId = stashContextMenu.cacheId || defaultStashCacheId();
  const item = stashContextMenu.itemId ? findStashItem(stashContextMenu.itemId, cacheId) : null;
  const selectedCount = selectedStashItems(cacheId).length;
  return `
    <div class="stash-menu" style="left:${Math.max(8, stashContextMenu.menuX ?? 8)}px;top:${Math.max(8, stashContextMenu.menuY ?? 8)}px;">
      ${item ? `
        ${item.type === "text" ? `<button data-action="stash-edit-current" data-id="${item.id}">编辑文字</button>` : ""}
        ${item.type === "image" ? `<button data-action="stash-preview-current" data-id="${item.id}">预览图片</button>` : ""}
        <button data-action="stash-remove" data-id="${item.id}">删除素材</button>
        <hr />
      ` : ""}
      <button data-action="stash-add-text">添加文字框</button>
      <button data-action="stash-upload-local">本地上传图片</button>
      <button data-action="stash-open-assets">从资产库导入</button>
      <button data-action="stash-auto-arrange">自动整理</button>
      <button data-action="stash-stack">${selectedCount > 1 ? `叠放已选 ${selectedCount} 个` : "归类叠放"}</button>
      ${getStashItems(cacheId).length ? `<button data-action="stash-clear">清空画布</button>` : ""}
    </div>
  `;
}

function renderPresetBar(type) {
  const presets = state.promptPresets.filter((preset) => preset.type === type).slice(0, 4);
  if (!presets.length) return "";
  return `<div class="preset-bar">${presets.map((preset) => `<button type="button" data-action="use-preset" data-text="${escapeHtml(preset.text)}">${escapeHtml(preset.name)}</button>`).join("")}</div>`;
}

function renderParamIcon(type) {
  return `<span class="generation-param-icon icon-${type}" aria-hidden="true"></span>`;
}

function renderParamChip(type, title, control) {
  return `<label class="generation-param-chip" title="${escapeHtml(title)}">${renderParamIcon(type)}${control}</label>`;
}

function tagText(value) {
  return Array.isArray(value) ? value.join("、") : String(value || "");
}

function splitAssetText(value) {
  return [...new Set(String(value || "").split(/[,，、\n]/).map((item) => item.trim()).filter(Boolean))];
}

function stringList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item || "").trim()).filter(Boolean);
  return splitAssetText(value);
}

function assetImages(asset = {}) {
  const images = [];
  const seen = new Set();
  const push = (item) => {
    const url = String(item?.url || item?.src || item?.imageUrl || "").trim();
    if (!url || seen.has(url)) return;
    seen.add(url);
    images.push({
      id: item?.id || `img_${images.length}`,
      url,
      title: item?.title || item?.name || item?.fileName || asset.name || "资产图",
      suffix: item?.suffix || "",
      note: item?.note || "",
      fileId: item?.fileId || "",
      fileName: item?.fileName || "",
      mimeType: item?.mimeType || "",
      fileSize: item?.fileSize || 0
    });
  };
  const list = Array.isArray(asset.images) ? asset.images : [];
  list.forEach(push);
  if (asset.imageUrl) push(list.find((item) => String(item?.url || item?.src || item?.imageUrl || "").trim() === asset.imageUrl) || { url: asset.imageUrl, title: asset.name || "主图" });
  return images;
}

function roleStylePreset(value) {
  const raw = String(value || "").trim();
  if (["真人写实", "3DCG", "二维动画", "自定义"].includes(raw)) return raw;
  if (raw === "写实真人") return "真人写实";
  if (raw === "二维动漫") return "二维动画";
  return raw ? "自定义" : "真人写实";
}

function projectRoleStylePreset(project = {}) {
  return roleStylePreset(project.style || state?.settings?.defaultStyle || "写实真人");
}

function roleProfile(asset = {}, project = {}) {
  const auto = asset.autoAsset && typeof asset.autoAsset === "object" ? asset.autoAsset : {};
  const profile = asset.roleProfile && typeof asset.roleProfile === "object" ? asset.roleProfile : {};
  return {
    gender: profile.gender || auto.gender || "",
    age: profile.age || auto.age || "",
    appearance: profile.appearance || auto.appearance || "",
    clothing: profile.clothing || auto.clothing || "",
    ethnicity: ["亚洲人", "欧美人"].includes(profile.ethnicity) ? profile.ethnicity : "亚洲人",
    stylePreset: roleStylePreset(profile.stylePreset || projectRoleStylePreset(project)),
    customStyle: profile.customStyle || (projectRoleStylePreset(project) === "自定义" ? project.style || "" : "")
  };
}

function assetHistoryImages(asset = {}) {
  const seen = new Set();
  return (Array.isArray(asset.assetHistory) ? asset.assetHistory : [])
    .map((item, index) => {
      const url = String(item?.url || item?.src || item?.imageUrl || "").trim();
      if (!url || seen.has(url)) return null;
      seen.add(url);
      return {
        id: item?.id || `history_${index}`,
        url,
        title: item?.title || asset.name || "历史资产",
        suffix: item?.suffix || "",
        note: item?.note || "",
        replacedAt: item?.replacedAt || item?.createdAt || "",
        prompt: item?.prompt || "",
        model: item?.model || ""
      };
    })
    .filter(Boolean)
    .reverse();
}

function assetPrimaryImage(asset = {}) {
  return assetImages(asset)[0] || null;
}

function assetEpisodeImage(asset = {}) {
  const images = assetImages(asset);
  const defaultUrl = episodeAssetDefaultUrl(asset.id);
  return images.find((image) => image.url === defaultUrl) || images[0] || null;
}

function assetImageRef(asset, image = assetEpisodeImage(asset)) {
  if (!asset?.id || !image?.url) return null;
  return {
    assetId: asset.id,
    url: image.url,
    title: image.title || asset.name || "资产图"
  };
}

function isStackExpanded(assetId) {
  return expandedAssetStackIds.includes(assetId);
}

function toggleStackExpanded(assetId) {
  expandedAssetStackIds = isStackExpanded(assetId)
    ? expandedAssetStackIds.filter((id) => id !== assetId)
    : [...expandedAssetStackIds, assetId];
}

function episodeNeededAssetIds(project = getProject()) {
  return new Set();
}

function createAssetUsage() {
  return { required: 0, cards: 0, records: 0, windows: 0, stashes: 0, total: 0 };
}

function addAssetUsage(map, assetId, key, amount = 1) {
  if (!assetId || !map[assetId]) return;
  map[assetId][key] = (map[assetId][key] || 0) + amount;
}

function workspaceBelongsToProject(key, project) {
  return String(key || "").startsWith(`${project?.id || ""}:`);
}

function stashBelongsToProject(key, project) {
  return workspaceBelongsToProject(key, project);
}

function countDraftAssetReferences(project, map) {
  Object.entries(state?.workspaces || {}).forEach(([key, workspace]) => {
    if (!workspaceBelongsToProject(key, project)) return;
    Object.values(workspace?.drafts || {}).forEach((draft) => {
      const excluded = new Set(uniqueStrings(draft?.excludedReferenceAssetIds));
      uniqueStrings(draft?.referenceAssetIds)
        .filter((assetId) => !excluded.has(assetId))
        .forEach((assetId) => addAssetUsage(map, assetId, "windows"));
    });
  });
}

function countStashAssetReferences(project, map) {
  Object.entries(state?.stashes || {}).forEach(([key, items]) => {
    if (!stashBelongsToProject(key, project)) return;
    (items || []).forEach((item) => {
      if (item.type === "stack") {
        (item.items || []).forEach((child) => addAssetUsage(map, child.assetId, "stashes"));
        return;
      }
      addAssetUsage(map, item.assetId, "stashes");
    });
  });
}

function buildAssetUsageMap(project) {
  const map = {};
  (project?.assets || []).forEach((asset) => {
    map[asset.id] = createAssetUsage();
  });
  (project?.generationRecords || []).forEach((record) => {
    (record.assetIds || []).forEach((assetId) => addAssetUsage(map, assetId, "records"));
    resultUrls(record).forEach((url) => {
      const found = project.assets.find((asset) => assetImages(asset).some((image) => image.url === url));
      addAssetUsage(map, found?.id, "records");
    });
  });
  countDraftAssetReferences(project, map);
  countStashAssetReferences(project, map);
  Object.values(map).forEach((usage) => {
    usage.total = usage.required + usage.cards + usage.records + usage.windows + usage.stashes;
  });
  return map;
}

function assetSearchText(asset) {
  return [
    asset.name,
    asset.description,
    asset.note,
    asset.type,
    assetLabels[asset.type],
    tagText(asset.tags),
    tagText(asset.aliases),
    asset.fileName,
    asset.compliance
  ].join(" ").toLowerCase();
}

function filterAssets(assets, type, keyword, options = {}) {
  const query = String(keyword || "").trim().toLowerCase();
  const status = options.status || "all";
  const usageMap = options.usageMap || {};
  const sort = options.sort || "updatedDesc";
  return [...(assets || [])]
    .filter((asset) => type === "all" || asset.type === type)
    .filter((asset) => !query || assetSearchText(asset).includes(query))
    .filter((asset) => {
      const usage = usageMap[asset.id] || { total: 0 };
      if (status === "ready") return Boolean(assetImages(asset).length);
      if (status === "missing") return !assetImages(asset).length;
      if (status === "public") return Boolean(asset.isPublic || asset.sourceProjectId);
      if (status === "unused") return usage.total === 0;
      if (status === "favorite") return Boolean(asset.favorite);
      return asset.libraryStatus !== "archived";
    })
    .sort((a, b) => {
      if (sort === "nameAsc") return String(a.name || "").localeCompare(String(b.name || ""), "zh-CN");
      if (sort === "typeAsc") return String(a.type || "").localeCompare(String(b.type || ""), "zh-CN") || String(a.name || "").localeCompare(String(b.name || ""), "zh-CN");
      if (sort === "missingFirst") return Number(Boolean(a.imageUrl)) - Number(Boolean(b.imageUrl)) || String(a.name || "").localeCompare(String(b.name || ""), "zh-CN");
      if (sort === "usageDesc") return (usageMap[b.id]?.total || 0) - (usageMap[a.id]?.total || 0) || String(a.name || "").localeCompare(String(b.name || ""), "zh-CN");
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
}

function renderImageParams(project, draft = {}) {
  const model = draft.model || state.settings.imageModel || "nano-banana-pro";
  const aspectRatio = draft.aspectRatio || project.aspectRatio || "16:9";
  const count = draft.count || 1;
  const imageSize = draft.imageSize || draft.size || "1K";
  return `
    ${renderParamChip("model", "模型", `<select name="model">${imageModelOptions.map((option) => `<option ${model === option ? "selected" : ""}>${option}</option>`).join("")}</select>`)}
    ${renderParamChip("size", "分辨率", `<select name="imageSize">${["1K", "2K", "4K"].map((option) => `<option ${imageSize === option ? "selected" : ""}>${option}</option>`).join("")}</select>`)}
    ${renderParamChip("aspect", "比例", `<select name="aspectRatio">${imageAspectOptions.map((option) => `<option ${aspectRatio === option ? "selected" : ""}>${option}</option>`).join("")}</select>`)}
    ${renderParamChip("count", "数量", `<select name="count">${[1, 2, 3, 4].map((option) => `<option value="${option}" ${Number(count) === option ? "selected" : ""}>${option}x</option>`).join("")}</select>`)}
  `;
}

function globalPendingVisualGenerations(projectId = "") {
  const recordItems = [];
  const recordKeys = new Set();
  (state?.projects || []).forEach((project) => {
    if (projectId && project.id !== projectId) return;
    runningVisualGenerationRecords(project).forEach((record) => {
      const type = generationRecordType(record);
      const key = generationPreviewClientId(record) || `record:${project.id}:${record.id}`;
      recordKeys.add(key);
      recordItems.push({
        key,
        type,
        title: record.title || (type === "video" ? "视频生成" : "图片生成"),
        prompt: record.prompt || "",
        projectId: project.id,
        recordId: record.id,
        startedAt: record.createdAt || ""
      });
    });
  });
  const liveItems = Object.values(generationPreviewByWindow)
    .filter((live) => live?.status === "pending" && isVisualGenerationType(live.type))
    .map((live) => {
      const key = generationPreviewClientId(live) || `live:${live.projectId || activeProjectId}:${live.startedAt}:${live.type}`;
      return {
        key,
        type: live.type,
        title: live.title || (live.type === "video" ? "视频生成" : "图片生成"),
        prompt: live.prompt || "",
        projectId: live.projectId || activeProjectId,
        recordId: "",
        startedAt: live.startedAt || ""
      };
    })
    .filter((live) => !projectId || live.projectId === projectId)
    .filter((live) => !recordKeys.has(live.key));
  return [...liveItems, ...recordItems]
    .sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0));
}

function renderGlobalGenerationPreviewCard(item) {
  const elapsed = formatElapsedTime(item.startedAt);
  return `
    <button type="button" class="global-generation-card type-${escapeHtml(item.type)}" ${item.recordId ? `data-action="open-result-detail" data-project-id="${escapeHtml(item.projectId)}" data-record-id="${escapeHtml(item.recordId)}"` : "disabled"}>
      <i>${renderPendingGenerationVisual(item.type)}</i>
      <span>
        <strong>${escapeHtml(item.title)}</strong>
        <em>${escapeHtml(elapsed || "正在等待 API 返回")}</em>
        <em>${escapeHtml(item.prompt || "等待 API 返回结果")}</em>
      </span>
    </button>
  `;
}

function renderGenerationResults(project) {
  const records = project.generationRecords
    .filter((record) => {
      const type = String(record.type || "");
      if (outputResultFilter === "all") return true;
      if (outputResultFilter === "image") return type.includes("image");
      if (outputResultFilter === "video") return type.includes("video");
      if (outputResultFilter === "text") return type.includes("text");
      return true;
    });
  const pendingThumbs = pendingVisualGenerations(outputResultFilter).map((live) => renderPendingResultThumb(live.type, live)).join("");
  if (!records.length && !pendingThumbs) {
    return `<div class="result-empty">暂无生成结果<br /><span>生成后会显示预览、模型、状态和时间</span></div>`;
  }
  return `<div class="result-thumb-grid">${pendingThumbs}${renderResultThumbItems(records)}</div>`;
}

function renderPublicAssets() {
  const assets = filterAssets(state.publicAssets, assetFilter, publicAssetSearch, { sort: assetSort });
  return `
    <section class="asset-summary-strip">
      <article><span>公共资产</span><strong>${state.publicAssets.length}</strong></article>
      <article><span>有图</span><strong>${state.publicAssets.filter((asset) => asset.imageUrl).length}</strong></article>
      <article><span>角色</span><strong>${state.publicAssets.filter((asset) => asset.type === "role").length}</strong></article>
      <article><span>场景</span><strong>${state.publicAssets.filter((asset) => asset.type === "scene").length}</strong></article>
      <article><span>道具</span><strong>${state.publicAssets.filter((asset) => asset.type === "prop").length}</strong></article>
    </section>
    <section class="asset-toolbar">
      <div class="asset-tabs">
        ${Object.entries(assetTypeFilters).map(([type, label]) => `<button class="${assetFilter === type ? "active" : ""}" data-action="asset-filter" data-type="${type}">${label}</button>`).join("<span>|</span>")}
      </div>
      <div class="asset-tools">
        <input placeholder="搜索公共资产" data-action="public-asset-search" value="${escapeHtml(publicAssetSearch)}" />
        <select data-action="asset-sort">${Object.entries(assetSortLabels).map(([key, label]) => `<option value="${key}" ${assetSort === key ? "selected" : ""}>${label}</option>`).join("")}</select>
      </div>
    </section>
    <section class="asset-grid-strict">
      ${assets.map((asset) => renderPublicAssetCard(asset)).join("") || empty("暂无公共资产")}
    </section>
  `;
}

function renderPublicAssetCard(asset) {
  return `
    <article class="strict-card asset-card asset-card-rich">
      <div class="asset-image">${asset.imageUrl ? `<img src="${escapeHtml(asset.imageUrl)}" />` : `<span>无图</span>`}</div>
      <footer><strong>${escapeHtml(asset.name)}</strong><span>${escapeHtml(assetLabels[asset.type] || asset.type)}</span></footer>
      <div class="asset-card-meta">
        <span>公共</span>
        ${asset.compliance ? `<span>${escapeHtml(asset.compliance)}</span>` : ""}
      </div>
      ${asset.tags?.length ? `<div class="asset-tag-row">${asset.tags.slice(0, 3).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
      <div class="asset-card-actions">
        <button class="outline-pill" data-action="copy-public-asset" data-id="${asset.id}">复制到项目</button>
      </div>
    </article>
  `;
}

function renderTools() {
  return `
    <section class="tools-page">
      <h1>工具</h1>
      <p>图片生成、视频生成、提示词预设和导出工具会集中在这里。</p>
      <button class="outline-pill" data-action="export-all">导出全部数据</button>
    </section>
  `;
}

function renderSettingsTabs() {
  return `
    <div class="settings-admin-tabs">
      <button class="${settingsSection === "api" ? "active" : ""}" data-action="open-api-settings">API接口设置</button>
      <button class="${settingsSection === "prompts" ? "active" : ""}" data-action="open-blackbox-prompts">黑盒提示词设置</button>
    </div>
  `;
}

function renderSettingsHeader(title, description) {
  return `
    <header class="settings-admin-header">
      <div class="settings-admin-title-row">
        <button type="button" class="settings-back-button" data-action="close-settings-page" title="返回">‹</button>
        <div>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(description)}</p>
        </div>
      </div>
      ${renderSettingsTabs()}
    </header>
  `;
}

function renderSettings() {
  return settingsSection === "prompts" ? renderBlackboxPromptSettings() : renderApiSettings();
}

function renderApiSettings() {
  return `
    <form class="settings-page settings-admin-page" data-action="save-settings">
      ${renderSettingsHeader("API接口设置", "网站中所有模型 API 入口集中在这里，保存后生成、分析和助手功能会使用这些配置。")}
      <section class="settings-panel">
        <h2>通用 Grsai / OpenAI 兼容接口</h2>
        <div class="settings-grid">
          <label>API Base URL<input name="apiBaseUrl" value="${escapeHtml(state.settings.apiBaseUrl || "")}" /></label>
          <label>API Key<input name="apiKey" type="password" placeholder="${state.settings.apiKey ? "已保存，留空不修改" : "填写服务端 API Key"}" /></label>
          <label>语言模型<select name="languageModel">${languageModelOptions.map((option) => `<option ${state.settings.languageModel === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>
          <label>图片模型<select name="imageModel">${imageModelOptions.map((option) => `<option ${state.settings.imageModel === option ? "selected" : ""}>${option}</option>`).join("")}</select></label>
          <label>视频模型<input name="videoModel" value="${escapeHtml(state.settings.videoModel || "")}" /></label>
          <label>默认分辨率<input name="defaultResolution" value="${escapeHtml(state.settings.defaultResolution || "")}" /></label>
        </div>
      </section>
      <section class="settings-panel">
        <h2>DeepSeek 分析接口</h2>
        <div class="settings-grid">
          <label>DeepSeek Base URL<input name="deepseekApiBaseUrl" value="${escapeHtml(state.settings.deepseekApiBaseUrl || "https://api.deepseek.com")}" /></label>
          <label>DeepSeek API Key<input name="deepseekApiKey" type="password" placeholder="${state.settings.deepseekApiKey ? "已保存，留空不修改" : "用于一键资产 / 大模型分析"}" /></label>
          <label>默认画风<input name="defaultStyle" value="${escapeHtml(state.settings.defaultStyle || "写实真人")}" /></label>
          <label>默认比例<input name="defaultAspectRatio" value="${escapeHtml(state.settings.defaultAspectRatio || "16:9")}" /></label>
        </div>
      </section>
      <button class="primary-button">保存API设置</button>
    </form>
  `;
}

function blackboxModelOptions(entry = {}) {
  if (entry.modelGroup === "deepseek") return ["deepseek-v4-pro", "deepseek-v4-flash"];
  if (entry.modelGroup === "image") return imageModelOptions;
  return languageModelOptions;
}

function renderBlackboxPromptSettings() {
  const prompts = Array.isArray(state.blackboxPrompts) ? state.blackboxPrompts : [];
  return `
    <form class="settings-page settings-admin-page blackbox-settings-page" data-action="save-blackbox-prompts">
      ${renderSettingsHeader("黑盒提示词设置", "开发展示用：列出所有会触发模型操作的功能路径、模型选择、提示词模板和发送给 API 的输入逻辑。")}
      <section class="blackbox-prompt-list">
        ${prompts.map((entry) => renderBlackboxPromptCard(entry)).join("") || empty("暂无黑盒提示词配置")}
      </section>
      <button class="primary-button">保存黑盒提示词</button>
    </form>
  `;
}

function renderBlackboxPromptCard(entry) {
  const options = blackboxModelOptions(entry);
  const model = entry.model || entry.defaultModel || options[0] || "";
  return `
    <article class="blackbox-prompt-card" data-blackbox-entry="${escapeHtml(entry.id)}">
      <header>
        <div>
          <strong>${escapeHtml(entry.title || entry.id)}</strong>
          <span>${escapeHtml(entry.trigger || "")}</span>
        </div>
        <label>模型<select data-blackbox-field="model">
          ${options.map((option) => `<option value="${escapeHtml(option)}" ${model === option ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
        </select></label>
      </header>
      <div class="blackbox-meta">
        <span>功能路径：${escapeHtml(entry.path || "")}</span>
        <span>接口：${escapeHtml(entry.endpoint || "")}</span>
      </div>
      <label>系统提示词<textarea data-blackbox-field="systemPrompt">${escapeHtml(entry.systemPrompt || "")}</textarea></label>
      <label>用户提示词模板<textarea data-blackbox-field="userPromptTemplate">${escapeHtml(entry.userPromptTemplate || "")}</textarea></label>
      <label>给 API 的输入逻辑<textarea data-blackbox-field="inputLogic">${escapeHtml(entry.inputLogic || "")}</textarea></label>
    </article>
  `;
}

function renderAccountInfoModal() {
  const user = state.authUser || {};
  const canManageAuth = ["owner", "admin"].includes(user.role);
  const allowRegistration = state.auth?.allowRegistration !== false;
  return `
    <form class="modal-form account-info-form" data-action="save-account-settings">
      <section class="account-summary">
        <div>
          <span>当前账号</span>
          <strong>${escapeHtml(currentUserName())}</strong>
        </div>
        <div>
          <span>权限</span>
          <strong>${escapeHtml(user.role || "member")}</strong>
        </div>
        <div>
          <span>注册</span>
          <strong>${allowRegistration ? "开放" : "关闭"}</strong>
        </div>
      </section>
      <div class="settings-grid">
        <label>显示名称<input name="userName" value="${escapeHtml(currentUserName())}" /></label>
        <label>登录账号<input value="${escapeHtml(user.username || "")}" readonly /></label>
        <label>修改密码<input name="password" type="password" placeholder="留空不修改" autocomplete="new-password" /></label>
        ${canManageAuth ? `
          <label>开放注册
            <select name="allowRegistration">
              <option value="true" ${allowRegistration ? "selected" : ""}>开放</option>
              <option value="false" ${!allowRegistration ? "selected" : ""}>关闭</option>
            </select>
          </label>
        ` : ""}
      </div>
      <section class="user-list">
        <h2>用户</h2>
        ${(state.users || []).map((item) => `
          <div>
            <strong>${escapeHtml(item.displayName || item.username)}</strong>
            <span>${escapeHtml(item.username)} · ${escapeHtml(item.role || "member")} · ${item.status === "disabled" ? "停用" : "启用"}</span>
          </div>
        `).join("") || empty("暂无用户")}
      </section>
      <button class="primary-button">保存账号信息</button>
    </form>
  `;
}

function renderModal() {
  if (modal.type === "create-project") return modalShell("创建一个新项目", renderCreateProjectForm(), "project-create-modal");
  if (modal.type === "rename-project") return modalShell("重命名项目", renderRenameProjectForm(), "project-rename-modal");
  if (modal.type === "edit-project") return modalShell("编辑项目", renderEditProjectForm(), "project-create-modal");
  if (modal.type === "project-cost") return modalShell("积分消耗", renderProjectCostModal(), "project-cost-modal");
  if (modal.type === "api-records") return modalShell("API 记录", renderApiRecordsModal(), "api-records-modal");
  if (modal.type === "account-info") return modalShell("账号信息", renderAccountInfoModal(), "account-info-modal");
  if (modal.type === "delete-project-confirm") return modalShell("删除项目", renderDeleteProjectConfirm(), "delete-project-modal");
  if (modal.type === "file-preview") return modalShell(filePreviewModalTitle(), renderFilePreview(), "file-preview-modal");
  if (modal.type === "create-episode") return modalShell("新建剧集", renderCreateEpisodeForm());
  if (modal.type === "create-asset") return modalShell("新建资产", renderCreateAssetForm());
  if (modal.type === "one-click-assets") return modalShell("一键资产", renderOneClickAssetsModal(), "one-click-assets-modal");
  if (modal.type === "asset-detail") return modalShell(assetDetailModalTitle(), renderAssetDetail(), "asset-detail-modal");
  if (modal.type === "result-detail") return modalShell("生成详情", renderGenerationResultDetail(), "result-detail-modal");
  if (modal.type === "asset-picker") return modalShell("资产库", renderAssetPicker(), "asset-picker-modal");
  if (modal.type === "stash-assets") return modalShell("导入资产到暂存面板", renderStashAssetPicker(), "asset-picker-modal");
  if (modal.type === "source-node-info") return modalShell("节点信息", renderSourceCanvasInfoModal(), "source-node-info-panel");
  if (modal.type === "source-node-preview") return modalShell("预览", renderSourceCanvasPreviewModal(), "source-node-preview-panel");
  return "";
}

function filePreviewModalTitle() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  const asset = project?.assets.find((item) => item.id === modal.assetId);
  return escapeHtml(asset?.name || "文件预览");
}

function assetDetailModalTitle() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  const asset = project?.assets.find((item) => item.id === modal.assetId);
  if (asset?.type === "role") return "角色资产详情";
  if (asset?.type === "scene") return "场景资产详情";
  if (asset?.type === "prop") return "道具资产详情";
  return "资产详情";
}

function modalShell(title, body, className = "") {
  return `
    <div class="modal-backdrop">
      <section class="modal-panel ${className}">
        <header><h2>${title}</h2><button data-action="close-modal">×</button></header>
        ${body}
      </section>
    </div>
  `;
}

function renderCreateProjectForm() {
  return renderProjectForm({ action: "create-project" });
}

function renderRenameProjectForm() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  if (!project) return empty("项目不存在");
  return `
    <form data-action="rename-project-form" data-project="${escapeHtml(project.id)}" class="modal-form project-rename-form">
      <label>项目名<input name="name" value="${escapeHtml(project.name || "")}" placeholder="项目名" required /></label>
      <button class="primary-button">保存</button>
    </form>
  `;
}

function renderEditProjectForm() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  if (!project) return empty("项目不存在");
  return renderProjectForm({ action: "update-project", project });
}

function renderProjectForm({ action, project = {} }) {
  const isEdit = action === "update-project";
  return `
    <form data-action="${action}" data-project="${project.id || ""}" class="modal-form project-form">
      <input name="name" placeholder="项目名" value="${escapeHtml(project.name || "")}" />
      <textarea name="script" placeholder="${isEdit ? "补充剧本文本，会作为项目文档保存" : "可粘贴完整剧本，将作为项目文档保存"}"></textarea>
      <label class="script-upload-drop" data-script-drop>
        <input name="documents" type="file" accept=".doc,.docx,.txt,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
        <span>上传或拖入剧本文档</span>
        <strong data-upload-label>未选择文件</strong>
      </label>
      <div class="form-row">
        <select name="style">${["写实真人", "3DCG", "二维动漫", "自定义"].map((item) => `<option ${item === (project.style || "写实真人") ? "selected" : ""}>${item}</option>`).join("")}</select>
        <select name="aspectRatio">${["16:9", "9:16", "21:9"].map((item) => `<option ${item === (project.aspectRatio || "16:9") ? "selected" : ""}>${item}</option>`).join("")}</select>
      </div>
      <input name="note" placeholder="备注" value="${escapeHtml(project.note || "")}" />
      <button class="outline-pill">${isEdit ? "保存" : "创建"}</button>
    </form>
  `;
}

function renderProjectCostModal() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  if (!project) return empty("项目不存在");
  const records = project.generationRecords || [];
  const modelMap = new Map();
  records.forEach((record) => {
    const model = record.model || record.providerModel || "未知模型";
    const item = modelMap.get(model) || { count: 0, points: 0 };
    item.count += 1;
    item.points += Number(record.points || record.cost || record.creditCost || 0);
    modelMap.set(model, item);
  });
  const totalPoints = [...modelMap.values()].reduce((sum, item) => sum + item.points, 0);
  return `
    <div class="project-cost-body">
      <section class="cost-summary">
        <article><span>总调用</span><strong>${records.length}</strong></article>
        <article><span>已记录积分</span><strong>${totalPoints || "暂无"}</strong></article>
        <article><span>模型数</span><strong>${modelMap.size}</strong></article>
      </section>
      <section class="cost-model-list">
        ${[...modelMap.entries()].map(([model, item]) => `
          <div>
            <strong>${escapeHtml(model)}</strong>
            <span>${item.count} 次调用 · ${item.points ? `${item.points} 积分` : "未记录积分"}</span>
          </div>
        `).join("") || empty("该项目暂无 API 模型调用记录")}
      </section>
    </div>
  `;
}

function renderDeleteProjectConfirm() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  if (!project) return empty("项目不存在");
  const elapsed = Math.floor((Date.now() - (modal.startedAt || Date.now())) / 1000);
  const remain = Math.max(0, 5 - elapsed);
  return `
    <div class="delete-confirm-body">
      <p>确认删除项目“${escapeHtml(project.name)}”？此操作不可撤回。</p>
      <button class="outline-pill danger-action" data-action="delete-project" data-id="${project.id}" ${remain ? "disabled" : ""}>${remain ? `等待 ${remain} 秒` : "确认删除"}</button>
    </div>
  `;
}

function scriptPreviewText(asset) {
  return String(modal?.content ?? asset?.note ?? "");
}

function renderScriptPreviewToolbar(project, asset, text) {
  const annotating = Boolean(scriptAnnotationSourceFromSelection(window.getSelection()));
  const sections = scriptEpisodeSections(text);
  const missingCount = sections.filter((section, index) => !findEpisodeForScriptSection(project, asset, section, index)).length;
  const creatingAll = modal?.pendingCreateKey === "all";
  return `
    <div class="file-preview-toolbar">
      <div class="file-preview-toolbar-main">
        <button type="button" class="${creatingAll ? "is-loading" : ""}" data-action="create-all-preview-episodes" data-project="${escapeHtml(project.id)}" data-asset-id="${escapeHtml(asset.id)}" ${missingCount && !creatingAll ? "" : "disabled"}>${creatingAll ? `<span class="button-spinner"></span>创建中` : "一键创建"}</button>
        <button type="button" class="${annotating ? "active" : ""}" data-action="toggle-script-annotation-mode">批注</button>
        <label class="script-reupload-button">
          <input type="file" data-action="script-reupload-input" accept=".doc,.docx,.txt,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
          <span>重新上传</span>
        </label>
        <button type="button" data-action="export-preview-txt">导出 txt</button>
      </div>
    </div>
  `;
}

function renderFilePreview() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  const asset = project?.assets.find((item) => item.id === modal.assetId);
  if (!asset) return empty("文件不存在");
  const sourceUrl = asset.sourceUrl || asset.imageUrl || "";
  const kind = projectFileLabel(asset);
  const text = modal.content || asset.note || "";
  const isText = ["doc", "txt"].includes(kind) || Boolean(text);
  return `
    ${isText ? renderScriptPreviewToolbar(project, asset, text) : ""}
    <div class="file-preview-body file-preview-${kind}">
      <aside class="file-preview-meta">
        ${isText ? renderScriptDirectory(project, asset, text) : renderImagePreviewAside(asset)}
      </aside>
      <section class="file-preview-content">
        <div class="file-preview-scroll">
          ${modal.loading ? empty("正在读取文件") : ""}
          ${kind === "img" && asset.imageUrl ? `<div class="image-preview-stage"><img class="file-preview-image" src="${escapeHtml(asset.imageUrl)}" alt="${escapeHtml(asset.name)}" /></div>` : ""}
          ${kind !== "img" && isText ? renderScriptPreviewContent(asset, scriptPreviewText(asset)) : ""}
          ${kind !== "img" && !isText ? `<div class="file-preview-fallback"><p>该文件暂不能生成文本预览。</p>${sourceUrl ? `<a class="outline-pill" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener">打开文件</a>` : ""}</div>` : ""}
        </div>
      </section>
    </div>
  `;
}

function renderImagePreviewAside(asset) {
  if (!asset.imageUrl) return "";
  return `
    <div class="image-preview-aside">
      <span>缩略图</span>
      <img src="${escapeHtml(asset.imageUrl)}" alt="${escapeHtml(asset.name)}" />
    </div>
  `;
}

function scriptEpisodeSections(text) {
  const content = String(text || "").trim();
  if (!content) return [];
  const matches = [...content.matchAll(/第\s*([0-9一二三四五六七八九十百千万]+)\s*集[^\n\r]*/g)];
  if (!matches.length) return [{ title: "全文", text: content }];
  return matches.map((match, index) => {
    const start = match.index || 0;
    const end = matches[index + 1]?.index ?? content.length;
    return {
      title: match[0].trim() || `第${index + 1}集`,
      text: content.slice(start, end).trim()
    };
  });
}

function scriptAnnotationList(asset) {
  return Array.isArray(asset?.scriptAnnotations) ? asset.scriptAnnotations.filter((item) => item?.quote) : [];
}

function episodeScriptText(episode) {
  return String(episode?.script || "").trim();
}

function sameScriptText(a, b) {
  return String(a || "").replace(/\s+/g, "") === String(b || "").replace(/\s+/g, "");
}

function findEpisodeForScriptSection(project, asset, section, index) {
  const title = String(section?.title || "").trim();
  const text = String(section?.text || "").trim();
  return (project?.episodes || []).find((episode) => {
    if (episode.sourceAssetId === asset?.id && Number(episode.sourceSectionIndex) === index) return true;
    if (title && episode.name === title) return true;
    return text && sameScriptText(episodeScriptText(episode), text);
  });
}

function annotationsForSection(asset, index) {
  return scriptAnnotationList(asset).filter((annotation) => Number(annotation.sectionIndex || 0) === Number(index || 0));
}

function fastScrollTo(container, top, duration = 140) {
  if (!container) return;
  const previous = previewScrollAnimations.get(container);
  if (previous?.frame) cancelAnimationFrame(previous.frame);
  const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
  const targetTop = Math.max(0, Math.min(maxTop, Math.round(top)));
  const startTop = container.scrollTop;
  const distance = targetTop - startTop;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (Math.abs(distance) < 2 || duration <= 0 || reducedMotion) {
    container.scrollTop = targetTop;
    previewScrollAnimations.delete(container);
    return;
  }
  const animation = { frame: 0 };
  previewScrollAnimations.set(container, animation);
  const startedAt = window.performance?.now?.() || Date.now();
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const step = (time) => {
    if (previewScrollAnimations.get(container) !== animation) return;
    const elapsed = time - startedAt;
    const progress = Math.min(1, elapsed / duration);
    container.scrollTop = startTop + distance * easeOut(progress);
    if (progress < 1) {
      animation.frame = requestAnimationFrame(step);
    } else {
      container.scrollTop = targetTop;
      if (previewScrollAnimations.get(container) === animation) previewScrollAnimations.delete(container);
    }
  };
  animation.frame = requestAnimationFrame(step);
}

function jumpFilePreviewEpisode(targetId) {
  const section = document.getElementById(targetId);
  const scroll = section?.closest(".file-preview-scroll");
  if (!section || !scroll) return;
  window.getSelection()?.removeAllRanges();
  const anchor = section.querySelector("h3") || section;
  const sectionRect = anchor.getBoundingClientRect();
  const scrollRect = scroll.getBoundingClientRect();
  const paddingTop = parseFloat(getComputedStyle(scroll).paddingTop || "0") || 0;
  const top = scroll.scrollTop + sectionRect.top - scrollRect.top - paddingTop;
  fastScrollTo(scroll, top, 140);
}

function scriptAnnotationContextForEpisode(project, episode) {
  if (!episode) return { asset: null, sectionIndex: 0, annotations: [] };
  const source = (project?.assets || []).find((asset) => asset.id === episode.sourceAssetId);
  if (source) {
    const sectionIndex = Number(episode.sourceSectionIndex || 0);
    return { asset: source, sectionIndex, annotations: annotationsForSection(source, sectionIndex) };
  }
  const script = episodeScriptText(episode);
  for (const asset of project?.assets || []) {
    if (asset.type !== "script") continue;
    const sections = scriptEpisodeSections(asset.note || "");
    const foundIndex = sections.findIndex((section) => episode.name === section.title || sameScriptText(script, section.text));
    if (foundIndex >= 0) return { asset, sectionIndex: foundIndex, annotations: annotationsForSection(asset, foundIndex) };
  }
  return { asset: null, sectionIndex: 0, annotations: [] };
}

function annotationsForEpisode(project, episode) {
  return scriptAnnotationContextForEpisode(project, episode).annotations;
}

function renderScriptDirectory(project, asset, text) {
  const sections = scriptEpisodeSections(text);
  return `
    <details class="script-directory" ${sections.length > 1 ? "open" : ""}>
      <summary><span>集数目录</span><em>${sections.length || 0}</em></summary>
      <nav>
        ${sections.map((section, index) => {
          const episode = findEpisodeForScriptSection(project, asset, section, index);
          const creating = modal?.pendingCreateKey === `section-${index}`;
          return `<div class="script-directory-row">
            <button class="script-directory-jump" data-action="jump-preview-episode" data-target="preview-episode-${index}">${escapeHtml(section.title)}</button>
            <button class="script-directory-action ${creating ? "is-loading" : ""}" data-action="${episode ? "open-episode" : "create-preview-episode"}" data-id="${escapeHtml(episode?.id || "")}" data-project="${escapeHtml(project.id)}" data-asset-id="${escapeHtml(asset.id)}" data-section-index="${index}" ${creating ? "disabled" : ""}>${creating ? `<span class="button-spinner"></span>创建中` : (episode ? "进入工作区" : "创建集数")}</button>
          </div>`;
        }).join("") || `<span>未识别到集数</span>`}
      </nav>
    </details>
  `;
}

function renderScriptAnnotationContextMenu() {
  if (!scriptAnnotationContextMenu?.assetId || !scriptAnnotationContextMenu?.annotationId) return "";
  return `
    <div class="script-annotation-context-menu" style="left:${Math.round(scriptAnnotationContextMenu.x)}px;top:${Math.round(scriptAnnotationContextMenu.y)}px">
      <button class="danger" data-action="delete-script-annotation" data-project-id="${escapeHtml(scriptAnnotationContextMenu.projectId || "")}" data-asset-id="${escapeHtml(scriptAnnotationContextMenu.assetId)}" data-annotation-id="${escapeHtml(scriptAnnotationContextMenu.annotationId)}">删除</button>
    </div>
  `;
}

function renderAnnotatedText(text, annotations = [], options = {}) {
  const source = String(text || "");
  const active = annotations
    .map((annotation) => ({ ...annotation, quote: String(annotation.quote || "").trim() }))
    .filter((annotation) => annotation.quote && source.includes(annotation.quote))
    .slice(0, 80);
  if (!active.length) return escapeHtml(source);
  const ranges = [];
  active.forEach((annotation) => {
    const start = source.indexOf(annotation.quote);
    if (start < 0) return;
    const end = start + annotation.quote.length;
    if (ranges.some((range) => start < range.end && end > range.start)) return;
    ranges.push({ start, end, annotation });
  });
  ranges.sort((a, b) => a.start - b.start);
  let cursor = 0;
  let html = "";
  ranges.forEach((range) => {
    html += escapeHtml(source.slice(cursor, range.start));
    html += `<mark class="script-annotation-mark" data-annotation-id="${escapeHtml(range.annotation.id || "")}" data-asset-id="${escapeHtml(options.assetId || "")}" data-comment="${escapeHtml(range.annotation.comment || "")}">${escapeHtml(source.slice(range.start, range.end))}</mark>`;
    cursor = range.end;
  });
  html += escapeHtml(source.slice(cursor));
  return html;
}

function clampFixedPosition(left, top, width = 120, height = 52) {
  return {
    left: Math.round(Math.min(Math.max(12, left), Math.max(12, window.innerWidth - width - 12))),
    top: Math.round(Math.min(Math.max(12, top), Math.max(12, window.innerHeight - height - 12)))
  };
}

function renderScriptAnnotationPopover() {
  if (!scriptAnnotationPopover) return "";
  if (scriptAnnotationPopover.mode !== "editor") return "";
  const point = clampFixedPosition(
    scriptAnnotationPopover.left || 0,
    scriptAnnotationPopover.top || 0,
    360,
    232
  );
  const style = `left:${point.left}px;top:${point.top}px`;
  return `
    <form class="script-annotation-popover editor" data-script-annotation-popover data-action="save-script-annotation" style="${style}">
      <div class="script-annotation-popover-quote">${escapeHtml(scriptAnnotationPopover.quote || "")}</div>
      <textarea name="comment" placeholder="输入批注评论" maxlength="1000"></textarea>
      <div class="script-annotation-popover-actions">
        <button type="button" data-action="cancel-script-annotation">取消</button>
        <button type="submit">保存</button>
      </div>
    </form>
  `;
}

function mountScriptAnnotationPopover({ focus = false } = {}) {
  document.querySelectorAll("[data-script-annotation-popover]").forEach((node) => node.remove());
  if (!scriptAnnotationPopover || !app) return;
  app.insertAdjacentHTML("beforeend", renderScriptAnnotationPopover());
  if (focus) {
    requestAnimationFrame(() => {
      const textarea = document.querySelector("[data-script-annotation-popover] textarea");
      if (!textarea) return;
      textarea.focus();
      if (scriptAnnotationPopover?.comment) textarea.value = scriptAnnotationPopover.comment;
    });
  }
}

function openScriptAnnotationEditor(context, patch = {}) {
  if (!context?.assetId) return false;
  const rect = context.rect || { left: window.innerWidth / 2 - 180, bottom: window.innerHeight / 2 };
  const point = clampFixedPosition(rect.left, rect.bottom + 10, 360, 232);
  scriptAnnotationPopover = {
    mode: "editor",
    projectId: context.projectId || activeProjectId,
    assetId: context.assetId,
    sectionIndex: Number(context.sectionIndex || 0),
    sectionTitle: context.sectionTitle || "",
    quote: String(context.quote || "").slice(0, 500),
    left: point.left,
    top: point.top,
    ...patch
  };
  mountScriptAnnotationPopover({ focus: true });
  return true;
}

function clearScriptAnnotationPopover({ keepSelection = false } = {}) {
  scriptAnnotationPopover = null;
  document.querySelectorAll("[data-script-annotation-popover]").forEach((node) => node.remove());
  if (!keepSelection) window.getSelection()?.removeAllRanges();
}

function captureScriptScrollState() {
  return [...document.querySelectorAll(".file-preview-scroll, .script-window-reader")].map((node, index) => ({
    selector: node.classList.contains("file-preview-scroll") ? ".file-preview-scroll" : ".script-window-reader",
    index,
    top: node.scrollTop,
    left: node.scrollLeft
  }));
}

function restoreScriptScrollState(scrollState = []) {
  requestAnimationFrame(() => {
    scrollState.forEach((item) => {
      const node = document.querySelectorAll(item.selector)[item.index];
      if (!node) return;
      node.scrollTop = item.top;
      node.scrollLeft = item.left;
    });
  });
}

function scriptSelectionElement(selection) {
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const common = range.commonAncestorContainer;
  return common.nodeType === Node.ELEMENT_NODE ? common : common.parentElement;
}

function scriptAnnotationSourceFromSelection(selection) {
  const element = scriptSelectionElement(selection);
  if (element?.closest?.("[data-script-annotation-popover]")) return null;
  const source = element?.closest?.("[data-script-annotation-source]");
  if (!source || !selection?.rangeCount) return null;
  const range = selection.getRangeAt(0);
  const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
  if (!source.contains(range.startContainer) || !source.contains(range.endContainer)) return null;
  const rect = range.getBoundingClientRect();
  if (!rect.width && !rect.height) return null;
  const quote = String(selection.toString() || "").trim();
  if (!quote) return null;
  return {
    projectId: source.dataset.projectId || modal?.projectId || activeProjectId,
    assetId: source.dataset.assetId || "",
    sectionIndex: Number(source.dataset.sectionIndex || 0),
    sectionTitle: source.dataset.sectionTitle || source.querySelector("h3")?.textContent?.trim() || "",
    quote: quote.slice(0, 500),
    rect
  };
}

function scriptAnnotationContextFromMark(mark) {
  if (!mark) return null;
  const source = mark.closest("[data-script-annotation-source]");
  if (!source) return null;
  const annotationId = mark.dataset.annotationId || "";
  const assetId = mark.dataset.assetId || source.dataset.assetId || "";
  const projectId = source.dataset.projectId || modal?.projectId || activeProjectId;
  const project = state.projects.find((item) => item.id === projectId);
  const asset = project?.assets.find((item) => item.id === assetId);
  const annotation = scriptAnnotationList(asset).find((item) => item.id === annotationId);
  const rect = mark.getBoundingClientRect();
  if (!asset || !annotation) return null;
  return {
    projectId,
    assetId,
    annotationId,
    sectionIndex: Number(annotation.sectionIndex || source.dataset.sectionIndex || 0),
    sectionTitle: annotation.sectionTitle || source.dataset.sectionTitle || "",
    quote: annotation.quote || mark.textContent || "",
    comment: annotation.comment || "",
    rect
  };
}

function updateScriptAnnotationSelection() {
  scriptSelectionFrame = null;
  if (scriptAnnotationPopover?.mode === "editor" || scriptAnnotationPointerInside || document.activeElement?.closest?.("[data-script-annotation-popover]")) return;
  const selection = window.getSelection();
  const context = scriptAnnotationSourceFromSelection(selection);
  if (!context) {
    if (scriptAnnotationPopover?.mode !== "editor") clearScriptAnnotationPopover({ keepSelection: true });
    return;
  }
  lastScriptAnnotationContext = context;
  if (scriptAnnotationPopover?.mode !== "editor") clearScriptAnnotationPopover({ keepSelection: true });
}

function scheduleScriptAnnotationSelectionUpdate() {
  if (scriptSelectionFrame) cancelAnimationFrame(scriptSelectionFrame);
  scriptSelectionFrame = requestAnimationFrame(updateScriptAnnotationSelection);
}

function renderScriptPreviewContent(asset, text) {
  const sections = scriptEpisodeSections(text);
  if (!sections.length) return empty("未能提取到文本。请确认文件不是加密文档，或另存为 docx/txt 后再试。");
  return `
    <div class="script-preview-text">
      ${sections.map((section, index) => `
        <article id="preview-episode-${index}" data-preview-section-index="${index}" data-script-annotation-source data-project-id="${escapeHtml(modal?.projectId || activeProjectId)}" data-asset-id="${escapeHtml(asset.id)}" data-section-index="${index}" data-section-title="${escapeHtml(section.title)}">
          <h3>${escapeHtml(section.title)}</h3>
          <pre>${renderAnnotatedText(section.text, annotationsForSection(asset, index), { assetId: asset.id })}</pre>
        </article>
      `).join("")}
    </div>
  `;
}

function renderCreateEpisodeForm() {
  return `
    <form data-action="create-episode" class="modal-form">
      <input name="name" placeholder="剧集名称" required />
      <textarea name="script" placeholder="剧本"></textarea>
      <div class="form-row">
        <select name="style"><option>写实真人</option><option>3DCG</option><option>二维动漫</option><option>自定义</option></select>
        <select name="aspectRatio"><option>16:9</option><option>9:16</option><option>21:9</option></select>
      </div>
      <input name="note" placeholder="备注" />
      <button class="outline-pill">创建</button>
    </form>
  `;
}

function renderCreateAssetForm() {
  return `
    <form data-action="create-asset" class="modal-form">
      <input name="name" placeholder="名称" required />
      <select name="type">${Object.entries(assetLabels).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}</select>
      <textarea name="description" placeholder="描述"></textarea>
      <input name="aliases" placeholder="别名，用逗号分隔" />
      <input name="tags" placeholder="标签，用逗号分隔" />
      <textarea name="note" placeholder="制作备注，仅资产库使用"></textarea>
      <input name="file" type="file" accept="image/*" />
      <button class="outline-pill">创建</button>
    </form>
  `;
}

function renderOneClickAssetsModal() {
  const checked = new Set(oneClickAssetTypes);
  return `
    <section class="one-click-assets-panel">
      <div class="one-click-option-grid">
        ${["role", "scene", "prop"].map((type) => `
          <button type="button" class="${checked.has(type) ? "active" : ""}" data-action="one-click-toggle-type" data-type="${escapeHtml(type)}" aria-pressed="${checked.has(type) ? "true" : "false"}">
            <span class="one-click-check" aria-hidden="true"></span>
            ${escapeHtml(oneClickAssetTypeLabel(type))}
          </button>
        `).join("")}
      </div>
      <div class="one-click-assets-status">
        <strong>DeepSeek v4-pro</strong>
        <span>找出资产会按勾选类型并行分析当前项目剧本；窗口关闭后任务仍会继续。</span>
      </div>
      <div class="form-row">
        <button type="button" class="primary-button" data-action="one-click-submit">找出资产</button>
        <button type="button" class="outline-pill" data-action="one-click-generate-all-assets">生成全部资产</button>
      </div>
    </section>
  `;
}

function renderAssetPicker() {
  const project = getProject();
  const assets = pickerTab === "project" ? project?.assets || [] : state.publicAssets;
  return `
    <div class="picker-tabs">
      <button class="${pickerTab === "project" ? "active" : ""}" data-action="picker-tab" data-tab="project">项目资产库</button>
      <button class="${pickerTab === "public" ? "active" : ""}" data-action="picker-tab" data-tab="public">公共资产库</button>
      <span>生成引用已选 ${selectedAssetIds.length}</span>
      ${pagination()}
    </div>
    <div class="asset-grid-strict picker-grid">
      ${assets.map((asset) => renderPickerAsset(asset)).join("")}
    </div>
    <button class="outline-pill picker-add" data-action="apply-asset-picker">添加到当前生成</button>
  `;
}

function renderStashAssetPicker() {
  const project = getProject();
  const assets = [...(project?.assets || []), ...state.publicAssets].filter((asset) => assetEpisodeImage(asset));
  return `
    <div class="asset-grid-strict picker-grid">
      ${assets.map((asset) => {
        const image = assetEpisodeImage(asset);
        return `
        <button class="strict-card asset-card picker-asset" data-action="stash-add-asset" data-id="${asset.id}">
          <div class="asset-image"><img src="${escapeHtml(image.url)}" alt="${escapeHtml(asset.name)}" /></div>
          <footer><strong>${escapeHtml(asset.name)}</strong><span>${escapeHtml(assetLabels[asset.type] || asset.type)}</span></footer>
        </button>
      `;
      }).join("") || empty("暂无可导入图片资产")}
    </div>
  `;
}

function renderPickerAsset(asset) {
  const selected = selectedAssetIds.includes(asset.id);
  const images = assetImages(asset);
  const cover = assetEpisodeImage(asset);
  return `
    <button class="strict-card asset-card picker-asset ${selected ? "selected" : ""} ${images.length > 1 ? "stacked" : ""}" data-action="toggle-pick-asset" data-id="${asset.id}">
      <div class="asset-image">${cover ? `<img src="${escapeHtml(cover.url)}" alt="${escapeHtml(asset.name)}" />${images.length > 1 ? `<span class="asset-stack-count">${images.length}</span>` : ""}` : ""}</div>
      <footer><strong>${escapeHtml(asset.name)}</strong><span>${selected ? "已选" : `${assetLabels[asset.type] || asset.type}${images.length > 1 ? ` · ${images.length}图` : ""}`}</span></footer>
    </button>
  `;
}

function formatEpisodeRanges(episodes = []) {
  const numbers = [...new Set((Array.isArray(episodes) ? episodes : [])
    .map((item) => Number(String(item).match(/\d+/)?.[0] || 0))
    .filter((item) => item > 0))]
    .sort((a, b) => a - b);
  const ranges = [];
  for (const value of numbers) {
    const last = ranges[ranges.length - 1];
    if (last && value === last.end + 1) {
      last.end = value;
    } else {
      ranges.push({ start: value, end: value });
    }
  }
  return ranges.map((range) => range.start === range.end ? `第${range.start}集` : `第${range.start}-${range.end}集`).join("、");
}

function renderRoleDetailFields(asset, project) {
  const profile = roleProfile(asset, project);
  const styleOptions = ["真人写实", "3DCG", "二维动画", "自定义"];
  return `
    <section class="typed-asset-detail role-profile-fields ${profile.stylePreset === "自定义" ? "custom-style-active" : ""}">
      <header><strong>形象提示词</strong><span>用于生成资产，不含名称、人设、标签</span></header>
      <label>性别<input name="roleGender" data-live-field value="${escapeHtml(profile.gender)}" placeholder="男 / 女 / 未知" /></label>
      <label>年龄<input name="roleAge" data-live-field value="${escapeHtml(profile.age)}" placeholder="视觉年龄" /></label>
      <label>人种<select name="roleEthnicity" data-live-field>
        ${["亚洲人", "欧美人"].map((item) => `<option value="${item}" ${profile.ethnicity === item ? "selected" : ""}>${item}</option>`).join("")}
      </select></label>
      <label>风格<select name="roleStylePreset" data-live-field>
        ${styleOptions.map((item) => `<option value="${item}" ${profile.stylePreset === item ? "selected" : ""}>${item}</option>`).join("")}
      </select></label>
      <label class="full custom-style-row">自定义风格<input name="roleCustomStyle" data-live-field value="${escapeHtml(profile.customStyle)}" placeholder="选择自定义时填写风格词汇" /></label>
      <label class="full">形象描述<textarea name="roleAppearance" data-live-field placeholder="五官、发型、体型、气质等">${escapeHtml(profile.appearance)}</textarea></label>
      <label class="full">服饰<textarea name="roleClothing" data-live-field placeholder="服装、配饰、材质、颜色等">${escapeHtml(profile.clothing)}</textarea></label>
    </section>
  `;
}

function renderSceneDetailFields(asset) {
  const data = asset?.autoAsset && typeof asset.autoAsset === "object" ? asset.autoAsset : {};
  return `
    <section class="typed-asset-detail">
      <header><strong>场景详情</strong><span>用于场景资产整理和后续场景图生成</span></header>
      <label class="full">主要情节<textarea name="scenePlot" placeholder="场景承载的主要剧情">${escapeHtml(data.plot || "")}</textarea></label>
      <label>出现集数<input name="sceneEpisodes" value="${escapeHtml(formatEpisodeRanges(data.episodes))}" placeholder="例：1、2、5" /></label>
      <label>内外<input name="sceneInteriorExterior" value="${escapeHtml(data.interiorExterior || "")}" placeholder="内景 / 外景" /></label>
      <label>日夜<input name="sceneDayNight" value="${escapeHtml(data.dayNight || "")}" placeholder="日 / 夜" /></label>
      <label class="full">场景描述<textarea name="sceneDescription" placeholder="空间结构、环境氛围、陈设、时代地域特征">${escapeHtml(data.sceneDescription || "")}</textarea></label>
    </section>
  `;
}

function renderPropDetailFields(asset) {
  const data = asset?.autoAsset && typeof asset.autoAsset === "object" ? asset.autoAsset : {};
  return `
    <section class="typed-asset-detail">
      <header><strong>道具详情</strong><span>用于道具资产整理和后续道具图生成</span></header>
      <label class="full">主要作用<textarea name="propFunction" placeholder="道具在剧情中的作用">${escapeHtml(data.function || "")}</textarea></label>
      <label>出现集数<input name="propEpisodes" value="${escapeHtml(formatEpisodeRanges(data.episodes))}" placeholder="例：1、2、5" /></label>
      <label>关联<input name="propRelation" value="${escapeHtml(data.relation || "")}" placeholder="关联角色、场景或事件" /></label>
      <label class="full">外形描述<textarea name="propShape" placeholder="形状、材质、颜色、尺寸、磨损状态等">${escapeHtml(data.shape || "")}</textarea></label>
    </section>
  `;
}

function renderTypedAssetDetailFields(asset, project) {
  if (asset.type === "role") return renderRoleDetailFields(asset, project);
  if (asset.type === "scene") return renderSceneDetailFields(asset);
  if (asset.type === "prop") return renderPropDetailFields(asset);
  return "";
}

function renderAssetDetailOverview(project, asset, usage, images) {
  const data = asset?.autoAsset && typeof asset.autoAsset === "object" ? asset.autoAsset : {};
  const isRole = asset.type === "role";
  const draft = modal?.basicDraft || {};
  const nameValue = "name" in draft ? draft.name : asset.name;
  const persona = "rolePersona" in draft ? draft.rolePersona : (data.persona || asset.description || "");
  const episodeText = "roleEpisodes" in draft ? draft.roleEpisodes : formatEpisodeRanges(data.episodes);
  const tagTextValue = "tags" in draft ? draft.tags : tagText(asset.tags);
  const visibleTags = stringList(tagTextValue);
  const editTags = Boolean(modal?.editTags);
  return `
    <section class="asset-detail-overview">
      <div class="asset-detail-facts">
        <span>${escapeHtml(assetLabels[asset.type] || asset.type)}</span>
        <span>${images.length ? `${images.length} 张图` : "缺图"}</span>
        <span>引用 ${usage.total}</span>
        <span>需求 ${usage.required || 0} / 卡片 ${usage.cards || 0} / 生成 ${usage.records || 0} / 窗口 ${usage.windows || 0} / 暂存 ${usage.stashes || 0}</span>
        <span>${asset.isPublic ? "公共库" : "项目资产"}</span>
        <span>${escapeHtml(asset.compliance || "未检测")}</span>
      </div>
      <div class="asset-overview-grid ${isRole ? "role-overview-grid" : ""}">
        <label>名称<input name="name" data-basic-field value="${escapeHtml(nameValue)}" /></label>
        ${isRole ? "" : `<label>类型<select name="type" data-basic-field>${Object.entries(assetLabels).map(([key, label]) => `<option value="${key}" ${asset.type === key ? "selected" : ""}>${label}</option>`).join("")}</select></label>`}
        ${isRole ? `
          <label>出现集数<input name="roleEpisodes" data-basic-field value="${escapeHtml(episodeText)}" placeholder="例：1、2、5" /></label>
          <label class="full compact-textarea">人设<textarea name="rolePersona" data-basic-field placeholder="人物设定和剧情定位">${escapeHtml(persona)}</textarea></label>
        ` : `
          <label class="full compact-textarea">描述<textarea name="description" data-basic-field>${escapeHtml(asset.description || "")}</textarea></label>
          <label>别名<input name="aliases" data-basic-field value="${escapeHtml(tagText(asset.aliases))}" placeholder="别名，用逗号分隔" /></label>
          <label>标签<input name="tags" data-basic-field value="${escapeHtml(tagTextValue)}" placeholder="标签，用逗号分隔" /></label>
        `}
      </div>
      ${isRole ? `
        <div class="asset-overview-tags">
          ${visibleTags.slice(0, 10).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("") || `<span>暂无标签</span>`}
          <button type="button" data-action="toggle-asset-tags-edit">${editTags ? "收起标签" : "编辑标签"}</button>
        </div>
        ${editTags ? `<label class="asset-tags-editor">标签<input name="tags" data-basic-field value="${escapeHtml(tagTextValue)}" placeholder="标签，用逗号分隔" /></label>` : ""}
      ` : ""}
    </section>
  `;
}

function assetImageSuffix(asset, image) {
  const suffix = String(image?.suffix || "").trim();
  if (suffix) return suffix;
  const title = String(image?.title || "").trim();
  const name = String(asset?.name || "").trim();
  if (name && title.startsWith(name)) return title.slice(name.length).replace(/^[-_\s：:]+/, "").trim();
  return "";
}

function assetImageDisplayName(asset, image) {
  const suffix = assetImageSuffix(asset, image);
  return suffix ? `${asset.name}-${suffix}` : asset.name;
}

function assetDetailPreviewImage(asset, images = assetImages(asset)) {
  const selectedUrl = modal?.type === "asset-detail" && modal.assetId === asset?.id ? modal.previewImageUrl : "";
  return images.find((image) => image.url === selectedUrl) || images[0] || null;
}

function renderProfileAssetMedia(projectId, asset, images, historyImages, cover, options = {}) {
  const dropLabel = options.dropLabel || "角色形象";
  const variantTitle = options.variantTitle || "全部形象";
  const emptyText = options.emptyText || "双击空白区域上传，或拖拽图片到窗口";
  const legacyDropAttr = asset.type === "role" ? " data-role-asset-drop" : "";
  const pendingGenerations = Array.isArray(options.pendingGenerations)
    ? options.pendingGenerations
    : options.pendingGeneration
      ? [options.pendingGeneration]
      : [];
  const pendingGeneration = pendingGenerations[0] || null;
  const displayCount = images.length + pendingGenerations.length;
  const showPendingInMain = Boolean(pendingGeneration && !cover);
  const isFailedPreview = showPendingInMain && pendingGeneration?.status === "failed";
  const mainElapsed = showPendingInMain ? formatElapsedTime(pendingGeneration.startedAt) : "";
  return `
    <aside class="asset-detail-media role-asset-media" data-asset-image-drop${legacyDropAttr} data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-upload-label="${escapeHtml(dropLabel)}">
      <section class="role-main-image-section">
        <button type="button" class="asset-detail-image ${showPendingInMain ? `pending-generation-preview ${isFailedPreview ? "failed" : ""}` : ""}" ${showPendingInMain ? `disabled title="${isFailedPreview ? "生成失败" : `正在生成${escapeHtml(dropLabel)}`}"` : cover ? `data-asset-image-url="${escapeHtml(cover.url)}" data-image-scope="active" data-double-action="open-result-image" data-url="${escapeHtml(cover.url)}" title="双击查看原图，右键更多操作"` : `title="双击空白区域上传本地图片"`}>
          ${showPendingInMain ? (isFailedPreview ? renderFailedGenerationVisual(pendingGeneration.type || "image") : renderPendingGenerationVisual(pendingGeneration.type || "image")) : cover ? `<img src="${escapeHtml(cover.url)}" alt="${escapeHtml(asset.name)}" />` : `<span>双击或拖拽上传</span>`}
          ${showPendingInMain && mainElapsed ? `<span class="generation-wait-time">${escapeHtml(mainElapsed)}</span>` : ""}
        </button>
      </section>
      <section class="role-variant-section">
        <header><strong>${escapeHtml(variantTitle)}</strong><span>${images.length} 张${pendingGenerations.length ? ` · ${pendingGenerations.filter((item) => item.status === "failed").length ? "失败" : "生成中"} ${pendingGenerations.length}` : ""}</span></header>
        <div class="role-variant-grid">
          ${pendingGenerations.map((item, index) => `
            <article class="role-variant-card pending-preview ${item.status === "failed" ? "failed" : ""} ${!cover && index === 0 ? "selected" : ""}">
              <button type="button" disabled title="${escapeHtml(item.prompt || item.title || (item.status === "failed" ? "生成失败" : "生成中"))}">
                ${item.status === "failed" ? renderFailedGenerationVisual(item.type || "image") : renderPendingGenerationVisual(item.type || "image")}
                ${formatElapsedTime(item.startedAt) ? `<span class="generation-wait-time compact">${escapeHtml(formatElapsedTime(item.startedAt))}</span>` : ""}
              </button>
              <span class="role-variant-pending-label">${item.status === "failed" ? "失败" : "生成中"}</span>
              <input value="${escapeHtml(item.title || (item.status === "failed" ? "生成失败" : "等待 API 返回"))}" disabled />
            </article>
          `).join("")}
          ${images.map((image, index) => `
            <article class="role-variant-card ${index === 0 ? "primary" : ""} ${cover?.url === image.url ? "selected" : ""}" draggable="true" data-asset-image-card data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">
              <button type="button" data-action="preview-asset-image" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}" data-asset-image-url="${escapeHtml(image.url)}" data-image-scope="active" title="预览形象">
                <img src="${escapeHtml(image.url)}" alt="${escapeHtml(assetImageDisplayName(asset, image))}" />
              </button>
              <label><span>${escapeHtml(asset.name)}-</span><input data-image-meta-field data-meta-key="suffix" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}" value="${escapeHtml(assetImageSuffix(asset, image))}" placeholder="后缀" /></label>
              <input data-image-meta-field data-meta-key="note" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}" value="${escapeHtml(image.note || "")}" placeholder="备注" />
            </article>
          `).join("")}
          ${displayCount ? "" : `<div class="role-variant-empty">${escapeHtml(emptyText)}</div>`}
        </div>
      </section>
      ${renderAssetHistoryGallery(historyImages)}
    </aside>
  `;
}

function renderRoleAssetMedia(projectId, asset, images, historyImages, cover, options = {}) {
  return renderProfileAssetMedia(projectId, asset, images, historyImages, cover, options);
}

function renderSceneAssetMedia(projectId, asset, images, historyImages, cover, options = {}) {
  return renderProfileAssetMedia(projectId, asset, images, historyImages, cover, {
    dropLabel: "场景角度",
    variantTitle: "全部角度",
    emptyText: "双击空白区域上传，或拖拽场景图到窗口",
    ...options
  });
}

function renderAssetDetailSecondaryAction(project, asset, cover, isGenerating, canGenerateOutfit) {
  if (asset.type === "role") {
    return `<button type="button" class="outline-pill" data-action="generate-role-outfit" data-project="${project.id}" data-id="${asset.id}" data-has-image="${cover?.url ? "true" : "false"}" ${canGenerateOutfit && !isGenerating ? "" : "disabled"}>生成换装</button>`;
  }
  if (asset.type === "scene") {
    return `<button type="button" class="outline-pill" data-action="generate-scene-multi-angle" data-project="${project.id}" data-id="${asset.id}" ${isGenerating ? "disabled" : ""}>生成多角度</button>`;
  }
  return `<button type="button" class="outline-pill" data-action="upload-asset-image" data-project="${project.id}" data-id="${asset.id}">上传多图</button>`;
}

function renderAssetDetail() {
  const project = state.projects.find((item) => item.id === modal.projectId);
  const asset = project?.assets.find((item) => item.id === modal.assetId);
  if (!asset) return empty("资产不存在");
  const usage = buildAssetUsageMap(project)[asset.id] || createAssetUsage();
  const images = assetImages(asset);
  const historyImages = assetHistoryImages(asset);
  const isRole = asset.type === "role";
  const isScene = asset.type === "scene";
  const usesProfileFrame = isRole || isScene;
  const pendingGenerations = usesProfileFrame ? pendingAssetGenerations(project.id, project, asset) : [];
  const isGenerating = generatingAssetIds.has(asset.id);
  const primaryImage = images[0];
  const cover = usesProfileFrame ? assetDetailPreviewImage(asset, images) : primaryImage;
  const profile = roleProfile(asset, project);
  const canGenerateOutfit = Boolean(isRole && primaryImage?.url && String(profile.clothing || "").trim());
  return `
    <form class="modal-form asset-detail-form" data-action="update-asset" data-project="${project.id}" data-id="${asset.id}" ${usesProfileFrame ? "data-asset-image-drop" : ""} ${isRole ? "data-role-asset-drop" : ""} data-upload-label="${isScene ? "场景角度" : "角色形象"}">
      <div class="asset-detail-layout">
        ${isRole ? renderRoleAssetMedia(project.id, asset, images, historyImages, cover, { pendingGenerations }) : isScene ? renderSceneAssetMedia(project.id, asset, images, historyImages, cover, { pendingGenerations }) : `
        <aside class="asset-detail-media">
          <button type="button" class="asset-detail-image" ${cover ? `data-asset-image-url="${escapeHtml(cover.url)}" data-image-scope="active" data-double-action="open-result-image" data-url="${escapeHtml(cover.url)}" title="双击查看原图，右键更多操作"` : ""}>${cover ? `<img src="${escapeHtml(cover.url)}" alt="${escapeHtml(asset.name)}" />` : "待上传"}</button>
          ${renderAssetDetailGallery(project.id, asset, images)}
        </aside>
        `}
        <section class="asset-detail-panel">
          ${renderAssetDetailOverview(project, asset, usage, images)}
          ${renderTypedAssetDetailFields(asset, project)}
          ${usesProfileFrame ? "" : `
          <textarea name="note" placeholder="制作备注">${escapeHtml(asset.note || "")}</textarea>
          <div class="form-row asset-detail-state-row">
            <select name="favorite"><option value="false" ${asset.favorite ? "" : "selected"}>普通资产</option><option value="true" ${asset.favorite ? "selected" : ""}>收藏资产</option></select>
            <select name="libraryStatus"><option value="active" ${asset.libraryStatus === "archived" ? "" : "selected"}>正常入库</option><option value="archived" ${asset.libraryStatus === "archived" ? "selected" : ""}>归档隐藏</option></select>
          </div>
          `}
          <div class="asset-detail-actions">
            <button type="button" class="primary-button" data-action="generate-auto-asset-image" data-project="${project.id}" data-id="${asset.id}" ${isGenerating ? "disabled" : ""}>${isGenerating ? "生成中..." : "生成资产"}</button>
            ${renderAssetDetailSecondaryAction(project, asset, primaryImage, isGenerating, canGenerateOutfit)}
          </div>
        </section>
      </div>
    </form>
  `;
}

function renderAssetHistoryGallery(historyImages = []) {
  if (!historyImages.length) return "";
  const projectId = modal?.projectId || activeProjectId;
  const assetId = modal?.assetId || "";
  return `
    <details class="asset-history-panel">
      <summary><strong>历史资产</strong><span>${historyImages.length} 张</span></summary>
      <div class="asset-history-grid">
        ${historyImages.map((image) => `
          <article data-asset-image-url="${escapeHtml(image.url)}" data-image-scope="history">
            <button type="button" data-action="restore-asset-history-image" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(assetId)}" data-url="${escapeHtml(image.url)}" title="恢复到当前形象">
              <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.title)}" />
            </button>
            <span>${escapeHtml(formatTime(image.replacedAt) || "历史版本")}</span>
          </article>
        `).join("")}
      </div>
    </details>
  `;
}

function renderGenerationResultDetail() {
  const project = state.projects.find((item) => item.id === (modal.projectId || activeProjectId)) || getProject();
  const record = project?.generationRecords?.find((item) => item.id === modal.recordId);
  if (!record) return empty("生成记录不存在");
  const type = generationRecordType(record);
  const urls = resultUrls(record);
  const activeIndex = Math.max(0, Math.min(Number(modal.resultIndex || 0), Math.max(0, urls.length - 1)));
  const activeUrl = urls[activeIndex] || "";
  const statusClass = resultStatusClass(record);
  const status = record.status || record.providerStatus || "已记录";
  const title = record.title || (type === "text" ? "文本结果" : type === "video" ? "视频结果" : "生成图片");
  const content = record.content || record.error || record.prompt || "";
  const prompt = record.prompt || "";
  const detailText = content || title;
  const typeLabel = { image: "图片", video: "视频", text: "文本" }[type] || "生成";
  const previewHtml = activeUrl
    ? renderGenerationMediaPreview(type, activeUrl, title, { controls: type === "video", autoplay: type === "video", eager: true })
    : (isVisualGenerationType(type) && statusClass === "running"
      ? renderPendingGenerationVisual(type)
      : `<div class="result-detail-placeholder">${escapeHtml(type === "text" ? detailText : status)}</div>`);
  return `
    <div class="result-detail-body">
      <section class="result-detail-preview ${statusClass} type-${type}">
        ${previewHtml}
      </section>
      ${urls.length > 1 ? `
        <div class="result-detail-strip">
          ${urls.map((url, index) => `
            <button type="button" class="${index === activeIndex ? "active" : ""}" data-action="open-result-detail" data-project-id="${escapeHtml(project.id)}" data-record-id="${escapeHtml(record.id)}" data-result-index="${index}">
              ${renderGenerationMediaPreview(type, url, `${title} ${index + 1}`)}
            </button>
          `).join("")}
        </div>
      ` : ""}
      <section class="result-detail-info">
        <header>
          <strong>${escapeHtml(title)}</strong>
          <span class="${escapeHtml(statusClass)}">${escapeHtml(status)}</span>
        </header>
        <div class="result-meta">
          <span>${escapeHtml(typeLabel)}</span>
          ${record.model ? `<span>${escapeHtml(record.model)}</span>` : ""}
          ${record.aspectRatio ? `<span>${escapeHtml(record.aspectRatio)}</span>` : ""}
          ${record.imageSize ? `<span>${escapeHtml(record.imageSize)}</span>` : ""}
          ${record.duration ? `<span>${escapeHtml(record.duration)}s</span>` : ""}
          ${record.progress ? `<span>${Number(record.progress)}%</span>` : ""}
          <span>${escapeHtml(formatTime(record.createdAt))}</span>
        </div>
        ${detailText ? `<pre>${escapeHtml(detailText)}</pre>` : ""}
        <footer class="result-actions">
          ${prompt ? `<button type="button" data-action="copy-result-prompt" data-prompt="${escapeHtml(prompt)}">复制提示词</button>` : ""}
          ${detailText ? `<button type="button" data-action="copy-result-content" data-content="${escapeHtml(detailText)}">复制内容</button>` : ""}
          ${prompt ? `<button type="button" data-action="reuse-result-prompt" data-result-type="${escapeHtml(type)}" data-prompt="${escapeHtml(prompt)}">回填提示词</button>` : ""}
          ${activeUrl ? `<button type="button" data-action="open-result-image" data-url="${escapeHtml(activeUrl)}">打开原图</button>` : ""}
        </footer>
      </section>
    </div>
  `;
}

function renderAssetDetailGallery(projectId, asset, images = assetImages(asset)) {
  if (!images.length) return "";
  const defaultUrl = episodeAssetDefaultUrl(asset.id);
  return `
    <section class="asset-detail-gallery">
      ${images.map((image, index) => `
        <article class="${asset.imageUrl === image.url ? "primary" : ""} ${defaultUrl === image.url ? "episode-default" : ""}">
          <img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.title || asset.name)}" />
          <span>${escapeHtml(image.title || `图 ${index + 1}`)}</span>
          <div>
            <button type="button" data-action="set-asset-primary-image" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">主图</button>
            <button type="button" data-action="set-episode-asset-default" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">本集默认</button>
            <button type="button" data-action="add-asset-image-reference" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}">加入生成</button>
            <button type="button" data-action="remove-asset-image" data-project="${escapeHtml(projectId)}" data-id="${escapeHtml(asset.id)}" data-url="${escapeHtml(image.url)}" ${images.length <= 1 ? "disabled" : ""}>删除</button>
          </div>
        </article>
      `).join("")}
    </section>
  `;
}

function pagination() {
  return `<div class="pagination"><button>&lt;</button><button class="active">1</button><button>2</button><button>3</button><button>4</button><button>&gt;</button></div>`;
}

function empty(text) {
  return `<div class="empty">${escapeHtml(text)}</div>`;
}

function formatBytes(value) {
  const bytes = Number(value || 0);
  if (!bytes) return "文本";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formDataObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function oneClickAssetTypeLabel(type) {
  return { role: "角色", scene: "场景", prop: "道具" }[type] || type;
}

function normalizedOneClickAssetTypes(types = oneClickAssetTypes) {
  return uniqueStrings(types).filter((type) => ["role", "scene", "prop"].includes(type));
}

function currentOneClickAssetTypes(root = document) {
  const scope = root?.querySelectorAll ? root : document;
  const selected = [...scope.querySelectorAll(
    '.one-click-option-grid [data-action="one-click-toggle-type"].active, .one-click-option-grid [data-action="one-click-toggle-type"][aria-pressed="true"]'
  )].map((button) => button.dataset.type || "");
  return normalizedOneClickAssetTypes(selected);
}

async function runOneClickAssetFind(types) {
  const selectedTypes = normalizedOneClickAssetTypes(types);
  if (!selectedTypes.length) {
    toast("请至少勾选一种资产类型");
    return;
  }
  oneClickAssetTypes = selectedTypes;
  const monitorIds = selectedTypes.map((type) => startApiMonitorRequest({
    projectId: activeProjectId,
    endpoint: `/api/projects/${activeProjectId}/assets/one-click`,
    type: "text",
    title: `一键资产：${oneClickAssetTypeLabel(type)}提取`,
    model: "deepseek-v4-pro",
    prompt: `找出${oneClickAssetTypeLabel(type)}资产`
  }));
  toast(`开始并行分析：${selectedTypes.map(oneClickAssetTypeLabel).join("、")}`);
  render();
  try {
    const result = await api(`/api/projects/${activeProjectId}/assets/one-click`, { method: "POST", body: { types: selectedTypes, selectedTypes, currentAssetType: assetFilter, action: "find" } });
    await refreshFrom(result);
    const info = result.oneClickAssets || {};
    const summaryText = (info.summaries || []).map((item) => `${oneClickAssetTypeLabel(item.type)} 新建${item.created || 0}/更新${item.updated || 0}`).join("；");
    const failedText = info.failedTypes?.length ? `；失败：${info.failedTypes.map((item) => item.label || oneClickAssetTypeLabel(item.type)).join("、")}` : "";
    toast(`已找出资产：${summaryText || `新建 ${info.created || 0}，更新 ${info.updated || 0}`}${failedText}`);
  } catch (error) {
    toast(error.message || "一键资产分析失败");
  } finally {
    monitorIds.forEach(finishApiMonitorRequest);
    render();
  }
}

async function generateAutoAssetImage(project, asset) {
  const auto = asset.autoAsset || {};
  const prompt = [
    `为漫剧角色资产生成首张定妆图：${asset.name}`,
    auto.imagePrompt || "",
    asset.description ? `人设：${asset.description}` : "",
    "清晰正面半身或七分身，五官稳定，服装完整，背景简洁，写实真人风格，便于后续保持角色一致。"
  ].filter(Boolean).join("\n");
  return api("/api/image-generate", {
    method: "POST",
    body: {
      projectId: project.id,
      targetAssetId: asset.id,
      title: `${asset.name} 资产图`,
      prompt,
      model: state.settings.imageModel,
      aspectRatio: project.aspectRatio || state.settings.defaultAspectRatio || "16:9",
      count: 1
    }
  });
}

function supportedProjectFiles(files) {
  return [...(files || [])].filter((file) => {
    const name = String(file.name || "").toLowerCase();
    return /\.(doc|docx|txt)$/.test(name) || ["text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.type);
  });
}

function dataTransferHasProjectScriptFiles(dataTransfer) {
  if (!dataTransfer) return false;
  const files = [...(dataTransfer.files || [])];
  if (files.length) return supportedProjectFiles(files).length > 0;
  const items = [...(dataTransfer.items || [])];
  return items.some((item) => item.kind === "file" && ["text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ""].includes(String(item.type || "")));
}

function scriptDocumentFiles(form) {
  return supportedProjectFiles(form.elements.documents?.files || []);
}

function updateProjectUploadLabel(input) {
  const label = input.closest("[data-script-drop]")?.querySelector("[data-upload-label]");
  if (!label) return;
  const files = scriptDocumentFiles(input.form);
  label.textContent = files.length ? files[0].name : "未选择文件";
}

function decodeXmlEntities(value) {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = String(value || "");
  return textarea.value;
}

function zipEntryInfo(buffer, entryName) {
  const view = new DataView(buffer);
  const minEocd = 22;
  const maxSearch = Math.max(0, buffer.byteLength - 0xffff - minEocd);
  let eocd = -1;
  for (let index = buffer.byteLength - minEocd; index >= maxSearch; index -= 1) {
    if (view.getUint32(index, true) === 0x06054b50) {
      eocd = index;
      break;
    }
  }
  if (eocd < 0) return null;
  const centralSize = view.getUint32(eocd + 12, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  let cursor = centralOffset;
  const end = Math.min(buffer.byteLength, centralOffset + centralSize);
  const decoder = new TextDecoder();
  while (cursor + 46 <= end && view.getUint32(cursor, true) === 0x02014b50) {
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, cursor + 46, nameLength));
    if (name === entryName && view.getUint32(localOffset, true) === 0x04034b50) {
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      return { method, dataStart, compressedSize };
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

async function inflateZipEntry(buffer, entry) {
  const compressed = buffer.slice(entry.dataStart, entry.dataStart + entry.compressedSize);
  if (entry.method === 0) return compressed;
  if (entry.method !== 8 || typeof DecompressionStream === "undefined") return null;
  for (const format of ["deflate-raw", "deflate"]) {
    try {
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream(format));
      return await new Response(stream).arrayBuffer();
    } catch {
      // Try the next browser-supported deflate wrapper.
    }
  }
  return null;
}

async function docxTextFromArrayBuffer(buffer) {
  const entry = zipEntryInfo(buffer, "word/document.xml");
  if (!entry) return "";
  const xmlBuffer = await inflateZipEntry(buffer, entry);
  if (!xmlBuffer) return "";
  const xml = new TextDecoder("utf-8").decode(xmlBuffer);
  return decodeXmlEntities(xml
    .replace(/<w:tab[^>]*\/>/g, "\t")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n"))
    .trim();
}

function legacyDocTextFromArrayBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  const latin = new TextDecoder("latin1").decode(bytes);
  const utf16 = new TextDecoder("utf-16le").decode(bytes);
  const parts = [
    ...(utf16.match(/[\u4e00-\u9fffA-Za-z0-9，。！？、“”‘’：；（）《》【】\s]{12,}/g) || []),
    ...(latin.match(/[A-Za-z0-9\u00a0-\u00ff ,.;:'"!?()[\]\r\n-]{18,}/g) || [])
  ];
  return parts.map((item) => item.replace(/\s{3,}/g, "\n").trim()).filter(Boolean).slice(0, 200).join("\n\n").trim();
}

async function textFromProjectFile(file) {
  if (!file) return "";
  if (file.type === "text/plain" || /\.txt$/i.test(file.name || "")) return file.text();
  if (/\.docx$/i.test(file.name || "") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return docxTextFromArrayBuffer(await file.arrayBuffer());
  }
  if (/\.doc$/i.test(file.name || "") || file.type === "application/msword") {
    return legacyDocTextFromArrayBuffer(await file.arrayBuffer());
  }
  return "";
}

function readTextFile(file) {
  return textFromProjectFile(file).catch(() => "");
}

async function parseProjectScriptFileOnServer(file) {
  if (!file) return "";
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/script-text", {
    method: "POST",
    credentials: "same-origin",
    body
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "剧本解析失败");
  return data.content || "";
}

async function projectScriptDocumentPayload(file) {
  const note = (await readTextFile(file)) || (await parseProjectScriptFileOnServer(file));
  return {
    type: "script",
    name: file.name || "剧本文档",
    originalName: file.name || "剧本文档",
    fileName: file.name || "剧本文档",
    mimeType: file.type || "",
    fileSize: file.size || 0,
    note,
    content: note
  };
}

async function projectFormBody(form) {
  const body = formDataObject(form);
  delete body.documents;
  const files = scriptDocumentFiles(form);
  body.uploadedDocuments = [];
  if (files[0]) {
    body.uploadedDocuments.push(await projectScriptDocumentPayload(files[0]));
  }
  return body;
}

function startGenerationPreview(type, cacheId, body = {}) {
  generationPreviewByWindow[cacheId] = {
    cacheId,
    clientPreviewId: body.clientPreviewId || cacheId,
    type,
    status: "pending",
    projectId: body.projectId || activeProjectId,
    targetAssetId: body.targetAssetId || "",
    title: body.title || body.taskType || "",
    prompt: body.prompt || body.title || "",
    model: body.model || "",
    startedAt: nowClientTime()
  };
}

function assetGenerationCacheId(projectId, assetId, action = "image") {
  return `asset:${projectId}:${assetId}:${action}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
}

function startAssetGenerationCooldown(assetId) {
  if (!assetId) return;
  generatingAssetIds.add(assetId);
  if (assetGenerationCooldownTimers[assetId]) clearTimeout(assetGenerationCooldownTimers[assetId]);
  assetGenerationCooldownTimers[assetId] = setTimeout(() => {
    delete assetGenerationCooldownTimers[assetId];
    generatingAssetIds.delete(assetId);
    if (state) render();
  }, 2000);
}

function finishGenerationPreview(type, cacheId, project = getProject()) {
  const record = latestGenerationRecord(project, type);
  const previous = generationPreviewByWindow[cacheId] || {};
  generationPreviewByWindow[cacheId] = {
    ...previous,
    type,
    status: record ? "done" : "failed",
    recordId: record?.id || "",
    error: record ? "" : "接口已返回，但没有找到生成记录。"
  };
}

function failGenerationPreview(type, cacheId, error) {
  const previous = generationPreviewByWindow[cacheId] || {};
  generationPreviewByWindow[cacheId] = {
    ...previous,
    type,
    status: "failed",
    error: error?.message || String(error || "生成失败")
  };
}

function getSelectedAssets(project = getProject()) {
  const allAssets = [...(project?.assets || []), ...(state?.publicAssets || [])];
  return selectedAssetIds.map((assetId) => allAssets.find((asset) => asset.id === assetId)).filter(Boolean);
}

function uniqueStrings(items) {
  const list = Array.isArray(items) ? items : stringList(items);
  return [...new Set(list.map((item) => String(item || "").trim()).filter(Boolean))];
}

function normalizeWindowReferenceImages(images = []) {
  return (Array.isArray(images) ? images : [])
    .map((item) => {
      if (typeof item === "string") return { url: item, title: "参考图" };
      return {
        url: item?.url || item?.src || "",
        title: item?.title || item?.name || "参考图"
      };
    })
    .filter((item) => item.url);
}

function normalizeWindowAssetImageRefs(refs = []) {
  return (Array.isArray(refs) ? refs : [])
    .map((item) => ({
      assetId: String(item?.assetId || "").trim(),
      url: item?.url || item?.src || "",
      title: item?.title || item?.name || "资产图"
    }))
    .filter((item) => item.assetId && item.url);
}

function assetsByIds(assetIds = [], project = getProject()) {
  const allAssets = [...(project?.assets || []), ...(state?.publicAssets || [])];
  return uniqueStrings(assetIds).map((assetId) => allAssets.find((asset) => asset.id === assetId)).filter(Boolean);
}

function selectGenerationAssetIds(assetIds = []) {
  selectedAssetIds = uniqueStrings([...selectedAssetIds, ...assetIds]);
}

function windowReferenceAssetIds(draft = {}) {
  const excluded = new Set(uniqueStrings(draft.excludedReferenceAssetIds));
  return uniqueStrings([
    ...selectedAssetIds.filter((assetId) => !excluded.has(assetId)),
    ...(draft.referenceAssetIds || []).filter((assetId) => !excluded.has(assetId))
  ]);
}

function windowReferenceAssets(project = getProject(), draft = {}) {
  const allAssets = [...(project?.assets || []), ...(state?.publicAssets || [])];
  const ids = windowReferenceAssetIds(draft);
  return ids.map((assetId) => allAssets.find((asset) => asset.id === assetId && assetImages(asset).length)).filter(Boolean);
}

function windowReferenceAssetImageRefs(project = getProject(), draft = {}) {
  const refs = normalizeWindowAssetImageRefs(draft.referenceAssetImages);
  const explicit = new Set(refs.map((item) => item.assetId));
  windowReferenceAssets(project, draft).forEach((asset) => {
    if (explicit.has(asset.id)) return;
    const ref = assetImageRef(asset);
    if (ref) refs.push(ref);
  });
  const seen = new Set();
  return refs.filter((ref) => {
    const key = `${ref.assetId}:${ref.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function windowReferenceImageUrls(draft = {}) {
  return normalizeWindowReferenceImages(draft.referenceImages).map((item) => item.url);
}

function windowReferencePayload(cacheId) {
  const draft = getWindowDraft(cacheId);
  const assetImageRefs = windowReferenceAssetImageRefs(getProject(), draft);
  const assetIds = uniqueStrings([...windowReferenceAssetIds(draft), ...assetImageRefs.map((item) => item.assetId)])
    .filter((assetId) => assetsByIds([assetId]).some((asset) => assetImages(asset).length));
  return {
    assetIds,
    assetImageRefs,
    images: windowReferenceImageUrls(draft)
  };
}

function addWindowReferenceAssetIds(cacheId, assetIds = [], options = {}) {
  const ids = uniqueStrings(assetIds);
  if (!ids.length) return 0;
  if (options.select !== false) selectGenerationAssetIds(ids);
  if (!cacheId) return ids.length;
  const draft = getWindowDraft(cacheId);
  const nextIds = uniqueStrings([...(draft.referenceAssetIds || []), ...ids]);
  const added = new Set(ids);
  setWindowDraft(cacheId, {
    referenceAssetIds: nextIds,
    excludedReferenceAssetIds: uniqueStrings(draft.excludedReferenceAssetIds).filter((assetId) => !added.has(assetId))
  });
  return ids.length;
}

function addWindowReferenceImages(cacheId, images = []) {
  if (!cacheId) return;
  const draft = getWindowDraft(cacheId);
  const previous = normalizeWindowReferenceImages(draft.referenceImages);
  const next = [...previous];
  normalizeWindowReferenceImages(images).forEach((item) => {
    if (!next.some((candidate) => candidate.url === item.url)) next.push(item);
  });
  setWindowDraft(cacheId, { referenceImages: next.slice(-8) });
}

function addWindowAssetImageRefs(cacheId, refs = []) {
  const incoming = normalizeWindowAssetImageRefs(refs);
  if (!incoming.length) return 0;
  selectGenerationAssetIds(incoming.map((item) => item.assetId));
  if (!cacheId) return incoming.length;
  const draft = getWindowDraft(cacheId);
  const previous = normalizeWindowAssetImageRefs(draft.referenceAssetImages);
  const next = [...previous];
  incoming.forEach((item) => {
    if (!next.some((candidate) => candidate.assetId === item.assetId && candidate.url === item.url)) next.push(item);
  });
  setWindowDraft(cacheId, {
    referenceAssetIds: uniqueStrings([...(draft.referenceAssetIds || []), ...incoming.map((item) => item.assetId)]),
    referenceAssetImages: next.slice(-12),
    excludedReferenceAssetIds: uniqueStrings(draft.excludedReferenceAssetIds).filter((assetId) => !incoming.some((item) => item.assetId === assetId))
  });
  return incoming.length;
}

function addAssetsToGenerationReferences(cacheId, assetIds = []) {
  const refs = assetsByIds(assetIds).map((asset) => assetImageRef(asset)).filter(Boolean);
  return addWindowAssetImageRefs(cacheId, refs);
}

function addAssetImageToGenerationReferences(cacheId, assetId, url) {
  const asset = assetsByIds([assetId])[0];
  const image = assetImages(asset).find((item) => item.url === url) || assetEpisodeImage(asset);
  return addWindowAssetImageRefs(cacheId, [assetImageRef(asset, image)].filter(Boolean));
}

function currentReferenceCacheId() {
  const modalForm = document.querySelector(".modal-panel .window-form[data-window-id]");
  const focusedForm = document.activeElement?.closest?.(".window-form[data-window-id]");
  const visibleForm = document.querySelector(".generation-workbench[data-window-id], .window-form[data-window-id]");
  return modalForm?.dataset.windowId || focusedForm?.dataset.windowId || visibleForm?.dataset.windowId || "";
}

function removeWindowReferenceAsset(cacheId, assetId) {
  if (!cacheId || !assetId) return;
  const draft = getWindowDraft(cacheId);
  setWindowDraft(cacheId, {
    referenceAssetIds: uniqueStrings(draft.referenceAssetIds).filter((item) => item !== assetId),
    referenceAssetImages: normalizeWindowAssetImageRefs(draft.referenceAssetImages).filter((item) => item.assetId !== assetId),
    excludedReferenceAssetIds: uniqueStrings([...(draft.excludedReferenceAssetIds || []), assetId])
  });
}

function removeWindowReferenceAssetImage(cacheId, assetId, url) {
  if (!cacheId || !assetId || !url) return;
  const draft = getWindowDraft(cacheId);
  const nextImages = normalizeWindowAssetImageRefs(draft.referenceAssetImages).filter((item) => item.assetId !== assetId || item.url !== url);
  const stillReferenced = nextImages.some((item) => item.assetId === assetId);
  setWindowDraft(cacheId, {
    referenceAssetImages: nextImages,
    referenceAssetIds: stillReferenced ? uniqueStrings(draft.referenceAssetIds) : uniqueStrings(draft.referenceAssetIds).filter((item) => item !== assetId),
    excludedReferenceAssetIds: stillReferenced
      ? uniqueStrings(draft.excludedReferenceAssetIds)
      : uniqueStrings([...(draft.excludedReferenceAssetIds || []), assetId])
  });
}

function removeWindowReferenceImage(cacheId, url) {
  if (!cacheId || !url) return;
  const draft = getWindowDraft(cacheId);
  setWindowDraft(cacheId, {
    referenceImages: normalizeWindowReferenceImages(draft.referenceImages).filter((item) => item.url !== url)
  });
}

async function addFilesToWindowReferences(files, cacheId) {
  const images = [];
  for (const file of files.filter((item) => item?.type?.startsWith?.("image/")).slice(0, 8)) {
    images.push({ url: await uploadFile(file), title: file.name || "粘贴图片" });
  }
  addWindowReferenceImages(cacheId, images);
  return images.length;
}

function reusePromptInGenerationWindow(type, prompt) {
  const targetType = ["image", "video", "text"].includes(type) ? type : "image";
  const layout = getGenerationLayout();
  let target = layout.windows.find((item) => item.types.includes(targetType));
  let nextLayout = layout;
  if (!target) {
    target = createGenerationWindow(targetType, { slot: nextGenerationWindowSlot(layout, targetType) });
    nextLayout = { ...layout, windows: [...layout.windows, target] };
    setGenerationLayout(nextLayout);
  }
  const cacheId = windowCacheId(targetType, windowSlotFor(target, targetType));
  setWindowDraft(cacheId, { prompt });
  const windows = nextLayout.windows.map((item) => item.id === target.id ? { ...item, active: targetType, minimized: false } : item);
  setGenerationLayout({ ...nextLayout, windows });
  render();
}

async function editorDataUrl(draft, sourceRect = null) {
  const image = await loadEditorImage(draft.sourceUrl);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  const rect = sourceRect || editorCropRect(draft);
  const sx = Math.round(rect.x * naturalWidth);
  const sy = Math.round(rect.y * naturalHeight);
  const sw = Math.max(1, Math.round(rect.w * naturalWidth));
  const sh = Math.max(1, Math.round(rect.h * naturalHeight));
  const maxSide = 2048;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.filter = editorFilterValue(draft);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  ctx.restore();
  await drawEditorLayers(ctx, draft, canvas.width, canvas.height, rect);
  drawEditorAnnotations(ctx, draft, canvas.width, canvas.height, rect);
  return canvas.toDataURL("image/png");
}

async function createEditorAsset(dataUrl, title, description = "从图片编辑窗口提取") {
  const imageUrl = await uploadDataUrl(dataUrl);
  return api(`/api/projects/${activeProjectId}/assets`, {
    method: "POST",
    body: {
      name: title,
      type: "history",
      description,
      imageUrl
    }
  });
}

async function createEditorAssetFromOutput(output, description = "从图片编辑输出入库") {
  return api(`/api/projects/${activeProjectId}/assets`, {
    method: "POST",
    body: {
      name: `${output.title || "编辑输出"} ${String(output.id || Date.now()).slice(-5)}`,
      type: "history",
      description,
      imageUrl: output.url
    }
  });
}

function findEditorOutput(cacheId, outputId) {
  return getImageEditorDraft(cacheId).outputs.find((item) => item.id === outputId);
}

function outputFromDragPayload(payload) {
  const match = String(payload || "").match(/^editor-output:([^:]+):(.+)$/);
  if (!match) return null;
  const [, cacheId, outputId] = match;
  const output = findEditorOutput(cacheId, outputId);
  return output ? { cacheId, output } : null;
}

function appendEditorOutputs(cacheId, outputs) {
  const draft = getImageEditorDraft(cacheId);
  setImageEditorDraft(cacheId, { outputs: [...draft.outputs, ...outputs].slice(-80) }, { render: true });
}

function setEditorSource(cacheId, sourceUrl, sourceTitle = "编辑图片", options = {}) {
  const current = getImageEditorDraft(cacheId);
  setImageEditorDraft(cacheId, {
    ...defaultImageEditorDraft(),
    outputs: options.keepOutputs === false ? [] : current.outputs,
    sourceUrl,
    sourceTitle
  }, { render: true });
}

function addImageEditorLayers(cacheId, images) {
  const draft = getImageEditorDraft(cacheId);
  const incoming = (images || []).filter((item) => item?.url);
  if (!incoming.length) return 0;
  if (!draft.sourceUrl) {
    const [first, ...rest] = incoming;
    setEditorSource(cacheId, first.url, first.title || "编辑图片");
    if (!rest.length) return 1;
    requestAnimationFrame(() => addImageEditorLayers(cacheId, rest));
    return incoming.length;
  }
  const rect = editorPlacementRect(draft);
  const layers = incoming.map((item, index) => createImageEditorLayer(item.url, item.title || `贴图 ${index + 1}`, rect));
  setImageEditorDraft(cacheId, {
    layers: [...draft.layers, ...layers].slice(-40),
    activeLayerId: layers[layers.length - 1]?.id || draft.activeLayerId,
    mode: "select"
  }, { render: true });
  return layers.length;
}

async function addImageEditorFiles(cacheId, files) {
  const images = [];
  for (const file of [...files].filter((item) => item?.type?.startsWith?.("image/")).slice(0, 12)) {
    images.push({ url: await uploadFile(file), title: file.name || "贴图" });
  }
  return addImageEditorLayers(cacheId, images);
}

async function extractEditorRects(cacheId, rects, label) {
  const draft = getImageEditorDraft(cacheId);
  if (!draft.sourceUrl) throw new Error("请先载入图片");
  const stamp = Date.now().toString(36);
  const outputs = [];
  for (const [index, rect] of rects.entries()) {
    const dataUrl = await editorDataUrl(draft, rect);
    const url = await uploadDataUrl(dataUrl);
    outputs.push({
      id: `out_${stamp}_${index + 1}`,
      title: `${draft.sourceTitle || label} ${index + 1}`,
      url,
      createdAt: nowClientTime()
    });
  }
  appendEditorOutputs(cacheId, outputs);
  return rects.length;
}

async function sendEditorCropToStash(cacheId) {
  const draft = getImageEditorDraft(cacheId);
  if (!draft.sourceUrl) throw new Error("请先载入图片");
  const dataUrl = await editorDataUrl(draft, editorCropRect(draft));
  const src = await uploadDataUrl(dataUrl);
  await addStashImageItem({
    x: 120,
    y: 120,
    src,
    title: `${draft.sourceTitle || "编辑图片"} 裁切`
  }, defaultStashCacheId());
  render();
}

async function uploadFile(file) {
  const data = await uploadFileMeta(file);
  return data.url || "";
}

async function uploadFileMeta(file) {
  if (!file) return "";
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/upload", {
    method: "POST",
    credentials: "same-origin",
    body
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "上传失败");
  return data.upload || { url: data.url };
}

async function uploadDataUrl(dataUrl) {
  if (!String(dataUrl || "").startsWith("data:")) return dataUrl || "";
  const result = await api("/api/upload", { method: "POST", body: { dataUrl } });
  return result.url || "";
}

function uniqueProjectFileName(name, type, taken) {
  const base = String(name || "未命名文件").trim() || "未命名文件";
  let candidate = base;
  let index = 1;
  while (taken.has(`${type}:${candidate}`)) {
    index += 1;
    candidate = `${base} ${index}`;
  }
  taken.add(`${type}:${candidate}`);
  return candidate;
}

async function uploadProjectSharedFiles(files) {
  const project = getProject();
  if (!project) return 0;
  if (projectHasScript(project)) {
    toast("每个项目只能上传一个剧本");
    return 0;
  }
  const accepted = supportedProjectFiles(files);
  if (!accepted.length) return 0;
  const body = { uploadedDocuments: [await projectScriptDocumentPayload(accepted[0])] };
  await refreshFrom(await api(`/api/projects/${project.id}`, { method: "PATCH", body }));
  return 1;
}

function imageFilesFromTransfer(dataTransfer) {
  return [...(dataTransfer?.files || [])].filter((file) => file?.type?.startsWith?.("image/"));
}

function dataTransferHasImageFiles(dataTransfer) {
  if (!dataTransfer) return false;
  const items = [...(dataTransfer.items || [])];
  if (items.length) return items.some((item) => item.kind === "file" && String(item.type || "").startsWith("image/"));
  return imageFilesFromTransfer(dataTransfer).length > 0;
}

async function uploadAssetFiles(files, type = assetUploadTypeFromFilter()) {
  const project = getProject();
  if (!project) return 0;
  const accepted = [...(files || [])].filter((file) => file?.type?.startsWith?.("image/"));
  if (!accepted.length) return 0;
  const assetType = assetLabels[type] && type !== "all" ? type : "history";
  const taken = new Set((project.assets || []).map((asset) => `${asset.type}:${asset.name}`));
  let count = 0;
  for (const file of accepted) {
    const upload = await uploadFileMeta(file);
    const image = {
      url: upload.url || "",
      title: file.name || upload.originalName || "资产图",
      fileId: upload.id || "",
      fileName: upload.filename || file.name || "",
      mimeType: upload.mimeType || file.type || "",
      fileSize: upload.size || file.size || 0
    };
    await refreshFrom(await api(`/api/projects/${project.id}/assets`, {
      method: "POST",
      body: {
        name: uniqueProjectFileName(file.name || upload.originalName || "未命名资产", assetType, taken),
        type: assetType,
        description: "拖拽上传资产",
        imageUrl: image.url,
        images: [image]
      }
    }));
    count += 1;
  }
  return count;
}

async function openProjectFilePreview(assetId) {
  const project = getProject();
  const asset = project?.assets.find((item) => item.id === assetId);
  if (!project || !asset) return;
  modal = { type: "file-preview", projectId: project.id, assetId, loading: false, content: asset.note || "" };
  render();
}

async function createEpisodeFromScriptSection(project, asset, section, sectionIndex) {
  return api(`/api/projects/${project.id}/episodes`, {
    method: "POST",
    body: {
      name: section.title || `第${project.episodes.length + sectionIndex + 1}集`,
      script: section.text || "",
      note: `来自 ${asset.name}`,
      style: project.style || "写实真人",
      aspectRatio: project.aspectRatio || "16:9",
      sourceAssetId: asset.id,
      sourceSectionIndex: sectionIndex,
      sourceSectionTitle: section.title || ""
    }
  });
}

async function replaceProjectScriptFile(file) {
  const project = state.projects.find((item) => item.id === (modal?.projectId || activeProjectId));
  if (!project || !file) return 0;
  const body = { uploadedDocuments: [await projectScriptDocumentPayload(file)] };
  await refreshFrom(await api(`/api/projects/${project.id}`, { method: "PATCH", body }));
  const refreshed = state.projects.find((item) => item.id === project.id);
  const asset = projectSharedFiles(refreshed)[0];
  if (modal?.type === "file-preview" && asset) {
    modal = { ...modal, projectId: project.id, assetId: asset.id, content: asset.note || "", annotating: false };
  }
  return asset ? 1 : 0;
}

function downloadTextFile(filename, text) {
  const blob = new Blob([String(text || "")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function pickImageFiles({ multiple = false } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = multiple;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    input.style.top = "0";
    input.style.opacity = "0";
    input.addEventListener("change", () => {
      const files = [...(input.files || [])];
      input.remove();
      resolve(files);
    }, { once: true });
    input.addEventListener("cancel", () => {
      input.remove();
      resolve([]);
    }, { once: true });
    document.body.append(input);
    input.click();
  });
}

function pickSourceCanvasFiles({ multiple = false, accept = "image/*,video/*,audio/*" } = {}) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    input.style.top = "0";
    input.style.opacity = "0";
    input.addEventListener("change", () => {
      const files = [...(input.files || [])];
      input.remove();
      resolve(files);
    }, { once: true });
    input.addEventListener("cancel", () => {
      input.remove();
      resolve([]);
    }, { once: true });
    document.body.append(input);
    input.click();
  });
}

async function normalizeStashMedia(item) {
  const next = { ...item };
  if (next.src?.startsWith?.("data:")) next.src = await uploadDataUrl(next.src);
  if (Array.isArray(next.items)) {
    next.items = [];
    for (const child of item.items) next.items.push(await normalizeStashMedia(child));
  }
  return next;
}

async function refreshFrom(result) {
  state = result.constants ? result : await api("/api/state");
  normalizeSelection();
  render();
}

function ensureWorkspaceWindowType(type) {
  if (!generationWindowTypes.includes(type)) return "";
  const layout = getGenerationLayout();
  let target = layout.windows.find((item) => item.types?.includes(type));
  let nextLayout = layout;
  if (!target) {
    target = createGenerationWindow(type, { slot: nextGenerationWindowSlot(layout, type) });
    nextLayout = { ...layout, windows: [...layout.windows, target] };
  }
  const windows = nextLayout.windows.map((item) => item.id === target.id
    ? { ...item, active: type, minimized: false, dock: "", fullscreen: false }
    : item);
  setGenerationLayout({ ...nextLayout, windows });
  return windowCacheId(type, windowSlotFor(target, type));
}

function applyAssistantUiActions(actions = []) {
  actions.filter((item) => item?.kind === "ui").forEach((action) => {
    if (action.command === "open_window" && action.windowType) {
      ensureWorkspaceWindowType(action.windowType);
    }
    if (action.command === "set_prompt" && action.targetType && action.prompt) {
      const cacheId = ensureWorkspaceWindowType(action.targetType);
      if (cacheId) setWindowDraft(cacheId, { prompt: action.prompt });
    }
  });
}

function stashCanvasFromTarget(target) {
  return target?.closest?.(".stash-canvas") || target?.closest?.(".stash-canvas-wrap")?.querySelector(".stash-canvas") || document.querySelector(".stash-canvas:focus") || document.querySelector(".stash-canvas");
}

function stashWrapFromTarget(target) {
  return target?.closest?.(".stash-canvas-wrap") || target?.closest?.(".stash-panel")?.querySelector(".stash-canvas-wrap") || document.querySelector(".stash-canvas:focus")?.closest(".stash-canvas-wrap") || document.querySelector(".stash-canvas-wrap");
}

function isInfiniteCanvasWrap(wrap) {
  return Boolean(wrap?.closest?.("[data-infinite-canvas='true']"));
}

function currentCanvasViewportRect(wrap, scale = stashScale, view = stashView) {
  return {
    x: -view.x / scale,
    y: -view.y / scale,
    w: (wrap?.clientWidth || window.innerWidth || 1) / scale,
    h: (wrap?.clientHeight || window.innerHeight || 1) / scale
  };
}

function infiniteCanvasBounds(wrap) {
  const cacheId = stashCacheFromNode(wrap);
  const items = getStashItems(cacheId);
  const viewport = currentCanvasViewportRect(wrap);
  let minX = viewport.x;
  let minY = viewport.y;
  let maxX = viewport.x + viewport.w;
  let maxY = viewport.y + viewport.h;
  items.forEach((item) => {
    minX = Math.min(minX, Number(item.x) || 0);
    minY = Math.min(minY, Number(item.y) || 0);
    maxX = Math.max(maxX, (Number(item.x) || 0) + (Number(item.w) || 132));
    maxY = Math.max(maxY, (Number(item.y) || 0) + (Number(item.h) || 132));
  });
  minX -= 500;
  minY -= 500;
  maxX += 500;
  maxY += 500;
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function infiniteCanvasMinimapMetrics(wrap, minimap = wrap?.querySelector(".stash-minimap")) {
  const bounds = infiniteCanvasBounds(wrap);
  const mapW = minimap?.clientWidth || 240;
  const mapH = minimap?.clientHeight || 160;
  const scale = Math.min(mapW / bounds.w, mapH / bounds.h);
  const contentW = bounds.w * scale;
  const contentH = bounds.h * scale;
  const offset = { x: (mapW - contentW) / 2, y: (mapH - contentH) / 2 };
  return { bounds, mapW, mapH, scale, offset };
}

function infiniteCanvasToMinimap(point, metrics) {
  return {
    x: (point.x - metrics.bounds.x) * metrics.scale + metrics.offset.x,
    y: (point.y - metrics.bounds.y) * metrics.scale + metrics.offset.y
  };
}

function infiniteCanvasToWorld(point, metrics) {
  return {
    x: (point.x - metrics.offset.x) / metrics.scale + metrics.bounds.x,
    y: (point.y - metrics.offset.y) / metrics.scale + metrics.bounds.y
  };
}

function stashCanvasPoint(event, explicitCanvas = null) {
  const canvas = explicitCanvas || stashCanvasFromTarget(event.target);
  const wrap = canvas?.closest(".stash-canvas-wrap") || stashWrapFromTarget(event.target);
  if (!canvas) return { x: 80, y: 80 };
  const rect = wrap?.getBoundingClientRect() || canvas.getBoundingClientRect();
  const point = {
    x: Math.round((event.clientX - rect.left - stashView.x) / stashScale),
    y: Math.round((event.clientY - rect.top - stashView.y) / stashScale)
  };
  if (isInfiniteCanvasWrap(wrap)) return point;
  return {
    x: Math.max(0, point.x),
    y: Math.max(0, point.y)
  };
}

function stashCanvasSize(canvas = document.querySelector(".stash-canvas")) {
  return {
    width: canvas?.offsetWidth || 2600,
    height: canvas?.offsetHeight || 1800
  };
}

function centerStashView() {
  const wrap = document.querySelector(".stash-canvas-wrap");
  const size = stashCanvasSize(wrap?.querySelector(".stash-canvas"));
  if (!wrap) return;
  if (isInfiniteCanvasWrap(wrap)) {
    stashView = {
      x: Math.round(wrap.clientWidth / 2),
      y: Math.round(wrap.clientHeight / 2)
    };
    stashViewInitialized = true;
    scheduleEpisodeCanvasViewportSync();
    return;
  }
  stashView = {
    x: Math.round(wrap.clientWidth / 2 - size.width * stashScale / 2),
    y: Math.round(wrap.clientHeight / 2 - size.height * stashScale / 2)
  };
  stashViewInitialized = true;
}

function clampStashViewForWrap(view, wrap, scale = stashScale) {
  const canvas = wrap?.querySelector(".stash-canvas");
  const size = stashCanvasSize(canvas);
  if (!wrap) return view;
  if (isInfiniteCanvasWrap(wrap)) return { x: Math.round(view.x), y: Math.round(view.y) };
  const scaledW = size.width * scale;
  const scaledH = size.height * scale;
  const margin = 120;
  const clampAxis = (value, wrapSize, scaledSize) => {
    if (scaledSize <= wrapSize) return Math.round((wrapSize - scaledSize) / 2);
    const min = wrapSize - scaledSize - margin;
    const max = margin;
    return Math.round(Math.max(min, Math.min(max, value)));
  };
  return {
    x: clampAxis(view.x, wrap.clientWidth, scaledW),
    y: clampAxis(view.y, wrap.clientHeight, scaledH)
  };
}

function applyStashView() {
  const wraps = [...document.querySelectorAll(".stash-canvas-wrap")];
  if (!wraps.length) return;
  if (!stashViewInitialized) centerStashView();
  stashView = clampStashViewForWrap(stashView, wraps[0]);
  wraps.forEach((wrap) => {
    const canvas = wrap.querySelector(".stash-canvas");
    const size = stashCanvasSize(canvas);
    if (canvas) canvas.style.transform = `translate(${stashView.x}px, ${stashView.y}px) scale(${stashScale})`;
    const gridSize = Math.max(2, 48 * stashScale);
    wrap.style.setProperty("--canvas-grid-size", `${gridSize}px`);
    wrap.style.setProperty("--canvas-grid-x", `${stashView.x % gridSize}px`);
    wrap.style.setProperty("--canvas-grid-y", `${stashView.y % gridSize}px`);
    const minimap = wrap.querySelector(".stash-minimap");
    const viewport = wrap.querySelector(".stash-minimap span");
    if (!minimap || !viewport) return;
    if (isInfiniteCanvasWrap(wrap)) {
      const metrics = infiniteCanvasMinimapMetrics(wrap, minimap);
      const currentViewport = currentCanvasViewportRect(wrap);
      const p1 = infiniteCanvasToMinimap({ x: currentViewport.x, y: currentViewport.y }, metrics);
      const bottomRight = infiniteCanvasToMinimap({ x: currentViewport.x + currentViewport.w, y: currentViewport.y + currentViewport.h }, metrics);
      viewport.style.left = `${p1.x}px`;
      viewport.style.top = `${p1.y}px`;
      viewport.style.width = `${Math.max(4, bottomRight.x - p1.x)}px`;
      viewport.style.height = `${Math.max(4, bottomRight.y - p1.y)}px`;
      const items = getStashItems(stashCacheFromNode(wrap));
      items.forEach((item) => {
        const node = minimap.querySelector(`[data-minimap-stash-id="${escapeCssValue(item.id)}"]`);
        if (!node) return;
        const pos = infiniteCanvasToMinimap({ x: Number(item.x) || 0, y: Number(item.y) || 0 }, metrics);
        node.style.left = `${pos.x}px`;
        node.style.top = `${pos.y}px`;
        node.style.width = `${Math.max(2, (Number(item.w) || 132) * metrics.scale)}px`;
        node.style.height = `${Math.max(2, (Number(item.h) || 132) * metrics.scale)}px`;
      });
      return;
    }
    const mapW = minimap.clientWidth || 118;
    const mapH = minimap.clientHeight || 82;
    const left = Math.max(0, Math.min(mapW, (-stashView.x / stashScale / size.width) * mapW));
    const top = Math.max(0, Math.min(mapH, (-stashView.y / stashScale / size.height) * mapH));
    const width = Math.max(8, Math.min(mapW - left, (wrap.clientWidth / stashScale / size.width) * mapW));
    const height = Math.max(8, Math.min(mapH - top, (wrap.clientHeight / stashScale / size.height) * mapH));
    viewport.style.left = `${left}px`;
    viewport.style.top = `${top}px`;
    viewport.style.width = `${width}px`;
    viewport.style.height = `${height}px`;
  });
}

function clampStashItemPoint(item, point, canvas = document.querySelector(".stash-canvas")) {
  if (isInfiniteCanvasWrap(canvas?.closest(".stash-canvas-wrap"))) {
    return { x: Math.round(point.x), y: Math.round(point.y) };
  }
  const size = stashCanvasSize(canvas);
  const w = Number(item?.w || 132);
  const h = Number(item?.h || 132);
  return {
    x: Math.max(0, Math.min(Math.max(0, size.width - w), Math.round(point.x))),
    y: Math.max(0, Math.min(Math.max(0, size.height - h), Math.round(point.y)))
  };
}

function stashVisibleCenterPoint(cacheId = defaultStashCacheId()) {
  const panel = document.querySelector(`.stash-panel[data-stash-cache="${escapeCssValue(cacheId)}"]`) || document.querySelector(".stash-panel");
  const wrap = panel?.querySelector(".stash-canvas-wrap") || document.querySelector(".stash-canvas-wrap");
  const canvas = wrap?.querySelector(".stash-canvas");
  if (!wrap || !canvas) return { cacheId, canvasX: 120, canvasY: 120 };
  const rect = wrap.getBoundingClientRect();
  const point = stashCanvasPoint({
    target: canvas,
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2
  }, canvas);
  return { cacheId: stashCacheFromNode(panel || wrap), canvasX: point.x, canvasY: point.y };
}

function stashPointFromContext(context, fallbackCacheId = defaultStashCacheId()) {
  if (context && Number.isFinite(context.canvasX) && Number.isFinite(context.canvasY)) return context;
  return stashVisibleCenterPoint(context?.cacheId || fallbackCacheId);
}

function resetStashView() {
  stashScale = 1;
  centerStashView();
  applyStashView();
  showStashZoomHud();
}

function nearestStashZoomLevel(value) {
  return stashZoomLevels.reduce((best, level) => Math.abs(level.value - value) < Math.abs(best.value - value) ? level : best, stashZoomLevels[0]);
}

function nextStashZoomLevel(direction) {
  const current = nearestStashZoomLevel(stashScale);
  const index = stashZoomLevels.findIndex((level) => level.value === current.value);
  const nextIndex = Math.max(0, Math.min(stashZoomLevels.length - 1, index + direction));
  return stashZoomLevels[nextIndex].value;
}

function showStashMinimap(duration = 6000) {
  stashMinimapVisible = true;
  document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.add("stash-minimap-visible"));
  clearTimeout(stashMinimapTimer);
  stashMinimapTimer = setTimeout(() => {
    stashMinimapVisible = false;
    document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.remove("stash-minimap-visible"));
  }, duration);
}

function showStashZoomControls(duration = 6000) {
  stashZoomVisible = true;
  document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.add("stash-zoom-visible"));
  clearTimeout(stashZoomTimer);
  stashZoomTimer = setTimeout(() => {
    stashZoomVisible = false;
    document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.remove("stash-zoom-visible"));
  }, duration);
}

function showStashZoomHud(duration = 6000) {
  showStashMinimap(duration);
  showStashZoomControls(duration);
}

function updateStashZoomHover(event) {
  const wrap = event.target.closest?.(".stash-canvas-wrap");
  document.querySelectorAll(".stash-canvas-wrap.stash-zoom-hover").forEach((node) => {
    if (node !== wrap) node.classList.remove("stash-zoom-hover");
  });
  if (!wrap) {
    clearTimeout(stashZoomHoverTimer);
    stashZoomHoverTimer = null;
    return;
  }
  const rect = wrap.getBoundingClientRect();
  const inHotspot = event.clientX - rect.left <= 138 && event.clientY - rect.top <= 66;
  if (!inHotspot) {
    clearTimeout(stashZoomHoverTimer);
    stashZoomHoverTimer = null;
    wrap.classList.remove("stash-zoom-hover");
    return;
  }
  if (wrap.classList.contains("stash-zoom-hover") || stashZoomHoverTimer) return;
  stashZoomHoverTimer = setTimeout(() => {
    wrap.classList.add("stash-zoom-hover");
    stashZoomHoverTimer = null;
  }, 500);
}

function clearStashZoomHover(wrap = null) {
  clearTimeout(stashZoomHoverTimer);
  stashZoomHoverTimer = null;
  (wrap ? [wrap] : [...document.querySelectorAll(".stash-canvas-wrap.stash-zoom-hover")]).forEach((node) => node.classList.remove("stash-zoom-hover"));
}

function moveStashViewFromMinimap(event, minimap) {
  const wrap = minimap.closest(".stash-canvas-wrap");
  const canvas = wrap?.querySelector(".stash-canvas");
  if (isInfiniteCanvasWrap(wrap)) {
    const rect = minimap.getBoundingClientRect();
    const metrics = infiniteCanvasMinimapMetrics(wrap, minimap);
    const world = infiniteCanvasToWorld({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }, metrics);
    stashView = {
      x: Math.round((wrap?.clientWidth || 0) / 2 - world.x * stashScale),
      y: Math.round((wrap?.clientHeight || 0) / 2 - world.y * stashScale)
    };
    stashViewInitialized = true;
    applyStashView();
    scheduleEpisodeCanvasViewportSync();
    return;
  }
  const rect = minimap.getBoundingClientRect();
  const size = stashCanvasSize(canvas);
  const worldX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * size.width;
  const worldY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * size.height;
  stashView = {
    x: Math.round((wrap?.clientWidth || 0) / 2 - worldX * stashScale),
    y: Math.round((wrap?.clientHeight || 0) / 2 - worldY * stashScale)
  };
  stashViewInitialized = true;
  applyStashView();
  showStashMinimap();
}

function updateCanvasZoomControls() {
  document.querySelectorAll(".canvas-zoom-range").forEach((input) => {
    input.value = String(Math.round(stashScale * 100));
  });
  document.querySelectorAll(".canvas-zoom-percent").forEach((node) => {
    node.textContent = `${Math.round(stashScale * 100)}%`;
  });
}

function setInfiniteCanvasZoom(nextScale, anchor = null) {
  const oldScale = stashScale;
  const scale = Math.max(canvasMinScale, Math.min(canvasMaxScale, Number(nextScale) || 1));
  if (anchor) {
    const wrap = anchor.wrap || document.elementFromPoint(anchor.x, anchor.y)?.closest?.(".stash-canvas-wrap") || document.querySelector(".episode-canvas-page .stash-canvas-wrap");
    if (wrap) {
      const rect = wrap.getBoundingClientRect();
      const worldX = (anchor.x - rect.left - stashView.x) / oldScale;
      const worldY = (anchor.y - rect.top - stashView.y) / oldScale;
      stashView = {
        x: Math.round(anchor.x - rect.left - worldX * scale),
        y: Math.round(anchor.y - rect.top - worldY * scale)
      };
    }
  }
  stashScale = scale;
  stashViewInitialized = true;
  applyStashView();
  updateCanvasZoomControls();
  scheduleEpisodeCanvasViewportSync();
}

function setStashZoom(nextScale, anchor = null) {
  const oldScale = stashScale;
  const scale = nearestStashZoomLevel(Number(nextScale)).value;
  if (scale === oldScale) return;
  if (anchor) {
    const wrap = document.elementFromPoint(anchor.x, anchor.y)?.closest?.(".stash-canvas-wrap") || document.querySelector(".stash-canvas-wrap");
    if (wrap) {
      const rect = wrap.getBoundingClientRect();
      const worldX = (anchor.x - rect.left - stashView.x) / oldScale;
      const worldY = (anchor.y - rect.top - stashView.y) / oldScale;
      stashView = {
        x: Math.round(anchor.x - rect.left - worldX * scale),
        y: Math.round(anchor.y - rect.top - worldY * scale)
      };
      stashView = clampStashViewForWrap(stashView, wrap, scale);
    }
  }
  stashScale = scale;
  stashViewInitialized = true;
  applyStashView();
  document.querySelectorAll(".stash-zoom-btn").forEach((button) => button.classList.toggle("active", Number(button.dataset.scale) === stashScale));
  updateCanvasZoomControls();
  if (document.querySelector(".episode-canvas-page .stash-canvas-wrap")) scheduleEpisodeCanvasViewportSync();
  showStashZoomHud();
}

function stashItemIntersectsSelection(item, rect) {
  return item.x < rect.x + rect.w && item.x + item.w > rect.x && item.y < rect.y + rect.h && item.y + item.h > rect.y;
}

function selectedStashItems(cacheId = defaultStashCacheId()) {
  const items = getStashItems(cacheId);
  return getStashSelection(cacheId).map((id) => items.find((item) => item.id === id)).filter(Boolean);
}

function currentStashCacheId() {
  const focusedCanvas = document.querySelector(".stash-canvas:focus");
  const selectedPanel = document.querySelector(".stash-panel [data-stash-id].selected")?.closest(".stash-panel");
  return stashCacheFromNode(focusedCanvas || selectedPanel || document.querySelector(".stash-panel"));
}

function restoreStashItems(cacheId, items, selection = []) {
  state ||= {};
  state.stashes ||= {};
  state.stashes[stashKey(cacheId)] = cloneStashItems(items);
  setStashSelection(cacheId, selection);
  scheduleStashSync(cacheId);
  closeContextMenus();
  render();
}

function undoStash(cacheId = currentStashCacheId()) {
  const stack = stashHistoryByCache[cacheId] || [];
  if (!stack.length) return false;
  const current = cloneStashItems(getStashItems(cacheId));
  const previous = stack[stack.length - 1];
  stashHistoryByCache[cacheId] = stack.slice(0, -1);
  stashRedoByCache[cacheId] = [...(stashRedoByCache[cacheId] || []), current].slice(-40);
  restoreStashItems(cacheId, previous, getStashSelection(cacheId).filter((id) => previous.some((item) => item.id === id)));
  return true;
}

function redoStash(cacheId = currentStashCacheId()) {
  const stack = stashRedoByCache[cacheId] || [];
  if (!stack.length) return false;
  const current = cloneStashItems(getStashItems(cacheId));
  const next = stack[stack.length - 1];
  stashRedoByCache[cacheId] = stack.slice(0, -1);
  stashHistoryByCache[cacheId] = [...(stashHistoryByCache[cacheId] || []), current].slice(-40);
  restoreStashItems(cacheId, next, getStashSelection(cacheId).filter((id) => next.some((item) => item.id === id)));
  return true;
}

function cloneStashItemForPaste(item, index = 0) {
  return {
    ...cloneStashItems([item])[0],
    id: `stash_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    x: (item.x || 0) + 28 + index * 14,
    y: (item.y || 0) + 28 + index * 14
  };
}

function copySelectedStash(cacheId = currentStashCacheId()) {
  const selected = selectedStashItems(cacheId);
  if (!selected.length) return false;
  stashClipboardItems = cloneStashItems(selected);
  return true;
}

function pasteStashClipboard(cacheId = currentStashCacheId()) {
  if (!stashClipboardItems.length) return false;
  const canvas = document.querySelector(`.stash-panel[data-stash-cache="${escapeCssValue(cacheId)}"] .stash-canvas`) || document.querySelector(".stash-canvas");
  const pasted = stashClipboardItems.map((item, index) => {
    const clone = cloneStashItemForPaste(item, index);
    return { ...clone, ...clampStashItemPoint(clone, clone, canvas) };
  });
  setStashItems([...getStashItems(cacheId), ...pasted], cacheId);
  setStashSelection(cacheId, pasted.map((item) => item.id));
  render();
  return true;
}

function duplicateSelectedStash(cacheId = currentStashCacheId()) {
  if (!copySelectedStash(cacheId)) return false;
  return pasteStashClipboard(cacheId);
}

function cutSelectedStash(cacheId = currentStashCacheId()) {
  if (!copySelectedStash(cacheId)) return false;
  const selectedIds = getStashSelection(cacheId);
  setStashItems(getStashItems(cacheId).filter((item) => !selectedIds.includes(item.id)), cacheId);
  render();
  return true;
}

function deleteSelectedStash(cacheId = currentStashCacheId()) {
  const selectedIds = getStashSelection(cacheId);
  if (!selectedIds.length) return false;
  setStashItems(getStashItems(cacheId).filter((item) => !selectedIds.includes(item.id)), cacheId);
  closeContextMenus();
  render();
  toast(`已删除 ${selectedIds.length} 个暂存素材`);
  return true;
}

async function addFilesToStash(files, origin) {
  const cacheId = origin.cacheId || defaultStashCacheId();
  const canvas = document.querySelector(`.stash-panel[data-stash-cache="${escapeCssValue(cacheId)}"] .stash-canvas`) || document.querySelector(".stash-canvas");
  const additions = [];
  for (const [index, file] of files.entries()) {
    const src = await uploadFile(file);
    const imageData = await createStashImageData({
      x: origin.canvasX + index * 18,
      y: origin.canvasY + index * 18,
      src,
      title: file.name
    });
    const point = clampStashItemPoint(imageData, imageData, canvas);
    additions.push(createStashItem("image", { ...imageData, ...point }));
  }
  if (additions.length) setStashItems([...getStashItems(cacheId), ...additions], cacheId);
  setStashSelection(cacheId, additions.map((item) => item.id));
}

function removeStashGhost() {
  document.querySelector(".stash-drag-ghost")?.remove();
}

function showStashExternalGhost(drag, event) {
  let ghost = document.querySelector(".stash-drag-ghost");
  const count = Math.max(1, drag.ids?.length || 1);
  if (!ghost) {
    ghost = document.createElement("div");
    ghost.className = "stash-drag-ghost";
    document.body.append(ghost);
  }
  const ghostItem = findStashItem(drag.id, drag.cacheId);
  ghost.textContent = count > 1 ? `${count} 个素材` : (ghostItem?.title || ghostItem?.text || "暂存素材");
  ghost.style.left = `${event.clientX + 14}px`;
  ghost.style.top = `${event.clientY + 14}px`;
}

async function applyStashItemsToWindow(items, windowNode) {
  for (const item of items) {
    await applyStashItemToWindow(item, windowNode);
  }
}


function findStashItem(id, cacheId = defaultStashCacheId()) {
  return getStashItems(cacheId).find((item) => item.id === id);
}

async function addStashImageToProject(item) {
  const imageUrl = item.src?.startsWith?.("data:") ? await uploadDataUrl(item.src) : item.src;
  const result = await api(`/api/projects/${activeProjectId}/assets`, {
    method: "POST",
    body: {
      name: item.title || "暂存图片",
      type: "history",
      description: "从暂存面板拖入生成窗口",
      imageUrl
    }
  });
  state = result;
  const project = getProject();
  const asset = project?.assets.find((candidate) => candidate.imageUrl === imageUrl);
  if (asset) selectGenerationAssetIds([asset.id]);
  normalizeSelection();
  render();
}

async function applyStashItemToWindow(item, windowNode) {
  const editorPanel = windowNode.querySelector(".image-editor-panel[data-editor-cache]");
  const windowForm = windowNode.querySelector(".window-form[data-window-id]");
  const cacheId = windowForm?.dataset.windowId || "";
  if (editorPanel && item.type === "image" && item.src) {
    const current = getImageEditorDraft(editorPanel.dataset.editorCache);
    const url = item.src.startsWith?.("data:") ? await uploadDataUrl(item.src) : item.src;
    if (current.sourceUrl) {
      addImageEditorLayers(editorPanel.dataset.editorCache, [{ url, title: item.title || "贴图图层" }]);
      toast("图片已作为图层贴入编辑窗口");
    } else {
      setEditorSource(editorPanel.dataset.editorCache, url, item.title || "暂存图片");
      toast("图片已载入编辑窗口");
    }
    return;
  }
  const textarea = windowNode.querySelector('textarea[name="prompt"]');
  if (item.type === "stack") {
    await applyStashItemsToWindow(item.items || [], windowNode);
    toast("叠放素材已加入生成窗口");
    return;
  }
  if (item.type === "text" || item.type === "stack") {
    const stackText = item.type === "stack" && item.items?.length
      ? item.items.map((child) => child.text || child.title || "").filter(Boolean).join("\n")
      : "";
    if (textarea) {
      textarea.value = `${textarea.value ? `${textarea.value}\n` : ""}${stackText || item.text || item.title || ""}`;
      if (cacheId) setWindowDraft(cacheId, { prompt: textarea.value });
    }
    toast("文字已加入生成窗口");
    return;
  }
  if (item.type === "image") {
    if (!editorPanel && !windowForm) {
      toast("请拖到生成、编辑或暂存窗口");
      return;
    }
    if (item.assetId) {
      addAssetImageToGenerationReferences(cacheId, item.assetId, item.src);
      render();
    } else if (item.src) {
      const url = item.src.startsWith?.("data:") ? await uploadDataUrl(item.src) : item.src;
      addWindowReferenceImages(cacheId, [{ url, title: item.title || "参考图" }]);
      render();
    }
    toast("图片已作为参考图加入生成窗口");
  }
}

async function uploadFilesToAsset(projectId, assetId, files = []) {
  if (!assetId) return toast("请先创建资产卡片");
  const imageFiles = [...(files || [])].filter((file) => file?.type?.startsWith("image/"));
  if (!imageFiles.length) return 0;
  const project = state.projects.find((item) => item.id === projectId);
  const asset = project?.assets.find((item) => item.id === assetId);
  const images = assetImages(asset);
  for (const file of imageFiles) {
    const upload = await uploadFileMeta(file);
    images.push({
      url: upload.url,
      title: file.name || upload.originalName || "资产图",
      suffix: "",
      note: "",
      fileId: upload.id || "",
      fileName: upload.filename || "",
      mimeType: upload.mimeType || "",
      fileSize: upload.size || 0
    });
  }
  const primary = images[0]?.url || "";
  await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, { method: "PATCH", body: { imageUrl: primary, images } }));
  return imageFiles.length;
}

async function chooseAndUploadAsset(projectId, assetId) {
  try {
    const files = await pickImageFiles({ multiple: true });
    const count = await uploadFilesToAsset(projectId, assetId, files);
    if (count) toast(`已上传 ${count} 张图片`);
  } catch (error) {
    toast(error.message);
  }
}

async function updateAssetImages(projectId, assetId, images, primaryUrl = "") {
  const nextImages = images.filter((image, index, list) => image?.url && list.findIndex((item) => item.url === image.url) === index);
  if (primaryUrl) {
    const primaryIndex = nextImages.findIndex((image) => image.url === primaryUrl);
    if (primaryIndex > 0) {
      const [primaryImage] = nextImages.splice(primaryIndex, 1);
      nextImages.unshift(primaryImage);
    }
  }
  await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, {
    method: "PATCH",
    body: {
      imageUrl: nextImages[0]?.url || "",
      images: nextImages
    }
  }));
}

async function setAssetPrimaryImage(projectId, assetId, url) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !url) return;
  await updateAssetImages(projectId, assetId, assetImages(asset), url);
  toast("主图已更新");
}

async function removeAssetImage(projectId, assetId, url) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !url) return;
  const removed = assetImages(asset).find((image) => image.url === url);
  const images = assetImages(asset).filter((image) => image.url !== url);
  await updateAssetImages(projectId, assetId, images);
  const nextAsset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  const history = [...(nextAsset?.assetHistory || []), { ...(removed || { url }), title: removed?.title || nextAsset?.name || "历史资产", replacedAt: new Date().toISOString() }];
  await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, { method: "PATCH", body: { assetHistory: history } }));
  toast("已移入历史资产");
}

async function deleteAssetImage(projectId, assetId, url, { history = false } = {}) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !url) return;
  const images = assetImages(asset).filter((image) => image.url !== url);
  const assetHistory = (asset.assetHistory || []).filter((image) => String(image.url || image.imageUrl || "") !== url);
  await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, {
    method: "PATCH",
    body: {
      imageUrl: images[0]?.url || "",
      images,
      assetHistory: history ? assetHistory : asset.assetHistory || []
    }
  }));
  toast("图片已删除");
}

async function restoreAssetHistoryImage(projectId, assetId, url) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !url) return;
  const historyImage = assetHistoryImages(asset).find((image) => image.url === url);
  if (!historyImage) return toast("历史图片不存在");
  const images = [historyImage, ...assetImages(asset).filter((image) => image.url !== url)];
  const assetHistory = (asset.assetHistory || []).filter((image) => String(image.url || image.imageUrl || "") !== url);
  await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, {
    method: "PATCH",
    body: { imageUrl: url, images, assetHistory }
  }));
  toast("已恢复到当前形象");
}

async function updateAssetImageMeta(projectId, assetId, url, patch = {}) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !url) return;
  const images = assetImages(asset).map((image) => {
    if (image.url !== url) return image;
    const next = { ...image, ...patch };
    const suffix = "suffix" in patch ? patch.suffix : image.suffix;
    next.title = `${asset.name}${suffix ? `-${suffix}` : ""}`;
    return next;
  });
  await updateAssetImages(projectId, assetId, images);
}

async function moveAssetImage(projectId, assetId, fromUrl, toUrl) {
  const asset = state.projects.find((project) => project.id === projectId)?.assets.find((item) => item.id === assetId);
  if (!asset || !fromUrl || !toUrl || fromUrl === toUrl) return;
  const images = assetImages(asset);
  const fromIndex = images.findIndex((image) => image.url === fromUrl);
  const toIndex = images.findIndex((image) => image.url === toUrl);
  if (fromIndex < 0 || toIndex < 0) return;
  const [moved] = images.splice(fromIndex, 1);
  images.splice(toIndex, 0, moved);
  await updateAssetImages(projectId, assetId, images);
  toast("排序已更新");
}

function assetDetailLiveBody(form) {
  const names = ["roleGender", "roleAge", "roleAppearance", "roleClothing", "roleEthnicity", "roleStylePreset", "roleCustomStyle"];
  const body = {};
  names.forEach((name) => {
    const field = form?.elements?.[name];
    if (field) body[name] = field.value || "";
  });
  return body;
}

function assetDetailBasicBody(form) {
  const body = {};
  ["name", "type", "aliases", "tags", "description", "rolePersona", "roleEpisodes"].forEach((name) => {
    const field = form?.elements?.[name];
    if (field) body[name] = field.value || "";
  });
  return body;
}

function captureAssetDetailBasicDraft() {
  if (!modal || modal.type !== "asset-detail" || !modal.basicDirty) return;
  const form = document.querySelector(".asset-detail-form");
  if (!form) return;
  modal.basicDraft = assetDetailBasicBody(form);
}

async function flushAssetDetailLiveSave(form) {
  if (!form?.dataset?.project || !form?.dataset?.id) return;
  clearTimeout(assetDetailAutosaveTimer);
  assetDetailAutosaveTimer = null;
  const body = assetDetailLiveBody(form);
  if (!Object.keys(body).length) return;
  const result = await api(`/api/projects/${form.dataset.project}/assets/${form.dataset.id}`, { method: "PATCH", body });
  state = result;
}

function scheduleAssetDetailLiveSave(form) {
  if (!form?.dataset?.project || !form?.dataset?.id) return;
  clearTimeout(assetDetailAutosaveTimer);
  assetDetailAutosaveTimer = setTimeout(async () => {
    try {
      await flushAssetDetailLiveSave(form);
    } catch (error) {
      toast(error.message || "形象提示词自动缓存失败");
    }
  }, 650);
}

async function closeModalWithAssetConfirm() {
  if (modal?.type === "asset-detail") {
    const form = document.querySelector(".asset-detail-form");
    const projectId = form?.dataset?.project || "";
    const assetId = form?.dataset?.id || "";
    const liveBody = form ? assetDetailLiveBody(form) : null;
    const basicBody = modal.basicDirty && form ? assetDetailBasicBody(form) : null;
    const shouldSaveBasic = Boolean(basicBody && confirm("基本信息已修改，是否保存？"));
    clearTimeout(assetDetailAutosaveTimer);
    assetDetailAutosaveTimer = null;
    assetImageContextMenu = null;
    modal = null;
    clearInterval(deleteProjectTimer);
    render();
    if (form && projectId && assetId) {
      api(`/api/projects/${projectId}/assets/${assetId}`, { method: "PATCH", body: shouldSaveBasic ? { ...liveBody, ...basicBody } : liveBody })
        .then((result) => {
          state = result.constants ? result : state;
          normalizeSelection();
        })
        .catch((error) => toast(error.message || "资产自动保存失败"));
    }
    return;
  }
  modal = null;
  assetImageContextMenu = null;
  clearInterval(deleteProjectTimer);
  render();
}

app.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const action = form.dataset.submitAction || form.dataset.action;
  try {
	    if (action === "save-script-annotation") {
      const activePopover = scriptAnnotationPopover;
      const comment = String(formDataObject(form).comment || "").trim();
      if (!activePopover?.assetId) return toast("请先选中剧本文字");
      if (!comment) return toast("请输入批注评论");
      const project = state.projects.find((item) => item.id === (activePopover.projectId || activeProjectId));
      const asset = project?.assets.find((item) => item.id === activePopover.assetId);
      if (!project || !asset) return toast("文件不存在");
      const scrollState = captureScriptScrollState();
      const previous = scriptAnnotationList(asset);
      const nextAnnotation = {
        id: activePopover.annotationId || `note_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 7)}`,
        sectionIndex: Number(activePopover.sectionIndex || 0),
        sectionTitle: activePopover.sectionTitle || "",
        quote: String(activePopover.quote || "").slice(0, 500),
        comment: comment.slice(0, 1000),
        createdAt: activePopover.createdAt || previous.find((item) => item.id === activePopover.annotationId)?.createdAt || nowClientTime()
      };
      const next = activePopover.annotationId
        ? previous.map((item) => item.id === activePopover.annotationId ? nextAnnotation : item)
        : [...previous, nextAnnotation];
      asset.scriptAnnotations = next;
      clearScriptAnnotationPopover();
      render();
      restoreScriptScrollState(scrollState);
      toast(activePopover.annotationId ? "批注已更新" : "批注已添加");
      api(`/api/projects/${project.id}/assets/${asset.id}`, {
        method: "PATCH",
        body: { scriptAnnotations: next }
      }).then((result) => {
        state = result.constants ? result : state;
        normalizeSelection();
      }).catch(async (error) => {
        asset.scriptAnnotations = previous;
        toast(error.message || "批注保存失败");
        try {
          await refreshFrom(await api("/api/state"));
          restoreScriptScrollState(scrollState);
        } catch {}
      });
	      return;
	    }
	    if (action === "assistant-message") {
      const cacheId = form.dataset.windowId;
      const current = assistantDraft(cacheId);
      const body = formDataObject(form);
      const message = String(body.message || "").trim();
      if (!message) return;
      const mode = current.mode;
      const userMessage = { role: "user", content: message, createdAt: nowClientTime() };
      const pendingMessages = [...current.messages, userMessage].slice(-60);
      setAssistantConversationDraft(cacheId, {
        mode,
        input: "",
        messages: pendingMessages,
        status: "running"
      }, { model: body.model || current.model });
      render();
      try {
        let assistantContent = "";
        let assistantActions = [];
        let finalModel = body.model || current.model;
        let finalMode = mode;
        let finalState = null;
        const assistantCreatedAt = nowClientTime();
        const syncAssistantDraft = (status = "running") => {
          const assistantMessage = {
            role: "assistant",
            content: assistantContent,
            actions: assistantActions,
            createdAt: assistantCreatedAt
          };
          setAssistantConversationDraft(cacheId, {
            mode: finalMode,
            input: "",
            messages: [...pendingMessages, assistantMessage].slice(-60),
            status
          }, { model: finalModel });
          render();
        };
        await streamAssistantApi({
            projectId: activeProjectId,
            episodeId: activeEpisodeId,
            mode,
            model: body.model || current.model,
            message,
            messages: pendingMessages.slice(-12)
          }, {
            onDelta: (delta) => {
              assistantContent += delta;
              syncAssistantDraft("running");
            },
            onActions: (actions) => {
              assistantActions = [...assistantActions, ...actions];
              syncAssistantDraft("running");
            },
            onDone: (assistant) => {
              finalMode = assistant.mode || mode;
              finalModel = assistant.model || finalModel;
              assistantActions = assistant.actions || assistantActions;
              finalState = assistant.state || null;
            }
          }
        );
        if (finalState?.constants) {
          state = finalState;
          normalizeSelection();
        }
        if (!assistantContent && assistantActions.length) assistantContent = "已处理。";
        applyAssistantUiActions(assistantActions);
        setAssistantConversationDraft(cacheId, {
          mode: finalMode,
          input: "",
          messages: [...pendingMessages, {
            role: "assistant",
            content: assistantContent || "我已处理完成。",
            actions: assistantActions,
            createdAt: assistantCreatedAt
          }].slice(-60),
          status: ""
        }, { model: finalModel });
        render();
        toast(mode === "agent" ? "Agent 已完成" : "AI 已回复");
      } catch (error) {
        const failureMessage = assistantErrorMessage(error);
        setAssistantConversationDraft(cacheId, {
          messages: [...pendingMessages, { role: "assistant", content: failureMessage, createdAt: nowClientTime() }].slice(-60),
          status: ""
        });
        render();
        toast(failureMessage);
      }
      return;
    }
    if (action === "login") {
      await api("/api/login", { method: "POST", body: formDataObject(form) });
      await loadState();
      return;
    }
    if (action === "register") {
      const body = formDataObject(form);
      if (body.password !== body.confirmPassword) throw new Error("两次输入的密码不一致");
      delete body.confirmPassword;
      await api("/api/register", { method: "POST", body });
      await loadState();
      return;
    }
    if (action === "create-project") {
      modal = null;
      const result = await api("/api/projects", { method: "POST", body: await projectFormBody(form) });
      newlyCreatedProjectId = result.projects?.[0]?.id || "";
      currentView = "projects";
      await refreshFrom(result);
      toast("项目已创建");
      return;
    }
    if (action === "rename-project-form") {
      const id = form.dataset.project;
      const name = String(formDataObject(form).name || "").trim();
      if (!name) return toast("请输入项目名");
      modal = null;
      await refreshFrom(await api(`/api/projects/${id}`, { method: "PATCH", body: { name } }));
      toast("项目已重命名");
      return;
    }
    if (action === "update-project") {
      const id = form.dataset.project;
      modal = null;
      await refreshFrom(await api(`/api/projects/${id}`, { method: "PATCH", body: await projectFormBody(form) }));
      toast("项目已保存");
      return;
    }
    if (action === "create-episode") {
      modal = null;
      await refreshFrom(await api(`/api/projects/${activeProjectId}/episodes`, { method: "POST", body: formDataObject(form) }));
      toast("剧集已创建");
      return;
    }
    if (action === "create-asset") {
      const body = formDataObject(form);
      body.imageUrl = await uploadFile(form.elements.file.files[0]);
      delete body.file;
      try {
        modal = null;
        await refreshFrom(await api(`/api/projects/${activeProjectId}/assets`, { method: "POST", body }));
        toast("资产已创建");
      } catch (error) {
        if (!error.message.includes("同名资产已存在")) throw error;
        if (confirm("同名资产已存在。选择“确定”替换原资产，选择“取消”返回后请改名。")) {
          body.replaceExisting = true;
          modal = null;
          await refreshFrom(await api(`/api/projects/${activeProjectId}/assets`, { method: "POST", body }));
          toast("已替换同名资产");
        } else {
          modal = { type: "create-asset" };
          render();
        }
      }
      return;
    }
    if (action === "update-asset") {
      await refreshFrom(await api(`/api/projects/${form.dataset.project}/assets/${form.dataset.id}`, { method: "PATCH", body: formDataObject(form) }));
      toast("资产已保存");
      return;
    }
    if (action === "save-settings") {
      const body = formDataObject(form);
      if (!body.password) delete body.password;
      if (!body.apiKey) delete body.apiKey;
      await refreshFrom(await api("/api/settings", { method: "PATCH", body }));
      toast("设置已保存");
      return;
    }
    if (action === "save-account-settings") {
      const body = formDataObject(form);
      if (!body.password) delete body.password;
      await refreshFrom(await api("/api/settings", { method: "PATCH", body }));
      modal = null;
      toast("账号信息已保存");
      return;
    }
    if (action === "save-blackbox-prompts") {
      const blackboxPrompts = {};
      form.querySelectorAll("[data-blackbox-entry]").forEach((card) => {
        const id = card.dataset.blackboxEntry;
        if (!id) return;
        blackboxPrompts[id] = {};
        card.querySelectorAll("[data-blackbox-field]").forEach((field) => {
          blackboxPrompts[id][field.dataset.blackboxField] = field.value;
        });
      });
      await refreshFrom(await api("/api/settings", { method: "PATCH", body: { blackboxPrompts } }));
      toast("黑盒提示词已保存");
      return;
    }
	    if (action === "image-generate") {
	      const body = formDataObject(form);
	      const cacheId = form.dataset.windowId;
	      const references = windowReferencePayload(cacheId);
	      const monitorId = startApiMonitorRequest({
	        projectId: activeProjectId,
	        endpoint: "/api/image-generate",
	        type: "image",
	        title: body.title || "图片生成",
	        model: body.model || state.settings.imageModel,
	        prompt: body.prompt || ""
	      });
	      startGenerationPreview("image", cacheId, body);
	      render();
	      try {
	        const result = await api("/api/image-generate", { method: "POST", body: { ...body, projectId: activeProjectId, assetIds: references.assetIds, assetImageRefs: references.assetImageRefs, images: references.images } });
	        await refreshFrom(result);
        finishGenerationPreview("image", cacheId);
        render();
        toast(result.generationError || "图片结果已加入资产库");
	      } catch (error) {
	        failGenerationPreview("image", cacheId, error);
	        render();
	        toast(error.message);
	      } finally {
	        finishApiMonitorRequest(monitorId);
	        render();
	      }
	      return;
	    }
	    if (action === "text-generate") {
	      const body = formDataObject(form);
	      const cacheId = form.dataset.windowId;
	      const references = windowReferencePayload(cacheId);
	      const monitorId = startApiMonitorRequest({
	        projectId: activeProjectId,
	        endpoint: "/api/text-generate",
	        type: "text",
	        title: body.taskType || body.title || "文本生成",
	        model: body.model || state.settings.textModel,
	        prompt: body.prompt || ""
	      });
	      startGenerationPreview("text", cacheId, body);
	      render();
	      try {
	        const result = await api("/api/text-generate", { method: "POST", body: { ...body, projectId: activeProjectId, assetIds: references.assetIds, assetImageRefs: references.assetImageRefs, images: references.images } });
	        await refreshFrom(result);
        finishGenerationPreview("text", cacheId);
        render();
        toast(result.generationError || "文本结果已加入生成记录");
	      } catch (error) {
	        failGenerationPreview("text", cacheId, error);
	        render();
	        toast(error.message);
	      } finally {
	        finishApiMonitorRequest(monitorId);
	        render();
	      }
	      return;
	    }
  } catch (error) {
    toast(error.message);
  }
});

app.addEventListener("dragstart", (event) => {
  const assetImageCard = event.target.closest("[data-asset-image-card]");
  if (assetImageCard && !event.target.closest("input, textarea, select, button")) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", `asset-image-sort:${assetImageCard.dataset.project}:${assetImageCard.dataset.id}:${encodeURIComponent(assetImageCard.dataset.url || "")}`);
    assetImageCard.classList.add("dragging");
    return;
  }
  const assetDrag = event.target.closest("[data-asset-drag]");
  if (assetDrag) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", `asset:${assetDrag.dataset.assetDrag}`);
    assetDrag.classList.add("dragging");
    return;
  }
  const resultDrag = event.target.closest("[data-result-drag]");
  if (resultDrag) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", `result:${resultDrag.dataset.resultDrag}`);
    resultDrag.classList.add("dragging");
    return;
  }
  const editorOutputDrag = event.target.closest("[data-editor-output-drag]");
  if (editorOutputDrag) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", `editor-output:${editorOutputDrag.dataset.editorOutputDrag}`);
    editorOutputDrag.classList.add("dragging");
    return;
  }
  const editorDrag = event.target.closest("[data-editor-drag-cache]");
  if (editorDrag) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", `editor:${editorDrag.dataset.editorDragCache}`);
    editorDrag.classList.add("dragging");
    return;
  }
  const stashItem = event.target.closest("[data-stash-id]");
  if (stashItem) {
    event.preventDefault();
    return;
  }
  const tab = event.target.closest("[data-drag-tab]");
  if (tab) {
    event.stopPropagation();
    const windowNode = tab.closest("[data-window]");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", `tab:${tab.dataset.dragTab}`);
    tab.classList.add("dragging");
    windowNode?.classList.add("tab-dragging");
    return;
  }
  const head = event.target.closest("[data-drag-window]");
  if (!head || event.target.closest("button, input, textarea, select, .window-tabs")) return;
  const windowNode = event.target.closest("[data-window]");
  const id = head.dataset.dragWindow;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", `window:${id}`);
  windowNode?.classList.add("dragging");
});

app.addEventListener("dragend", (event) => {
  document.querySelectorAll(".workspace-window.dragging, .workspace-window.drop-target, .workspace-window.merge-target, .workspace-window.tab-dragging, .stash-item.dragging, .window-tabs button.dragging, [data-asset-image-card].drop-target").forEach((node) => node.classList.remove("dragging", "drop-target", "merge-target", "tab-dragging"));
  document.querySelectorAll("[data-editor-drag-cache].dragging, [data-editor-output-drag].dragging, [data-result-drag].dragging, [data-asset-drag].dragging, [data-asset-image-card].dragging").forEach((node) => node.classList.remove("dragging"));
  document.querySelectorAll("[data-script-drop].drag-over").forEach((node) => node.classList.remove("drag-over"));
  document.querySelectorAll("[data-project-file-drop].drag-over").forEach((node) => node.classList.remove("drag-over"));
  document.querySelectorAll("[data-asset-drop].drag-over").forEach((node) => node.classList.remove("drag-over"));
  document.querySelectorAll("[data-role-asset-drop].drag-over, [data-asset-image-drop].drag-over").forEach((node) => node.classList.remove("drag-over"));
  removeWorkspaceDragGhost();
  removeWorkspaceInsertPreview();
  clearWorkspaceDockPreview();
});

app.addEventListener("animationend", (event) => {
  const tile = event.target.closest?.(".folder-tile-new");
  if (!tile || event.animationName !== "folderCreatePop") return;
  newlyCreatedProjectId = "";
  tile.classList.remove("folder-tile-new");
});

app.addEventListener("dragleave", (event) => {
  const projectFileDrop = event.target.closest("[data-project-file-drop]");
  if (projectFileDrop && !projectFileDrop.contains(event.relatedTarget)) projectFileDrop.classList.remove("drag-over");
  const scriptDrop = event.target.closest("[data-script-drop]");
  if (scriptDrop && !scriptDrop.contains(event.relatedTarget)) scriptDrop.classList.remove("drag-over");
  const assetDrop = event.target.closest("[data-asset-drop]");
  if (assetDrop && !assetDrop.contains(event.relatedTarget)) assetDrop.classList.remove("drag-over");
  const assetImageDrop = event.target.closest("[data-asset-image-drop], [data-role-asset-drop]");
  if (assetImageDrop && !assetImageDrop.contains(event.relatedTarget)) assetImageDrop.classList.remove("drag-over");
});

app.addEventListener("dragover", (event) => {
  const assetImageCard = event.target.closest("[data-asset-image-card]");
  if (assetImageCard && event.dataTransfer?.types?.includes("text/plain")) {
    event.preventDefault();
    assetImageCard.classList.add("drop-target");
    return;
  }
  const assetImageDrop = event.target.closest("[data-asset-image-drop], [data-role-asset-drop]");
  if (assetImageDrop && dataTransferHasImageFiles(event.dataTransfer)) {
    event.preventDefault();
    assetImageDrop.classList.add("drag-over");
    return;
  }
  const projectFileDrop = event.target.closest("[data-project-file-drop]");
  if (projectFileDrop && !projectHasScript(getProject()) && dataTransferHasProjectScriptFiles(event.dataTransfer)) {
    event.preventDefault();
    projectFileDrop.classList.add("drag-over");
    return;
  }
  const scriptDrop = event.target.closest("[data-script-drop]");
  if (scriptDrop) {
    event.preventDefault();
    scriptDrop.classList.add("drag-over");
    return;
  }
  const assetDrop = event.target.closest("[data-asset-drop]");
  if (assetDrop && dataTransferHasImageFiles(event.dataTransfer)) {
    event.preventDefault();
    assetDrop.classList.add("drag-over");
    return;
  }
  if (event.target.closest(".source-infinite-canvas")) {
    event.preventDefault();
    return;
  }
  if (event.target.closest(".stash-canvas-wrap")) {
    event.preventDefault();
    return;
  }
  const payload = event.dataTransfer?.types?.includes("text/plain") ? "" : "";
  const workspace = event.target.closest(".snap-workspace");
  const windowNode = event.target.closest("[data-window]");
  if (!windowNode && !workspace) return;
  event.preventDefault();
  const mode = event.target.closest(".window-head, .window-tabs") ? "tab" : "move";
  document.querySelectorAll(".workspace-window.drop-target").forEach((node) => {
    if (node !== windowNode) node.classList.remove("drop-target", "merge-target");
  });
  if (windowNode) {
    windowNode.classList.toggle("merge-target", mode === "tab");
    windowNode.classList.toggle("drop-target", mode === "move");
  }
});

app.addEventListener("drop", async (event) => {
  const sortTarget = event.target.closest("[data-asset-image-card]");
  const sortPayload = event.dataTransfer?.getData("text/plain") || "";
  if (sortTarget && sortPayload.startsWith("asset-image-sort:")) {
    event.preventDefault();
    document.querySelectorAll("[data-asset-image-card].drop-target").forEach((node) => node.classList.remove("drop-target"));
    const [, projectId, assetId, fromUrl] = sortPayload.split(":");
    await moveAssetImage(projectId, assetId, decodeURIComponent(fromUrl || ""), sortTarget.dataset.url);
    render();
    return;
  }
  const assetImageDrop = event.target.closest("[data-asset-image-drop], [data-role-asset-drop]");
  if (assetImageDrop) {
    const imageFiles = imageFilesFromTransfer(event.dataTransfer);
    if (imageFiles.length) {
      event.preventDefault();
      assetImageDrop.classList.remove("drag-over");
      const count = await uploadFilesToAsset(assetImageDrop.dataset.project, assetImageDrop.dataset.id, imageFiles);
      const uploadLabel = assetImageDrop.dataset.uploadLabel || "资产图片";
      render();
      toast(count ? `已上传 ${count} 张${uploadLabel}` : "没有可用图片");
      return;
    }
  }
  const projectFileDrop = event.target.closest("[data-project-file-drop]");
  if (projectFileDrop) {
    event.preventDefault();
    projectFileDrop.classList.remove("drag-over");
    const count = await uploadProjectSharedFiles(event.dataTransfer.files || []);
    render();
    toast(count ? "剧本已上传" : "请选择 doc、docx 或 txt 剧本文档");
    return;
  }
  const scriptDrop = event.target.closest("[data-script-drop]");
  if (scriptDrop) {
    event.preventDefault();
    scriptDrop.classList.remove("drag-over");
    const input = scriptDrop.querySelector('input[type="file"]');
    if (input) {
      input.files = event.dataTransfer.files;
      updateProjectUploadLabel(input);
    }
    return;
  }
  const assetDrop = event.target.closest("[data-asset-drop]");
  if (assetDrop) {
    const imageFiles = imageFilesFromTransfer(event.dataTransfer);
    if (imageFiles.length) {
      event.preventDefault();
      assetDrop.classList.remove("drag-over");
      const count = await uploadAssetFiles(imageFiles, assetDrop.dataset.uploadType || assetUploadTypeFromFilter());
      render();
      toast(count ? `已上传 ${count} 个资产` : "没有可用图片");
      return;
    }
  }
  const payload = event.dataTransfer.getData("text/plain");
  const sourceCanvas = event.target.closest(".source-infinite-canvas");
  if (sourceCanvas) {
    const files = [...(event.dataTransfer.files || [])].filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/") || file.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(file.name || ""));
    if (files.length) {
      event.preventDefault();
      const point = sourceCanvasPointFromEvent(event);
      const currentNodes = getSourceCanvasProject().nodes;
      const added = [];
      for (const [index, file] of files.entries()) {
        const node = await createSourceNodeFromFile(file, { x: point.x + index * 36, y: point.y + index * 36 });
        if (node) added.push(node);
      }
      setSourceCanvasNodes([...currentNodes, ...added]);
      setSourceCanvasSelection(added.map((node) => node.id));
      render();
      toast(`已拖入 ${added.length} 个素材`);
    }
    return;
  }
  const stashWrap = event.target.closest(".stash-canvas-wrap");
  const stashCanvas = event.target.closest(".stash-canvas") || stashWrap?.querySelector(".stash-canvas");
  if (stashWrap && stashCanvas) {
    event.preventDefault();
    const point = stashCanvasPoint(event, stashCanvas);
    if (payload.startsWith("asset:")) {
      const found = assetFromDragPayload(payload);
      const item = stashItemFromAsset(found?.asset, found?.image);
      if (!item) return toast("资产还没有图片");
      await addStashImageItem({
        x: point.x,
        y: point.y,
        src: item.src,
        assetId: item.assetId,
        title: item.title
      }, stashCacheFromNode(stashWrap));
      render();
      return;
    }
    if (payload.startsWith("result:")) {
      const found = resultFromDragPayload(payload);
      if (!found) return;
      if (found.type === "image") await addStashImageItem({
        x: point.x,
        y: point.y,
        src: found.src || "",
        title: found.title
      }, stashCacheFromNode(stashWrap));
      else addStashItem("text", {
        x: point.x,
        y: point.y,
        text: found.text || "",
        title: found.title
      }, stashCacheFromNode(stashWrap));
      render();
      return;
    }
    if (payload.startsWith("editor-output:")) {
      const found = outputFromDragPayload(payload);
      if (!found) return;
      await addStashImageItem({
        x: point.x,
        y: point.y,
        src: found.output.url,
        title: found.output.title
      }, stashCacheFromNode(stashWrap));
      render();
      return;
    }
    if (payload.startsWith("editor:")) {
      const cacheId = payload.slice(7);
      const draft = getImageEditorDraft(cacheId);
      const dataUrl = await editorDataUrl(draft, editorCropRect(draft));
      const src = await uploadDataUrl(dataUrl);
      await addStashImageItem({
        x: point.x,
        y: point.y,
        src,
        title: `${draft.sourceTitle || "编辑图片"} 裁切`
      }, stashCacheFromNode(stashWrap));
      render();
      return;
    }
    if (payload.startsWith("stash:")) {
      const item = findStashItem(payload.slice(6), stashCacheFromNode(stashWrap));
      updateStashItem(payload.slice(6), clampStashItemPoint(item, point, stashCanvas), stashCacheFromNode(stashWrap));
      render();
      return;
    }
    const files = [...(event.dataTransfer.files || [])].filter((file) => file.type.startsWith("image/"));
    if (files.length) {
      await addFilesToStash(files, { cacheId: stashCacheFromNode(stashWrap), canvasX: point.x, canvasY: point.y });
      render();
    }
    return;
  }
  const targetWindow = event.target.closest("[data-window]");
  const workspace = event.target.closest(".snap-workspace");
  if (!targetWindow && !workspace) return;
  event.preventDefault();
  const editorPanel = targetWindow?.querySelector?.(".image-editor-panel[data-editor-cache]");
  const imageFiles = [...(event.dataTransfer.files || [])].filter((file) => file.type.startsWith("image/"));
  if (editorPanel && imageFiles.length) {
    const current = getImageEditorDraft(editorPanel.dataset.editorCache);
    if (!current.sourceUrl) {
      const [file, ...rest] = imageFiles;
      const sourceUrl = await uploadFile(file);
      setEditorSource(editorPanel.dataset.editorCache, sourceUrl, file.name);
      if (rest.length) await addImageEditorFiles(editorPanel.dataset.editorCache, rest);
      toast(rest.length ? `已载入底图并添加 ${rest.length} 个图层` : "图片已拖入编辑窗口");
    } else {
      const count = await addImageEditorFiles(editorPanel.dataset.editorCache, imageFiles);
      toast(count ? `已添加 ${count} 个图层` : "没有可用图片");
    }
    return;
  }
  const targetWindowForm = targetWindow?.querySelector?.(".window-form[data-window-id]");
  if (targetWindowForm && imageFiles.length) {
    const added = await addFilesToWindowReferences(imageFiles, targetWindowForm.dataset.windowId);
    render();
    toast(added ? `已添加 ${added} 张参考图` : "没有可用图片");
    return;
  }
  if (payload.startsWith("asset:")) {
    if (!targetWindow) return;
    const found = assetFromDragPayload(payload);
    const item = stashItemFromAsset(found?.asset, found?.image);
    if (!item) return toast("资产还没有图片");
    await applyStashItemToWindow(item, targetWindow);
    return;
  }
  if (payload.startsWith("editor-output:")) {
    if (!targetWindow) return;
    const found = outputFromDragPayload(payload);
    if (!found) return;
    await applyStashItemToWindow({
      id: found.output.id,
      type: "image",
      src: found.output.url,
      title: found.output.title
    }, targetWindow);
    return;
  }
  if (payload.startsWith("result:")) {
    if (!targetWindow) return;
    const found = resultFromDragPayload(payload);
    if (!found) return;
    await applyStashItemToWindow({
      id: `result_${Date.now().toString(36)}`,
      type: found.type,
      src: found.src || "",
      text: found.text || "",
      title: found.title
    }, targetWindow);
    return;
  }
  if (payload.startsWith("editor:")) {
    if (!targetWindow) return;
    const cacheId = payload.slice(7);
    const draft = getImageEditorDraft(cacheId);
    const dataUrl = await editorDataUrl(draft, editorCropRect(draft));
    const src = await uploadDataUrl(dataUrl);
    await applyStashItemToWindow({
      id: `editor_${Date.now().toString(36)}`,
      type: "image",
      src,
      title: `${draft.sourceTitle || "编辑图片"} 裁切`
    }, targetWindow);
    return;
  }
  if (payload.startsWith("stash:")) {
    const item = findStashItem(payload.slice(6), defaultStashCacheId());
    if (item && targetWindow && !targetWindow.querySelector(".stash-panel")) await applyStashItemToWindow(item, targetWindow);
    return;
  }
  if (payload.startsWith("tab:")) {
    const [, sourceWindowId, type] = payload.match(/^tab:([^:]+):(.+)$/) || [];
    if (!sourceWindowId || !type) return;
    const layout = getGenerationLayout();
    const shouldMergeTab = targetWindow && targetWindow.dataset.window !== sourceWindowId && Boolean(event.target.closest(".window-head, .window-tabs"));
    setGenerationLayout(dropWindowTabInLayout(layout, sourceWindowId, type, targetWindow?.dataset.window || "", Boolean(shouldMergeTab)));
    smoothRender();
    return;
  }
  if (!targetWindow) return;
  const from = payload.startsWith("window:") ? payload.slice(7) : payload;
  const to = targetWindow.dataset.window;
  if (!from || !to || from === to) return;
  const layout = getGenerationLayout();
  const shouldMerge = Boolean(event.target.closest(".window-head, .window-tabs"));
  setGenerationLayout(moveWindowInLayout(layout, from, to, shouldMerge));
  smoothRender();
});

app.addEventListener("contextmenu", (event) => {
  const annotationNode = event.target.closest?.(".script-annotation-mark");
  if (annotationNode) {
    const source = annotationNode.closest("[data-script-annotation-source]");
    const annotationId = annotationNode.dataset.inlineAnnotationId || annotationNode.dataset.annotationId || "";
    const assetId = annotationNode.dataset.assetId || source?.dataset.assetId || "";
    if (annotationId && assetId) {
      event.preventDefault();
      const menuWidth = 108;
      const menuHeight = 42;
      scriptAnnotationContextMenu = {
        annotationId,
        assetId,
        projectId: source?.dataset.projectId || modal?.projectId || activeProjectId,
        x: Math.min(event.clientX, window.innerWidth - menuWidth - 8),
        y: Math.min(event.clientY, window.innerHeight - menuHeight - 8)
      };
      stashContextMenu = null;
      windowContextMenu = null;
      projectContextMenu = null;
      render();
      return;
    }
  }
  if (event.target.closest(".source-infinite-canvas")) {
    event.preventDefault();
    const node = event.target.closest("[data-node-id]");
    const connection = event.target.closest(".source-connection-hit");
    const root = document.querySelector(".source-infinite-canvas");
    const rect = root?.getBoundingClientRect();
    if (node) {
      setSourceCanvasSelection([node.dataset.nodeId]);
      sourceCanvasContextMenu = {
        type: "node",
        nodeId: node.dataset.nodeId,
        x: rect ? event.clientX - rect.left : event.clientX,
        y: rect ? event.clientY - rect.top : event.clientY
      };
      render();
      return;
    }
    if (connection) {
      setSourceCanvasSelectedConnection(connection.dataset.connectionId || "");
      sourceCanvasContextMenu = {
        type: "connection",
        connectionId: connection.dataset.connectionId || "",
        x: rect ? event.clientX - rect.left : event.clientX,
        y: rect ? event.clientY - rect.top : event.clientY
      };
      render();
      return;
    }
    sourceCanvasContextMenu = null;
    sourceCanvasConnectionMenu = null;
    render();
    return;
  }
  const stashWrap = event.target.closest(".stash-canvas-wrap");
  const canvas = event.target.closest(".stash-canvas") || stashWrap?.querySelector(".stash-canvas");
  if (stashWrap && canvas) {
    event.preventDefault();
    canvas.focus();
    const point = stashCanvasPoint(event, canvas);
    const item = event.target.closest("[data-stash-id]");
    const panelRect = canvas.closest(".stash-panel")?.getBoundingClientRect();
    const cacheId = stashCacheFromNode(canvas);
    if (item && !getStashSelection(cacheId).includes(item.dataset.stashId)) setStashSelection(cacheId, [item.dataset.stashId]);
    stashContextMenu = {
      cacheId,
      menuX: panelRect ? event.clientX - panelRect.left : event.clientX,
      menuY: panelRect ? event.clientY - panelRect.top : event.clientY,
      canvasX: point.x,
      canvasY: point.y,
      itemId: item?.dataset.stashId || ""
    };
    stashInsertPoint = stashContextMenu;
    windowContextMenu = null;
    addWindowMenuOpen = false;
    render();
    requestAnimationFrame(() => canvas.focus());
    return;
  }
  const windowHotArea = event.target.closest(".window-head, .window-tabs");
  const windowNode = windowHotArea?.closest("[data-window]");
  if (!windowNode) return;
  event.preventDefault();
  windowContextMenu = { id: windowNode.dataset.window, x: event.clientX, y: event.clientY };
  stashContextMenu = null;
  addWindowMenuOpen = false;
  render();
});

app.addEventListener("paste", async (event) => {
  const windowForm = event.target.closest?.(".window-form[data-window-id]");
  const pastedImageFiles = [...(event.clipboardData?.items || [])].filter((item) => item.type.startsWith("image/")).map((item) => item.getAsFile()).filter(Boolean);
  const editorPanel = event.target.closest?.(".image-editor-panel[data-editor-cache]") || document.activeElement?.closest?.(".image-editor-panel[data-editor-cache]");
  if (editorPanel && pastedImageFiles.length) {
    event.preventDefault();
    const count = await addImageEditorFiles(editorPanel.dataset.editorCache, pastedImageFiles);
    toast(count ? `已粘贴 ${count} 个图层` : "没有可用图片");
    return;
  }
  if (windowForm && pastedImageFiles.length) {
    event.preventDefault();
    const added = await addFilesToWindowReferences(pastedImageFiles, windowForm.dataset.windowId);
    render();
    toast(added ? `已粘贴 ${added} 张参考图` : "没有可用图片");
    return;
  }
  const sourceCanvas = event.target.closest?.(".source-infinite-canvas") || document.querySelector(".source-canvas-layer:focus")?.closest?.(".source-infinite-canvas");
  if (sourceCanvas) {
    const files = pastedImageFiles;
    if (files.length) {
      event.preventDefault();
      const center = sourceCanvasVisibleCenter();
      const currentNodes = getSourceCanvasProject().nodes;
      const added = [];
      for (const [index, file] of files.entries()) {
        const node = await createSourceNodeFromFile(file, { x: center.x + index * 36, y: center.y + index * 36 });
        if (node) added.push(node);
      }
      setSourceCanvasNodes([...currentNodes, ...added]);
      setSourceCanvasSelection(added.map((node) => node.id));
      render();
      toast(`已粘贴 ${added.length} 张图片`);
      return;
    }
    const text = event.clipboardData?.getData("text/plain");
    if (text?.trim()) {
      event.preventDefault();
      const node = createSourceCanvasNode("text", sourceCanvasVisibleCenter(), {
        title: text.trim().slice(0, 32) || "剪贴板文本",
        metadata: { content: text.trim(), status: "success", fontSize: 14 }
      });
      setSourceCanvasNodes([...getSourceCanvasProject().nodes, node]);
      setSourceCanvasSelection([node.id]);
      render();
      toast("已粘贴文本节点");
      return;
    }
  }
  const canvas = event.target.closest?.(".stash-canvas") || document.querySelector(".stash-canvas:focus");
  if (!canvas) return;
  const cacheId = stashCacheFromNode(canvas);
  const wrap = canvas.closest(".stash-canvas-wrap");
  const rect = wrap?.getBoundingClientRect() || canvas.getBoundingClientRect();
  const point = stashCanvasPoint({ target: canvas, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }, canvas);
  const files = pastedImageFiles;
  if (files.length) {
    event.preventDefault();
    await addFilesToStash(files, { cacheId, canvasX: point.x, canvasY: point.y });
    render();
    return;
  }
  const text = event.clipboardData?.getData("text/plain");
  if (text) {
    event.preventDefault();
    addStashItem("text", { ...point, text }, cacheId);
    render();
  }
});

app.addEventListener("dblclick", async (event) => {
  const doubleActionTarget = event.target.closest?.("[data-double-action]");
  if (doubleActionTarget?.dataset.doubleAction === "open-result-image") {
    event.preventDefault();
    const url = doubleActionTarget.dataset.url || "";
    if (!url) return toast("该资产还没有图片");
    window.open(url, "_blank");
    return;
  }
  const assetImageDrop = event.target.closest?.("[data-asset-image-drop], [data-role-asset-drop]");
  const blankImageButton = event.target.closest?.(".asset-detail-image:not([data-asset-image-url])");
  if (assetImageDrop && (blankImageButton || !event.target.closest("[data-asset-image-url], input, textarea, select, button"))) {
    event.preventDefault();
    await chooseAndUploadAsset(assetImageDrop.dataset.project, assetImageDrop.dataset.id);
    return;
  }
  const annotationMark = event.target.closest?.(".script-annotation-mark");
  if (annotationMark) {
    const context = scriptAnnotationContextFromMark(annotationMark);
    if (context) {
      event.preventDefault();
      openScriptAnnotationEditor(context, {
        annotationId: context.annotationId,
        comment: context.comment
      });
      return;
    }
  }
  const annotationSource = event.target.closest?.("[data-script-annotation-source]");
  if (annotationSource) {
    setTimeout(() => {
      const context = scriptAnnotationSourceFromSelection(window.getSelection());
      if (context?.assetId) openScriptAnnotationEditor(context);
    }, 0);
    return;
  }
  const sourceNodeElement = event.target.closest("[data-node-id]");
  if (sourceNodeElement?.closest(".source-infinite-canvas")) {
    const node = getSourceCanvasProject().nodes.find((item) => item.id === sourceNodeElement.dataset.nodeId);
    if (node?.type === "text") {
      const text = sourceNodeElement.querySelector("[data-source-text-content]");
      if (text) {
        text.contentEditable = "true";
        text.focus();
      }
      return;
    }
    if (node?.metadata?.content && ["image", "video", "audio"].includes(node.type)) {
      modal = { type: "source-node-preview", nodeId: node.id };
      render();
      return;
    }
  }
  if (event.target.closest(".stash-minimap")) {
    resetStashView();
    render();
    return;
  }
  const item = event.target.closest("[data-stash-id]");
  if (!item) return;
  if (item.classList.contains("image")) {
    item.classList.add("preview");
    return;
  }
  const text = item.querySelector(".stash-text");
  if (text) {
    text.contentEditable = "true";
    text.focus();
  }
});

app.addEventListener("focusout", (event) => {
  const sourceText = event.target.closest("[data-source-text-content]");
  if (sourceText) {
    sourceText.contentEditable = "false";
    const nodeId = sourceText.dataset.sourceTextContent;
    setSourceCanvasNodes(getSourceCanvasProject().nodes.map((node) => node.id === nodeId ? { ...node, metadata: { ...(node.metadata || {}), content: sourceText.textContent || "", status: "success" } } : node), { history: false });
    return;
  }
  const text = event.target.closest(".stash-text");
  if (!text) return;
  const item = text.closest("[data-stash-id]");
  if (!item) return;
  text.contentEditable = "false";
  updateStashItem(item.dataset.stashId, { text: text.textContent.trim() }, stashCacheFromNode(item));
});

app.addEventListener("mouseleave", (event) => {
  event.target.closest?.(".stash-item.image.preview")?.classList.remove("preview");
  const wrap = event.target.closest?.(".stash-canvas-wrap");
  if (wrap) clearStashZoomHover(wrap);
}, true);

app.addEventListener("wheel", (event) => {
  if (handleSourceCanvasWheel(event)) return;
  const wrap = event.target.closest(".stash-canvas-wrap");
  if (!wrap) return;
  if (isInfiniteCanvasWrap(wrap)) {
    if (event.target.closest("input, textarea, select, .stash-text[contenteditable='true'], .canvas-main-toolbar, .canvas-zoom-dock")) return;
    event.preventDefault();
    const factor = Math.pow(1.1, -event.deltaY / 100);
    setInfiniteCanvasZoom(stashScale * factor, { x: event.clientX, y: event.clientY, wrap });
    return;
  }
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  setStashZoom(nextStashZoomLevel(event.deltaY > 0 ? 1 : -1), { x: event.clientX, y: event.clientY });
}, { passive: false });

window.addEventListener("keydown", (event) => {
  const assistantInput = event.target?.closest?.(".assistant-input");
  if (assistantInput && event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    const form = assistantInput.closest("form.assistant-panel");
    if (form) {
      event.preventDefault();
      if (form.querySelector(".assistant-send:disabled")) return;
      form.requestSubmit();
      return;
    }
  }
  const promptInput = event.target?.closest?.(".generation-prompt-input");
  if (promptInput && event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    const form = promptInput.closest("form.generation-workbench.type-image, form.generation-workbench.type-video");
    if (form) {
      event.preventDefault();
      if (form.querySelector(".generation-action-chip:disabled")) return;
      form.requestSubmit();
      return;
    }
  }
  const active = document.activeElement;
  const isEditing = active?.matches?.("input, textarea, select") || active?.isContentEditable;
  const mod = event.ctrlKey || event.metaKey;
  const sourceRoot = document.querySelector(".source-infinite-canvas");
  const hasSourceCanvasFocus = Boolean(sourceRoot && (sourceRoot.contains(active) || getSourceCanvasSelection().length));
  if (event.code === "Space" && sourceRoot && !isEditing) {
    sourceCanvasSpacePressed = true;
  }
  if (mod && hasSourceCanvasFocus && !isEditing) {
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      if (undoSourceCanvas()) event.preventDefault();
      return;
    }
    if (key === "y" || (key === "z" && event.shiftKey)) {
      if (redoSourceCanvas()) event.preventDefault();
      return;
    }
    if (key === "a") {
      setSourceCanvasSelection(getSourceCanvasProject().nodes.map((node) => node.id));
      render();
      event.preventDefault();
      return;
    }
    if (key === "c") {
      if (copySelectedSourceCanvas()) toast("已复制画布节点");
      event.preventDefault();
      return;
    }
    if (key === "x") {
      if (copySelectedSourceCanvas()) {
        deleteSelectedSourceCanvas();
        toast("已剪切画布节点");
      }
      event.preventDefault();
      return;
    }
    if (key === "v") {
      event.preventDefault();
      if (pasteSourceCanvasClipboard()) {
        toast("已粘贴画布节点");
      } else {
        void pasteSourceCanvasSystemClipboard();
      }
      return;
    }
    if (key === "d") {
      if (duplicateSourceCanvasNodes()) toast("已复制一份画布节点");
      event.preventDefault();
      return;
    }
  }
  if ((event.key === "Delete" || event.key === "Backspace") && hasSourceCanvasFocus && !isEditing) {
    if (deleteSelectedSourceCanvas()) {
      event.preventDefault();
      return;
    }
    const connectionId = getSourceCanvasSelectedConnection();
    if (connectionId) {
      setSourceCanvasConnections(getSourceCanvasProject().connections.filter((connection) => connection.id !== connectionId));
      setSourceCanvasSelectedConnection("");
      render();
      event.preventDefault();
      return;
    }
  }
  const cacheId = currentStashCacheId();
  const hasStashFocus = Boolean(document.querySelector(".stash-canvas:focus") || document.querySelector(".stash-panel [data-stash-id].selected"));
  if (mod && hasStashFocus && !isEditing) {
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      if (undoStash(cacheId)) event.preventDefault();
      return;
    }
    if (key === "y" || (key === "z" && event.shiftKey)) {
      if (redoStash(cacheId)) event.preventDefault();
      return;
    }
    if (key === "a") {
      setStashSelection(cacheId, getStashItems(cacheId).map((item) => item.id));
      render();
      event.preventDefault();
      return;
    }
    if (key === "c") {
      if (copySelectedStash(cacheId)) {
        toast("已复制暂存素材");
        event.preventDefault();
      }
      return;
    }
    if (key === "x") {
      if (cutSelectedStash(cacheId)) {
        toast("已剪切暂存素材");
        event.preventDefault();
      }
      return;
    }
    if (key === "v") {
      if (pasteStashClipboard(cacheId)) {
        toast("已粘贴暂存素材");
        event.preventDefault();
      }
      return;
    }
    if (key === "d") {
      if (duplicateSelectedStash(cacheId)) {
        toast("已复制一份暂存素材");
        event.preventDefault();
      }
      return;
    }
  }
  if ((event.key === "Delete" || event.key === "Backspace") && !isEditing) {
    if (deleteSelectedStash(cacheId)) {
      event.preventDefault();
      return;
    }
  }
  if (event.code === "Space" && document.querySelector(".stash-canvas:focus")) {
    stashSpaceActive = true;
    document.querySelector(".stash-canvas:focus")?.closest(".stash-canvas-wrap")?.classList.add("panning-ready");
    event.preventDefault();
  }
  if (event.key === "Escape") {
    clearScriptAnnotationPopover();
    closeContextMenus();
    removeWorkspaceDragGhost();
    removeWorkspaceInsertPreview();
    workspacePointerDrag = null;
    document.querySelectorAll(".workspace-window.dragging, .workspace-window.drop-target, .workspace-window.merge-target, .workspace-window.tab-dragging, .stash-item.dragging, .window-tabs button.dragging").forEach((node) => node.classList.remove("dragging", "drop-target", "merge-target", "tab-dragging"));
    stashExternalDrag = null;
    stashMarqueeDrag = null;
    removeStashGhost();
    document.querySelector("[data-stash-selection-rect]")?.remove();
  }
});

window.addEventListener("keyup", (event) => {
  if (event.code === "Space") sourceCanvasSpacePressed = false;
  if (event.code !== "Space") return;
  stashSpaceActive = false;
  document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.remove("panning-ready", "panning"));
});

document.addEventListener("selectionchange", scheduleScriptAnnotationSelectionUpdate);
document.addEventListener("mouseup", scheduleScriptAnnotationSelectionUpdate);

app.addEventListener("pointerdown", (event) => {
  scriptAnnotationPointerInside = Boolean(event.target.closest("[data-script-annotation-popover]"));
  if (handleSourceCanvasPointerDown(event)) return;
  if (!event.target.closest(".stash-menu, .window-context-menu") && !event.target.closest(".stash-canvas") && !event.target.closest("[data-window]")) {
    closeContextMenus();
  }
  const dockResizeHandle = event.target.closest("[data-dock-resize]");
  if (dockResizeHandle) {
    const side = dockResizeHandle.dataset.dockResize;
    const layout = getGenerationLayout();
    const docked = layout.windows.find((item) => item.dock === side);
    if (!docked) return;
    const width = clampWorkspaceDockWidth(docked.dockWidth || workspaceDockDefaultWidth);
    workspaceDockResize = {
      side,
      startX: event.clientX,
      startWidth: width,
      width
    };
    document.body.classList.add("workspace-dock-resizing");
    dockResizeHandle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return;
  }
  const editorCanvas = event.target.closest(".image-editor-canvas");
  if (editorCanvas) {
    const cacheId = editorCanvas.dataset.editorCache;
    const draft = getImageEditorDraft(cacheId);
    const point = canvasPoint(event, editorCanvas);
    editorCanvas.focus();
    if (draft.mode === "select") {
      const layer = editorLayerAtPoint(draft, point);
      if (layer) {
        imageEditorDrag = {
          type: "layer",
          cacheId,
          layerId: layer.id,
          start: point,
          layerStart: { x: layer.x, y: layer.y }
        };
        setImageEditorDraft(cacheId, { activeLayerId: layer.id });
      } else {
        imageEditorDrag = { type: "selection", cacheId, start: point };
        setImageEditorDraft(cacheId, { selection: { x: point.x, y: point.y, w: 0.01, h: 0.01 }, activeLayerId: "" });
      }
      editorCanvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    if (draft.mode === "grid") {
      const cellId = editorCellAtPoint(draft, point);
      if (cellId) {
        const selected = new Set(draft.selectedCells || []);
        if (selected.has(cellId)) selected.delete(cellId);
        else selected.add(cellId);
        setImageEditorDraft(cacheId, { selectedCells: [...selected] });
      }
      event.preventDefault();
      return;
    }
    if (draft.mode === "crop") {
      imageEditorDrag = { type: "crop", cacheId, start: point };
      editorCanvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    if (draft.mode === "brush") {
      const annotation = {
        type: "brush",
        color: draft.brushColor,
        size: draft.brushSize,
        points: [point]
      };
      imageEditorDrag = { type: "brush", cacheId, annotationIndex: draft.annotations.length };
      setImageEditorDraft(cacheId, { annotations: [...draft.annotations, annotation] });
      editorCanvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
    if (draft.mode === "box") {
      const annotation = {
        type: "box",
        color: draft.brushColor,
        size: draft.brushSize,
        x: point.x,
        y: point.y,
        w: 0.001,
        h: 0.001
      };
      imageEditorDrag = { type: "box", cacheId, start: point, annotationIndex: draft.annotations.length };
      setImageEditorDraft(cacheId, { annotations: [...draft.annotations, annotation] });
      editorCanvas.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      return;
    }
  }
  if (event.target.closest(".window-tools button, .minimized-window-chip, .single-window-collapse")) {
    workspacePointerDrag = null;
    return;
  }
  const tab = event.target.closest("[data-drag-tab]");
  if (tab) {
    closeContextMenus();
    const [windowId, type] = tab.dataset.dragTab.split(":");
    workspacePointerDrag = {
      kind: "tab",
      windowId,
      type,
      label: generationWindowMeta[type]?.[0] || "窗口标签",
      startX: event.clientX,
      startY: event.clientY,
      started: false
    };
    tab.setPointerCapture?.(event.pointerId);
    return;
  }
  const head = event.target.closest(".window-head[data-drag-window]");
  if (head && !event.target.closest("button, input, textarea, select, .window-tabs")) {
    closeContextMenus();
    const windowNode = head.closest("[data-window]");
    const title = windowNode?.querySelector("h2")?.textContent || "工作窗口";
    workspacePointerDrag = {
      kind: "window",
      windowId: head.dataset.dragWindow,
      label: title,
      startX: event.clientX,
      startY: event.clientY,
      started: false
    };
    head.setPointerCapture?.(event.pointerId);
    return;
  }
  const minimap = event.target.closest(".stash-minimap");
  if (minimap) {
    stashMinimapDrag = { minimap };
    moveStashViewFromMinimap(event, minimap);
    minimap.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return;
  }
  const panWrapTarget = event.target.closest(".stash-canvas-wrap");
  const panCanvas = event.target.closest(".stash-canvas") || panWrapTarget?.querySelector(".stash-canvas");
  const panWrap = panCanvas?.closest(".stash-canvas-wrap") || panWrapTarget;
  const infinitePan = isInfiniteCanvasWrap(panWrap);
  if (panCanvas && !event.target.closest("[data-stash-id]") && (event.button === 1 || stashSpaceActive || (infinitePan && event.button === 0 && !event.ctrlKey && !event.metaKey))) {
    closeContextMenus();
    const wrap = panWrap;
    panCanvas.focus();
    stashPanDrag = {
      wrap,
      startX: event.clientX,
      startY: event.clientY,
      x: stashView.x,
      y: stashView.y
    };
    panCanvas.closest(".stash-canvas-wrap")?.classList.add("panning");
    panCanvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return;
  }
  if (panCanvas && !event.target.closest("[data-stash-id]") && event.button === 0 && (!infinitePan || event.ctrlKey || event.metaKey)) {
    closeContextMenus();
    panCanvas.focus();
    const cacheId = stashCacheFromNode(panCanvas);
    const point = stashCanvasPoint(event);
    stashMarqueeDrag = {
      cacheId,
      startX: point.x,
      startY: point.y,
      x: point.x,
      y: point.y
    };
    if (!event.shiftKey) setStashSelection(cacheId, []);
    const rect = document.createElement("div");
    rect.className = "stash-selection-rect";
    rect.dataset.stashSelectionRect = "true";
    panCanvas.append(rect);
    event.preventDefault();
    return;
  }
  const itemNode = event.target.closest("[data-stash-id]");
  if (!itemNode || (event.target.closest("button") && !event.target.closest("[data-stash-move]")) || event.target.closest(".stash-text[contenteditable='true']")) return;
  const canvas = itemNode.closest(".stash-canvas");
  const panel = itemNode.closest(".stash-panel");
  const cacheId = stashCacheFromNode(itemNode);
  const item = findStashItem(itemNode.dataset.stashId, cacheId);
  if (!canvas || !item) return;
  if (!getStashSelection(cacheId).includes(item.id)) {
    setStashSelection(cacheId, event.shiftKey ? [...getStashSelection(cacheId), item.id] : [item.id]);
    itemNode.closest(".stash-panel")?.querySelectorAll("[data-stash-id]").forEach((node) => node.classList.toggle("selected", getStashSelection(cacheId).includes(node.dataset.stashId)));
  }
  if (!event.target.closest("[data-stash-move]")) {
    const ids = getStashSelection(cacheId).includes(item.id) ? getStashSelection(cacheId) : [item.id];
    stashExternalDrag = {
      id: item.id,
      ids,
      cacheId,
      startX: event.clientX,
      startY: event.clientY,
      started: false
    };
    itemNode.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    return;
  }
  const canvasRect = canvas.getBoundingClientRect();
  const movingIds = getStashSelection(cacheId).includes(item.id) ? getStashSelection(cacheId) : [item.id];
  const allSelPos = Object.fromEntries(getStashItems(cacheId).filter((candidate) => movingIds.includes(candidate.id)).map((candidate) => [candidate.id, { x: candidate.x, y: candidate.y }]));
  stashPointerDrag = {
    cacheId,
    id: item.id,
    panel,
    canvas,
    scale: stashScale,
    startX: event.clientX,
    startY: event.clientY,
    x: item.x,
    y: item.y,
    canvasLeft: canvasRect.left,
    canvasTop: canvasRect.top,
    allSelPos
  };
  itemNode.classList.add("dragging");
  itemNode.setPointerCapture?.(event.pointerId);
  event.preventDefault();
});

app.addEventListener("pointermove", (event) => {
  if (handleSourceCanvasPointerMove(event)) return;
  if (workspaceDockResize) {
    const direction = workspaceDockResize.side === "left" ? 1 : -1;
    const width = clampWorkspaceDockWidth(workspaceDockResize.startWidth + (event.clientX - workspaceDockResize.startX) * direction);
    workspaceDockResize.width = width;
    document.querySelector(`.workspace-side-dock.${workspaceDockResize.side}`)?.style.setProperty("--dock-width", `${width}px`);
    event.preventDefault();
    return;
  }
  if (imageEditorDrag) {
    const canvas = document.querySelector(`.image-editor-canvas[data-editor-cache="${escapeCssValue(imageEditorDrag.cacheId)}"]`);
    if (!canvas) return;
    const point = canvasPoint(event, canvas);
    const draft = getImageEditorDraft(imageEditorDrag.cacheId);
    if (imageEditorDrag.type === "selection") {
      setImageEditorDraft(imageEditorDrag.cacheId, {
        selection: normalizeRect({
          x: imageEditorDrag.start.x,
          y: imageEditorDrag.start.y,
          w: point.x - imageEditorDrag.start.x,
          h: point.y - imageEditorDrag.start.y
        }, 0.01)
      });
    }
    if (imageEditorDrag.type === "layer") {
      const layers = draft.layers.map((layer) => {
        if (layer.id !== imageEditorDrag.layerId) return layer;
        return {
          ...layer,
          ...normalizeLayerRect({
            x: imageEditorDrag.layerStart.x + point.x - imageEditorDrag.start.x,
            y: imageEditorDrag.layerStart.y + point.y - imageEditorDrag.start.y,
            w: layer.w,
            h: layer.h
          }, 0.01)
        };
      });
      setImageEditorDraft(imageEditorDrag.cacheId, { layers, activeLayerId: imageEditorDrag.layerId });
    }
    if (imageEditorDrag.type === "crop") {
      setImageEditorDraft(imageEditorDrag.cacheId, {
        crop: normalizeRect({
          x: imageEditorDrag.start.x,
          y: imageEditorDrag.start.y,
          w: point.x - imageEditorDrag.start.x,
          h: point.y - imageEditorDrag.start.y
        }, 0.02)
      });
    }
    if (imageEditorDrag.type === "brush") {
      const annotations = [...draft.annotations];
      const annotation = annotations[imageEditorDrag.annotationIndex];
      if (annotation) {
        const last = annotation.points[annotation.points.length - 1];
        if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 0.002) {
          annotations[imageEditorDrag.annotationIndex] = { ...annotation, points: [...annotation.points, point].slice(-900) };
          setImageEditorDraft(imageEditorDrag.cacheId, { annotations });
        }
      }
    }
    if (imageEditorDrag.type === "box") {
      const annotations = [...draft.annotations];
      const annotation = annotations[imageEditorDrag.annotationIndex];
      if (annotation) {
        annotations[imageEditorDrag.annotationIndex] = {
          ...annotation,
          ...normalizeRect({
            x: imageEditorDrag.start.x,
            y: imageEditorDrag.start.y,
            w: point.x - imageEditorDrag.start.x,
            h: point.y - imageEditorDrag.start.y
          }, 0.002)
        };
        setImageEditorDraft(imageEditorDrag.cacheId, { annotations });
      }
    }
    event.preventDefault();
    return;
  }
  updateStashZoomHover(event);
  if (stashMinimapDrag) {
    const minimap = stashMinimapDrag.minimap;
    if (minimap) moveStashViewFromMinimap(event, minimap);
    event.preventDefault();
    return;
  }
  if (stashMarqueeDrag) {
    const panel = document.querySelector(`.stash-panel[data-stash-cache="${stashMarqueeDrag.cacheId}"]`);
    const canvas = panel?.querySelector(".stash-canvas") || document.querySelector(".stash-canvas");
    const point = stashCanvasPoint({ target: canvas || event.target, clientX: event.clientX, clientY: event.clientY }, canvas);
    stashMarqueeDrag.x = point.x;
    stashMarqueeDrag.y = point.y;
    const rect = {
      x: Math.min(stashMarqueeDrag.startX, point.x),
      y: Math.min(stashMarqueeDrag.startY, point.y),
      w: Math.abs(point.x - stashMarqueeDrag.startX),
      h: Math.abs(point.y - stashMarqueeDrag.startY)
    };
    const node = document.querySelector("[data-stash-selection-rect]");
    if (node) {
      node.style.left = `${rect.x}px`;
      node.style.top = `${rect.y}px`;
      node.style.width = `${rect.w}px`;
      node.style.height = `${rect.h}px`;
    }
    const selectedIds = getStashItems(stashMarqueeDrag.cacheId).filter((item) => stashItemIntersectsSelection(item, rect)).map((item) => item.id);
    setStashSelection(stashMarqueeDrag.cacheId, selectedIds);
    document.querySelector(`.stash-panel[data-stash-cache="${stashMarqueeDrag.cacheId}"]`)?.querySelectorAll("[data-stash-id]").forEach((itemNode) => itemNode.classList.toggle("selected", selectedIds.includes(itemNode.dataset.stashId)));
    event.preventDefault();
    return;
  }
  if (stashExternalDrag) {
    const distance = Math.hypot(event.clientX - stashExternalDrag.startX, event.clientY - stashExternalDrag.startY);
    if (distance < 5 && !stashExternalDrag.started) return;
    stashExternalDrag.started = true;
    showStashExternalGhost(stashExternalDrag, event);
    const targetWindow = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-window]");
    document.querySelectorAll(".workspace-window.drop-target").forEach((node) => node.classList.remove("drop-target"));
    if (targetWindow && !targetWindow.querySelector(".stash-panel")) targetWindow.classList.add("drop-target");
    event.preventDefault();
    return;
  }
  if (stashPanDrag) {
    const nextView = {
      x: Math.round(stashPanDrag.x + event.clientX - stashPanDrag.startX),
      y: Math.round(stashPanDrag.y + event.clientY - stashPanDrag.startY)
    };
    stashView = isInfiniteCanvasWrap(stashPanDrag.wrap) ? nextView : clampStashViewForWrap(nextView, stashPanDrag.wrap);
    applyStashView();
    if (isInfiniteCanvasWrap(stashPanDrag.wrap)) {
      updateCanvasZoomControls();
      scheduleEpisodeCanvasViewportSync();
    } else {
      showStashMinimap();
    }
    event.preventDefault();
    return;
  }
  if (workspacePointerDrag) {
    const distance = Math.hypot(event.clientX - workspacePointerDrag.startX, event.clientY - workspacePointerDrag.startY);
    if (distance < 7 && !workspacePointerDrag.started) return;
    workspacePointerDrag.started = true;
    event.preventDefault();
    document.querySelectorAll(".workspace-window.drop-target, .workspace-window.merge-target").forEach((node) => node.classList.remove("drop-target", "merge-target"));
    const source = document.querySelector(`[data-window="${workspacePointerDrag.windowId}"]`);
    source?.classList.add(workspacePointerDrag.kind === "tab" ? "tab-dragging" : "dragging");
    showWorkspaceDragGhost(workspacePointerDrag, event);
    updateWorkspaceDockHover(workspacePointerDrag, event);
    if (activeWorkspaceDockSideForDrag(workspacePointerDrag)) {
      removeWorkspaceInsertPreview();
      return;
    }
    const pointTarget = document.elementFromPoint(event.clientX, event.clientY);
    const targetWindow = pointTarget?.closest?.("[data-window]");
    removeWorkspaceInsertPreview();
    if (targetWindow && targetWindow.dataset.window !== workspacePointerDrag.windowId) {
      const mergeZone = Boolean(pointTarget.closest(".window-head, .window-tabs"));
      targetWindow.classList.toggle("merge-target", mergeZone);
      targetWindow.classList.toggle("drop-target", !mergeZone);
      if (!mergeZone) showWorkspaceInsertPreview(windowInsertTargetFromPoint(event.clientX, event.clientY, workspacePointerDrag.windowId));
    } else {
      showWorkspaceInsertPreview(windowInsertTargetFromPoint(event.clientX, event.clientY, workspacePointerDrag.windowId));
    }
    return;
  }

  if (!stashPointerDrag) return;
  const itemNode = stashPointerDrag.panel?.querySelector(`[data-stash-id="${stashPointerDrag.id}"]`);
  if (!itemNode) return;
  const deltaX = (event.clientX - stashPointerDrag.startX) / stashPointerDrag.scale;
  const deltaY = (event.clientY - stashPointerDrag.startY) / stashPointerDrag.scale;
  const item = findStashItem(stashPointerDrag.id, stashPointerDrag.cacheId);
  const next = clampStashItemPoint(item, { x: stashPointerDrag.x + deltaX, y: stashPointerDrag.y + deltaY }, stashPointerDrag.canvas);
  itemNode.style.left = `${next.x}px`;
  itemNode.style.top = `${next.y}px`;
  // Move all selected items together
  if (stashPointerDrag.allSelPos) {
    Object.entries(stashPointerDrag.allSelPos).forEach(([sid, spos]) => {
      if (sid === stashPointerDrag.id) return;
      const snode = stashPointerDrag.panel?.querySelector(`[data-stash-id="${sid}"]`);
      if (snode) {
        const sitem = findStashItem(sid, stashPointerDrag.cacheId);
        const snext = clampStashItemPoint(sitem, { x: spos.x + deltaX, y: spos.y + deltaY }, stashPointerDrag.canvas);
        snode.style.left = `${snext.x}px`;
        snode.style.top = `${snext.y}px`;
      }
    });
  }
});

app.addEventListener("pointerup", async (event) => {
  if (handleSourceCanvasPointerUp(event)) return;
  if (workspaceDockResize) {
    const resize = workspaceDockResize;
    workspaceDockResize = null;
    document.body.classList.remove("workspace-dock-resizing");
    setGenerationLayout(updateDockWidthInLayout(getGenerationLayout(), resize.side, resize.width));
    smoothRender();
    event.preventDefault();
    return;
  }
  if (imageEditorDrag) {
    imageEditorDrag = null;
    event.preventDefault();
    return;
  }
  if (stashMinimapDrag) {
    stashMinimapDrag = null;
    return;
  }
  if (stashMarqueeDrag) {
    stashMarqueeDrag = null;
    document.querySelectorAll("[data-stash-selection-rect]").forEach((node) => node.remove());
    return;
  }
  if (stashExternalDrag) {
    const drag = stashExternalDrag;
    stashExternalDrag = null;
    removeStashGhost();
    document.querySelectorAll(".workspace-window.drop-target").forEach((node) => node.classList.remove("drop-target"));
    const targetWindow = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-window]");
    if (drag.started && targetWindow && !targetWindow.querySelector(".stash-panel")) {
      const items = getStashItems(drag.cacheId).filter((item) => (drag.ids || [drag.id]).includes(item.id));
      await applyStashItemsToWindow(items, targetWindow);
    }
    return;
  }
  if (stashPanDrag) {
    const drag = stashPanDrag;
    stashPanDrag = null;
    drag.wrap?.classList.remove("panning");
    document.querySelectorAll(".stash-canvas-wrap").forEach((wrap) => wrap.classList.remove("panning"));
    return;
  }
  const control = event.target.closest(".window-tools button, .minimized-window-chip, .single-window-collapse");
  if (control && windowControlActions.has(control.dataset.action)) {
    event.preventDefault();
    suppressNextWindowControlClick = { action: control.dataset.action, windowId: control.dataset.windowId };
    handleWindowControlAction(control.dataset.action, control);
    return;
  }
  if (workspacePointerDrag) {
    const drag = workspacePointerDrag;
    const dockSide = activeWorkspaceDockSideForDrag(drag);
    workspacePointerDrag = null;
    removeWorkspaceDragGhost();
    const insertTarget = windowInsertTargetFromPoint(event.clientX, event.clientY, drag.windowId);
    removeWorkspaceInsertPreview();
    clearWorkspaceDockPreview();
    document.querySelectorAll(".workspace-window.dragging, .workspace-window.drop-target, .workspace-window.merge-target, .workspace-window.tab-dragging").forEach((node) => node.classList.remove("dragging", "drop-target", "merge-target", "tab-dragging"));
    if (!drag.started) return;
    suppressNextWindowTabClick = drag.kind === "tab";
    if (dockSide) {
      setGenerationLayout(dockWindowInLayout(getGenerationLayout(), drag.windowId, dockSide));
      toast(dockSide === "left" ? "已吸附到左侧" : "已吸附到右侧");
      smoothRender();
      return;
    }
    const pointTarget = document.elementFromPoint(event.clientX, event.clientY);
    const targetWindow = pointTarget?.closest?.("[data-window]");
    const shouldMerge = Boolean(targetWindow && targetWindow.dataset.window !== drag.windowId && pointTarget.closest(".window-head, .window-tabs"));
    const layout = getGenerationLayout();
    if (drag.kind === "tab") {
      if (shouldMerge) {
        setGenerationLayout(dropWindowTabInLayout(layout, drag.windowId, drag.type, targetWindow?.dataset.window || "", true));
      } else if (insertTarget?.node) {
        setGenerationLayout(insertDetachedTabInLayout(layout, drag.windowId, drag.type, insertTarget.node.dataset.window, insertBeforeFromTarget(insertTarget)));
      } else {
        setGenerationLayout(dropWindowTabInLayout(layout, drag.windowId, drag.type, "", false));
      }
      smoothRender();
      return;
    }
    if (drag.kind === "window" && targetWindow && targetWindow.dataset.window !== drag.windowId) {
      setGenerationLayout(shouldMerge
        ? moveWindowInLayout(layout, drag.windowId, targetWindow.dataset.window, true)
        : insertWindowInLayout(layout, drag.windowId, targetWindow.dataset.window, insertBeforeFromTarget(insertTarget)));
      smoothRender();
      return;
    }
    if (drag.kind === "window" && insertTarget?.node) {
      setGenerationLayout(insertWindowInLayout(layout, drag.windowId, insertTarget.node.dataset.window, insertBeforeFromTarget(insertTarget)));
      smoothRender();
      return;
    }
  }

  if (!stashPointerDrag) return;
  const drag = stashPointerDrag;
  stashPointerDrag = null;
  const itemNode = drag.panel?.querySelector(`[data-stash-id="${drag.id}"]`);
  itemNode?.classList.remove("dragging");
  document.querySelectorAll(".workspace-window.drop-target").forEach((node) => node.classList.remove("drop-target"));
  // Save all dragged positions
  if (drag.allSelPos) {
    const deltaX = (event.clientX - drag.startX) / drag.scale;
    const deltaY = (event.clientY - drag.startY) / drag.scale;
    const updates = {};
    Object.entries(drag.allSelPos).forEach(([sid, spos]) => {
      updates[sid] = clampStashItemPoint(findStashItem(sid, drag.cacheId), { x: spos.x + deltaX, y: spos.y + deltaY }, drag.canvas);
    });
    const allItems = getStashItems(drag.cacheId).map(item => {
      if (updates[item.id]) return { ...item, ...updates[item.id] };
      return item;
    });
    setStashItems(allItems, drag.cacheId);
    render();
    return;
  }
  const item = findStashItem(drag.id, drag.cacheId);
  const targetWindow = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-window]");
  if (item && targetWindow && !targetWindow.querySelector(".stash-panel")) {
    const deltaX = (event.clientX - drag.startX) / drag.scale;
    const deltaY = (event.clientY - drag.startY) / drag.scale;
    updateStashItem(drag.id, clampStashItemPoint(item, { x: drag.x + deltaX, y: drag.y + deltaY }, drag.canvas), drag.cacheId);
    await applyStashItemToWindow(item, targetWindow);
    return;
  }
  const canvas = itemNode?.closest(".stash-canvas");
  if (!canvas) return;
  const deltaX = (event.clientX - drag.startX) / drag.scale;
  const deltaY = (event.clientY - drag.startY) / drag.scale;
  updateStashItem(drag.id, clampStashItemPoint(item, { x: drag.x + deltaX, y: drag.y + deltaY }, canvas), drag.cacheId);
});

window.addEventListener("pointermove", (event) => {
  if (sourceCanvasConnecting || sourceCanvasResizeDrag) handleSourceCanvasPointerMove(event);
});

window.addEventListener("pointerup", (event) => {
  if (sourceCanvasConnecting || sourceCanvasResizeDrag || sourceCanvasPanState?.isPanning || sourceCanvasSelectionDrag || sourceCanvasNodeDrag || sourceCanvasMinimapDrag) handleSourceCanvasPointerUp(event);
});

window.addEventListener("mousemove", (event) => {
  if (sourceCanvasConnecting || sourceCanvasResizeDrag) handleSourceCanvasPointerMove(event);
});

window.addEventListener("mouseup", (event) => {
  if (sourceCanvasConnecting || sourceCanvasResizeDrag) handleSourceCanvasPointerUp(event);
});

window.addEventListener("pointercancel", () => {
  clearSourceCanvasPointerState();
  workspacePointerDrag = null;
  workspaceDockResize = null;
  document.body.classList.remove("workspace-dock-resizing");
  document.querySelectorAll(".workspace-window.dragging, .workspace-window.drop-target, .workspace-window.merge-target, .workspace-window.tab-dragging").forEach((node) => node.classList.remove("dragging", "drop-target", "merge-target", "tab-dragging"));
  removeWorkspaceDragGhost();
  removeWorkspaceInsertPreview();
  clearWorkspaceDockPreview();
});

app.addEventListener("click", async (event) => {
  const projectMenuTarget = projectMenuTargetFromEvent(event);
  if (projectMenuTarget) {
    event.preventDefault();
    event.stopPropagation();
    try {
      await handleProjectMenuAction(projectMenuTarget.dataset.projectMenuAction, projectMenuTarget);
    } catch (error) {
      toast(error.message || "操作失败");
    }
    return;
  }
  if (projectContextMenu) {
    event.preventDefault();
    event.stopPropagation();
    closeContextMenus();
    return;
  }
  if (Date.now() < suppressProjectTileClickUntil && event.target?.closest?.("[data-project-tile]")) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const target = closestActionTarget(event);
	  if (!target) {
	    if (!event.target?.closest?.("[data-script-annotation-popover]") && !scriptAnnotationSourceFromSelection(window.getSelection())) clearScriptAnnotationPopover();
	    if (!event.target?.closest?.(".script-annotation-context-menu")) scriptAnnotationContextMenu = null;
	    if (apiMonitorOpen && !event.target?.closest?.(".api-monitor-wrap")) {
	      apiMonitorOpen = false;
	      render();
	      return;
	    }
	    if (!event.target?.closest?.(".source-connection-create-menu, .source-canvas-context-menu")) {
      const hadSourceMenu = Boolean(sourceCanvasConnectionMenu || sourceCanvasContextMenu);
      sourceCanvasConnectionMenu = null;
      sourceCanvasContextMenu = null;
      if (hadSourceMenu) {
        closeFloatingMenus();
        render();
        return;
      }
    }
    closeFloatingMenus();
    return;
  }
  const action = target.dataset.action;
  try {
	    if (settingsMenuOpen && !target.closest(".settings-menu-wrap") && action !== "toggle-settings-menu") settingsMenuOpen = false;
	    if (action === "toggle-settings-menu") {
	      settingsMenuOpen = !settingsMenuOpen;
	      render();
	      return;
	    }
	    if (action === "open-account-info") {
	      settingsMenuOpen = false;
	      modal = { type: "account-info" };
	      render();
	      return;
	    }
	    if (action === "open-api-settings") {
	      settingsMenuOpen = false;
	      currentView = "settings";
	      settingsSection = "api";
	      modal = null;
	      render();
	      return;
	    }
	    if (action === "open-blackbox-prompts") {
	      settingsMenuOpen = false;
	      currentView = "settings";
	      settingsSection = "prompts";
	      modal = null;
	      render();
	      return;
	    }
	    if (action === "close-settings-page") {
	      settingsMenuOpen = false;
	      modal = null;
	      if (history.length > 1) {
	        history.back();
	      } else {
	        currentView = "projects";
	        settingsSection = "api";
	        render();
	      }
	      return;
	    }
	    if (!target.closest("[data-script-annotation-popover]") && scriptAnnotationPopover && !scriptAnnotationSourceFromSelection(window.getSelection())) {
	      clearScriptAnnotationPopover();
	    }
	    if (!target.closest(".script-annotation-context-menu")) scriptAnnotationContextMenu = null;
	    if (apiMonitorOpen && !target.closest(".api-monitor-wrap") && !["toggle-api-monitor", "open-api-records"].includes(action)) {
	      apiMonitorOpen = false;
	    }
	    if (action === "show-login") {
      authMode = "login";
      renderLogin();
      return;
    }
    if (action === "show-register") {
      await loadAuthStatus();
      if (!authMeta.allowRegistration && authMeta.hasUsers) return toast("当前未开放新用户注册");
      authMode = "register";
      renderLogin();
      return;
    }
    if (action === "logout") {
      await api("/api/logout", { method: "POST" });
      state = null;
      authMode = "login";
      await loadAuthStatus();
      renderLogin();
      toast("已退出登录");
      return;
    }
    if (!target.closest(".add-window") && !["toggle-add-window", "add-window"].includes(action)) {
      addWindowMenuOpen = false;
      document.querySelector(".add-window-menu")?.remove();
    }
    if (action === "window-tab" && suppressNextWindowTabClick) {
      suppressNextWindowTabClick = false;
      return;
    }
    if (suppressNextWindowControlClick?.action === action && suppressNextWindowControlClick?.windowId === target.dataset.windowId) {
      suppressNextWindowControlClick = null;
      return;
    }
    if (handleWindowControlAction(action, target)) return;
    if (action === "assistant-mode") {
      setAssistantConversationDraft(target.dataset.cacheId, {
        mode: target.dataset.mode === "agent" ? "agent" : "chat"
      });
      render();
      return;
    }
    if (action === "assistant-quick-fill") {
      const form = target.closest(".assistant-panel");
      const cacheId = form?.dataset.windowId;
      const text = target.dataset.text || "";
      if (cacheId && text) {
        const nextMode = /^Agent[：:]/i.test(text) ? "agent" : assistantDraft(cacheId).mode;
        setAssistantConversationDraft(cacheId, {
          input: text.replace(/^Agent[：:]\s*/i, ""),
          mode: nextMode
        });
        render();
        requestAnimationFrame(() => {
          const input = document.querySelector(`.assistant-panel[data-window-id="${escapeCssValue(cacheId)}"] .assistant-input`);
          input?.focus();
          input?.setSelectionRange(input.value.length, input.value.length);
        });
      }
      return;
    }
	    if (action === "toggle-theme") {
	      applyUiTheme(uiTheme === "light" ? "dark" : "light", { persist: true });
	      render();
	      return;
	    }
	    if (action === "toggle-api-monitor") {
	      apiMonitorOpen = !apiMonitorOpen;
	      render();
	      return;
	    }
	    if (action === "open-api-records") {
	      apiMonitorOpen = false;
	      modal = { type: "api-records", projectId: activeProjectId };
	      render();
	      return;
	    }
	    if (action === "cancel-script-annotation") {
	      clearScriptAnnotationPopover();
	      return;
    }
    if (action === "nav") {
      currentView = target.dataset.view;
      modal = null;
      render();
    }
    if (action === "workspace-columns") {
      const layout = getGenerationLayout();
      setGenerationLayout({ ...layout, columns: Number(target.dataset.columns) });
      smoothRender();
    }
    if (action === "workspace-reset") {
      setGenerationLayout(defaultGenerationLayout());
      addWindowMenuOpen = false;
      closeContextMenus();
      smoothRender();
    }
    if (action === "toggle-add-window") {
      closeContextMenus();
      addWindowMenuOpen = !addWindowMenuOpen;
      render();
    }
    if (action === "add-window") {
      const layout = getGenerationLayout();
      const type = target.dataset.type;
      if (!generationWindowTypes.includes(type)) return;
      const slot = nextGenerationWindowSlot(layout, type);
      setGenerationLayout({ ...layout, windows: [...layout.windows, createGenerationWindow(type, { slot })] });
      if (type === "assistant") setWindowDraft(windowCacheId(type, slot), emptyAssistantDraft());
      addWindowMenuOpen = false;
      closeContextMenus();
      smoothRender();
      if (type === "assistant") {
        const nextCacheId = windowCacheId(type, slot);
        requestAnimationFrame(() => {
          document.querySelector(`.assistant-panel[data-window-id="${escapeCssValue(nextCacheId)}"] .assistant-input`)?.focus();
        });
      }
    }
    if (action === "result-filter") {
      outputResultFilter = target.dataset.type || "all";
      smoothRender();
    }
    if (action === "open-result-detail") {
      modal = {
        type: "result-detail",
        projectId: target.dataset.projectId || activeProjectId,
        recordId: target.dataset.recordId || "",
        resultIndex: Number(target.dataset.resultIndex || 0)
      };
      render();
      return;
    }
    if (action === "remove-reference-asset") {
      removeWindowReferenceAsset(target.dataset.cacheId, target.dataset.id);
      render();
      toast("参考图已删除");
      return;
    }
    if (action === "remove-reference-image") {
      removeWindowReferenceImage(target.dataset.cacheId, target.dataset.url);
      render();
      toast("参考图已删除");
      return;
    }
    if (action === "remove-reference-asset-image") {
      removeWindowReferenceAssetImage(target.dataset.cacheId, target.dataset.id, target.dataset.url);
      render();
      toast("参考图已删除");
      return;
    }
    if (action === "toggle-episode-assets-only") {
      episodeAssetsOnly = !episodeAssetsOnly;
      render();
      return;
    }
    if (action === "select-episode-assets") {
      const neededIds = [...episodeNeededAssetIds(getProject())];
      selectedLibraryAssetIds = neededIds;
      episodeAssetsOnly = true;
      render();
      toast(neededIds.length ? `已勾选 ${neededIds.length} 个本集需要资产` : "当前集还没有识别到需要资产");
      return;
    }
    if (action === "toggle-asset-stack") {
      toggleStackExpanded(target.dataset.id);
      render();
      return;
    }
    if (action === "set-episode-asset-default") {
      setEpisodeAssetDefault(target.dataset.id, target.dataset.url);
      render();
      toast("已设为本集默认图");
      return;
    }
    if (action === "add-asset-image-reference") {
      const cacheId = target.dataset.cacheId || currentReferenceCacheId();
      if (!cacheId) return toast("请先打开或聚焦一个生成窗口");
      const added = addAssetImageToGenerationReferences(cacheId, target.dataset.id, target.dataset.url);
      render();
      toast(added ? "已加入当前生成参考" : "没有可用生成窗口");
      return;
    }
    if (action === "asset-image-to-stash") {
      const project = getProject();
      const asset = project?.assets?.find((item) => item.id === target.dataset.id);
      const image = assetImages(asset).find((item) => item.url === target.dataset.url) || assetEpisodeImage(asset);
      const stashItem = stashItemFromAsset(asset, image);
      if (!stashItem) return toast("资产还没有图片");
      const point = stashVisibleCenterPoint();
      await addStashImageItem({
        x: point.canvasX,
        y: point.canvasY,
        src: stashItem.src,
        assetId: stashItem.assetId,
        title: stashItem.title
      }, point.cacheId || defaultStashCacheId());
      render();
      toast("已送入暂存面板");
      return;
    }
    if (action === "set-asset-primary-image") {
      await setAssetPrimaryImage(target.dataset.project, target.dataset.id, target.dataset.url);
      render();
      return;
    }
    if (action === "preview-asset-image") {
      if (modal?.type === "asset-detail" && modal.assetId === target.dataset.id) {
        modal.previewImageUrl = target.dataset.url || "";
      }
      render();
      return;
    }
    if (action === "remove-asset-image") {
      await removeAssetImage(target.dataset.project, target.dataset.id, target.dataset.url);
      render();
      return;
    }
    if (action === "focus-stash") {
      closeContextMenus();
      target.closest(".stash-canvas")?.focus();
    }
    if (action === "source-canvas-deselect") {
      setSourceCanvasSelection([]);
      render();
      return;
    }
    if (action === "source-canvas-undo") {
      if (undoSourceCanvas()) toast("已撤销");
      return;
    }
    if (action === "source-canvas-redo") {
      if (redoSourceCanvas()) toast("已重做");
      return;
    }
    if (action === "source-canvas-add-node") {
      const type = ["text", "image", "video", "audio", "config"].includes(target.dataset.type) ? target.dataset.type : "text";
      const offset = getSourceCanvasProject().nodes.length % 8;
      const center = sourceCanvasVisibleCenter();
      const node = createSourceCanvasNode(type, { x: center.x + offset * 26, y: center.y + offset * 26 });
      setSourceCanvasNodes([...getSourceCanvasProject().nodes, node]);
      setSourceCanvasSelection([node.id]);
      render();
      return;
    }
    if (action === "source-canvas-upload-image") {
      const files = await pickSourceCanvasFiles({ multiple: true });
      if (!files.length) return;
      const center = sourceCanvasVisibleCenter();
      const currentNodes = getSourceCanvasProject().nodes;
      const added = [];
      for (const [index, file] of files.entries()) {
        const node = await createSourceNodeFromFile(file, { x: center.x + index * 36, y: center.y + index * 36 });
        if (node) added.push(node);
      }
      setSourceCanvasNodes([...currentNodes, ...added]);
      setSourceCanvasSelection(added.map((node) => node.id));
      render();
      toast(`已上传 ${added.length} 个素材`);
      return;
    }
    if (action === "source-canvas-export") {
      sourceCanvasExportProject();
      return;
    }
    if (action === "source-canvas-import") {
      const [file] = await pickSourceCanvasFiles({ accept: "application/json,.json" });
      if (!file) return;
      await sourceCanvasImportProject(file);
      toast("画布已导入");
      return;
    }
    if (action === "source-canvas-toggle-info") {
      pushSourceCanvasHistory();
      setSourceCanvasProjectPatch({ canvasShowImageInfo: !getSourceCanvasProject().showImageInfo }, { render: true });
      return;
    }
    if (action === "source-canvas-delete-selected") {
      deleteSelectedSourceCanvas();
      return;
    }
    if (action === "source-canvas-clear") {
      if (!confirm("确定清空画布中的所有节点吗？")) return;
      setSourceCanvasNodes([]);
      setSourceCanvasSelection([]);
      render();
      return;
    }
    if (action === "source-canvas-background") {
      const mode = canvasBackgroundModes.includes(target.dataset.mode) ? target.dataset.mode : "lines";
      pushSourceCanvasHistory();
      setSourceCanvasProjectPatch({ canvasBackgroundMode: mode }, { render: true });
      return;
    }
    if (action === "source-canvas-toggle-minimap") {
      setSourceCanvasProjectPatch({ canvasMinimapOpen: !getSourceCanvasProject().minimapOpen }, { render: true });
      return;
    }
    if (action === "source-canvas-reset-view") {
      const root = document.querySelector(".source-infinite-canvas");
      const rect = root?.getBoundingClientRect();
      if (!rect) return;
      setSourceCanvasViewport({ x: rect.width / 2, y: rect.height / 2, k: 1 }, { render: true });
      return;
    }
    if (action === "source-close-connection-menu") {
      sourceCanvasConnectionMenu = null;
      render();
      return;
    }
    if (action === "source-create-connected-node") {
      if (!sourceCanvasConnectionMenu) return;
      const type = ["text", "image", "video", "audio", "config"].includes(target.dataset.type) ? target.dataset.type : "text";
      const node = createSourceCanvasNode(type, sourceCanvasConnectionMenu.world);
      const canvas = getSourceCanvasProject();
      const normalized = sourceCanvasNormalizeConnection(sourceCanvasConnectionMenu.connection.nodeId, node.id, sourceCanvasConnectionMenu.connection.handleType);
      setSourceCanvasNodes([...canvas.nodes, node]);
      if (normalized) setSourceCanvasConnections([...canvas.connections, { id: `conn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, ...normalized }], { history: false });
      setSourceCanvasSelection([node.id]);
      sourceCanvasConnectionMenu = null;
      render();
      return;
    }
    if (action === "source-context-duplicate") {
      if (sourceCanvasContextMenu?.type === "node") duplicateSourceCanvasNodes([sourceCanvasContextMenu.nodeId]);
      sourceCanvasContextMenu = null;
      return;
    }
    if (action === "source-context-delete") {
      if (sourceCanvasContextMenu?.type === "node") {
        setSourceCanvasSelection([sourceCanvasContextMenu.nodeId]);
        deleteSelectedSourceCanvas();
      } else if (sourceCanvasContextMenu?.type === "connection") {
        setSourceCanvasConnections(getSourceCanvasProject().connections.filter((connection) => connection.id !== sourceCanvasContextMenu.connectionId));
        setSourceCanvasSelectedConnection("");
        render();
      }
      sourceCanvasContextMenu = null;
      return;
    }
    if (action === "source-node-info") {
      modal = { type: "source-node-info", nodeId: target.dataset.nodeId };
      render();
      return;
    }
    if (action === "source-node-preview") {
      modal = { type: "source-node-preview", nodeId: target.dataset.nodeId };
      render();
      return;
    }
    if (action === "source-node-duplicate") {
      duplicateSourceCanvasNodes([target.dataset.nodeId]);
      return;
    }
    if (action === "source-node-delete") {
      setSourceCanvasSelection([target.dataset.nodeId]);
      deleteSelectedSourceCanvas();
      return;
    }
    if (action === "source-node-download") {
      const node = getSourceCanvasProject().nodes.find((item) => item.id === target.dataset.nodeId);
      if (!downloadSourceCanvasNode(node)) toast("没有可下载内容");
      return;
    }
    if (action === "source-node-upload") {
      const node = getSourceCanvasProject().nodes.find((item) => item.id === target.dataset.nodeId);
      const accept = node?.type === "video" ? "video/*" : node?.type === "audio" ? "audio/*" : node?.type === "image" ? "image/*" : "image/*,video/*,audio/*";
      const [file] = await pickSourceCanvasFiles({ accept });
      if (!file) return;
      await createSourceNodeFromFile(file, sourceCanvasVisibleCenter(), target.dataset.nodeId);
      render();
      toast("节点素材已更新");
      return;
    }
    if (action === "source-node-free-resize") {
      const canvas = getSourceCanvasProject();
      setSourceCanvasNodes(canvas.nodes.map((node) => node.id === target.dataset.nodeId ? { ...node, metadata: { ...(node.metadata || {}), freeResize: !node.metadata?.freeResize } } : node));
      render();
      return;
    }
    if (action === "source-node-font-dec" || action === "source-node-font-inc") {
      const delta = action === "source-node-font-inc" ? 2 : -2;
      setSourceCanvasNodes(getSourceCanvasProject().nodes.map((node) => {
        if (node.id !== target.dataset.nodeId) return node;
        const fontSize = Math.max(10, Math.min(48, (Number(node.metadata?.fontSize) || 14) + delta));
        return { ...node, metadata: { ...(node.metadata || {}), fontSize } };
      }));
      render();
      return;
    }
    if (action === "source-node-edit-text") {
      const text = document.querySelector(`[data-source-text-content="${escapeCssValue(target.dataset.nodeId)}"]`);
      if (text) {
        text.contentEditable = "true";
        text.focus();
      }
      return;
    }
    if (action === "source-node-generate-image" || action === "source-node-run-config" || action === "source-node-retry") {
      toast("当前项目还没有接入源项目的 AI 生成服务，画布节点/连接功能已保留。");
      return;
    }
    if (action === "canvas-deselect") {
      setStashSelection(target.dataset.cacheId || episodeCanvasCacheId(), []);
      render();
      return;
    }
    if (action === "canvas-undo") {
      if (undoStash(target.dataset.cacheId || episodeCanvasCacheId())) toast("已撤销");
      return;
    }
    if (action === "canvas-redo") {
      if (redoStash(target.dataset.cacheId || episodeCanvasCacheId())) toast("已重做");
      return;
    }
    if (action === "canvas-reset-view") {
      stashScale = 1;
      const wrap = document.querySelector(".episode-canvas-page .stash-canvas-wrap");
      if (wrap) {
        stashView = { x: Math.round(wrap.clientWidth / 2), y: Math.round(wrap.clientHeight / 2) };
        stashViewInitialized = true;
      } else {
        centerStashView();
      }
      applyStashView();
      updateCanvasZoomControls();
      scheduleEpisodeCanvasViewportSync();
      return;
    }
    if (action === "canvas-toggle-minimap") {
      setWindowDraft(target.dataset.cacheId || episodeCanvasCacheId(), { canvasMinimapOpen: !episodeCanvasMinimapOpen() });
      render();
      return;
    }
    if (action === "canvas-background-mode") {
      const mode = canvasBackgroundModes.includes(target.dataset.mode) ? target.dataset.mode : "lines";
      setWindowDraft(episodeCanvasCacheId(), { canvasBackgroundMode: mode });
      render();
      return;
    }
    if (action === "stash-zoom-level") {
      setStashZoom(Number(target.dataset.scale), { x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    if (action === "stash-minimap") {
      moveStashViewFromMinimap(event, target);
    }
    if (action === "editor-upload-source") {
      const [file] = await pickImageFiles();
      if (!file) return;
      const sourceUrl = await uploadFile(file);
      setEditorSource(target.dataset.cacheId, sourceUrl, file.name);
      toast("图片已载入编辑窗口");
      return;
    }
    if (action === "editor-upload-layer") {
      const files = await pickImageFiles({ multiple: true });
      if (!files.length) return;
      const count = await addImageEditorFiles(target.dataset.cacheId, files);
      toast(count ? `已添加 ${count} 个图层` : "没有可用图片");
      return;
    }
    if (action === "editor-use-selected-source") {
      const asset = getSelectedAssets().find((item) => assetEpisodeImage(item));
      if (!asset) return toast("请先选择一张有图资产");
      setEditorSource(target.dataset.cacheId, assetEpisodeImage(asset).url, asset.name);
      toast("已载入已选资产");
      return;
    }
    if (action === "editor-use-source") {
      setEditorSource(target.dataset.cacheId, target.dataset.url || "", target.dataset.title || "资产图片");
      toast("已载入图片");
      return;
    }
    if (action === "editor-select-layer") {
      if (target.closest("button, input")) return;
      setImageEditorDraft(target.dataset.cacheId, { activeLayerId: target.dataset.layerId, mode: "select" }, { render: true });
      return;
    }
    if (action === "editor-toggle-layer") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const layers = draft.layers.map((layer) => layer.id === target.dataset.layerId ? { ...layer, visible: !layer.visible } : layer);
      setImageEditorDraft(target.dataset.cacheId, { layers, activeLayerId: target.dataset.layerId }, { render: true });
      return;
    }
    if (action === "editor-remove-layer") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const layers = draft.layers.filter((layer) => layer.id !== target.dataset.layerId);
      setImageEditorDraft(target.dataset.cacheId, { layers, activeLayerId: layers[layers.length - 1]?.id || "" }, { render: true });
      return;
    }
    if (action === "editor-layer-up" || action === "editor-layer-down") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const layers = [...draft.layers];
      const index = layers.findIndex((layer) => layer.id === target.dataset.layerId);
      const nextIndex = action === "editor-layer-up" ? index + 1 : index - 1;
      if (index < 0 || nextIndex < 0 || nextIndex >= layers.length) return;
      const [layer] = layers.splice(index, 1);
      layers.splice(nextIndex, 0, layer);
      setImageEditorDraft(target.dataset.cacheId, { layers, activeLayerId: layer.id }, { render: true });
      return;
    }
    if (action === "editor-fit-layer-selection") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const rect = editorSelectionRect(draft);
      const layers = draft.layers.map((layer) => layer.id === draft.activeLayerId ? { ...layer, ...normalizeLayerRect(rect, 0.01) } : layer);
      setImageEditorDraft(target.dataset.cacheId, { layers, mode: "select" }, { render: true });
      toast("图层已贴到选区");
      return;
    }
    if (action === "editor-mode") {
      setImageEditorDraft(target.dataset.cacheId, { mode: target.dataset.mode }, { render: true });
      return;
    }
    if (action === "editor-toggle-filter") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const filter = target.dataset.filter;
      setImageEditorDraft(target.dataset.cacheId, {
        filters: { ...draft.filters, [filter]: !draft.filters?.[filter] }
      }, { render: true });
      return;
    }
    if (action === "editor-select-all-cells") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const cells = [];
      for (let row = 0; row < draft.gridRows; row += 1) {
        for (let col = 0; col < draft.gridCols; col += 1) cells.push(editorCellId(row, col));
      }
      setImageEditorDraft(target.dataset.cacheId, { selectedCells: cells, mode: "grid" }, { render: true });
      return;
    }
    if (action === "editor-clear-cells") {
      setImageEditorDraft(target.dataset.cacheId, { selectedCells: [] }, { render: true });
      return;
    }
    if (action === "editor-clear-annotations") {
      setImageEditorDraft(target.dataset.cacheId, { annotations: [] }, { render: true });
      return;
    }
    if (action === "editor-selection-to-crop") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      setImageEditorDraft(target.dataset.cacheId, { crop: editorSelectionRect(draft), mode: "crop" }, { render: true });
      toast("选区已设为裁切范围");
      return;
    }
    if (action === "editor-reset") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      setImageEditorDraft(target.dataset.cacheId, {
        ...defaultImageEditorDraft(),
        outputs: draft.outputs,
        sourceUrl: draft.sourceUrl,
        sourceTitle: draft.sourceTitle
      }, { render: true });
      toast("图片编辑已重置");
      return;
    }
    if (action === "editor-extract-crop") {
      const count = await extractEditorRects(target.dataset.cacheId, [editorCropRect(getImageEditorDraft(target.dataset.cacheId))], "裁切提取");
      toast(`已输出 ${count} 张图片`);
      return;
    }
    if (action === "editor-extract-selection") {
      const count = await extractEditorRects(target.dataset.cacheId, [editorSelectionRect(getImageEditorDraft(target.dataset.cacheId))], "选区提取");
      toast(`已输出 ${count} 张选区图片`);
      return;
    }
    if (action === "editor-extract-grid") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      const rects = draft.selectedCells.map((cellId) => editorCellRect(draft, cellId)).filter(Boolean);
      if (!rects.length) return toast("请先在宫格模式选择单元格");
      const count = await extractEditorRects(target.dataset.cacheId, rects, "宫格提取");
      toast(`已输出 ${count} 张宫格图片`);
      return;
    }
    if (action === "editor-output-edit") {
      const output = findEditorOutput(target.dataset.cacheId, target.dataset.outputId);
      if (!output) return toast("输出不存在");
      setEditorSource(target.dataset.cacheId, output.url, output.title);
      toast("已载入输出继续编辑");
      return;
    }
    if (action === "editor-output-stash") {
      const output = findEditorOutput(target.dataset.cacheId, target.dataset.outputId);
      if (!output) return toast("输出不存在");
      await addStashImageItem({ x: 120, y: 120, src: output.url, title: output.title }, defaultStashCacheId());
      render();
      toast("已送入暂存面板");
      return;
    }
    if (action === "editor-output-asset") {
      const output = findEditorOutput(target.dataset.cacheId, target.dataset.outputId);
      if (!output) return toast("输出不存在");
      const draftBefore = getImageEditorDraft(target.dataset.cacheId);
      await refreshFrom(await createEditorAssetFromOutput(output));
      setImageEditorDraft(target.dataset.cacheId, draftBefore, { render: true });
      toast("已导入资产库");
      return;
    }
    if (action === "editor-output-remove") {
      const draft = getImageEditorDraft(target.dataset.cacheId);
      setImageEditorDraft(target.dataset.cacheId, { outputs: draft.outputs.filter((item) => item.id !== target.dataset.outputId) }, { render: true });
      return;
    }
    if (action === "stash-add-text") {
      const point = target.dataset.cacheId ? stashVisibleCenterPoint(target.dataset.cacheId) : stashPointFromContext(stashContextMenu || stashInsertPoint);
      const cacheId = target.dataset.cacheId || point.cacheId || defaultStashCacheId();
      const item = addStashItem("text", { x: point.canvasX ?? 120, y: point.canvasY ?? 120, text: "" }, cacheId);
      closeContextMenus();
      stashInsertPoint = null;
      render();
      requestAnimationFrame(() => {
        const textItem = document.querySelector(`[data-stash-id="${item.id}"] .stash-text`);
        if (textItem) {
          textItem.contentEditable = "true";
          textItem.focus();
        }
      });
    }
    if (action === "stash-upload-local") {
      const point = target.dataset.cacheId ? stashVisibleCenterPoint(target.dataset.cacheId) : stashPointFromContext(stashContextMenu || stashInsertPoint, stashCacheFromNode(target));
      closeContextMenus();
      const origin = { cacheId: target.dataset.cacheId || point.cacheId || defaultStashCacheId(), canvasX: point.canvasX ?? 120, canvasY: point.canvasY ?? 120 };
      const files = await pickImageFiles({ multiple: true });
      if (!files.length) return;
      await addFilesToStash(files, origin);
      stashInsertPoint = null;
      render();
      toast(`已上传 ${files.length} 张图片`);
    }
    if (action === "stash-open-assets") {
      stashInsertPoint = target.dataset.cacheId ? stashVisibleCenterPoint(target.dataset.cacheId) : stashPointFromContext(stashContextMenu || stashInsertPoint, target.dataset.cacheId || stashCacheFromNode(target));
      closeContextMenus();
      modal = { type: "stash-assets" };
      render();
    }
    if (action === "stash-add-asset") {
      const project = getProject();
      const asset = [...(project?.assets || []), ...(state.publicAssets || [])].find((item) => item.id === target.dataset.id);
      const image = assetEpisodeImage(asset);
      if (!image) return toast("该资产没有图片");
      const origin = stashPointFromContext(stashInsertPoint);
      await addStashImageItem({
        x: origin.canvasX,
        y: origin.canvasY,
        src: image.url,
        title: asset.name,
        assetId: asset.id
      }, origin.cacheId || defaultStashCacheId());
      stashInsertPoint = null;
      modal = null;
      render();
      toast("已导入暂存面板");
    }
    
    
    
    
    
    
    
    
    
    if (action === "stash-remove") {
      const cacheId = stashContextMenu?.cacheId || defaultStashCacheId();
      setStashItems(getStashItems(cacheId).filter((item) => item.id !== target.dataset.id), cacheId);
      closeContextMenus();
      render();
    }
    if (action === "stash-edit-current") {
      const textItem = document.querySelector(`[data-stash-id="${target.dataset.id}"] .stash-text`);
      stashContextMenu = null;
      document.querySelector(".stash-menu")?.remove();
      if (textItem) {
        textItem.contentEditable = "true";
        textItem.focus();
      }
    }
    if (action === "stash-preview-current") {
      document.querySelector(`[data-stash-id="${target.dataset.id}"]`)?.classList.add("preview");
      stashContextMenu = null;
      document.querySelector(".stash-menu")?.remove();
    }
    if (action === "stash-clear") {
      const cacheId = target.dataset.cacheId || stashContextMenu?.cacheId || defaultStashCacheId();
      if (!confirm(cacheId === episodeCanvasCacheId() ? "确定清空画布中的所有素材吗？" : "确定清空暂存面板中的所有素材吗？")) return;
      setStashItems([], cacheId);
      closeContextMenus();
      render();
    }
        if (action === "stash-auto-arrange") {
      const cacheId = target.dataset.cacheId || stashContextMenu?.cacheId || defaultStashCacheId();
      const center = cacheId === episodeCanvasCacheId() ? stashVisibleCenterPoint(cacheId) : { canvasX: 60, canvasY: 60 };
      const sourceItems = getStashItems(cacheId);
      const columns = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(sourceItems.length || 1))));
      const startX = Math.round((center.canvasX || 60) - ((columns - 1) * 180) / 2);
      const startY = Math.round((center.canvasY || 60) - 90);
      const items = sourceItems.map((item, index) => ({
        ...item,
        x: startX + (index % columns) * 180,
        y: startY + Math.floor(index / columns) * 170
      }));
      setStashItems(items, cacheId);
      stashContextMenu = null;
      render();
    }
    if (action === "stash-remove-selected") {
      const cacheId = target.dataset.cacheId || currentStashCacheId();
      const selected = new Set(getStashSelection(cacheId));
      if (!selected.size) return;
      setStashItems(getStashItems(cacheId).filter((item) => !selected.has(item.id)), cacheId);
      setStashSelection(cacheId, []);
      closeContextMenus();
      render();
      return;
    }
    if (action === "stash-stack") {
      const cacheId = stashContextMenu?.cacheId || defaultStashCacheId();
      const sourceItems = selectedStashItems(cacheId);
      if (sourceItems.length > 1) {
        const minX = Math.min(...sourceItems.map((item) => item.x));
        const minY = Math.min(...sourceItems.map((item) => item.y));
        const stack = createStashItem("stack", {
          x: minX,
          y: minY,
          w: 220,
          h: 132,
          title: "已选叠放",
          text: `${sourceItems.length} 个素材`,
          items: sourceItems
        });
        setStashItems([...getStashItems(cacheId).filter((item) => !getStashSelection(cacheId).includes(item.id)), stack], cacheId);
        setStashSelection(cacheId, [stack.id]);
        stashContextMenu = null;
        render();
        return;
      }
      const grouped = Object.entries(getStashItems(cacheId).reduce((acc, item) => {
        const key = item.type === "image" ? "图片叠放" : "文字叠放";
        acc[key] = [...(acc[key] || []), item];
        return acc;
      }, {})).map(([title, items], index) => createStashItem("stack", {
        x: 80 + index * 260,
        y: 80,
        w: 220,
        h: 132,
        title,
        text: `${items.length} 个素材`,
        items
      }));
      setStashItems(grouped, cacheId);
      stashContextMenu = null;
      render();
    }
    if (action === "duplicate-window") {
      const layout = getGenerationLayout();
      const index = layout.windows.findIndex((item) => item.id === target.dataset.windowId);
      if (index < 0) return;
      const source = layout.windows[index];
      const clone = {
        ...source,
        id: createGenerationWindow(source.active).id,
        types: [...source.types],
        slots: nextSlotsForTypes(layout, source.types),
        minimized: false,
        fullscreen: false
      };
      const windows = [...layout.windows];
      windows.splice(index + 1, 0, clone);
      setGenerationLayout({ ...layout, windows });
      if (source.types.includes("assistant")) {
        setWindowDraft(windowCacheId("assistant", clone.slots.assistant), emptyAssistantDraft(assistantDraft(windowCacheId("assistant", windowSlotFor(source, "assistant"))).model));
      }
      closeContextMenus();
      smoothRender();
    }
    if (action === "merge-window") {
      const layout = getGenerationLayout();
      if (layout.windows.length < 2) return toast("至少需要两个窗口才能合并");
      const index = layout.windows.findIndex((item) => item.id === target.dataset.windowId);
      if (index < 0) return;
      const nextIndex = index === layout.windows.length - 1 ? 0 : index + 1;
      const current = layout.windows[index];
      const nextWindow = layout.windows[nextIndex];
      const merged = {
        id: `merged_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        types: [...new Set([...current.types, ...nextWindow.types])],
        active: current.active,
        slots: { ...(current.slots || {}), ...(nextWindow.slots || {}) },
        wide: current.wide || nextWindow.wide,
        short: current.short && nextWindow.short
      };
      const windows = layout.windows.filter((_, itemIndex) => itemIndex !== index && itemIndex !== nextIndex);
      windows.splice(Math.min(index, windows.length), 0, merged);
      setGenerationLayout({ ...layout, windows });
      closeContextMenus();
      smoothRender();
    }
    if (action === "split-window") {
      const layout = getGenerationLayout();
      const index = layout.windows.findIndex((item) => item.id === target.dataset.windowId);
      if (index < 0) return;
      const item = layout.windows[index];
      const windows = [...layout.windows];
      windows.splice(index, 1, ...item.types.map((type) => ({ ...createGenerationWindow(type, { slot: windowSlotFor(item, type) }), wide: false, short: false })));
      setGenerationLayout({ ...layout, windows });
      closeContextMenus();
      smoothRender();
    }
    if (action === "window-tab") {
      const layout = getGenerationLayout();
      const windows = layout.windows.map((item) => item.id === target.dataset.windowId ? { ...item, active: target.dataset.type } : item);
      setGenerationLayout({ ...layout, windows });
      smoothRender();
    }
    if (action === "rename-project") {
      const id = target.dataset.id || activeProjectId;
      const project = state.projects.find((item) => item.id === id);
      const name = prompt("新的项目名", project?.name || "");
      if (!name || !project) return;
      await refreshFrom(await api(`/api/projects/${project.id}`, { method: "PATCH", body: { name } }));
      closeContextMenus();
      toast("项目已重命名");
    }
    if (action === "edit-project") {
      modal = { type: "edit-project", projectId: target.dataset.id || activeProjectId };
      closeContextMenus();
      render();
    }
    if (action === "project-cost") {
      modal = { type: "project-cost", projectId: target.dataset.id || activeProjectId };
      closeContextMenus();
      render();
    }
    if (action === "confirm-delete-project") {
      modal = { type: "delete-project-confirm", projectId: target.dataset.id || activeProjectId, startedAt: Date.now() };
      closeContextMenus();
      clearInterval(deleteProjectTimer);
      deleteProjectTimer = setInterval(() => {
        if (modal?.type !== "delete-project-confirm") return clearInterval(deleteProjectTimer);
        render();
        if (Date.now() - modal.startedAt >= 5200) clearInterval(deleteProjectTimer);
      }, 1000);
      render();
    }
    if (action === "duplicate-project") {
      const result = await api(`/api/projects/${target.dataset.id || activeProjectId}/duplicate`, { method: "POST" });
      activeProjectId = result.projects[0]?.id || activeProjectId;
      await refreshFrom(result);
      toast("项目已复制");
    }
    if (action === "archive-project") {
      const id = target.dataset.id || activeProjectId;
      const project = state.projects.find((item) => item.id === id);
      await refreshFrom(await api(`/api/projects/${id}`, { method: "PATCH", body: { status: project?.status === "archived" ? "active" : "archived" } }));
      toast(project?.status === "archived" ? "项目已恢复" : "项目已归档");
    }
    if (action === "delete-project") {
      const id = target.dataset.id || activeProjectId;
      const project = state.projects.find((item) => item.id === id);
      if (modal?.type !== "delete-project-confirm" || Date.now() - (modal.startedAt || 0) < 5000) {
        if (!confirm(`确认删除项目“${project?.name || ""}”？此操作不可撤回。`)) return;
      }
      modal = null;
      await refreshFrom(await api(`/api/projects/${id}`, { method: "DELETE" }));
      activeProjectId = state.projects[0]?.id || "";
      currentView = "projects";
      render();
      toast("项目已删除");
    }
    if (action === "open-settings") {
      currentView = "settings";
      settingsSection = "api";
      settingsMenuOpen = false;
      modal = null;
      render();
    }
    if (action === "open-create-project") {
      modal = { type: "create-project" };
      render();
    }
    if (action === "open-create-episode") {
      modal = { type: "create-episode" };
      render();
    }
    if (action === "open-project-file-preview") {
      await openProjectFilePreview(target.dataset.projectFileId);
      return;
    }
    if (action === "jump-preview-episode") {
      jumpFilePreviewEpisode(target.dataset.target);
    }
    if (action === "create-preview-episode") {
      const project = state.projects.find((item) => item.id === (target.dataset.project || modal?.projectId || activeProjectId));
      const asset = project?.assets.find((item) => item.id === target.dataset.assetId);
      if (!project || !asset) return toast("文件不存在");
      const sections = scriptEpisodeSections(modal?.content || asset.note || "");
      const sectionIndex = Number(target.dataset.sectionIndex || 0);
      const section = sections[sectionIndex];
      if (!section) return toast("未找到该集文本");
      modal = { ...modal, pendingCreateKey: `section-${sectionIndex}` };
      render();
      try {
        await refreshFrom(await createEpisodeFromScriptSection(project, asset, section, sectionIndex));
        modal = { ...modal, pendingCreateKey: "" };
        render();
      } catch (error) {
        modal = { ...modal, pendingCreateKey: "" };
        render();
        throw error;
      }
      toast("剧集已创建");
    }
    if (action === "create-all-preview-episodes") {
      const project = state.projects.find((item) => item.id === (target.dataset.project || modal?.projectId || activeProjectId));
      const asset = project?.assets.find((item) => item.id === (target.dataset.assetId || modal?.assetId));
      if (!project || !asset) return toast("文件不存在");
      const sections = scriptEpisodeSections(modal?.content || asset.note || "");
      const missing = sections
        .map((section, index) => ({ section, index }))
        .filter((item) => !findEpisodeForScriptSection(project, asset, item.section, item.index));
      if (!missing.length) return toast("所有集数都已创建");
      modal = { ...modal, pendingCreateKey: "all" };
      render();
      let latest = null;
      try {
        for (const item of missing) {
          latest = await createEpisodeFromScriptSection(project, asset, item.section, item.index);
        }
        if (latest) await refreshFrom(latest);
        modal = { ...modal, pendingCreateKey: "" };
        render();
      } catch (error) {
        modal = { ...modal, pendingCreateKey: "" };
        render();
        throw error;
      }
      toast(`已创建 ${missing.length} 集`);
    }
    if (action === "toggle-script-annotation-mode") {
      const context = scriptAnnotationSourceFromSelection(window.getSelection()) || lastScriptAnnotationContext;
      if (context?.assetId) {
        openScriptAnnotationEditor(context);
        return;
      }
      lastScriptAnnotationContext = null;
      clearScriptAnnotationPopover({ keepSelection: true });
      toast("请先选中剧本文字");
    }
    if (action === "export-preview-txt") {
      const project = state.projects.find((item) => item.id === (modal?.projectId || activeProjectId));
      const asset = project?.assets.find((item) => item.id === modal?.assetId);
      if (!asset) return toast("文件不存在");
      const text = String(asset.note || modal?.content || "");
      const baseName = String(asset.name || "剧本").replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "_") || "剧本";
      downloadTextFile(`${baseName}.txt`, text);
      toast("已导出 txt");
    }
    if (action === "delete-script-annotation") {
      const project = state.projects.find((item) => item.id === (target.dataset.projectId || modal?.projectId || activeProjectId));
      const asset = project?.assets.find((item) => item.id === target.dataset.assetId);
      if (!project || !asset) return toast("文件不存在");
      const next = scriptAnnotationList(asset).filter((annotation) => annotation.id !== target.dataset.annotationId);
      await refreshFrom(await api(`/api/projects/${project.id}/assets/${asset.id}`, {
        method: "PATCH",
        body: { scriptAnnotations: next }
      }));
      scriptAnnotationContextMenu = null;
      toast("批注已删除");
    }
    if (action === "open-create-asset") {
      modal = { type: "create-asset" };
      render();
    }
	    if (action === "open-one-click-assets") {
	      oneClickAssetTypes = normalizedOneClickAssetTypes(oneClickAssetTypes);
	      modal = { type: "one-click-assets" };
	      render();
	    }
	    if (action === "one-click-toggle-type") {
	      const type = target.dataset.type;
	      if (!["role", "scene", "prop"].includes(type)) return;
	      const currentTypes = currentOneClickAssetTypes(target.closest(".one-click-assets-panel") || document);
	      const nextTypes = currentTypes.includes(type)
	        ? currentTypes.filter((item) => item !== type)
	        : normalizedOneClickAssetTypes([...currentTypes, type]);
	      oneClickAssetTypes = nextTypes;
	      target.classList.toggle("active", nextTypes.includes(type));
	      target.setAttribute("aria-pressed", nextTypes.includes(type) ? "true" : "false");
	      return;
	    }
	    if (action === "one-click-submit") {
	      await runOneClickAssetFind(currentOneClickAssetTypes(target.closest(".one-click-assets-panel") || document));
	      return;
	    }
	    if (action === "one-click-generate-all-assets") {
	      toast("生成全部资产稍后按你的说明接入");
	      return;
    }
    if (action === "close-modal") {
      await closeModalWithAssetConfirm();
      return;
    }
    if (action === "open-project") {
      closeContextMenus();
      activeProjectId = target.dataset.id;
      currentView = "project";
      projectTab = "segments";
      assetSelectionMode = false;
      selectedLibraryAssetIds = [];
      normalizeSelection();
      render();
    }
    if (action === "back-projects") {
      currentView = "projects";
      render();
    }
    if (action === "project-tab") {
      projectTab = target.dataset.tab;
      if (projectTab !== "assets") {
        assetSelectionMode = false;
        selectedLibraryAssetIds = [];
      }
      render();
    }
    if (action === "asset-filter") {
      assetFilter = target.dataset.type;
      selectedLibraryAssetIds = [];
      render();
    }
    if (action === "open-asset-selection") {
      assetSelectionMode = true;
      render();
    }
    if (action === "close-asset-selection") {
      assetSelectionMode = false;
      selectedLibraryAssetIds = [];
      render();
    }
    if (action === "toggle-library-asset") {
      const id = target.dataset.id;
      assetSelectionMode = true;
      selectedLibraryAssetIds = selectedLibraryAssetIds.includes(id) ? selectedLibraryAssetIds.filter((item) => item !== id) : [...selectedLibraryAssetIds, id];
      render();
    }
    if (action === "asset-to-stash") {
      const project = getProject();
      const asset = project?.assets?.find((item) => item.id === target.dataset.id);
      const image = assetImages(asset).find((item) => item.url === target.dataset.url) || assetEpisodeImage(asset);
      const stashItem = stashItemFromAsset(asset, image);
      if (!stashItem) return toast("资产还没有图片");
      const point = stashVisibleCenterPoint();
      await addStashImageItem({
        x: point.canvasX,
        y: point.canvasY,
        src: stashItem.src,
        assetId: stashItem.assetId,
        title: stashItem.title
      }, point.cacheId || defaultStashCacheId());
      render();
      toast("已送入暂存面板");
    }
    if (action === "select-visible-assets") {
      assetSelectionMode = true;
      const project = getProject();
      const usageMap = buildAssetUsageMap(project);
      const visible = filterAssets(project.assets, assetFilter, assetSearch, { status: assetStatusFilter, sort: assetSort, usageMap }).map((asset) => asset.id);
      selectedLibraryAssetIds = [...new Set([...selectedLibraryAssetIds, ...visible])];
      render();
    }
    if (action === "clear-visible-assets") {
      const project = getProject();
      const usageMap = buildAssetUsageMap(project);
      const visible = new Set(filterAssets(project.assets, assetFilter, assetSearch, { status: assetStatusFilter, sort: assetSort, usageMap }).map((asset) => asset.id));
      selectedLibraryAssetIds = selectedLibraryAssetIds.filter((id) => !visible.has(id));
      render();
    }
    if (action === "clear-library-selection") {
      selectedLibraryAssetIds = [];
      render();
    }
    if (action === "bulk-merge-assets") {
      if (selectedLibraryAssetIds.length < 2) return toast("请至少选择 2 个资产");
      if (!confirm(`确认合并 ${selectedLibraryAssetIds.length} 个资产？将保留第一个选中的资产。`)) return;
      await refreshFrom(await api(`/api/projects/${activeProjectId}/assets/bulk`, { method: "POST", body: { operation: "merge", ids: selectedLibraryAssetIds, primaryId: selectedLibraryAssetIds[0] } }));
      selectedLibraryAssetIds = [];
      assetSelectionMode = false;
      toast("已合并所选资产");
    }
    if (action === "bulk-favorite-assets") {
      if (!selectedLibraryAssetIds.length) return toast("请先选择资产");
      await refreshFrom(await api(`/api/projects/${activeProjectId}/assets/bulk`, { method: "POST", body: { operation: "favorite", ids: selectedLibraryAssetIds } }));
      toast(`已收藏 ${selectedLibraryAssetIds.length} 个资产`);
    }
    if (action === "bulk-publish-assets") {
      if (!selectedLibraryAssetIds.length) return toast("请先选择资产");
      await refreshFrom(await api(`/api/projects/${activeProjectId}/assets/bulk`, { method: "POST", body: { operation: "publish", ids: selectedLibraryAssetIds } }));
      toast(`已发布 ${selectedLibraryAssetIds.length} 个资产到公共库`);
    }
    if (action === "bulk-compliance-assets") {
      if (!selectedLibraryAssetIds.length) return toast("请先选择资产");
      await refreshFrom(await api(`/api/projects/${activeProjectId}/assets/bulk`, { method: "POST", body: { operation: "compliance", compliance: "占位通过", ids: selectedLibraryAssetIds } }));
      toast(`已检验 ${selectedLibraryAssetIds.length} 个资产`);
    }
    if (action === "bulk-delete-assets") {
      if (!selectedLibraryAssetIds.length) return toast("请先选择资产");
      if (!confirm(`确认删除 ${selectedLibraryAssetIds.length} 个资产？此操作不可撤回。`)) return;
      await refreshFrom(await api(`/api/projects/${activeProjectId}/assets/bulk`, { method: "POST", body: { operation: "delete", ids: selectedLibraryAssetIds } }));
      selectedLibraryAssetIds = [];
      assetSelectionMode = false;
      toast("已删除所选资产");
    }
    if (action === "use-preset") {
      const form = target.closest("form");
      const textarea = form?.querySelector("textarea[name='prompt']");
      if (textarea) {
        textarea.value = target.dataset.text || "";
        if (form?.dataset.windowId) setWindowDraft(form.dataset.windowId, { prompt: textarea.value });
      }
      toast("已填入预设提示词");
    }
    if (action === "open-episode") {
      activeEpisodeId = target.dataset.id;
      currentView = "episode";
      modal = null;
      render();
    }
    if (action === "back-project") {
      currentView = "project";
      render();
    }
    if (action === "episode-mode") {
      episodeMode = target.dataset.mode;
      render();
    }
    if (action === "open-asset-picker") {
      assetPickerTargetCacheId = target.dataset.cacheId || "";
      modal = { type: "asset-picker" };
      render();
    }
    if (action === "picker-tab") {
      pickerTab = target.dataset.tab;
      render();
    }
    if (action === "toggle-pick-asset") {
      const id = target.dataset.id;
      selectedAssetIds = selectedAssetIds.includes(id) ? selectedAssetIds.filter((item) => item !== id) : [...selectedAssetIds, id];
      render();
    }
    if (action === "apply-asset-picker") {
      const added = assetPickerTargetCacheId ? addAssetsToGenerationReferences(assetPickerTargetCacheId, selectedAssetIds) : 0;
      modal = null;
      assetPickerTargetCacheId = "";
      render();
      toast(added ? `已添加 ${added} 个有图资产到当前生成` : selectedAssetIds.length ? "所选资产还没有可用图片" : "未选择资产");
    }
    if (action === "open-asset-detail") {
      modal = { type: "asset-detail", projectId: target.dataset.project, assetId: target.dataset.id };
      render();
    }
    if (action === "toggle-asset-tags-edit") {
      if (modal?.type === "asset-detail") modal.editTags = !modal.editTags;
      render();
      return;
    }
    if (action === "generate-auto-asset-image") {
      const projectId = target.dataset.project;
      const assetId = target.dataset.id;
      const project = state.projects.find((item) => item.id === projectId);
      const asset = project?.assets?.find((item) => item.id === assetId);
      if (!asset) return toast("资产不存在");
      if (asset.type !== "role") return toast("当前仅角色资产支持生成资产图");
      const form = target.closest("form");
      const cacheId = assetGenerationCacheId(projectId, assetId, "role-image");
      const clientPreviewId = cacheId;
      const monitorId = startApiMonitorRequest({
        projectId,
        endpoint: `/api/projects/${projectId}/assets/${assetId}/generate-role-image`,
        type: "image",
        title: `${asset.name || "角色"} 资产图`,
        model: state.settings.imageModel || "",
        prompt: asset.name || ""
      });
      startAssetGenerationCooldown(assetId);
      startGenerationPreview("image", cacheId, {
        clientPreviewId,
        projectId,
        targetAssetId: assetId,
        title: `${asset.name || "角色"} 资产图`,
        prompt: asset.name || ""
      });
      render();
      try {
        if (form) {
          await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, { method: "PATCH", body: formDataObject(form) }));
        }
        const result = await api(`/api/projects/${projectId}/assets/${assetId}/generate-role-image`, { method: "POST", body: { clientPreviewId } });
        await refreshFrom(result);
        const updatedAsset = state.projects.find((item) => item.id === projectId)?.assets?.find((item) => item.id === assetId);
        if (modal?.type === "asset-detail" && modal.assetId === assetId) modal.previewImageUrl = assetImages(updatedAsset)[0]?.url || modal.previewImageUrl || "";
        delete generationPreviewByWindow[cacheId];
        toast(result.generationError || "角色资产已生成");
      } catch (error) {
        failGenerationPreview("image", cacheId, error);
        toast(error.message || "角色资产生成失败");
      } finally {
        finishApiMonitorRequest(monitorId);
        render();
      }
      return;
    }
    if (action === "generate-role-outfit") {
      const projectId = target.dataset.project;
      const assetId = target.dataset.id;
      const form = target.closest("form");
      const asset = state.projects.find((item) => item.id === projectId)?.assets?.find((item) => item.id === assetId);
      if (!asset) return toast("资产不存在");
      if (!asset.imageUrl) return toast("生成换装需要当前默认图");
      const clothingText = form?.elements?.roleClothing?.value || roleProfile(asset, state.projects.find((item) => item.id === projectId)).clothing || "";
      if (!String(clothingText).trim()) return toast("请先填写服饰");
      const cacheId = assetGenerationCacheId(projectId, assetId, "role-outfit");
      const clientPreviewId = cacheId;
      const monitorId = startApiMonitorRequest({
        projectId,
        endpoint: `/api/projects/${projectId}/assets/${assetId}/generate-role-outfit`,
        type: "image",
        title: `${asset.name || "角色"} 换装`,
        model: state.settings.imageModel || "",
        prompt: clothingText
      });
      startAssetGenerationCooldown(assetId);
      startGenerationPreview("image", cacheId, {
        clientPreviewId,
        projectId,
        targetAssetId: assetId,
        title: `${asset.name || "角色"} 换装`,
        prompt: clothingText
      });
      render();
      try {
        if (form) await flushAssetDetailLiveSave(form);
        const result = await api(`/api/projects/${projectId}/assets/${assetId}/generate-role-outfit`, { method: "POST", body: { clientPreviewId } });
        await refreshFrom(result);
        const updatedAsset = state.projects.find((item) => item.id === projectId)?.assets?.find((item) => item.id === assetId);
        if (modal?.type === "asset-detail" && modal.assetId === assetId) modal.previewImageUrl = assetImages(updatedAsset)[0]?.url || modal.previewImageUrl || "";
        delete generationPreviewByWindow[cacheId];
        toast(result.generationError || "换装资产已生成");
      } catch (error) {
        failGenerationPreview("image", cacheId, error);
        toast(error.message || "生成换装失败");
      } finally {
        finishApiMonitorRequest(monitorId);
        render();
      }
      return;
    }
    if (action === "generate-scene-multi-angle") {
      toast("生成多角度功能待补充");
      return;
    }
    if (action === "publish-asset") {
      await refreshFrom(await api(`/api/projects/${target.dataset.project}/assets/${target.dataset.id}/publish`, { method: "POST" }));
      toast("已上传公共资产库");
    }
    if (action === "copy-public-asset") {
      if (!activeProjectId) return toast("请先选择一个项目");
      try {
        await refreshFrom(await api(`/api/public-assets/${target.dataset.id}/copy`, { method: "POST", body: { projectId: activeProjectId } }));
        toast("已复制到当前项目");
      } catch (error) {
        if (!error.message.includes("同名资产")) throw error;
        if (!confirm("当前项目已有同名资产，是否用公共库版本替换？")) return;
        await refreshFrom(await api(`/api/public-assets/${target.dataset.id}/copy`, { method: "POST", body: { projectId: activeProjectId, replaceExisting: true } }));
        toast("已替换当前项目资产");
      }
    }
    if (action === "copy-asset-name") {
      await navigator.clipboard.writeText(target.dataset.name || "");
      toast("资产名称已复制");
    }
    if (action === "copy-result-prompt") {
      await navigator.clipboard.writeText(target.dataset.prompt || "");
      toast("提示词已复制");
    }
    if (action === "copy-result-content") {
      await navigator.clipboard.writeText(target.dataset.content || "");
      toast("结果内容已复制");
    }
    if (action === "reuse-result-prompt") {
      reusePromptInGenerationWindow(target.dataset.resultType || "image", target.dataset.prompt || "");
      toast("已填回生成窗口");
    }
    if (action === "open-result-image") {
      if (!target.dataset.url) return toast("该结果暂无图片");
      window.open(target.dataset.url, "_blank");
    }
    if (action === "download-asset") {
      if (!target.dataset.url) return toast("该资产还没有图片");
      window.open(target.dataset.url, "_blank");
    }
    if (action === "compliance-asset") {
      await refreshFrom(await api(`/api/projects/${target.dataset.project}/assets/${target.dataset.id}`, {
        method: "PATCH",
        body: { compliance: "占位通过" }
      }));
      toast("Seedance 合规检验已记录");
    }
    if (action === "delete-asset") {
      if (!confirm("确认删除该资产？此操作不可撤回。")) return;
      await refreshFrom(await api(`/api/projects/${target.dataset.project}/assets/${target.dataset.id}`, { method: "DELETE" }));
      modal = null;
      render();
      toast("资产已删除");
    }
    if (action === "upload-asset-image") {
      await chooseAndUploadAsset(target.dataset.project, target.dataset.id);
    }
    if (action === "download-context-asset-image") {
      if (!assetImageContextMenu?.url) return;
      window.open(assetImageContextMenu.url, "_blank");
      assetImageContextMenu = null;
      render();
      return;
    }
    if (action === "remove-context-asset-image") {
      if (!assetImageContextMenu) return;
      const { projectId, assetId, url } = assetImageContextMenu;
      assetImageContextMenu = null;
      await removeAssetImage(projectId, assetId, url);
      render();
      return;
    }
    if (action === "delete-context-asset-image") {
      if (!assetImageContextMenu) return;
      if (!confirm("确认删除这张图片？删除后不会进入历史资产。")) return;
      const { projectId, assetId, url, history } = assetImageContextMenu;
      assetImageContextMenu = null;
      await deleteAssetImage(projectId, assetId, url, { history });
      render();
      return;
    }
    if (action === "restore-asset-history-image") {
      const projectId = target.dataset.project || assetImageContextMenu?.projectId;
      const assetId = target.dataset.id || assetImageContextMenu?.assetId;
      const url = target.dataset.url || assetImageContextMenu?.url;
      assetImageContextMenu = null;
      await restoreAssetHistoryImage(projectId, assetId, url);
      render();
      return;
    }
    if (action === "compliance-context-asset-image") {
      if (!assetImageContextMenu) return;
      const { projectId, assetId } = assetImageContextMenu;
      assetImageContextMenu = null;
      await refreshFrom(await api(`/api/projects/${projectId}/assets/${assetId}`, {
        method: "PATCH",
        body: { compliance: "占位通过" }
      }));
      toast("合规检验已记录");
      render();
      return;
    }
    if (action === "export-all") {
      window.location.href = "/api/export";
    }
  } catch (error) {
    toast(error.message);
  }
});

document.addEventListener("click", async (event) => {
  const target = projectMenuTargetFromEvent(event);
  if (!target) return;
  event.preventDefault();
  event.stopPropagation();
  try {
    await handleProjectMenuAction(target.dataset.projectMenuAction, target);
  } catch (error) {
    toast(error.message || "操作失败");
  }
}, true);

document.addEventListener("pointerdown", async (event) => {
  if (!projectContextMenu) return;
  const target = projectMenuTargetFromEvent(event);
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
  suppressProjectTileClickUntil = Date.now() + 700;
  if (!target) {
    closeContextMenus();
    return;
  }
  try {
    await handleProjectMenuAction(target.dataset.projectMenuAction, target);
  } catch (error) {
    toast(error.message || "操作失败");
  }
}, true);

document.addEventListener("pointerdown", (event) => {
  if (!assetImageContextMenu) return;
  if (event.target.closest?.("[data-action='close-modal']")) return;
  if (event.target.closest?.(".asset-image-context-menu") || event.target.closest?.("[data-asset-image-url]")) return;
  assetImageContextMenu = null;
  render();
}, true);

app.addEventListener("contextmenu", (event) => {
  const assetImageTarget = event.target.closest("[data-asset-image-url]");
  if (assetImageTarget) {
    event.preventDefault();
    const form = assetImageTarget.closest(".asset-detail-form");
    assetImageContextMenu = {
      projectId: form?.dataset.project || modal?.projectId || activeProjectId,
      assetId: form?.dataset.id || modal?.assetId || "",
      url: assetImageTarget.dataset.assetImageUrl || "",
      history: assetImageTarget.dataset.imageScope === "history",
      x: event.clientX,
      y: event.clientY
    };
    render();
    return;
  }
  const tile = event.target.closest("[data-project-tile]");
  if (!tile) return;
  event.preventDefault();
  const menuWidth = 172;
  const menuHeight = 224;
  projectContextMenu = {
    projectId: tile.dataset.projectTile,
    x: Math.min(event.clientX, window.innerWidth - menuWidth - 10),
    y: Math.min(event.clientY, window.innerHeight - menuHeight - 10)
  };
  render();
});

app.addEventListener("input", (event) => {
  const target = event.target;
  const action = target.dataset?.action;
  const assetDetailForm = target.closest?.(".asset-detail-form");
  if (assetDetailForm && target.dataset.basicField !== undefined && modal?.type === "asset-detail") {
    modal.basicDirty = true;
  }
  if (assetDetailForm && target.dataset.liveField !== undefined) {
    if (target.name === "roleClothing") {
      const button = assetDetailForm.querySelector('[data-action="generate-role-outfit"]');
      if (button) button.disabled = !(target.value.trim() && button.dataset.hasImage === "true" && !generatingAssetIds.has(assetDetailForm.dataset.id));
    }
    scheduleAssetDetailLiveSave(assetDetailForm);
  }
  const windowForm = target.closest?.(".window-form[data-window-id]");
  if (windowForm?.classList.contains("assistant-panel") && target.name === "message") {
    setAssistantConversationDraft(windowForm.dataset.windowId, { input: target.value });
    return;
  }
  if (windowForm && target.name) {
    setWindowDraft(windowForm.dataset.windowId, { [target.name]: target.value });
  }
  if (action === "asset-search") {
    assetSearch = target.value;
    render();
    requestAnimationFrame(() => {
      const input = document.querySelector('[data-action="asset-search"]');
      input?.focus();
      input?.setSelectionRange(assetSearch.length, assetSearch.length);
    });
  }
  if (action === "public-asset-search") {
    publicAssetSearch = target.value;
    render();
    requestAnimationFrame(() => {
      const input = document.querySelector('[data-action="public-asset-search"]');
      input?.focus();
      input?.setSelectionRange(publicAssetSearch.length, publicAssetSearch.length);
    });
  }
  if (action === "editor-brush-color") {
    setImageEditorDraft(target.dataset.cacheId, { brushColor: target.value });
  }
  if (action === "editor-brush-size") {
    setImageEditorDraft(target.dataset.cacheId, { brushSize: Number(target.value) });
  }
  if (action === "editor-layer-opacity") {
    const draft = getImageEditorDraft(target.dataset.cacheId);
    const layers = draft.layers.map((layer) => layer.id === target.dataset.layerId ? { ...layer, opacity: Number(target.value) } : layer);
    setImageEditorDraft(target.dataset.cacheId, { layers, activeLayerId: target.dataset.layerId });
  }
  if (action === "source-canvas-zoom-range") {
    sourceCanvasSetZoom(Number(target.value) / 100);
  }
  if (action === "source-node-config-field") {
    const field = target.dataset.field;
    const nodeId = target.dataset.nodeId;
    setSourceCanvasNodes(getSourceCanvasProject().nodes.map((node) => {
      if (node.id !== nodeId) return node;
      let value = target.value;
      if (field === "count") value = Math.max(1, Math.min(15, Math.floor(Math.abs(Number(value)) || 1)));
      return { ...node, metadata: { ...(node.metadata || {}), [field]: value } };
    }), { history: false });
  }
  if (action === "canvas-zoom-range") {
    const wrap = document.querySelector(".episode-canvas-page .stash-canvas-wrap");
    setInfiniteCanvasZoom(Number(target.value) / 100, {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      wrap
    });
  }
});

app.addEventListener("change", (event) => {
  const target = event.target;
  const action = target.dataset?.action;
  const assetDetailForm = target.closest?.(".asset-detail-form");
  if (assetDetailForm && target.dataset.basicField !== undefined && modal?.type === "asset-detail") {
    modal.basicDirty = true;
  }
  if (assetDetailForm && target.dataset.liveField !== undefined) {
    if (target.name === "roleStylePreset") {
      target.closest(".role-profile-fields")?.classList.toggle("custom-style-active", target.value === "自定义");
    }
    scheduleAssetDetailLiveSave(assetDetailForm);
  }
  if (target.dataset?.imageMetaField !== undefined) {
    updateAssetImageMeta(target.dataset.project, target.dataset.id, target.dataset.url, { [target.dataset.metaKey]: target.value }).catch((error) => toast(error.message || "图片信息保存失败"));
    return;
  }
  if (action === "source-node-config-field") {
    const field = target.dataset.field;
    const nodeId = target.dataset.nodeId;
    setSourceCanvasNodes(getSourceCanvasProject().nodes.map((node) => {
      if (node.id !== nodeId) return node;
      let value = target.value;
      if (field === "count") value = Math.max(1, Math.min(15, Math.floor(Math.abs(Number(value)) || 1)));
      return { ...node, metadata: { ...(node.metadata || {}), [field]: value } };
    }), { history: false });
    return;
  }
  if (action === "project-shared-file-input") {
    const files = [...(target.files || [])];
    (async () => {
      const count = await uploadProjectSharedFiles(files);
      target.value = "";
      render();
      toast(count ? "剧本已上传" : "请选择 doc、docx 或 txt 剧本文档");
    })();
    return;
  }
  if (action === "script-reupload-input") {
    const file = target.files?.[0];
    (async () => {
      const count = await replaceProjectScriptFile(file);
      target.value = "";
      render();
      toast(count ? "剧本已重新上传" : "请选择 doc、docx 或 txt 剧本文档");
    })();
    return;
  }
  if (target.name === "documents") {
    updateProjectUploadLabel(target);
    return;
  }
  if (action === "asset-status-filter") {
    assetStatusFilter = target.value;
    selectedLibraryAssetIds = [];
    render();
    return;
  }
  if (action === "asset-sort") {
    assetSort = target.value;
    render();
    return;
  }
  if (action === "episode-sort") {
    episodeSort = episodeSortLabels[target.value] ? target.value : "nameAsc";
    render();
    return;
  }
  if (action === "assistant-conversation-select") {
    const cacheId = target.dataset.cacheId || target.closest?.(".assistant-panel")?.dataset.windowId;
    if (!cacheId) return;
    const nextId = target.value === "__new__"
      ? addAssistantConversation(cacheId, assistantDraft(cacheId).model)
      : target.value;
    if (target.value !== "__new__") switchAssistantConversation(cacheId, nextId);
    render();
    requestAnimationFrame(() => {
      document.querySelector(`.assistant-panel[data-window-id="${escapeCssValue(cacheId)}"] .assistant-input`)?.focus();
    });
    if (target.value === "__new__") toast("已新建对话");
    return;
  }
  if (action === "editor-grid-rows" || action === "editor-grid-cols") {
    const draft = getImageEditorDraft(target.dataset.cacheId);
    const rows = action === "editor-grid-rows" ? Number(target.value) : draft.gridRows;
    const cols = action === "editor-grid-cols" ? Number(target.value) : draft.gridCols;
    setImageEditorDraft(target.dataset.cacheId, {
      gridRows: rows,
      gridCols: rows * cols < 2 ? 2 : cols,
      selectedCells: [],
      mode: "grid"
    }, { render: true });
    return;
  }
  if (target.matches?.(".stash-file-input")) {
    const origin = stashPointFromContext(stashInsertPoint, stashCacheFromNode(target));
    const files = [...(target.files || [])];
    (async () => {
      await addFilesToStash(files, origin);
      stashInsertPoint = null;
      if (files.length) render();
    })();
    if (!files.length) stashInsertPoint = null;
    return;
  }
  const windowForm = target.closest?.(".window-form[data-window-id]");
  if (windowForm && target.name) {
    setWindowDraft(windowForm.dataset.windowId, { [target.name]: target.value });
  }
});

window.addEventListener("popstate", () => {
  if (!state) return;
  routeSyncPaused = true;
  applyRouteFromLocation();
  normalizeSelection();
  render();
  routeSyncPaused = false;
  syncRoute({ replace: true });
});

loadState();
