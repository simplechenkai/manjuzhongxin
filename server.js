const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const UPLOAD_DIR = path.join(ROOT, "uploads");
const PUBLIC_DIR = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 4173);

const ASSET_TYPES = ["role", "scene", "prop", "guide", "script", "file", "generated", "history"];
const STATUS_FLOW = ["待生成", "生成中", "已生成", "已选中", "已完成"];
const STYLE_OPTIONS = ["写实真人", "3DCG", "二维动漫", "自定义"];
const ASPECT_OPTIONS = ["16:9", "9:16", "21:9"];
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const AUTH_COOKIE = "sid";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const IMAGE_MODELS = [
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
const LANGUAGE_MODELS = [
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
const NANO_ASPECT_OPTIONS = ["auto", "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9", "1:4", "4:1", "1:8", "8:1"];
const GPT_IMAGE_ASPECT_OPTIONS = ["auto", "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9", "9:21", "1:2", "2:1"];
const GPT_IMAGE_SIZE_MAP = {
  auto: "1024x1024",
  "1:1": "1024x1024",
  "16:9": "1672x941",
  "9:16": "941x1672",
  "4:3": "1443x1090",
  "3:4": "1090x1443",
  "3:2": "1536x1024",
  "2:3": "1024x1536",
  "5:4": "1408x1120",
  "4:5": "1120x1408",
  "21:9": "1920x832",
  "9:21": "832x1920",
  "1:2": "896x1792",
  "2:1": "1792x896"
};
const GPT_IMAGE_VIP_SIZE_MAP = {
  "1K": { auto: "1024x1024", "1:1": "1024x1024", "16:9": "1280x720", "9:16": "720x1280", "4:3": "1152x864", "3:4": "864x1152", "3:2": "1536x1024", "2:3": "1024x1536", "5:4": "1120x896", "4:5": "896x1120", "21:9": "1456x624", "9:21": "624x1456", "1:3": "688x2048", "3:1": "2048x688", "2:1": "1536x768", "1:2": "768x1536" },
  "2K": { auto: "2048x2048", "1:1": "2048x2048", "16:9": "2048x1152", "9:16": "1152x2048", "4:3": "2304x1728", "3:4": "1728x2304", "3:2": "2048x1360", "2:3": "1360x2048", "5:4": "2240x1792", "4:5": "1792x2240", "21:9": "2912x1248", "9:21": "1248x2912", "1:3": "688x2048", "3:1": "2048x688", "2:1": "3072x1536", "1:2": "1536x3072" },
  "4K": { auto: "2880x2880", "1:1": "2880x2880", "16:9": "3840x2160", "9:16": "2160x3840", "4:3": "3264x2448", "3:4": "2448x3264", "3:2": "3504x2336", "2:3": "2336x3504", "5:4": "3200x2560", "4:5": "2560x3200", "21:9": "3840x1648", "9:21": "1648x3840", "1:3": "1280x3840", "3:1": "3840x1280", "2:1": "3840x1920", "1:2": "1920x3840" }
};

function id(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function now() {
  return new Date().toISOString();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha256(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest("hex");
}

function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

function validUsername(username) {
  return /^[a-z0-9_.\-\u4e00-\u9fa5]{2,32}$/i.test(username);
}

function validPassword(password) {
  return String(password || "").length >= 4 && String(password || "").length <= 128;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(String(password || ""), salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt:16384:8:1:${salt}:${key}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, salt, expectedHex] = parts;
  const actual = crypto.scryptSync(String(password || ""), salt, 64, {
    N: Number(n),
    r: Number(r),
    p: Number(p)
  });
  const expected = Buffer.from(expectedHex, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function userRecord(username, password, data = {}) {
  const normalized = normalizeUsername(username);
  const createdAt = now();
  return {
    id: id("user"),
    username: normalized,
    displayName: String(data.displayName || username || "新用户").trim() || normalized || "新用户",
    passwordHash: hashPassword(password),
    role: ["owner", "admin", "member"].includes(data.role) ? data.role : "member",
    status: data.status === "disabled" ? "disabled" : "active",
    createdAt,
    updatedAt: createdAt,
    lastLoginAt: ""
  };
}

function normalizeUser(item, fallbackPassword = "manju") {
  item.id ||= id("user");
  item.username = normalizeUsername(item.username || item.name || item.displayName || "user");
  if (!validUsername(item.username)) item.username = `user_${item.id.slice(-6).toLowerCase()}`;
  item.displayName = String(item.displayName || item.username || "新用户").trim() || item.username;
  if (!item.passwordHash) item.passwordHash = hashPassword(item.password || fallbackPassword);
  delete item.password;
  item.role = ["owner", "admin", "member"].includes(item.role) ? item.role : "member";
  item.status = item.status === "disabled" ? "disabled" : "active";
  item.createdAt ||= now();
  item.updatedAt ||= item.createdAt;
  item.lastLoginAt ||= "";
  return item;
}

function safeUser(user) {
  if (!user) return null;
  const { passwordHash, password, ...safe } = user;
  return safe;
}

function authStatus(db, authUser = null) {
  return {
    hasUsers: Boolean(db.users?.length),
    allowRegistration: db.auth?.allowRegistration !== false,
    registrationMode: db.auth?.registrationMode || "open",
    currentUser: safeUser(authUser)
  };
}

function sessionCookie(token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  const value = token ? encodeURIComponent(token) : "";
  return `${AUTH_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

function createSession(db, user) {
  const token = id("sid") + crypto.randomBytes(24).toString("hex");
  const createdAt = now();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.sessions ||= [];
  db.sessions.push({
    id: id("session"),
    userId: user.id,
    tokenHash: sha256(token),
    createdAt,
    lastSeenAt: createdAt,
    expiresAt
  });
  return token;
}

function currentSession(req, db) {
  const token = parseCookies(req)[AUTH_COOKIE];
  if (!token) return {};
  const tokenHash = sha256(token);
  const currentTime = Date.now();
  const session = (db.sessions || []).find((item) => item.tokenHash === tokenHash && new Date(item.expiresAt).getTime() > currentTime);
  if (!session) return {};
  const user = (db.users || []).find((item) => item.id === session.userId && item.status === "active");
  if (!user) return {};
  return { session, user };
}

function destroySession(req, db) {
  const token = parseCookies(req)[AUTH_COOKIE];
  if (!token) return false;
  const tokenHash = sha256(token);
  const before = db.sessions?.length || 0;
  db.sessions = (db.sessions || []).filter((item) => item.tokenHash !== tokenHash);
  return db.sessions.length !== before;
}

function modelFromList(value, list, fallback) {
  const model = String(value || "").trim();
  return list.includes(model) ? model : fallback;
}

function imageSizeFrom(value) {
  const size = String(value || "").trim().toUpperCase();
  return ["1K", "2K", "4K"].includes(size) ? size : "1K";
}

function imageAspectFrom(model, value) {
  const aspect = String(value || "").trim() || "16:9";
  if (model.startsWith("nano-banana")) return NANO_ASPECT_OPTIONS.includes(aspect) ? aspect : "16:9";
  return [...GPT_IMAGE_ASPECT_OPTIONS, "1:3", "3:1"].includes(aspect) ? aspect : "16:9";
}

function imageRequestPayload(db, body, images = []) {
  const model = modelFromList(body.model || db.settings.imageModel, IMAGE_MODELS, "nano-banana-pro");
  const imageSize = imageSizeFrom(body.imageSize || body.size);
  const aspect = imageAspectFrom(model, body.aspectRatio || db.settings.defaultAspectRatio);
  const payload = {
    model,
    prompt: String(body.prompt || "").trim(),
    images,
    replyType: "json"
  };
  if (model === "gpt-image-2-vip") {
    payload.aspectRatio = GPT_IMAGE_VIP_SIZE_MAP[imageSize]?.[aspect] || GPT_IMAGE_VIP_SIZE_MAP[imageSize]?.["16:9"] || "1024x1024";
  } else if (model === "gpt-image-2") {
    payload.aspectRatio = GPT_IMAGE_SIZE_MAP[aspect] || aspect;
  } else {
    payload.aspectRatio = aspect;
    payload.imageSize = imageSize;
  }
  return payload;
}

async function imageInputForUrl(url) {
  const value = String(url || "");
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  if (!value.startsWith("/uploads/")) return value;
  const uploadPath = path.join(UPLOAD_DIR, value.replace(/^\/uploads\/+/, ""));
  if (!pathInside(UPLOAD_DIR, uploadPath) || !fs.existsSync(uploadPath)) return "";
  const buffer = await fsp.readFile(uploadPath);
  return `data:${contentType(uploadPath)};base64,${buffer.toString("base64")}`;
}

async function collectReferenceImages(db, project, body) {
  const urls = new Set();
  const assetIds = new Set(Array.isArray(body.assetIds) ? body.assetIds.map(String) : stringList(body.assetIds));
  const explicitAssetIds = new Set();
  const assetImageRefs = Array.isArray(body.assetImageRefs) ? body.assetImageRefs : [];
  assetImageRefs.forEach((item) => {
    const assetId = String(item?.assetId || "").trim();
    const imageUrl = String(item?.url || item?.src || "").trim();
    if (assetId) explicitAssetIds.add(assetId);
    if (imageUrl) urls.add(imageUrl);
  });
  const assets = [...(project?.assets || []), ...(db.publicAssets || [])];
  assets.forEach((assetItem) => {
    if (assetIds.has(assetItem.id) && !explicitAssetIds.has(assetItem.id) && assetItem.imageUrl) urls.add(assetItem.imageUrl);
  });
  (Array.isArray(body.images) ? body.images : stringList(body.images)).forEach((imageUrl) => {
    if (imageUrl) urls.add(imageUrl);
  });
  const images = [];
  for (const url of urls) {
    const imageInput = await imageInputForUrl(url);
    if (imageInput) images.push(imageInput);
  }
  return images.slice(0, 8);
}

function extractChatContent(data) {
  const choice = data?.choices?.[0];
  return choice?.message?.content || choice?.delta?.content || "";
}

function projectScriptForAssetAnalysis(project) {
  const parts = [];
  for (const episode of project?.episodes || []) {
    const script = String(episode.script || "").trim();
    if (script) parts.push(script);
  }
  for (const item of project?.assets || []) {
    if (item.type !== "script") continue;
    const note = String(item.note || "").trim();
    if (note && !parts.some((part) => part.includes(note.slice(0, 200)))) parts.push(note);
  }
  return parts.join("\n\n").trim();
}

function deepseekApiKey(db) {
  return String(db.settings?.deepseekApiKey || process.env.DEEPSEEK_API_KEY || "").trim();
}

async function callDeepseekChat(db, messages, options = {}) {
  const apiKey = deepseekApiKey(db);
  if (!apiKey) throw httpError(400, "请先在设置中保存 DeepSeek API Key，或设置 DEEPSEEK_API_KEY 环境变量");
  const baseUrl = String(db.settings?.deepseekApiBaseUrl || "https://api.deepseek.com").replace(/\/+$/, "");
  const model = ["deepseek-v4-flash", "deepseek-v4-pro"].includes(options.model) ? options.model : "deepseek-v4-pro";
  const timeoutMs = Number(options.timeoutMs ?? 180000);
  const controller = timeoutMs > 0 ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller?.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        thinking: options.thinking || { type: "enabled" },
        reasoning_effort: options.reasoningEffort || "high",
        stream: false,
        max_tokens: Number(options.maxTokens || 16000)
      })
    });
    const data = await response.json().catch(async () => ({ error: { message: await response.text() } }));
    if (!response.ok) throw new Error(data?.error?.message || `HTTP ${response.status}`);
    const content = extractChatContent(data);
    if (!content) throw new Error("DeepSeek 未返回文本内容");
    return { model, content, usage: data.usage || null };
  } catch (error) {
    const message = error?.name === "AbortError" ? "请求超时" : error.message;
    throw httpError(502, `DeepSeek 分析失败：${message}`);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseAutoAssetBlocks(text, type = "role") {
  const label = type === "role" ? "角色名称" : type === "scene" ? "场景名称" : "道具名称";
  const source = String(text || "").replace(/\r/g, "");
  const blocks = source
    .split(new RegExp(`(?=^\\s*${label}\\s*[:：])`, "m"))
    .map((block) => block.trim())
    .filter((block) => new RegExp(`^\\s*${label}\\s*[:：]`, "m").test(block));
  return blocks.map((block) => {
    const fields = {};
    const lines = block.split("\n");
    let currentKey = "";
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const match = line.match(/^([^:：]{2,12})[:：]\s*(.*)$/);
      if (match) {
        currentKey = match[1].trim();
        fields[currentKey] = match[2].trim();
      } else if (currentKey) {
        fields[currentKey] = `${fields[currentKey] || ""}${fields[currentKey] ? "\n" : ""}${line}`;
      }
    }
    if (fields["内外"] && !fields["日夜"]) {
      const combined = String(fields["内外"] || "");
      const dayNightMatch = combined.match(/日夜\s*[:：]\s*(.+)$/);
      if (dayNightMatch) {
        fields["内外"] = combined.slice(0, dayNightMatch.index).trim();
        fields["日夜"] = dayNightMatch[1].trim();
      }
    }
    const name = String(fields[label] || fields["名称"] || "").trim();
    const episodes = unique(String(fields["出现集数"] || fields["所有出现的集数"] || "").match(/\d+/g) || []);
    return {
      type,
      name,
      persona: String(fields["人设"] || "").trim(),
      episodes,
      gender: String(fields["性别"] || "").trim(),
      age: String(fields["年龄"] || "").trim(),
      appearance: String(fields["形象描述"] || "").trim(),
      clothing: String(fields["服装"] || fields["服饰"] || "").trim(),
      plot: String(fields["主要情节"] || "").trim(),
      interiorExterior: String(fields["内外"] || "").replace(/[（）()]/g, "").trim(),
      dayNight: String(fields["日夜"] || "").replace(/[（）()]/g, "").trim(),
      sceneDescription: String(fields["场景描述"] || "").trim(),
      function: String(fields["主要作用"] || "").trim(),
      relation: String(fields["关联"] || "").trim(),
      shape: String(fields["外形描述"] || "").trim(),
      raw: block
    };
  }).filter((item) => item.name);
}

function autoRoleAssetNote(item) {
  return [
    `人设：${item.persona}`,
    `出现集数：${item.episodes.join("、")}`,
    `性别：${item.gender}`,
    `年龄：${item.age}`,
    `形象描述：${item.appearance}`,
    `服装：${item.clothing}`
  ].filter((line) => !/[：:]$/.test(line)).join("\n");
}

function autoRoleImagePrompt(item) {
  return [
    item.gender ? `性别：${item.gender}` : "",
    item.age ? `视觉年龄：${item.age}` : "",
    item.appearance ? `外貌特征：${item.appearance}` : "",
    item.clothing ? `服装：${item.clothing}` : ""
  ].filter(Boolean).join("\n");
}

function autoSceneAssetNote(item) {
  return [
    `主要情节：${item.plot}`,
    `出现集数：${item.episodes.join("、")}`,
    `内外：${item.interiorExterior}`,
    `日夜：${item.dayNight}`,
    `场景描述：${item.sceneDescription}`
  ].filter((line) => !/[：:]$/.test(line)).join("\n");
}

function autoSceneImagePrompt(item) {
  return [
    item.interiorExterior ? `空间属性：${item.interiorExterior}` : "",
    item.dayNight ? `时间氛围：${item.dayNight}` : "",
    item.sceneDescription ? `场景描述：${item.sceneDescription}` : "",
    item.plot ? `剧情用途：${item.plot}` : ""
  ].filter(Boolean).join("\n");
}

function autoPropAssetNote(item) {
  return [
    `主要作用：${item.function}`,
    `出现集数：${item.episodes.join("、")}`,
    `关联：${item.relation}`,
    `外形描述：${item.shape}`
  ].filter((line) => !/[：:]$/.test(line)).join("\n");
}

function autoPropImagePrompt(item) {
  return [
    item.shape ? `外形描述：${item.shape}` : "",
    item.function ? `剧情作用：${item.function}` : "",
    item.relation ? `关联：${item.relation}` : ""
  ].filter(Boolean).join("\n");
}

function autoAssetNote(item) {
  if (item.type === "scene") return autoSceneAssetNote(item);
  if (item.type === "prop") return autoPropAssetNote(item);
  return autoRoleAssetNote(item);
}

function autoAssetDescription(item) {
  if (item.type === "scene") return item.sceneDescription || item.plot || "由一键资产从剧本提取";
  if (item.type === "prop") return item.function || item.shape || "由一键资产从剧本提取";
  return item.persona || "由一键资产从剧本提取";
}

function autoAssetImagePrompt(item) {
  if (item.type === "scene") return autoSceneImagePrompt(item);
  if (item.type === "prop") return autoPropImagePrompt(item);
  return autoRoleImagePrompt(item);
}

function autoAssetPayload(record, model) {
  const base = {
    source: "one-click-assets",
    type: record.type,
    model,
    extractedAt: now(),
    episodes: record.episodes,
    imagePrompt: autoAssetImagePrompt(record),
    raw: record.raw
  };
  if (record.type === "scene") {
    return {
      ...base,
      plot: record.plot,
      interiorExterior: record.interiorExterior,
      dayNight: record.dayNight,
      sceneDescription: record.sceneDescription
    };
  }
  if (record.type === "prop") {
    return {
      ...base,
      function: record.function,
      relation: record.relation,
      shape: record.shape
    };
  }
  return {
    ...base,
    persona: record.persona,
    gender: record.gender,
    age: record.age,
    appearance: record.appearance,
    clothing: record.clothing
  };
}

function upsertAutoAssets(project, records, model, type = "role") {
  const summary = { created: 0, updated: 0, skipped: 0, assetIds: [] };
  const createdAssets = [];
  const label = { role: "角色", scene: "场景", prop: "道具" }[type] || "资产";
  for (const record of records) {
    record.type = type;
    const cleanName = String(record.name || "").trim();
    if (!cleanName) {
      summary.skipped += 1;
      continue;
    }
    const tags = unique([
      "自动资产",
      label,
      ...record.episodes.map((episode) => `第${episode}集`)
    ]);
    const autoAsset = autoAssetPayload(record, model);
    const patch = {
      description: autoAssetDescription(record),
      tags,
      note: autoAssetNote(record),
      autoAsset,
      updatedAt: now()
    };
    const existing = project.assets.find((item) => item.type === type && item.name === cleanName);
    if (existing) {
      Object.assign(existing, patch);
      summary.updated += 1;
      summary.assetIds.push(existing.id);
    } else {
      const created = {
        ...asset(type, cleanName, patch.description),
        ...patch,
        type,
        name: cleanName
      };
      createdAssets.push(created);
      summary.created += 1;
      summary.assetIds.push(created.id);
    }
  }
  if (createdAssets.length) project.assets.unshift(...createdAssets);
  return summary;
}

const ONE_CLICK_ASSET_PROMPTS = {
  role: {
    title: "一键资产：角色提取",
    promptLabel: "zzc 角色资产提取",
    typeLabel: "角色",
    text: (script) => `你是一个角色形象设计大师，首先你会找出剧本中有至少有一句台词的角色名字，然后你会根据剧本中不完整信息，设计出每个角色的形象，服饰，输出标准的角色信息。请根据以下剧本内容，提取剧中有台词的角色，为每个角色设计形象，并为每个角色生成一条结构化数据记录。（深度思考，最大算力统计数据，不得偷懒取巧，确保数据准确）

### 输出格式
使用以下格式输出每条记录，无多余说明，字段顺序固定：
角色名称:
人设：（人物设定和定位，主要剧情）
出现集数：（所有出现的集数，只输出数字，不得写范围，每集“、”隔开，例：1、2、5、7、40、59、66、70）
性别：（男\\女\\公\\母\\无）
年龄：（如"20岁出头""中年50岁左右""老年70岁"或 写多少岁 ）
形象描述：【角色形象特征、外貌描写，年龄，性别，身材，发型，发色，肤色五官肤色深浅、五官特征（圆脸/方脸/眉形/鼻梁眼睛嘴等），不写服饰，不写性格、不写情绪、不写剧情、不写状态，不写动作，不拿物品，】
服装：（为角色设计首次出现时的服饰）

### 剧本内容
${script}`
  },
  scene: {
    title: "一键资产：场景提取",
    promptLabel: "zzc 场景资产提取",
    typeLabel: "场景",
    text: (script) => `请根据剧本内容，分析找出剧本需要的全部场景，并结合剧情需要设计每个场景图的提示词，并为每个场景资产生成一条结构化数据记录。（深度思考，最大算力统计数据，不得偷懒取巧，确保数据准确）
### 输出格式
使用以下格式输出每条记录，无多余说明，字段顺序固定：
场景名称:
主要情节：（10-100 字）
所有出现的集数：（只输出数字，不得写范围，每集“、”隔开，例：1、2、5、7、40、59、66、70）
内外：（室内/室外）日夜：（日/夜/日夜均有）
场景描述：（20-100字）

### 剧本内容
${script}`
  },
  prop: {
    title: "一键资产：道具提取",
    promptLabel: "zzc 道具资产提取",
    typeLabel: "道具",
    text: (script) => `请根据剧本内容，分析找出剧本的重要道具（物品，信物，货币，特殊物品，载具，武器等等），并结合剧情需要设计每个道具的样式，并为每个道具资产生成一条结构化数据记录。（深度思考，最大算力统计数据，不得偷懒取巧，确保数据准确）
### 输出格式
使用以下格式输出每条记录，无多余说明，字段顺序固定：
道具名称:
主要作用：（1-50字）
所有出现的集数：（只输出数字，不得写范围，每集“、”隔开，例：1、2、5、7、40、59、66、70）
关联：（和这个道具有强关系的人或地名，如果无强相关，是剧本世界管通用道具则写通用）
外形描述：（简单描写外形，款式和特征）

### 剧本内容
${script}`
  }
};

const ROLE_ASSET_LAYOUT_PROMPT = "角色设定展示图，画面分为左右两部分。左侧1/3为角色面部大特写，从锁骨以上构图，面部居中占据左侧画面，五官清晰锐利，中性表情，均匀正面光，无阴影遮挡面部细节。右侧2/3为等距排列的三个全身视图：中间为正面全身站立照，左侧为侧面全身站立照，右侧为背面全身站立照。三个视图身高一致、水平对齐，双脚着地线统一。纯灰色背景，无文字，无任何装饰元素，无其他物体。";

const BLACKBOX_PROMPT_DEFINITIONS = [
  {
    id: "oneClickRole",
    title: "一键资产：角色提取",
    path: "/projects/:projectId/assets/role -> 一键资产 -> 角色",
    endpoint: "/api/projects/:projectId/assets/one-click",
    trigger: "勾选角色并提交一键资产分析",
    modelGroup: "deepseek",
    defaultModel: "deepseek-v4-pro",
    systemPrompt: "你是专业漫剧资产统筹。必须严格按用户指定字段输出，不输出解释、标题、表格或 Markdown。",
    userPromptTemplate: ONE_CLICK_ASSET_PROMPTS.role.text("${script}"),
    inputLogic: "将项目内全部剧集脚本和剧本文档拼接为 ${script}，作为 user 消息发送；system 消息约束只输出结构化记录。"
  },
  {
    id: "oneClickScene",
    title: "一键资产：场景提取",
    path: "/projects/:projectId/assets/scene -> 一键资产 -> 场景",
    endpoint: "/api/projects/:projectId/assets/one-click",
    trigger: "勾选场景并提交一键资产分析",
    modelGroup: "deepseek",
    defaultModel: "deepseek-v4-pro",
    systemPrompt: "你是专业漫剧资产统筹。必须严格按用户指定字段输出，不输出解释、标题、表格或 Markdown。",
    userPromptTemplate: ONE_CLICK_ASSET_PROMPTS.scene.text("${script}"),
    inputLogic: "将项目内全部剧集脚本和剧本文档拼接为 ${script}，作为 user 消息发送；返回内容按场景名称、主要情节、集数、内外日夜和场景描述解析。"
  },
  {
    id: "oneClickProp",
    title: "一键资产：道具提取",
    path: "/projects/:projectId/assets/prop -> 一键资产 -> 道具",
    endpoint: "/api/projects/:projectId/assets/one-click",
    trigger: "勾选道具并提交一键资产分析",
    modelGroup: "deepseek",
    defaultModel: "deepseek-v4-pro",
    systemPrompt: "你是专业漫剧资产统筹。必须严格按用户指定字段输出，不输出解释、标题、表格或 Markdown。",
    userPromptTemplate: ONE_CLICK_ASSET_PROMPTS.prop.text("${script}"),
    inputLogic: "将项目内全部剧集脚本和剧本文档拼接为 ${script}，作为 user 消息发送；返回内容按道具名称、主要作用、集数、关联和外形描述解析。"
  },
  {
    id: "roleAssetImage",
    title: "角色资产详情：生成资产图",
    path: "/projects/:projectId/assets/role -> 资产详情 -> 生成资产",
    endpoint: "/api/projects/:projectId/assets/:assetId/generate-role-image",
    trigger: "角色资产详情点击生成资产",
    modelGroup: "image",
    defaultModel: "gpt-image-2",
    systemPrompt: "",
    userPromptTemplate: `{fields}\n\n${ROLE_ASSET_LAYOUT_PROMPT}`,
    inputLogic: "从资产详情取角色名称、性别、年龄、形象描述、服饰、人种、画风组装为 {fields}，再拼接展示图构图要求作为 image API prompt。"
  },
  {
    id: "assistantChat",
    title: "AI 助手：聊天模式",
    path: "/projects/:projectId/episodes/:episodeId -> AI 助手窗口 -> 聊天",
    endpoint: "/api/ai-assistant 和 /api/ai-assistant/stream",
    trigger: "AI 助手窗口发送聊天消息",
    modelGroup: "language",
    defaultModel: "gemini-3.1-pro",
    systemPrompt: [
      "你是一个自然、聪明、温和的中文 AI 对话助手，风格接近豆包。",
      "你可以自由闲聊、解释问题、陪用户梳理想法、做创意发散、改写文案，也可以协助漫剧制作。",
      "不要把每次回答都拉回项目流程。只有当用户提到当前项目、剧集、素材、提示词、生成任务或站内功能时，才主动使用下面的站内上下文。",
      "回答要像正常聊天一样直接、松弛、具体。能一句话说清就不要铺太长；需要步骤时再分点。",
      "站内上下文：\n{context}"
    ].join("\n"),
    userPromptTemplate: "{conversation}",
    inputLogic: "把最近最多 24 条对话整理为 {conversation}，最后追加用户本次输入；{context} 来自当前项目、剧集、资产和生成记录概览。"
  },
  {
    id: "assistantAgent",
    title: "AI 助手：Agent 模式",
    path: "/projects/:projectId/episodes/:episodeId -> AI 助手窗口 -> Agent",
    endpoint: "/api/ai-assistant 和 /api/ai-assistant/stream",
    trigger: "AI 助手窗口以 Agent 模式发送指令",
    modelGroup: "language",
    defaultModel: "gemini-3.1-pro",
    systemPrompt: "你是漫剧网站内置 Agent。你会像产品里的 Codex 一样协助用户操作站内功能，但不要声称能访问系统 shell。当前站内上下文：\n{context}\n回答要短、具体，并说明已经执行或建议执行的站内动作。",
    userPromptTemplate: "{conversation}",
    inputLogic: "先用代码白名单执行打开窗口、分析资产、新建剧集/资产、写入提示词等动作；需要模型回复时，发送 {context} 和最近对话。"
  },
  {
    id: "agentPromptWriter",
    title: "Agent：写入生成提示词",
    path: "/projects/:projectId/episodes/:episodeId -> AI 助手 Agent -> 提示词/生图/视频生成指令",
    endpoint: "/api/ai-assistant 和 /api/ai-assistant/stream",
    trigger: "Agent 指令命中提示词、prompt、优化、润色、生图、图片生成或视频生成",
    modelGroup: "language",
    defaultModel: "gemini-3.1-pro",
    systemPrompt: "你是漫剧制作提示词 Agent。根据当前项目上下文输出一段可直接粘贴到生成窗口的中文提示词，只输出提示词正文。\n{context}",
    userPromptTemplate: "{message}",
    inputLogic: "把用户本次 Agent 指令作为 {message}，结合 {context} 生成一段可回填到图片或视频生成窗口的提示词。"
  },
  {
    id: "agentFallback",
    title: "Agent：未命中命令建议",
    path: "/projects/:projectId/episodes/:episodeId -> AI 助手 Agent -> 未命中安全动作",
    endpoint: "/api/ai-assistant 和 /api/ai-assistant/stream",
    trigger: "Agent 指令没有命中站内动作白名单",
    modelGroup: "language",
    defaultModel: "gemini-3.1-pro",
    systemPrompt: "你是漫剧网站 Agent。用户指令没有命中安全动作白名单，请给出简短中文建议，告诉用户可以让你执行打开窗口、分析资产、新建剧集/资产、写入生成提示词等站内动作。\n{context}",
    userPromptTemplate: "{message}",
    inputLogic: "把用户本次 Agent 指令作为 {message}，结合 {context} 输出简短建议，不执行写操作。"
  },
  {
    id: "textGenerate",
    title: "文本生成窗口",
    path: "/projects/:projectId/episodes/:episodeId -> 文本生成窗口",
    endpoint: "/api/text-generate",
    trigger: "提交文本生成、提示词润色或角色相关文本任务",
    modelGroup: "language",
    defaultModel: "gemini-3.1-pro",
    systemPrompt: "你是漫剧制作工作台的文本助手，任务类型：{taskType}。输出具体、简洁、可直接用于制作的中文内容，不输出多余解释。",
    userPromptTemplate: "角色名：{roleName}\n任务：{taskType}\n输入：{prompt}",
    inputLogic: "把任务类型、角色名和用户输入拼成 user 消息；如选择参考图，将图片以 image_url 随 user 消息一起发送。"
  },
  {
    id: "imageGenerate",
    title: "图片生成窗口",
    path: "/projects/:projectId/episodes/:episodeId -> 图片生成窗口",
    endpoint: "/api/image-generate",
    trigger: "提交图片生成任务",
    modelGroup: "image",
    defaultModel: "nano-banana-pro",
    systemPrompt: "",
    userPromptTemplate: "{prompt}",
    inputLogic: "把用户输入的 {prompt} 作为 image API prompt；选中的资产图和上传参考图会转成 images 数组随请求发送。"
  }
];

function promptDefinitionById(idValue) {
  return BLACKBOX_PROMPT_DEFINITIONS.find((item) => item.id === idValue) || null;
}

function fillPromptTemplate(template, values = {}) {
  let result = String(template || "");
  Object.entries(values).forEach(([key, value]) => {
    result = result
      .replaceAll(`{${key}}`, String(value ?? ""))
      .replaceAll(`\${${key}}`, String(value ?? ""));
  });
  return result;
}

function blackboxPromptConfig(db, promptId) {
  const definition = promptDefinitionById(promptId);
  if (!definition) return null;
  const stored = db?.settings?.blackboxPrompts?.[promptId] || {};
  return {
    ...definition,
    model: String(stored.model || definition.defaultModel || ""),
    systemPrompt: String("systemPrompt" in stored ? stored.systemPrompt : definition.systemPrompt || ""),
    userPromptTemplate: String("userPromptTemplate" in stored ? stored.userPromptTemplate : definition.userPromptTemplate || ""),
    inputLogic: String("inputLogic" in stored ? stored.inputLogic : definition.inputLogic || "")
  };
}

function blackboxPromptEntries(db) {
  return BLACKBOX_PROMPT_DEFINITIONS.map((definition) => blackboxPromptConfig(db, definition.id));
}

function blackboxModel(config, fallback = "") {
  if (!config) return fallback;
  if (config.modelGroup === "deepseek") return modelFromList(config.model, ["deepseek-v4-flash", "deepseek-v4-pro"], fallback || config.defaultModel || "deepseek-v4-pro");
  if (config.modelGroup === "image") return modelFromList(config.model, IMAGE_MODELS, fallback || config.defaultModel || "nano-banana-pro");
  return modelFromList(config.model, LANGUAGE_MODELS, fallback || config.defaultModel || "gemini-3.1-pro");
}

function sanitizeBlackboxPrompts(value) {
  const incoming = value && typeof value === "object" ? value : {};
  const result = {};
  BLACKBOX_PROMPT_DEFINITIONS.forEach((definition) => {
    const item = incoming[definition.id];
    if (!item || typeof item !== "object") return;
    result[definition.id] = {
      model: cleanTextField(item.model || definition.defaultModel || "", 120),
      systemPrompt: String(item.systemPrompt ?? definition.systemPrompt ?? "").slice(0, 50000),
      userPromptTemplate: String(item.userPromptTemplate ?? definition.userPromptTemplate ?? "").slice(0, 100000),
      inputLogic: String(item.inputLogic ?? definition.inputLogic ?? "").slice(0, 20000)
    };
  });
  return result;
}

async function analyzeOneClickAssetType(db, project, script, type) {
  const config = ONE_CLICK_ASSET_PROMPTS[type];
  if (!config) throw httpError(400, `暂不支持${type}资产提取`);
  const promptId = { role: "oneClickRole", scene: "oneClickScene", prop: "oneClickProp" }[type];
  const promptConfig = blackboxPromptConfig(db, promptId);
  const model = blackboxModel(promptConfig, "deepseek-v4-pro");
  const result = await callDeepseekChat(db, [
    { role: "system", content: promptConfig?.systemPrompt || "你是专业漫剧资产统筹。必须严格按用户指定字段输出，不输出解释、标题、表格或 Markdown。" },
    { role: "user", content: fillPromptTemplate(promptConfig?.userPromptTemplate || config.text("${script}"), { script }) }
  ], { model, reasoningEffort: "high", maxTokens: 24000, timeoutMs: 300000 });
  const records = parseAutoAssetBlocks(result.content, type);
  if (!records.length) {
    const error = httpError(502, `大模型已返回，但未解析到${config.typeLabel}记录`);
    error.raw = result.content;
    throw error;
  }
  const summary = upsertAutoAssets(project, records, result.model, type);
  project.generationRecords.unshift({
    id: id("text"),
    type: "text",
    title: config.title,
    prompt: config.promptLabel,
    content: result.content,
    model: result.model,
    status: "已生成",
    providerStatus: "succeeded",
    assetIds: summary.assetIds,
    createdAt: now()
  });
  return { type, ...summary, parsed: records.length };
}

function providerStatusLabel(status) {
  const value = String(status || "").toLowerCase();
  if (value === "succeeded") return "已生成";
  if (value === "running") return "生成中";
  if (value === "violation") return "违规";
  if (value === "failed") return "失败";
  return status || "已记录";
}

const generationRunningTimeoutMs = 15 * 60 * 1000;

function isRunningGenerationRecord(record) {
  const status = String(record?.status || record?.providerStatus || "").toLowerCase();
  return status.includes("生成中") || status.includes("running");
}

function failStaleGenerationRecords(db) {
  const cutoff = Date.now() - generationRunningTimeoutMs;
  let changed = false;
  (db.projects || []).forEach((project) => {
    (project.generationRecords || []).forEach((record) => {
      const startedAt = Date.parse(record.createdAt || "");
      if (!isRunningGenerationRecord(record) || !Number.isFinite(startedAt) || startedAt >= cutoff) return;
      record.providerStatus = "failed";
      record.status = "失败";
      record.error = record.error || "图片生成等待超过 15 分钟，已自动标记为失败。";
      record.failedAt = now();
      record.updatedAt = record.failedAt;
      project.updatedAt = record.failedAt;
      changed = true;
    });
  });
  return changed;
}

function seedDb() {
  const projectId = id("project");
  const episodeId = id("episode");
  return {
    version: 1,
    auth: {
      allowRegistration: true,
      registrationMode: "open"
    },
    users: [
      userRecord("admin", "manju", { displayName: "制作团队", role: "owner" })
    ],
    sessions: [],
    settings: {
      userName: "制作团队",
      apiBaseUrl: "https://grsaiapi.com",
      apiKey: "",
      deepseekApiKey: "",
      languageModel: "gemini-3.1-pro",
      imageModel: "nano-banana-pro",
      videoModel: "seedance2.0",
      defaultResolution: "720p",
      defaultAspectRatio: "16:9",
      defaultStyle: "写实真人"
    },
    promptPresets: [
      { id: id("preset"), name: "角色定妆", type: "image", text: "保持角色五官一致，生成清晰正面半身定妆照，光线自然，背景简洁。" },
      { id: id("preset"), name: "短剧镜头", type: "video", text: "动作连续，镜头稳定，人物表演自然，符合当前场景空间关系。" }
    ],
    publicAssets: [],
    uploads: [],
    stashes: {},
    workspaces: {},
    projects: [
      {
        id: projectId,
        name: "示例项目",
        note: "用于熟悉剧集、资产和生成窗口的示例数据。",
        style: "写实真人",
        aspectRatio: "16:9",
        status: "active",
        createdAt: now(),
        updatedAt: now(),
        assets: [
          asset("role", "林晚", "主角，现代短剧人物。"),
          asset("role", "陈舟", "与主角互动的角色。"),
          asset("scene", "客厅", "室内家庭场景。"),
          asset("prop", "手机", "角色手持道具。")
        ],
        episodes: [
          {
            id: episodeId,
            name: "第1集",
            note: "示例剧集",
            style: "写实真人",
            aspectRatio: "16:9",
            script: "第1集\n林晚站在客厅门口，低头看手机。陈舟从沙发旁起身，问她为什么回来这么晚。",
            createdAt: now(),
            updatedAt: now(),
            sourceAssetId: "",
            sourceSectionIndex: null,
            sourceSectionTitle: ""
          }
        ],
        generationRecords: []
      }
    ]
  };
}

function asset(type, name, description = "") {
  return {
    id: id("asset"),
    type,
    name,
    description,
    tags: [],
    aliases: [],
    note: "",
    imageUrl: "",
    images: [],
    fileId: "",
    fileName: "",
    mimeType: "",
    fileSize: 0,
    scriptAnnotations: [],
    favorite: false,
    libraryStatus: "active",
    isPublic: false,
    compliance: "未检测",
    createdAt: now(),
    updatedAt: now()
  };
}

async function ensureDb() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    await writeDb(seedDb());
  }
}

async function readDb() {
  await ensureDb();
  let db = null;
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      db = JSON.parse(await fsp.readFile(DB_PATH, "utf8"));
      break;
    } catch (error) {
      lastError = error;
      await sleep(40);
    }
  }
  if (!db) throw lastError;
  normalizeDb(db);
  if (await migrateDbMedia(db)) await writeDb(db);
  return db;
}

async function writeDb(db) {
  normalizeDb(db);
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const tempPath = path.join(DATA_DIR, `.db-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.tmp`);
  await fsp.writeFile(tempPath, JSON.stringify(db, null, 2));
  await fsp.rename(tempPath, DB_PATH);
}

function normalizeDb(db) {
  db.version = db.version || 1;
  db.settings ||= {};
  db.auth ||= {};
  db.auth.allowRegistration = db.auth.allowRegistration !== false;
  db.auth.registrationMode = db.auth.registrationMode || "open";
  db.users ||= [];
  if (!db.users.length) {
    db.users.push(userRecord("admin", db.settings.password || "manju", {
      displayName: db.settings.userName || "制作团队",
      role: "owner"
    }));
  }
  const seenUsernames = new Set();
  db.users = db.users.map((user, index) => {
    normalizeUser(user, db.settings.password || "manju");
    if (seenUsernames.has(user.username)) user.username = `${user.username}_${index + 1}`;
    seenUsernames.add(user.username);
    return user;
  });
  if (!db.users.some((user) => user.role === "owner")) db.users[0].role = "owner";
  delete db.settings.password;
  db.settings.blackboxPrompts = sanitizeBlackboxPrompts(db.settings.blackboxPrompts || {});
  db.sessions = (db.sessions || [])
    .filter((session) => session && session.tokenHash && session.userId && new Date(session.expiresAt).getTime() > Date.now())
    .map((session) => ({
      id: session.id || id("session"),
      userId: String(session.userId),
      tokenHash: String(session.tokenHash),
      createdAt: session.createdAt || now(),
      lastSeenAt: session.lastSeenAt || session.createdAt || now(),
      expiresAt: session.expiresAt
    }));
  db.promptPresets ||= [];
  db.publicAssets ||= [];
  db.publicAssets.forEach(normalizeAssetRecord);
  db.uploads ||= [];
  db.projects ||= [];
  db.stashes ||= {};
  db.workspaces ||= {};
  db.projects.forEach((project) => {
    project.assets ||= [];
    project.assets.forEach(normalizeAssetRecord);
    project.episodes ||= [];
    project.generationRecords ||= [];
    project.episodes.forEach((episode) => {
      if (!String(episode.script || "").trim()) {
        const legacyTask = Array.isArray(episode.workflows) ? episode.workflows.find((item) => String(item?.originalScript || item?.expandedScript || item?.segmentedScript || "").trim()) : null;
        episode.script = String(legacyTask?.originalScript || legacyTask?.expandedScript || legacyTask?.segmentedScript || "");
      }
      delete episode.workflows;
    });
  });
  return db;
}

function stringList(value) {
  const list = Array.isArray(value) ? value : String(value || "").split(/[,，、\n]/);
  return [...new Set(list.map((item) => String(item || "").trim()).filter(Boolean))];
}

function episodeNumbersFromText(value) {
  const source = Array.isArray(value) ? value.join("、") : String(value || "");
  return [...new Set((source.match(/\d+/g) || []).map((item) => Number(item)).filter((item) => item > 0))]
    .sort((a, b) => a - b);
}

function assetImageRecord(item, fallbackTitle = "资产图片") {
  const url = String(item?.url || item?.src || item?.imageUrl || "").trim();
  if (!url) return null;
  return {
    id: String(item?.id || id("asset_img")),
    url,
    title: String(item?.title || item?.name || item?.originalName || item?.fileName || fallbackTitle || "资产图片"),
    suffix: String(item?.suffix || ""),
    note: String(item?.note || ""),
    fileId: String(item?.fileId || ""),
    fileName: String(item?.fileName || item?.filename || ""),
    mimeType: String(item?.mimeType || ""),
    fileSize: Number(item?.fileSize || item?.size || 0),
    createdAt: item?.createdAt || now()
  };
}

function cleanTextField(value, max = 2000) {
  return String(value || "").trim().slice(0, max);
}

function roleStylePreset(value) {
  const raw = cleanTextField(value, 80);
  if (["真人写实", "3DCG", "二维动画", "自定义"].includes(raw)) return raw;
  if (raw === "写实真人") return "真人写实";
  if (raw === "二维动漫") return "二维动画";
  return raw ? "自定义" : "真人写实";
}

function projectRoleStylePreset(value) {
  const raw = cleanTextField(value, 80);
  if (raw === "3DCG") return "3DCG";
  if (raw === "二维动画" || raw === "二维动漫") return "二维动画";
  if (raw && raw !== "写实真人" && raw !== "真人写实") return "自定义";
  return "真人写实";
}

function roleEthnicity(value) {
  const raw = cleanTextField(value, 80);
  return ["亚洲人", "欧美人"].includes(raw) ? raw : "亚洲人";
}

function roleProfileFromAsset(item, project = {}) {
  const auto = item?.autoAsset && typeof item.autoAsset === "object" ? item.autoAsset : {};
  const profile = item?.roleProfile && typeof item.roleProfile === "object" ? item.roleProfile : {};
  const projectPreset = projectRoleStylePreset(project.style || "");
  return {
    gender: cleanTextField(profile.gender || auto.gender, 200),
    age: cleanTextField(profile.age || auto.age, 200),
    appearance: cleanTextField(profile.appearance || auto.appearance, 4000),
    clothing: cleanTextField(profile.clothing || auto.clothing, 4000),
    ethnicity: roleEthnicity(profile.ethnicity),
    stylePreset: roleStylePreset(profile.stylePreset || projectPreset),
    customStyle: cleanTextField(profile.customStyle || (projectPreset === "自定义" ? project.style : ""), 1000)
  };
}

function roleProfileFromBody(body, previous = {}, project = {}) {
  const current = roleProfileFromAsset({ roleProfile: previous }, project);
  const profile = { ...current };
  if ("roleGender" in body) profile.gender = cleanTextField(body.roleGender, 200);
  if ("roleAge" in body) profile.age = cleanTextField(body.roleAge, 200);
  if ("roleAppearance" in body) profile.appearance = cleanTextField(body.roleAppearance, 4000);
  if ("roleClothing" in body) profile.clothing = cleanTextField(body.roleClothing, 4000);
  if ("roleEthnicity" in body) profile.ethnicity = roleEthnicity(body.roleEthnicity);
  if ("roleStylePreset" in body) profile.stylePreset = roleStylePreset(body.roleStylePreset);
  if ("roleCustomStyle" in body) profile.customStyle = cleanTextField(body.roleCustomStyle, 1000);
  return profile;
}

function roleStyleText(profile, project = {}) {
  const preset = roleStylePreset(profile?.stylePreset || projectRoleStylePreset(project.style || ""));
  if (preset === "自定义") return cleanTextField(profile?.customStyle || project.style || "写实真人", 1000);
  if (preset === "真人写实") return "真实人物摄影风格，超写实，电影感，真实皮肤纹理，真实发丝质感，真实布料纹理，面部清爽无油光";
  return preset;
}

function autoAssetFromBody(body, previous = {}) {
  const current = previous && typeof previous === "object" ? previous : {};
  const next = { ...current };
  if ("rolePersona" in body) next.persona = cleanTextField(body.rolePersona, 4000);
  if ("roleEpisodes" in body) next.episodes = episodeNumbersFromText(body.roleEpisodes);
  if ("scenePlot" in body) next.plot = cleanTextField(body.scenePlot, 4000);
  if ("sceneEpisodes" in body) next.episodes = episodeNumbersFromText(body.sceneEpisodes);
  if ("sceneInteriorExterior" in body) next.interiorExterior = cleanTextField(body.sceneInteriorExterior, 200);
  if ("sceneDayNight" in body) next.dayNight = cleanTextField(body.sceneDayNight, 200);
  if ("sceneDescription" in body) next.sceneDescription = cleanTextField(body.sceneDescription, 4000);
  if ("propFunction" in body) next.function = cleanTextField(body.propFunction, 4000);
  if ("propEpisodes" in body) next.episodes = episodeNumbersFromText(body.propEpisodes);
  if ("propRelation" in body) next.relation = cleanTextField(body.propRelation, 1000);
  if ("propShape" in body) next.shape = cleanTextField(body.propShape, 4000);
  return next;
}

function buildRoleAssetPrompt(project, item, db = null) {
  const profile = roleProfileFromAsset(item, project);
  const fields = [
    profile.gender ? `性别：${profile.gender}` : "",
    profile.age ? `年龄：${profile.age}` : "",
    profile.appearance ? `形象描述：${profile.appearance}` : "",
    profile.clothing ? `服饰：${profile.clothing}` : "",
    profile.ethnicity ? `人种：${profile.ethnicity}` : "",
    `画风：${roleStyleText(profile, project)}`
  ].filter(Boolean).join("\n");
  const promptConfig = blackboxPromptConfig(db, "roleAssetImage");
  const template = promptConfig?.userPromptTemplate || `{fields}\n\n${ROLE_ASSET_LAYOUT_PROMPT}`;
  return fillPromptTemplate(template, { fields });
}

function normalizeAssetImages(item) {
  const images = [];
  const seen = new Set();
  const push = (image) => {
    const normalized = assetImageRecord(image, item?.name || "资产图片");
    if (!normalized || seen.has(normalized.url)) return;
    seen.add(normalized.url);
    images.push(normalized);
  };
  const list = Array.isArray(item?.images) ? item.images : [];
  list.forEach(push);
  if (item?.imageUrl) {
    push(list.find((image) => String(image?.url || image?.src || image?.imageUrl || "").trim() === item.imageUrl) || {
      url: item.imageUrl,
      title: item.name || "主图",
      fileId: item.fileId,
      fileName: item.fileName,
      mimeType: item.mimeType,
      fileSize: item.fileSize,
      createdAt: item.createdAt
    });
  }
  item.imageUrl = images[0]?.url || "";
  return images;
}

function assetImagesFromRecord(item) {
  const temp = {
    ...item,
    images: Array.isArray(item?.images) ? [...item.images] : []
  };
  return normalizeAssetImages(temp);
}

function prependAssetImage(db, item, imageUrl, title) {
  const upload = uploadByUrl(db, imageUrl);
  const nextImage = assetImageRecord({
    url: imageUrl,
    title: title || `${item.name || "角色"} 形象`,
    fileId: upload?.id || "",
    fileName: upload?.filename || "",
    mimeType: upload?.mimeType || "",
    fileSize: upload?.size || 0,
    createdAt: now()
  }, item.name);
  const currentImages = assetImagesFromRecord(item).filter((image) => image.url && image.url !== imageUrl);
  item.imageUrl = imageUrl;
  item.images = [nextImage, ...currentImages].filter(Boolean);
  item.fileId = upload?.id || "";
  item.fileName = upload?.filename || "";
  item.mimeType = upload?.mimeType || "";
  item.fileSize = upload?.size || 0;
  item.updatedAt = now();
}

function normalizeAssetHistory(item) {
  const seen = new Set();
  return (Array.isArray(item?.assetHistory) ? item.assetHistory : [])
    .map((entry) => {
      const image = assetImageRecord(entry, item?.name || "历史资产");
      if (!image || seen.has(image.url)) return null;
      seen.add(image.url);
      return {
        ...image,
        title: String(entry?.title || image.title || "历史资产"),
        suffix: String(entry?.suffix || image.suffix || ""),
        note: String(entry?.note || image.note || ""),
        prompt: String(entry?.prompt || ""),
        model: String(entry?.model || ""),
        replacedAt: entry?.replacedAt || entry?.createdAt || now()
      };
    })
    .filter(Boolean)
    .slice(-80);
}

function normalizeAssetRecord(item) {
  item.fileId ||= "";
  item.fileName ||= "";
  item.mimeType ||= "";
  item.fileSize ||= 0;
  item.sourceUrl ||= "";
  item.tags = stringList(item.tags);
  item.aliases = stringList(item.aliases);
  item.note ||= "";
  item.scriptRevision = item.scriptRevision && typeof item.scriptRevision === "object"
    ? {
        before: String(item.scriptRevision.before || "").slice(0, 200000),
        after: String(item.scriptRevision.after || "").slice(0, 200000),
        color: item.scriptRevision.color === "blue" ? "blue" : "red",
        deletedHidden: Boolean(item.scriptRevision.deletedHidden),
        updatedAt: item.scriptRevision.updatedAt || now()
      }
    : null;
  item.scriptAnnotations = Array.isArray(item.scriptAnnotations)
    ? item.scriptAnnotations
        .filter((annotation) => annotation && String(annotation.quote || "").trim())
        .slice(-300)
        .map((annotation) => ({
          id: String(annotation.id || id("note")),
          sectionIndex: Math.max(0, Number(annotation.sectionIndex || 0)),
          sectionTitle: String(annotation.sectionTitle || ""),
          quote: String(annotation.quote || "").slice(0, 500),
          comment: String(annotation.comment || "").slice(0, 1000),
          createdAt: annotation.createdAt || now()
        }))
    : [];
  item.favorite = Boolean(item.favorite);
  item.libraryStatus = ["active", "archived"].includes(item.libraryStatus) ? item.libraryStatus : "active";
  item.compliance ||= "未检测";
  item.roleProfile = roleProfileFromAsset(item);
  item.assetHistory = normalizeAssetHistory(item);
  item.createdAt ||= now();
  item.updatedAt ||= item.createdAt;
  item.images = normalizeAssetImages(item);
  return item;
}

function unnamedProjectName(db) {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const prefix = `未命名${stamp}`;
  const used = new Set((db.projects || []).map((project) => project.name));
  let index = 1;
  while (used.has(`${prefix}${index}`)) index += 1;
  return `${prefix}${index}`;
}

function projectNameBaseFromScriptDocument(item) {
  const raw = String(item?.originalName || item?.fileName || item?.filename || item?.name || "").trim();
  return raw.replace(/\.[^.\\/]+$/, "").trim();
}

function uniqueProjectName(db, baseName) {
  const base = String(baseName || "").trim() || unnamedProjectName(db);
  const used = new Set((db.projects || []).map((project) => project.name));
  if (!used.has(base)) return base;
  let index = 1;
  while (used.has(`${base}（${index}）`)) index += 1;
  return `${base}（${index}）`;
}

function projectNameFromBody(db, body, uploadedDocuments = []) {
  const explicitName = String(body.name || "").trim();
  if (explicitName) return uniqueProjectName(db, explicitName);
  const scriptItem = uploadedDocuments.find((item) => item?.type === "script" && String(item.note || item.content || "").trim());
  const scriptName = projectNameBaseFromScriptDocument(scriptItem);
  return uniqueProjectName(db, scriptName || unnamedProjectName(db));
}

function uploadAssetFromBody(db, item) {
  const upload = db.uploads.find((uploadItem) => uploadItem.id === item?.id || uploadItem.url === item?.url);
  const mimeType = upload?.mimeType || item?.mimeType || "";
  const isImage = IMAGE_MIME_TYPES.has(String(mimeType).split(";")[0].trim().toLowerCase());
  const name = String(item?.originalName || item?.name || upload?.originalName || upload?.filename || "剧本文档").trim();
  const type = item?.type || (isImage ? "file" : "script");
  return normalizeAssetRecord({
    ...asset(type, name, type === "script" ? "用户上传的剧本文档" : "项目共享文件"),
    fileId: upload?.id || item?.id || "",
    fileName: upload?.filename || item?.filename || name,
    mimeType,
    fileSize: upload?.size || item?.size || 0,
    sourceUrl: upload?.url || item?.url || "",
    imageUrl: isImage ? upload?.url || item?.url || "" : "",
    note: item?.note || "",
    tags: type === "script" ? ["剧本", "文档"] : ["项目文件"]
  });
}

function scriptAssetFromBody(item) {
  const name = String(item?.originalName || item?.name || item?.fileName || "剧本文档").trim() || "剧本文档";
  return normalizeAssetRecord({
    ...asset("script", name, "项目剧本文本"),
    fileName: String(item?.fileName || item?.filename || name),
    mimeType: String(item?.mimeType || contentType(name)).split(";")[0].trim().toLowerCase(),
    fileSize: Number(item?.fileSize || item?.size || 0),
    note: String(item?.note || item?.content || ""),
    tags: ["剧本", "文档"]
  });
}

function applyUploadedScript(project, uploadedDocuments) {
  const scriptItem = (Array.isArray(uploadedDocuments) ? uploadedDocuments : []).find((item) => item?.type === "script" && String(item.note || item.content || "").trim());
  if (!scriptItem) return;
  project.assets = (project.assets || []).filter((item) => item.type !== "script");
  project.assets.unshift(scriptAssetFromBody(scriptItem));
}

async function saveDataUrlUpload(db, dataUrl, label = "migrated") {
  const parsed = dataUrlToFile(dataUrl, id(label));
  if (!parsed) return "";
  validateUpload(parsed);
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });
  const safeName = `${Date.now()}-${parsed.filename}`;
  const filePath = path.join(UPLOAD_DIR, safeName);
  await fsp.writeFile(filePath, parsed.buffer);
  const upload = {
    id: id("upload"),
    url: `/uploads/${safeName}`,
    filename: safeName,
    originalName: parsed.filename,
    mimeType: parsed.mimeType || contentType(safeName),
    size: parsed.buffer.length,
    createdAt: now(),
    migrated: true
  };
  db.uploads.unshift(upload);
  return upload.url;
}

async function migrateDbMedia(db) {
  const converted = new Map();
  const remoteConverted = new Map();
  let changed = false;
  const ensureUpload = async (url, label = "existing") => {
    if (!String(url || "").startsWith("/uploads/")) return uploadByUrl(db, url);
    const existing = uploadByUrl(db, url);
    if (existing) return existing;
    const uploadPath = path.join(UPLOAD_DIR, String(url).replace(/^\/uploads\/+/, ""));
    if (!pathInside(UPLOAD_DIR, uploadPath) || !fs.existsSync(uploadPath)) return null;
    const stats = await fsp.stat(uploadPath);
    const upload = {
      id: id("upload"),
      url,
      filename: path.basename(uploadPath),
      originalName: `${label}-${path.basename(uploadPath)}`,
      mimeType: contentType(uploadPath),
      size: stats.size,
      createdAt: stats.birthtime?.toISOString?.() || now(),
      indexed: true
    };
    db.uploads.unshift(upload);
    changed = true;
    return upload;
  };
  const convert = async (value, label) => {
    if (!String(value || "").startsWith("data:")) return value || "";
    if (!converted.has(value)) converted.set(value, await saveDataUrlUpload(db, value, label));
    changed = true;
    return converted.get(value);
  };
  const convertRemote = async (owner, key, label) => {
    const value = String(owner?.[key] || "");
    if (!remoteHttpUrl(value)) return value;
    const checkedAt = new Date(owner.remotePersistCheckedAt || 0).getTime();
    if (checkedAt && Date.now() - checkedAt < 24 * 60 * 60 * 1000) return value;
    try {
      if (!remoteConverted.has(value)) remoteConverted.set(value, await persistGeneratedImageUrl(db, value, label, { timeoutMs: 6000 }));
      const localUrl = remoteConverted.get(value);
      if (localUrl && localUrl !== value) {
        owner[key] = localUrl;
        owner.remoteSourceUrl ||= value;
        owner.remotePersistedAt = now();
        delete owner.remotePersistError;
        delete owner.remotePersistCheckedAt;
        changed = true;
      }
      return owner[key];
    } catch (error) {
      owner.remotePersistCheckedAt = now();
      owner.remotePersistError = error.message || "远程图片本地化失败";
      changed = true;
      return value;
    }
  };
  const attachUploadMeta = async (item, label) => {
    const upload = await ensureUpload(item.imageUrl || item.src, label);
    if (!upload) return;
    item.fileId = upload.id;
    item.fileName = upload.filename;
    item.mimeType = upload.mimeType;
    item.fileSize = upload.size;
  };
  const migrateLegacyScriptText = async (item) => {
    if (item.type !== "script" || String(item.note || "").trim()) return;
    const upload = item.fileId
      ? (db.uploads || []).find((uploadItem) => uploadItem.id === item.fileId)
      : await ensureUpload(item.sourceUrl || "", "script");
    const filename = upload?.filename || item.fileName || "";
    if (!filename) return;
    const uploadPath = path.join(UPLOAD_DIR, String(filename).replace(/^\/+/, ""));
    if (!pathInside(UPLOAD_DIR, uploadPath) || !fs.existsSync(uploadPath)) return;
    const buffer = await fsp.readFile(uploadPath);
    let parsed = null;
    try {
      parsed = scriptTextFromUploadBuffer({
        buffer,
        filename: upload?.originalName || item.name || filename,
        mimeType: upload?.mimeType || item.mimeType || contentType(filename)
      });
    } catch {
      return;
    }
    item.note = parsed.content;
    item.fileName = upload?.originalName || item.name || filename;
    item.mimeType = parsed.mimeType;
    item.fileSize = upload?.size || buffer.length;
    item.fileId = "";
    item.sourceUrl = "";
    item.imageUrl = "";
    item.images = [];
    item.updatedAt = now();
    changed = true;
  };
  const migrateStashItem = async (item) => {
    if (item.src) item.src = await convert(item.src, "stash");
    if (item.src) await convertRemote(item, "src", "stash");
    await ensureUpload(item.src, "stash");
    if (Array.isArray(item.items)) {
      for (const child of item.items) await migrateStashItem(child);
    }
  };

  for (const project of db.projects) {
    for (const item of project.assets || []) {
      await migrateLegacyScriptText(item);
      item.imageUrl = await convert(item.imageUrl, "asset");
      await convertRemote(item, "imageUrl", "asset");
      await attachUploadMeta(item, "asset");
    }
    for (const record of project.generationRecords || []) {
      record.imageUrl = await convert(record.imageUrl, "record");
      if (Array.isArray(record.resultUrls)) {
        const originalRemoteUrls = record.resultUrls.filter(remoteHttpUrl);
        record.resultUrls = await Promise.all(record.resultUrls.map(async (url, index) => {
          const holder = { imageUrl: url };
          await convertRemote(holder, "imageUrl", `record_${index + 1}`);
          if (holder.remotePersistError) {
            record.remotePersistCheckedAt = holder.remotePersistCheckedAt;
            record.remotePersistError = holder.remotePersistError;
          }
          return holder.imageUrl;
        }));
        if (originalRemoteUrls.length) record.providerResultUrls ||= originalRemoteUrls;
      }
      await convertRemote(record, "imageUrl", "record");
      await ensureUpload(record.imageUrl, "record");
    }
  }
  for (const item of db.publicAssets || []) {
    item.imageUrl = await convert(item.imageUrl, "public_asset");
    await convertRemote(item, "imageUrl", "public_asset");
    await attachUploadMeta(item, "public_asset");
  }
  for (const items of Object.values(db.stashes || {})) {
    if (!Array.isArray(items)) continue;
    for (const item of items) await migrateStashItem(item);
  }
  return changed;
}

function send(res, status, data, headers = {}) {
  const body = typeof data === "string" ? data : JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": typeof data === "string" ? "text/plain; charset=utf-8" : "application/json; charset=utf-8",
    ...headers
  });
  res.end(body);
}

function sendJson(res, data, status = 200, headers = {}) {
  send(res, status, data, headers);
}

function sendSse(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function notFound(res) {
  sendJson(res, { error: "Not found" }, 404);
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function parseCookies(req) {
  const cookies = {};
  const raw = req.headers.cookie || "";
  raw.split(";").forEach((part) => {
    const [key, ...rest] = part.trim().split("=");
    if (key) cookies[key] = decodeURIComponent(rest.join("="));
  });
  return cookies;
}

function requireSession(req, db) {
  return Boolean(currentSession(req, db).user);
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function readBody(req) {
  const text = (await readRawBody(req)).toString("utf8");
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function cleanState(db, authUser = null) {
  const { sessions: _sessions, users: _users, ...safeDb } = db;
  return {
    ...safeDb,
    auth: authStatus(db, authUser),
    users: (db.users || []).map(safeUser),
    authUser: safeUser(authUser),
    settings: {
      ...db.settings,
      apiKey: db.settings.apiKey ? "已保存" : "",
      deepseekApiKey: db.settings.deepseekApiKey ? "已保存" : ""
    },
    blackboxPrompts: blackboxPromptEntries(db),
    constants: { ASSET_TYPES, STATUS_FLOW, STYLE_OPTIONS, ASPECT_OPTIONS, IMAGE_MODELS, LANGUAGE_MODELS, NANO_ASPECT_OPTIONS, GPT_IMAGE_ASPECT_OPTIONS }
  };
}

function findProject(db, projectId) {
  return db.projects.find((project) => project.id === projectId);
}

function upsertGenerationRecord(project, record) {
  project.generationRecords ||= [];
  const existing = project.generationRecords.find((item) => item.id === record.id);
  if (existing) Object.assign(existing, record);
  else project.generationRecords.unshift({ ...record });
}

async function writeGenerationRecordStart(projectId, record) {
  const latestDb = await readDb();
  const latestProject = findProject(latestDb, projectId);
  if (!latestProject) return latestDb;
  upsertGenerationRecord(latestProject, record);
  latestProject.updatedAt = now();
  await writeDb(latestDb);
  return latestDb;
}

function mergeUploadForUrl(targetDb, sourceDb, url) {
  const upload = uploadByUrl(sourceDb, url);
  if (!upload || uploadByUrl(targetDb, upload.url)) return;
  targetDb.uploads ||= [];
  targetDb.uploads.unshift({ ...upload });
}

async function writeAssetGenerationResult(sourceDb, projectId, assetId, baseRecord, recordPatch, options = {}) {
  const latestDb = await readDb();
  const latestProject = findProject(latestDb, projectId);
  const latestAsset = latestProject?.assets?.find((assetItem) => assetItem.id === assetId);
  if (!latestProject || !latestAsset) return latestDb;
  upsertGenerationRecord(latestProject, baseRecord);
  const latestRecord = latestProject.generationRecords.find((item) => item.id === baseRecord.id);
  if (latestRecord) Object.assign(latestRecord, recordPatch);
  if (options.imageUrl) {
    mergeUploadForUrl(latestDb, sourceDb, options.imageUrl);
    prependAssetImage(latestDb, latestAsset, options.imageUrl, options.imageTitle);
  }
  if (options.assetPatch) Object.assign(latestAsset, options.assetPatch);
  latestProject.updatedAt = now();
  await writeDb(latestDb);
  return latestDb;
}

function findEpisode(project, episodeId) {
  return project?.episodes.find((episode) => episode.id === episodeId);
}

function stashDbKey(projectId, episodeId, cacheId) {
  return `${projectId}:${episodeId}:${cacheId || "stash:0"}`;
}

function workspaceDbKey(projectId, episodeId) {
  return `${projectId}:${episodeId}`;
}

function uploadByUrl(db, url) {
  return db.uploads?.find((upload) => upload.url === url);
}

async function assetImageInputFromBody(db, item) {
  const raw = typeof item === "string" ? { url: item } : (item || {});
  let url = String(raw.url || raw.src || raw.imageUrl || "").trim();
  if (!url) return null;
  if (url.startsWith("data:")) url = await saveDataUrlUpload(db, url, "asset");
  const upload = uploadByUrl(db, url);
  return assetImageRecord({
    ...raw,
    url,
    fileId: raw.fileId || upload?.id || "",
    fileName: raw.fileName || raw.filename || upload?.filename || "",
    mimeType: raw.mimeType || upload?.mimeType || "",
    fileSize: raw.fileSize || upload?.size || 0
  });
}

async function assetImagesFromBody(db, body) {
  const images = [];
  const seen = new Set();
  const push = async (item) => {
    const image = await assetImageInputFromBody(db, item);
    if (!image || seen.has(image.url)) return;
    seen.add(image.url);
    images.push(image);
  };
  const list = Array.isArray(body.images) ? body.images : [];
  for (const item of list) await push(item);
  if (body.imageUrl) await push(list.find((item) => String(item?.url || item?.src || item?.imageUrl || "").trim() === String(body.imageUrl || "").trim()) || { url: body.imageUrl, title: body.name || "主图" });
  return images;
}

async function assetPatchFromBody(db, body, previous = {}, project = {}) {
  const patch = {};
  if ("name" in body) patch.name = String(body.name || "未命名资产").trim() || "未命名资产";
  if ("type" in body) patch.type = ASSET_TYPES.includes(body.type) ? body.type : "role";
  if ("description" in body) patch.description = String(body.description || "");
  if ("tags" in body) patch.tags = stringList(body.tags);
  if ("aliases" in body) patch.aliases = stringList(body.aliases);
  if ("note" in body) patch.note = String(body.note || "");
  if ("scriptRevision" in body) {
    patch.scriptRevision = body.scriptRevision && typeof body.scriptRevision === "object"
      ? {
          before: String(body.scriptRevision.before || "").slice(0, 200000),
          after: String(body.scriptRevision.after || "").slice(0, 200000),
          color: body.scriptRevision.color === "blue" ? "blue" : "red",
          deletedHidden: Boolean(body.scriptRevision.deletedHidden),
          updatedAt: body.scriptRevision.updatedAt || now()
        }
      : null;
  }
  if ("scriptAnnotations" in body) {
    patch.scriptAnnotations = Array.isArray(body.scriptAnnotations)
      ? body.scriptAnnotations
          .filter((annotation) => annotation && String(annotation.quote || "").trim())
          .slice(-300)
          .map((annotation) => ({
            id: String(annotation.id || id("note")),
            sectionIndex: Math.max(0, Number(annotation.sectionIndex || 0)),
            sectionTitle: String(annotation.sectionTitle || ""),
            quote: String(annotation.quote || "").slice(0, 500),
            comment: String(annotation.comment || "").slice(0, 1000),
            createdAt: annotation.createdAt || now()
          }))
      : [];
  }
  if ("favorite" in body) patch.favorite = body.favorite === true || body.favorite === "true" || body.favorite === "on";
  if ("libraryStatus" in body) patch.libraryStatus = ["active", "archived"].includes(body.libraryStatus) ? body.libraryStatus : "active";
  if (["roleGender", "roleAge", "roleAppearance", "roleClothing", "roleEthnicity", "roleStylePreset", "roleCustomStyle"].some((key) => key in body)) {
    patch.roleProfile = roleProfileFromBody(body, previous.roleProfile, project);
  }
  if ([
    "rolePersona",
    "roleEpisodes",
    "scenePlot",
    "sceneEpisodes",
    "sceneInteriorExterior",
    "sceneDayNight",
    "sceneDescription",
    "propFunction",
    "propEpisodes",
    "propRelation",
    "propShape"
  ].some((key) => key in body)) {
    patch.autoAsset = autoAssetFromBody(body, previous.autoAsset);
    if (previous.type === "role" && "rolePersona" in body && !("description" in body)) {
      patch.description = cleanTextField(body.rolePersona, 4000);
    }
  }
  if ("imageUrl" in body) {
    const imageUrl = String(body.imageUrl || "");
    patch.imageUrl = imageUrl.startsWith("data:") ? await saveDataUrlUpload(db, imageUrl, "asset") : imageUrl;
    const upload = uploadByUrl(db, patch.imageUrl);
    patch.fileId = upload?.id || "";
    patch.fileName = upload?.filename || "";
    patch.mimeType = upload?.mimeType || "";
    patch.fileSize = upload?.size || 0;
  }
  if ("images" in body) {
    patch.images = await assetImagesFromBody(db, body);
    patch.imageUrl = patch.images[0]?.url || "";
    const upload = uploadByUrl(db, patch.imageUrl);
    patch.fileId = upload?.id || "";
    patch.fileName = upload?.filename || "";
    patch.mimeType = upload?.mimeType || "";
    patch.fileSize = upload?.size || 0;
  }
  if ("assetHistory" in body) {
    patch.assetHistory = normalizeAssetHistory({ ...previous, assetHistory: Array.isArray(body.assetHistory) ? body.assetHistory : [] });
  }
  if ("sourceUrl" in body) patch.sourceUrl = String(body.sourceUrl || "");
  if ("fileId" in body) patch.fileId = String(body.fileId || "");
  if ("fileName" in body) patch.fileName = String(body.fileName || "");
  if ("mimeType" in body) patch.mimeType = String(body.mimeType || "");
  if ("fileSize" in body) patch.fileSize = Number(body.fileSize || 0);
  if ("compliance" in body) patch.compliance = String(body.compliance || "未检测");
  return patch;
}

function publishProjectAsset(db, project, item) {
  const exists = db.publicAssets.find((assetItem) =>
    (assetItem.sourceProjectId === project.id && assetItem.sourceAssetId === item.id) ||
    (item.imageUrl && assetItem.imageUrl === item.imageUrl && assetItem.type === item.type && assetItem.name === item.name)
  );
  const publicItem = normalizeAssetRecord({
    ...item,
    id: exists?.id || id("public_asset"),
    sourceProjectId: project.id,
    sourceAssetId: item.id,
    sourcePublicAssetId: "",
    isPublic: true,
    libraryStatus: "active",
    updatedAt: now()
  });
  if (exists) Object.assign(exists, publicItem);
  else db.publicAssets.unshift(publicItem);
  item.isPublic = true;
  item.updatedAt = now();
  return publicItem;
}

function remapAssetIdList(list, fromIds, toId) {
  const result = [];
  (Array.isArray(list) ? list : stringList(list)).forEach((rawId) => {
    const mapped = fromIds.has(String(rawId)) ? toId : String(rawId || "");
    if (mapped && !result.includes(mapped)) result.push(mapped);
  });
  return result;
}

function remapStashAssetIds(item, fromIds, toId) {
  if (!item || typeof item !== "object") return;
  if (fromIds.has(String(item.assetId || ""))) item.assetId = toId;
  (item.items || []).forEach((child) => remapStashAssetIds(child, fromIds, toId));
}

function remapWorkspaceAssetIds(workspace, fromIds, toId) {
  if (!workspace || typeof workspace !== "object") return;
  if (workspace.assetDefaults && typeof workspace.assetDefaults === "object") {
    const defaults = { ...workspace.assetDefaults };
    Object.entries(workspace.assetDefaults).forEach(([assetId, url]) => {
      if (!fromIds.has(String(assetId))) return;
      if (!defaults[toId]) defaults[toId] = url;
      delete defaults[assetId];
    });
    workspace.assetDefaults = defaults;
  }
  Object.values(workspace.drafts || {}).forEach((draft) => {
    if (!draft || typeof draft !== "object") return;
    if (Array.isArray(draft.referenceAssetIds)) draft.referenceAssetIds = remapAssetIdList(draft.referenceAssetIds, fromIds, toId);
    if (Array.isArray(draft.excludedReferenceAssetIds)) draft.excludedReferenceAssetIds = remapAssetIdList(draft.excludedReferenceAssetIds, fromIds, toId);
    if (Array.isArray(draft.referenceAssetImages)) {
      const seen = new Set();
      draft.referenceAssetImages = draft.referenceAssetImages
        .map((item) => ({
          ...item,
          assetId: fromIds.has(String(item?.assetId || "")) ? toId : String(item?.assetId || "")
        }))
        .filter((item) => {
          const key = `${item.assetId}:${item.url || item.src || ""}`;
          if (!item.assetId || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    }
  });
}

function migrateMergedAssetReferences(db, project, fromIds, toId) {
  (project.generationRecords || []).forEach((record) => {
    if (Array.isArray(record.assetIds)) record.assetIds = remapAssetIdList(record.assetIds, fromIds, toId);
  });
  Object.entries(db.stashes || {}).forEach(([key, items]) => {
    if (!String(key).startsWith(`${project.id}:`)) return;
    (items || []).forEach((item) => remapStashAssetIds(item, fromIds, toId));
  });
  Object.entries(db.workspaces || {}).forEach(([key, workspace]) => {
    if (!String(key).startsWith(`${project.id}:`)) return;
    remapWorkspaceAssetIds(workspace, fromIds, toId);
  });
}

function mergeProjectAssets(db, project, orderedIds) {
  const ids = stringList(orderedIds);
  if (ids.length < 2) return null;
  const primary = project.assets.find((assetItem) => assetItem.id === ids[0]);
  if (!primary) return null;
  const fromIds = new Set(ids.filter((assetId) => assetId !== primary.id));
  const sources = project.assets.filter((assetItem) => fromIds.has(assetItem.id));
  if (!sources.length) return null;
  primary.images ||= [];
  const imageUrls = new Set((primary.images || []).map((image) => image.url).filter(Boolean));
  sources.forEach((source) => {
    (source.images || []).forEach((image) => {
      if (!image?.url || imageUrls.has(image.url)) return;
      imageUrls.add(image.url);
      primary.images.push(assetImageRecord({ ...image, title: image.title || source.name }, primary.name));
    });
    primary.tags = stringList([...(primary.tags || []), ...(source.tags || [])]);
    primary.aliases = stringList([...(primary.aliases || []), ...(source.aliases || []), source.name]);
    if (!primary.description && source.description) primary.description = source.description;
    if (!primary.note && source.note) primary.note = source.note;
    primary.favorite ||= Boolean(source.favorite);
    if (primary.compliance === "未检测" && source.compliance && source.compliance !== "未检测") primary.compliance = source.compliance;
  });
  primary.images = normalizeAssetImages(primary);
  primary.imageUrl = primary.imageUrl || primary.images[0]?.url || "";
  primary.updatedAt = now();
  migrateMergedAssetReferences(db, project, fromIds, primary.id);
  project.assets = project.assets.filter((assetItem) => !fromIds.has(assetItem.id));
  db.publicAssets = db.publicAssets.filter((assetItem) => !fromIds.has(assetItem.sourceAssetId));
  return primary;
}

function sanitizeWorkspace(body) {
  const patch = {};
  if ("layout" in body) {
    patch.layout = body.layout && typeof body.layout === "object" ? body.layout : null;
  }
  if ("drafts" in body) {
    const drafts = {};
    if (body.drafts && typeof body.drafts === "object") {
      Object.entries(body.drafts).forEach(([cacheId, draft]) => {
        if (!draft || typeof draft !== "object") return;
        drafts[String(cacheId)] = Object.fromEntries(
          Object.entries(draft).map(([key, value]) => [String(key), typeof value === "string" ? value.slice(0, 20000) : value])
        );
      });
    }
    patch.drafts = drafts;
  }
  if ("assetDefaults" in body) {
    const assetDefaults = {};
    if (body.assetDefaults && typeof body.assetDefaults === "object") {
      Object.entries(body.assetDefaults).forEach(([assetId, url]) => {
        const cleanId = String(assetId || "").trim();
        const cleanUrl = String(url || "").trim();
        if (cleanId && cleanUrl) assetDefaults[cleanId] = cleanUrl;
      });
    }
    patch.assetDefaults = assetDefaults;
  }
  return patch;
}

async function sanitizeStashItem(db, item, depth = 0) {
  const srcValue = String(item.src || "");
  const children = [];
  if (Array.isArray(item.items) && depth < 6) {
    for (const child of item.items) children.push(await sanitizeStashItem(db, child, depth + 1));
  }
  return {
    id: String(item.id || id("stash")),
    type: String(item.type || "text"),
    x: Number.isFinite(Number(item.x)) ? Math.max(0, Math.round(Number(item.x))) : 80,
    y: Number.isFinite(Number(item.y)) ? Math.max(0, Math.round(Number(item.y))) : 80,
    w: Number.isFinite(Number(item.w)) ? Math.max(32, Math.round(Number(item.w))) : 132,
    h: Number.isFinite(Number(item.h)) ? Math.max(32, Math.round(Number(item.h))) : 132,
    text: String(item.text || ""),
    src: srcValue.startsWith("data:") ? await saveDataUrlUpload(db, srcValue, "stash") : srcValue,
    assetId: String(item.assetId || ""),
    title: String(item.title || ""),
    items: children
  };
}

function splitEpisodes(script) {
  const text = String(script || "").trim();
  if (!text) return [];
  const marker = /第[一二三四五六七八九十百千万\d]+集/g;
  const matches = [...text.matchAll(marker)];
  if (!matches.length) {
    return [{ name: "第1集", script: text }];
  }
  return matches.map((match, index) => {
    const start = match.index;
    const end = matches[index + 1]?.index ?? text.length;
    return { name: match[0], script: text.slice(start, end).trim() };
  });
}

function unique(values) {
  return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
}

async function callChatModel(db, messages, options = {}) {
  if (!db.settings.apiKey) {
    if (options.required) throw httpError(400, "请先在设置中保存 API Key");
    return "";
  }
  const baseUrl = (db.settings.apiBaseUrl || "https://grsaiapi.com").replace(/\/+$/, "");
  const timeoutMs = Number(options.timeoutMs ?? 30000);
  const controller = timeoutMs > 0 ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      signal: controller?.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${db.settings.apiKey}`
      },
      body: JSON.stringify({
        model: modelFromList(options.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro"),
        stream: false,
        messages
      })
    });
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    const content = extractChatContent(data);
    if (options.required && !content) throw new Error("语言模型未返回文本内容");
    return content;
  } catch (error) {
    const message = error?.name === "AbortError" ? "请求超时" : error.message;
    if (options.required) throw httpError(502, `文本生成失败：${message}`);
    console.warn("Chat model fallback:", message);
    return "";
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function extractStreamContent(data) {
  const choice = data?.choices?.[0];
  const content = choice?.delta?.content ?? choice?.message?.content ?? data?.delta ?? data?.content ?? "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((item) => item?.text || item?.content || "").join("");
  return "";
}

async function streamChatModel(db, messages, options = {}, onDelta = () => {}) {
  if (!db.settings.apiKey) throw httpError(400, "请先在设置中保存 API Key");
  const baseUrl = (db.settings.apiBaseUrl || "https://grsaiapi.com").replace(/\/+$/, "");
  const model = modelFromList(options.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
  const controller = new AbortController();
  options.req?.on?.("close", () => controller.abort());
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${db.settings.apiKey}`
    },
    body: JSON.stringify({ model, stream: true, messages })
  });
  if (!response.ok) throw new Error(await response.text());
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const data = await response.json();
    const content = extractChatContent(data);
    if (content) await onDelta(content);
    return { model, content };
  }
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  const handlePayload = async (payload) => {
    if (!payload || payload === "[DONE]") return;
    let data = {};
    try {
      data = JSON.parse(payload);
    } catch {
      return;
    }
    const delta = extractStreamContent(data);
    if (!delta) return;
    content += delta;
    await onDelta(delta);
  };
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(":")) continue;
      const payload = line.startsWith("data:") ? line.slice(5).trim() : line;
      await handlePayload(payload);
    }
  }
  buffer += decoder.decode();
  const finalPayload = buffer.trim();
  if (finalPayload) {
    for (const rawLine of finalPayload.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith(":")) continue;
      const payload = line.startsWith("data:") ? line.slice(5).trim() : line;
      await handlePayload(payload);
    }
  }
  return { model, content };
}

async function callImageModel(db, body) {
  if (!db.settings.apiKey) throw httpError(400, "请先在设置中保存 API Key");
  const baseUrl = (db.settings.apiBaseUrl || "https://grsaiapi.com").replace(/\/+$/, "");
  const response = await fetch(`${baseUrl}/v1/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${db.settings.apiKey}`
    },
    body: JSON.stringify(body)
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!response.ok) throw httpError(response.status || 502, data.error || text || "图片生成请求失败");
  if (["failed", "violation"].includes(String(data.status || "").toLowerCase())) {
    throw httpError(400, data.error || `图片生成${data.status === "violation" ? "违规" : "失败"}`);
  }
  return data;
}

function assistantProjectContext(project, episode) {
  const assets = project?.assets || [];
  const records = project?.generationRecords || [];
  return [
    `项目：${project?.name || "未选择项目"}`,
    episode ? `当前剧集：${episode.name}` : "当前剧集：未选择",
    `资产：共 ${assets.length} 个，角色 ${assets.filter((item) => item.type === "role").length}，场景 ${assets.filter((item) => item.type === "scene").length}，道具 ${assets.filter((item) => item.type === "prop").length}，有图 ${assets.filter((item) => item.imageUrl).length}`,
    `生成记录：${records.length} 条`
  ].join("\n");
}

function assistantSystemPrompt(db, promptId, context, fallback) {
  const config = blackboxPromptConfig(db, promptId);
  return fillPromptTemplate(config?.systemPrompt || fallback || "", { context });
}

function assistantWindowTypeFromText(text) {
  if (/暂存|画布|stash/i.test(text)) return "stash";
  if (/资产库|素材库|资产/.test(text)) return "assets";
  if (/图片编辑|编辑图片|裁切|抠图/.test(text)) return "editor";
  if (/图片生成|生图|绘图|图像/.test(text)) return "image";
  if (/视频生成|视频/.test(text)) return "video";
  if (/文本生成|文案|文本/.test(text)) return "text";
  if (/结果|历史/.test(text)) return "output";
  return "";
}

function assistantAssetTypeFromText(text) {
  if (/角色|人物/.test(text)) return "role";
  if (/场景|地点|环境/.test(text)) return "scene";
  if (/道具|物品|素材/.test(text)) return "prop";
  if (/参考|规范|guide/i.test(text)) return "guide";
  return "history";
}

function extractNamesFromInstruction(text) {
  const raw = String(text || "")
    .replace(/^(请|帮我|给我|新建|创建|新增|添加|做一个|做些|生成|制作)+/g, "")
    .replace(/(资产|角色|场景|道具|剧集|窗口|模式|一下|吧|。)$/g, "")
    .trim();
  const afterColon = raw.split(/[：:]/).pop() || raw;
  return [...new Set(afterColon
    .split(/[、,，\n]/)
    .map((item) => item
      .replace(/[「」"“”]/g, "")
      .replace(/^(角色|人物|场景|地点|道具|物品|资产|剧集|窗口)\s*/g, "")
      .trim())
    .filter((item) => item && item.length <= 24)
  )].slice(0, 12);
}

async function assistantGenerateText(db, messages, fallback, model, options = {}) {
  const content = await callChatModel(db, messages, {
    model,
    required: Boolean(options.required),
    timeoutMs: options.timeoutMs || 8000
  });
  return String(content || fallback || "").trim();
}

async function assistantChatReply(db, messages, fallback, model) {
  const timeoutMs = 0;
  try {
    return {
      model,
      reply: await assistantGenerateText(db, messages, fallback, model, { timeoutMs, required: true })
    };
  } catch (error) {
    const message = String(error.message || "");
    const fallbackModel = "gemini-3.1-flash-lite";
    if (!/请求超时/.test(message) || model === fallbackModel) throw error;
    return {
      model: fallbackModel,
      reply: await assistantGenerateText(db, messages, fallback, fallbackModel, { timeoutMs, required: true })
    };
  }
}

async function handleAssistantChat(db, body) {
  const project = findProject(db, body.projectId);
  const episode = findEpisode(project, body.episodeId);
  const mode = body.mode === "agent" ? "agent" : "chat";
  const message = String(body.message || "").trim();
  if (!message) throw httpError(400, "请输入消息");
  const promptId = mode === "agent" ? "assistantAgent" : "assistantChat";
  const promptConfig = blackboxPromptConfig(db, promptId);
  const model = modelFromList(body.model || promptConfig?.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .map((item) => ({
      role: item.role === "assistant" ? "assistant" : "user",
      content: String(item.content || "").trim()
    }))
    .filter((item) => item.content)
    .slice(-24);
  const latest = history[history.length - 1];
  if (!latest || latest.role !== "user" || latest.content !== message) {
    history.push({ role: "user", content: message });
  }
  const context = assistantProjectContext(project, episode);
  const system = fillPromptTemplate(promptConfig?.systemPrompt || promptDefinitionById(promptId)?.systemPrompt || "", { context });
  const messages = [
    { role: "system", content: system },
    ...history
  ];
  const assistant = await assistantChatReply(db, messages, "", model);
  return {
    mode,
    model: assistant.model,
    reply: assistant.reply || "我在。可以直接和我闲聊、问问题、改文案、想创意，也可以让我结合当前项目一起梳理。",
    actions: []
  };
}

function assistantChatMessages(db, project, episode, body, mode = "chat") {
  const message = String(body.message || "").trim();
  if (!message) throw httpError(400, mode === "agent" ? "请输入 Agent 指令" : "请输入消息");
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .map((item) => ({
      role: item.role === "assistant" ? "assistant" : "user",
      content: String(item.content || "").trim()
    }))
    .filter((item) => item.content)
    .slice(-24);
  const latest = history[history.length - 1];
  if (!latest || latest.role !== "user" || latest.content !== message) {
    history.push({ role: "user", content: message });
  }
  const context = assistantProjectContext(project, episode);
  const promptId = mode === "agent" ? "assistantAgent" : "assistantChat";
  const promptConfig = blackboxPromptConfig(db, promptId);
  const definition = promptDefinitionById(promptId);
  const system = fillPromptTemplate(promptConfig?.systemPrompt || definition?.systemPrompt || "", { context });
  return {
    message,
    messages: [
      { role: "system", content: system },
      ...history
    ]
  };
}

async function handleAssistantAgent(db, body) {
  const project = findProject(db, body.projectId);
  const episode = findEpisode(project, body.episodeId);
  if (!project) throw httpError(404, "项目不存在");
  const message = String(body.message || "").trim();
  if (!message) throw httpError(400, "请输入 Agent 指令");
  const agentConfig = blackboxPromptConfig(db, "assistantAgent");
  const model = modelFromList(body.model || agentConfig?.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
  const actions = [];
  let changed = false;
  const context = assistantProjectContext(project, episode);

  const windowType = /打开|切换|进入|加.*窗口|添加.*窗口|启动/.test(message) ? assistantWindowTypeFromText(message) : "";
  if (windowType) {
    actions.push({ kind: "ui", command: "open_window", windowType, label: `打开${generationWindowLabel(windowType)}` });
  }

  if (/分析|总结|检查|概览|状态|有哪些|多少/.test(message)) {
    const assets = project.assets || [];
    const missing = assets.filter((item) => !item.imageUrl);
    actions.push({
      kind: "read",
      command: "inspect_project",
      label: "读取项目概览",
      result: `资产 ${assets.length} 个，有图 ${assets.length - missing.length} 个，缺图 ${missing.length} 个，生成记录 ${(project.generationRecords || []).length} 条。`
    });
  }

  if (/创建|新建|新增|添加/.test(message) && /剧集|第.+集/.test(message)) {
    const names = extractNamesFromInstruction(message).filter((item) => !/创建|新建|新增|添加/.test(item));
    const name = names[0] || `第${(project.episodes || []).length + 1}集`;
    const item = {
      id: id("episode"),
      name,
      note: "由 AI Agent 创建",
      style: project.style || "写实真人",
      aspectRatio: project.aspectRatio || "16:9",
      script: "",
      createdAt: now(),
      updatedAt: now()
    };
    project.episodes.unshift(item);
    changed = true;
    actions.push({ kind: "write", command: "create_episode", label: `创建剧集：${name}`, episodeId: item.id });
  }

  if (/创建|新建|新增|添加/.test(message) && /资产|角色|场景|道具|人物/.test(message)) {
    const type = assistantAssetTypeFromText(message);
    const names = extractNamesFromInstruction(message)
      .filter((item) => !["资产", "角色", "场景", "道具", "人物"].includes(item));
    const finalNames = names.length ? names : [`${ASSET_TYPES.includes(type) ? ({ role: "角色", scene: "场景", prop: "道具", guide: "参考" }[type] || "资产") : "资产"}${(project.assets || []).length + 1}`];
    finalNames.forEach((name) => {
      const created = asset(type, name, "由 AI Agent 创建，可继续补充图片和描述。");
      project.assets.unshift(created);
      actions.push({ kind: "write", command: "create_asset", label: `创建${assetTypeLabel(type)}：${name}`, assetId: created.id });
    });
    changed = true;
  }

  let generatedPrompt = "";
  if (/提示词|prompt|优化|润色|生图|图片生成|视频生成/.test(message)) {
    const promptWriter = blackboxPromptConfig(db, "agentPromptWriter");
    generatedPrompt = await assistantGenerateText(db, [
      { role: "system", content: fillPromptTemplate(promptWriter?.systemPrompt || promptDefinitionById("agentPromptWriter")?.systemPrompt || "", { context }) },
      { role: "user", content: fillPromptTemplate(promptWriter?.userPromptTemplate || "{message}", { message }) }
    ], `根据当前剧集画面，生成写实真人风格，人物动作清晰，场景明确，构图稳定，光线自然。`, modelFromList(body.model || promptWriter?.model || model, LANGUAGE_MODELS, model), { timeoutMs: 8000 });
    actions.push({
      kind: "ui",
      command: "set_prompt",
      targetType: /视频/.test(message) ? "video" : "image",
      label: `写入${/视频/.test(message) ? "视频" : "图片"}提示词草稿`,
      prompt: generatedPrompt
    });
  }

  if (changed) {
    project.updatedAt = now();
    await writeDb(db);
  }

  const actionSummary = actions.length
    ? actions.map((item) => `- ${item.label || item.command}${item.result ? `：${item.result}` : ""}`).join("\n")
    : "- 未识别到需要执行的站内命令，已改为给出操作建议";
  const reply = actions.length
    ? `已处理。\n${actionSummary}`
    : await assistantGenerateText(db, [
      { role: "system", content: fillPromptTemplate(blackboxPromptConfig(db, "agentFallback")?.systemPrompt || promptDefinitionById("agentFallback")?.systemPrompt || "", { context }) },
      { role: "user", content: fillPromptTemplate(blackboxPromptConfig(db, "agentFallback")?.userPromptTemplate || "{message}", { message }) }
    ], `我还没有识别到可执行的站内命令。你可以让我打开窗口、分析资产、新建剧集/资产，或制作并写入图片/视频提示词。`, modelFromList(body.model || blackboxPromptConfig(db, "agentFallback")?.model || model, LANGUAGE_MODELS, model), { timeoutMs: 8000 });

  return {
    mode: "agent",
    model,
    reply: reply || `已处理。\n${actionSummary}`,
    actions
  };
}

async function streamAssistantAgent(db, body, req, res) {
  const project = findProject(db, body.projectId);
  const episode = findEpisode(project, body.episodeId);
  if (!project) throw httpError(404, "项目不存在");
  const message = String(body.message || "").trim();
  if (!message) throw httpError(400, "请输入 Agent 指令");
  const agentConfig = blackboxPromptConfig(db, "assistantAgent");
  const model = modelFromList(body.model || agentConfig?.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
  const actions = [];
  let changed = false;
  const context = assistantProjectContext(project, episode);
  const pushAction = (action) => {
    actions.push(action);
    sendSse(res, "actions", { actions: [action] });
  };

  const windowType = /打开|切换|进入|加.*窗口|添加.*窗口|启动/.test(message) ? assistantWindowTypeFromText(message) : "";
  if (windowType) pushAction({ kind: "ui", command: "open_window", windowType, label: `打开${generationWindowLabel(windowType)}` });

  if (/分析|总结|检查|概览|状态|有哪些|多少/.test(message)) {
    const assets = project.assets || [];
    const missing = assets.filter((item) => !item.imageUrl);
    pushAction({
      kind: "read",
      command: "inspect_project",
      label: "读取项目概览",
      result: `资产 ${assets.length} 个，有图 ${assets.length - missing.length} 个，缺图 ${missing.length} 个，生成记录 ${(project.generationRecords || []).length} 条。`
    });
  }

  if (/创建|新建|新增|添加/.test(message) && /剧集|第.+集/.test(message)) {
    const names = extractNamesFromInstruction(message).filter((item) => !/创建|新建|新增|添加/.test(item));
    const name = names[0] || `第${(project.episodes || []).length + 1}集`;
    const item = {
      id: id("episode"),
      name,
      note: "由 AI Agent 创建",
      style: project.style || "写实真人",
      aspectRatio: project.aspectRatio || "16:9",
      script: "",
      createdAt: now(),
      updatedAt: now()
    };
    project.episodes.unshift(item);
    changed = true;
    pushAction({ kind: "write", command: "create_episode", label: `创建剧集：${name}`, episodeId: item.id });
  }

  if (/创建|新建|新增|添加/.test(message) && /资产|角色|场景|道具|人物/.test(message)) {
    const type = assistantAssetTypeFromText(message);
    const names = extractNamesFromInstruction(message)
      .filter((item) => !["资产", "角色", "场景", "道具", "人物"].includes(item));
    const finalNames = names.length ? names : [`${ASSET_TYPES.includes(type) ? ({ role: "角色", scene: "场景", prop: "道具", guide: "参考" }[type] || "资产") : "资产"}${(project.assets || []).length + 1}`];
    finalNames.forEach((name) => {
      const created = asset(type, name, "由 AI Agent 创建，可继续补充图片和描述。");
      project.assets.unshift(created);
      pushAction({ kind: "write", command: "create_asset", label: `创建${assetTypeLabel(type)}：${name}`, assetId: created.id });
    });
    changed = true;
  }

  if (/提示词|prompt|优化|润色|生图|图片生成|视频生成/.test(message)) {
    let generatedPrompt = "";
    const promptWriter = blackboxPromptConfig(db, "agentPromptWriter");
    const writerModel = modelFromList(body.model || promptWriter?.model || model, LANGUAGE_MODELS, model);
    sendSse(res, "delta", { content: "正在生成提示词...\n\n" });
    const promptResult = await streamChatModel(db, [
      { role: "system", content: fillPromptTemplate(promptWriter?.systemPrompt || promptDefinitionById("agentPromptWriter")?.systemPrompt || "", { context }) },
      { role: "user", content: fillPromptTemplate(promptWriter?.userPromptTemplate || "{message}", { message }) }
    ], { model: writerModel, req }, async (delta) => {
      generatedPrompt += delta;
      sendSse(res, "delta", { content: delta });
    });
    generatedPrompt = String(generatedPrompt || promptResult.content || "").trim();
    if (!generatedPrompt) generatedPrompt = "根据当前剧集画面，生成写实真人风格，人物动作清晰，场景明确，构图稳定，光线自然。";
    pushAction({
      kind: "ui",
      command: "set_prompt",
      targetType: /视频/.test(message) ? "video" : "image",
      label: `写入${/视频/.test(message) ? "视频" : "图片"}提示词草稿`,
      prompt: generatedPrompt
    });
  }

  if (changed) {
    project.updatedAt = now();
    await writeDb(db);
  }

  if (!actions.length) {
    const fallbackConfig = blackboxPromptConfig(db, "agentFallback");
    const fallbackModel = modelFromList(body.model || fallbackConfig?.model || model, LANGUAGE_MODELS, model);
    await streamChatModel(db, [
      { role: "system", content: fillPromptTemplate(fallbackConfig?.systemPrompt || promptDefinitionById("agentFallback")?.systemPrompt || "", { context }) },
      { role: "user", content: fillPromptTemplate(fallbackConfig?.userPromptTemplate || "{message}", { message }) }
    ], { model: fallbackModel, req }, async (delta) => sendSse(res, "delta", { content: delta }));
  } else if (!/提示词|prompt|优化|润色|生图|图片生成|视频生成/.test(message)) {
    const actionSummary = actions.map((item) => `- ${item.label || item.command}${item.result ? `：${item.result}` : ""}`).join("\n");
    sendSse(res, "delta", { content: `已处理。\n${actionSummary}` });
  }

  return { mode: "agent", model, actions };
}

function generationWindowLabel(type) {
  return {
    image: "图片生成窗口",
    video: "视频生成窗口",
    text: "文本生成窗口",
    assets: "资产库窗口",
    editor: "图片编辑窗口",
    stash: "暂存面板",
    output: "生成结果窗口"
  }[type] || "窗口";
}

function assetTypeLabel(type) {
  return { role: "角色资产", scene: "场景资产", prop: "道具资产", guide: "参考资产", generated: "生成资产", history: "历史资产" }[type] || "资产";
}

function createEpisode(project, data) {
  const episodeId = id("episode");
  const script = data.script || "";
  const episode = {
    id: episodeId,
    name: data.name || `第${project.episodes.length + 1}集`,
    note: data.note || "",
    style: data.style || project.style || "写实真人",
    aspectRatio: data.aspectRatio || project.aspectRatio || "16:9",
    script,
    sourceAssetId: String(data.sourceAssetId || ""),
    sourceSectionIndex: Number.isFinite(Number(data.sourceSectionIndex)) ? Math.max(0, Number(data.sourceSectionIndex)) : null,
    sourceSectionTitle: String(data.sourceSectionTitle || ""),
    createdAt: now(),
    updatedAt: now()
  };
  project.episodes.push(episode);
  return episode;
}

function dataUrlToFile(dataUrl, fallbackName) {
  const match = String(dataUrl || "").match(/^data:(.+?);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const ext = mime.includes("png") ? "png" : mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : mime.includes("webp") ? "webp" : "bin";
  return { buffer: Buffer.from(match[2], "base64"), filename: `${fallbackName}.${ext}`, mimeType: mime };
}

function safeUploadName(filename, fallbackName) {
  const ext = path.extname(String(filename || "")).toLowerCase().replace(/[^.\w-]/g, "");
  const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".txt", ".doc", ".docx", ".pdf"].includes(ext) ? ext : ".bin";
  return `${fallbackName}${safeExt}`;
}

function parseMultipartFile(buffer, headerContentType) {
  const boundary = headerContentType.match(/boundary=(?:"([^"]+)"|([^;]+))/)?.[1] || headerContentType.match(/boundary=(?:"([^"]+)"|([^;]+))/)?.[2];
  if (!boundary) return null;
  const delimiter = Buffer.from(`--${boundary}`);
  let cursor = buffer.indexOf(delimiter);
  while (cursor !== -1) {
    const headerStart = cursor + delimiter.length + 2;
    const headerEnd = buffer.indexOf(Buffer.from("\r\n\r\n"), headerStart);
    if (headerEnd === -1) break;
    const header = buffer.slice(headerStart, headerEnd).toString("utf8");
    const next = buffer.indexOf(delimiter, headerEnd + 4);
    if (next === -1) break;
    const contentEnd = next - 2;
    if (/name="file"/.test(header) && /filename="/.test(header)) {
      const filename = header.match(/filename="([^"]*)"/)?.[1] || "upload.bin";
      const mimeType = header.match(/Content-Type:\s*([^\r\n]+)/i)?.[1]?.trim() || contentType(filename);
      return { buffer: buffer.slice(headerEnd + 4, Math.max(headerEnd + 4, contentEnd)), filename, mimeType };
    }
    cursor = next;
  }
  return null;
}

function validateUpload(parsed) {
  const mimeType = String(parsed.mimeType || contentType(parsed.filename)).split(";")[0].trim().toLowerCase();
  const ext = path.extname(String(parsed.filename || "")).toLowerCase();
  const documentMimeTypes = new Set([
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/pdf",
    "application/octet-stream"
  ]);
  const isDocument = [".txt", ".doc", ".docx", ".pdf"].includes(ext) && documentMimeTypes.has(mimeType);
  if (!IMAGE_MIME_TYPES.has(mimeType) && !isDocument) {
    throw httpError(400, "只支持上传 PNG、JPG、WEBP、GIF 图片或 Word/TXT/PDF 文档");
  }
  if (!parsed.buffer?.length) throw httpError(400, "上传文件为空");
  if (parsed.buffer.length > MAX_UPLOAD_BYTES) {
    throw httpError(413, "文件超过 50MB，请压缩后再上传");
  }
  parsed.mimeType = mimeType;
  return parsed;
}

function imageExtensionFromMime(mimeType) {
  return {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif"
  }[String(mimeType || "").split(";")[0].trim().toLowerCase()] || ".png";
}

function filenameFromRemoteUrl(remoteUrl, fallbackName, mimeType) {
  try {
    const parsed = new URL(remoteUrl);
    const basename = path.basename(decodeURIComponent(parsed.pathname || ""));
    if (basename && path.extname(basename)) return basename;
  } catch {
    // Fall through to the generated filename.
  }
  return `${fallbackName}${imageExtensionFromMime(mimeType)}`;
}

function decodeXmlEntities(value) {
  return String(value || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function zipEntryBuffer(buffer, entryName) {
  const minEocd = 22;
  const maxSearch = Math.max(0, buffer.length - 0xffff - minEocd);
  let eocd = -1;
  for (let index = buffer.length - minEocd; index >= maxSearch; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) {
      eocd = index;
      break;
    }
  }
  if (eocd < 0) return null;
  const centralSize = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  let cursor = centralOffset;
  const end = Math.min(buffer.length, centralOffset + centralSize);
  while (cursor + 46 <= end && buffer.readUInt32LE(cursor) === 0x02014b50) {
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.slice(cursor + 46, cursor + 46 + nameLength).toString("utf8");
    if (name === entryName && buffer.readUInt32LE(localOffset) === 0x04034b50) {
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const data = buffer.slice(dataStart, dataStart + compressedSize);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data);
      return null;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

function docxText(buffer) {
  const documentXml = zipEntryBuffer(buffer, "word/document.xml");
  if (!documentXml) return "";
  return decodeXmlEntities(documentXml.toString("utf8")
    .replace(/<w:tab[^>]*\/>/g, "\t")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n"))
    .trim();
}

function legacyDocText(buffer) {
  const utf16 = buffer.toString("utf16le").replace(/[^\S\r\n]+/g, " ");
  const utf16Parts = utf16.match(/[\u4e00-\u9fffA-Za-z0-9，。！？、“”‘’：；（）《》【】\s]{12,}/g) || [];
  const asciiParts = buffer.toString("latin1").match(/[A-Za-z0-9\u00a0-\u00ff ,.;:'"!?()[\]\r\n-]{18,}/g) || [];
  return [...utf16Parts, ...asciiParts]
    .map((item) => item.replace(/\s{3,}/g, "\n").trim())
    .filter(Boolean)
    .slice(0, 200)
    .join("\n\n")
    .trim();
}

async function uploadTextContent(db, uploadId) {
  const upload = (db.uploads || []).find((item) => item.id === uploadId);
  if (!upload) throw httpError(404, "文件不存在");
  const uploadPath = path.join(UPLOAD_DIR, String(upload.filename || "").replace(/^\/+/, ""));
  if (!pathInside(UPLOAD_DIR, uploadPath)) throw httpError(400, "文件路径无效");
  const buffer = await fsp.readFile(uploadPath);
  const filename = upload.originalName || upload.filename || "";
  const mimeType = String(upload.mimeType || contentType(filename)).split(";")[0].trim().toLowerCase();
  let content = "";
  if (mimeType === "text/plain" || /\.txt$/i.test(filename)) content = buffer.toString("utf8");
  else if (mimeType.includes("wordprocessingml") || /\.docx$/i.test(filename)) content = docxText(buffer);
  else if (mimeType.includes("msword") || /\.doc$/i.test(filename)) content = legacyDocText(buffer);
  else throw httpError(400, "该文件不支持文本预览");
  return {
    id: upload.id,
    name: upload.originalName || upload.filename,
    mimeType,
    content: String(content || "").replace(/\u0000/g, "").trim()
  };
}

function scriptTextFromUploadBuffer(parsed) {
  if (!parsed?.buffer?.length) throw httpError(400, "上传文件为空");
  if (parsed.buffer.length > MAX_UPLOAD_BYTES) throw httpError(413, "文件超过 50MB，请压缩后再上传");
  const filename = parsed.filename || "剧本文档";
  const mimeType = String(parsed.mimeType || contentType(filename)).split(";")[0].trim().toLowerCase();
  const ext = path.extname(filename).toLowerCase();
  let content = "";
  if (mimeType === "text/plain" || ext === ".txt") content = parsed.buffer.toString("utf8");
  else if (mimeType.includes("wordprocessingml") || ext === ".docx") content = docxText(parsed.buffer);
  else if (mimeType.includes("msword") || ext === ".doc") content = legacyDocText(parsed.buffer);
  else throw httpError(400, "只支持上传 doc、docx、txt 剧本文档");
  content = String(content || "").replace(/\u0000/g, "").trim();
  if (!content) throw httpError(400, "未能提取剧本文本，请确认文件不是加密文档");
  return {
    originalName: filename,
    fileName: filename,
    mimeType,
    fileSize: parsed.buffer.length,
    content
  };
}

async function parseScriptUpload(req) {
  const headerContentType = req.headers["content-type"] || "";
  if (!headerContentType.startsWith("multipart/form-data")) throw httpError(400, "上传数据无效");
  const parsed = parseMultipartFile(await readRawBody(req), headerContentType);
  if (!parsed) throw httpError(400, "上传数据无效");
  return scriptTextFromUploadBuffer(parsed);
}

function localUploadUrl(value) {
  return String(value || "").startsWith("/uploads/");
}

function remoteHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || ""));
}

async function persistGeneratedImageUrl(db, sourceUrl, label = "generated", options = {}) {
  const value = String(sourceUrl || "").trim();
  if (!value) return "";
  if (localUploadUrl(value)) return value;
  if (value.startsWith("data:")) return await saveDataUrlUpload(db, value, label);
  if (!remoteHttpUrl(value)) return value;

  const existing = (db.uploads || []).find((upload) => upload.sourceUrl === value || upload.downloadedFrom === value);
  if (existing?.url) return existing.url;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.max(1000, Number(options.timeoutMs || 45000)));
  let response;
  try {
    response = await fetch(value, {
      signal: controller.signal,
      headers: { "User-Agent": "ManjuAIStudio/1.0" }
    });
  } catch (error) {
    throw httpError(502, `生成图片下载失败：${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) throw httpError(502, `生成图片下载失败：HTTP ${response.status}`);

  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > MAX_UPLOAD_BYTES) throw httpError(413, "生成图片超过 50MB，无法保存到本地");

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  let mimeType = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const fallbackName = id(label);
  const filename = filenameFromRemoteUrl(value, fallbackName, mimeType);
  if (!IMAGE_MIME_TYPES.has(mimeType)) {
    const fromName = contentType(filename).split(";")[0].trim().toLowerCase();
    if (IMAGE_MIME_TYPES.has(fromName)) mimeType = fromName;
  }
  const parsed = validateUpload({ buffer, filename, mimeType });
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });
  let safeFile = safeUploadName(parsed.filename, fallbackName);
  if (path.extname(safeFile) === ".bin") safeFile = `${fallbackName}${imageExtensionFromMime(parsed.mimeType)}`;
  const safeName = `${Date.now()}-${safeFile}`;
  const filePath = path.join(UPLOAD_DIR, safeName);
  await fsp.writeFile(filePath, parsed.buffer);
  const upload = {
    id: id("upload"),
    url: `/uploads/${safeName}`,
    filename: safeName,
    originalName: parsed.filename,
    mimeType: parsed.mimeType || contentType(safeName),
    size: parsed.buffer.length,
    createdAt: now(),
    sourceUrl: value,
    downloaded: true,
    generated: true
  };
  db.uploads.unshift(upload);
  return upload.url;
}

async function handleUpload(req) {
  const headerContentType = req.headers["content-type"] || "";
  let parsed = null;
  if (headerContentType.startsWith("multipart/form-data")) {
    parsed = parseMultipartFile(await readRawBody(req), headerContentType);
    if (parsed) {
      parsed.originalName = parsed.filename;
      parsed.filename = safeUploadName(parsed.filename, id("upload"));
    }
  } else {
    const body = await readBody(req);
    parsed = dataUrlToFile(body.dataUrl, id("upload"));
  }
  if (!parsed) throw httpError(400, "上传数据无效");
  validateUpload(parsed);
  await fsp.mkdir(UPLOAD_DIR, { recursive: true });
  const safeName = `${Date.now()}-${parsed.filename}`;
  const filePath = path.join(UPLOAD_DIR, safeName);
  await fsp.writeFile(filePath, parsed.buffer);
  return {
    id: id("upload"),
    url: `/uploads/${safeName}`,
    filename: safeName,
    originalName: parsed.originalName || parsed.filename,
    mimeType: parsed.mimeType || contentType(safeName),
    size: parsed.buffer.length,
    createdAt: now()
  };
}

function exportPayload(db) {
  return {
    exportedAt: now(),
    projects: db.projects.map((project) => ({
      name: project.name,
      episodes: project.episodes.map((episode) => ({
        name: episode.name,
        script: episode.script || ""
      })),
      assets: project.assets.map(({ id: assetId, name, type, description, imageUrl }) => ({ id: assetId, name, type, description, imageUrl })),
      generationRecords: project.generationRecords
    })),
    publicAssets: db.publicAssets,
    uploads: db.uploads,
    stashes: db.stashes,
    workspaces: db.workspaces
  };
}

async function handleApi(req, res, pathname) {
  const method = req.method;
  const db = await readDb();

  if (pathname === "/api/auth/status" && method === "GET") {
    const auth = currentSession(req, db);
    return sendJson(res, authStatus(db, auth.user));
  }

  if (pathname === "/api/register" && method === "POST") {
    const body = await readBody(req);
    const username = normalizeUsername(body.username);
    const password = String(body.password || "");
    const displayName = String(body.displayName || username || "").trim();
    const hasUsers = Boolean(db.users?.length);
    if (hasUsers && db.auth.allowRegistration === false) return sendJson(res, { error: "当前未开放注册" }, 403);
    if (!validUsername(username)) return sendJson(res, { error: "账号需为 2-32 位中英文、数字、下划线、点或短横线" }, 400);
    if (!validPassword(password)) return sendJson(res, { error: "密码长度需为 4-128 位" }, 400);
    if ((db.users || []).some((user) => user.username === username)) return sendJson(res, { error: "账号已存在" }, 409);
    const user = userRecord(username, password, {
      displayName: displayName || username,
      role: hasUsers ? "member" : "owner"
    });
    db.users.push(user);
    db.settings.userName ||= user.displayName;
    user.lastLoginAt = now();
    const token = createSession(db, user);
    await writeDb(db);
    return sendJson(res, { ok: true, user: safeUser(user) }, 201, {
      "Set-Cookie": sessionCookie(token)
    });
  }

  if (pathname === "/api/login" && method === "POST") {
    const body = await readBody(req);
    const username = normalizeUsername(body.username || body.userName);
    const user = username
      ? db.users.find((item) => item.username === username && item.status === "active")
      : db.users.find((item) => item.status === "active" && ["owner", "admin"].includes(item.role)) || db.users.find((item) => item.status === "active");
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      return sendJson(res, { error: "账号或密码不正确" }, 401);
    }
    user.lastLoginAt = now();
    user.updatedAt = now();
    const token = createSession(db, user);
    await writeDb(db);
    return sendJson(res, { ok: true, user: safeUser(user) }, 200, {
      "Set-Cookie": sessionCookie(token)
    });
  }

  if (pathname === "/api/logout" && method === "POST") {
    const changed = destroySession(req, db);
    if (changed) await writeDb(db);
    return sendJson(res, { ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
  }

  const auth = currentSession(req, db);
  if (!auth.user) {
    return sendJson(res, { error: "未登录" }, 401);
  }
  const stateResponse = () => cleanState(db, auth.user);

  if (pathname === "/api/state" && method === "GET") {
    if (failStaleGenerationRecords(db)) await writeDb(db);
    return sendJson(res, stateResponse());
  }

  if (pathname === "/api/settings" && method === "PATCH") {
    const body = await readBody(req);
    const previousApiKey = db.settings.apiKey || "";
    const previousDeepseekApiKey = db.settings.deepseekApiKey || "";
    const nextBlackboxPrompts = "blackboxPrompts" in body ? sanitizeBlackboxPrompts(body.blackboxPrompts) : null;
    const nextSettings = { ...body };
    delete nextSettings.password;
    delete nextSettings.allowRegistration;
    delete nextSettings.registrationMode;
    delete nextSettings.blackboxPrompts;
    db.settings = { ...db.settings, ...nextSettings };
    if (body.apiKey === "已保存") db.settings.apiKey = previousApiKey;
    if (!body.deepseekApiKey || body.deepseekApiKey === "已保存") db.settings.deepseekApiKey = previousDeepseekApiKey;
    if (nextBlackboxPrompts) db.settings.blackboxPrompts = nextBlackboxPrompts;
    if (body.userName) {
      auth.user.displayName = String(body.userName).trim() || auth.user.displayName;
      auth.user.updatedAt = now();
    }
    if (body.password) {
      if (!validPassword(body.password)) return sendJson(res, { error: "密码长度需为 4-128 位" }, 400);
      auth.user.passwordHash = hashPassword(body.password);
      auth.user.updatedAt = now();
    }
    if (["owner", "admin"].includes(auth.user.role)) {
      if ("allowRegistration" in body) db.auth.allowRegistration = body.allowRegistration === true || body.allowRegistration === "true" || body.allowRegistration === "on";
      if ("registrationMode" in body) db.auth.registrationMode = String(body.registrationMode || "open");
    }
    db.updatedAt = now();
    await writeDb(db);
    return sendJson(res, stateResponse());
  }

  if (pathname === "/api/upload" && method === "POST") {
    const upload = await handleUpload(req);
    db.uploads.unshift(upload);
    await writeDb(db);
    return sendJson(res, { url: upload.url, upload });
  }

  if (pathname === "/api/script-text" && method === "POST") {
    return sendJson(res, await parseScriptUpload(req));
  }

  const uploadTextMatch = pathname.match(/^\/api\/uploads\/([^/]+)\/text$/);
  if (uploadTextMatch && method === "GET") {
    return sendJson(res, await uploadTextContent(db, decodeURIComponent(uploadTextMatch[1])));
  }

  const workspaceMatch = pathname.match(/^\/api\/workspaces\/([^/]+)\/([^/]+)$/);
  if (workspaceMatch) {
    const [, projectId, episodeId] = workspaceMatch;
    const project = findProject(db, projectId);
    const episode = findEpisode(project, episodeId);
    if (!project || !episode) return notFound(res);
    const key = workspaceDbKey(projectId, episodeId);
    db.workspaces ||= {};

    if (method === "GET") {
      return sendJson(res, { key, workspace: db.workspaces[key] || {} });
    }

    if (method === "PATCH") {
      const body = await readBody(req);
      const previous = db.workspaces[key] || {};
      db.workspaces[key] = {
        ...previous,
        ...sanitizeWorkspace(body),
        updatedAt: now()
      };
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (method === "DELETE") {
      delete db.workspaces[key];
      await writeDb(db);
      return sendJson(res, stateResponse());
    }
  }

  const stashMatch = pathname.match(/^\/api\/stashes\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (stashMatch) {
    const [, projectId, episodeId, cacheId] = stashMatch;
    const project = findProject(db, projectId);
    const episode = findEpisode(project, episodeId);
    if (!project || !episode) return notFound(res);
    const key = stashDbKey(projectId, episodeId, cacheId);
    db.stashes ||= {};

    if (method === "GET") {
      return sendJson(res, { key, items: db.stashes[key] || [] });
    }

    if (method === "PATCH") {
      const body = await readBody(req);
      const items = Array.isArray(body.items) ? body.items : [];
      const sanitized = [];
      for (const item of items) sanitized.push(await sanitizeStashItem(db, item));
      db.stashes[key] = sanitized;
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (method === "DELETE") {
      delete db.stashes[key];
      await writeDb(db);
      return sendJson(res, stateResponse());
    }
  }

  if (pathname === "/api/projects" && method === "POST") {
    const body = await readBody(req);
    const uploadedDocuments = Array.isArray(body.uploadedDocuments) ? body.uploadedDocuments : [];
    const project = {
      id: id("project"),
      name: projectNameFromBody(db, body, uploadedDocuments),
      note: body.note || "",
      style: body.style || db.settings.defaultStyle,
      aspectRatio: body.aspectRatio || db.settings.defaultAspectRatio,
      status: "active",
      createdAt: now(),
      updatedAt: now(),
      assets: [],
      episodes: [],
      generationRecords: []
    };
    if (body.script) {
      project.assets.unshift(normalizeAssetRecord({
        ...asset("script", "粘贴剧本", "用户粘贴的剧本文本"),
        note: String(body.script || ""),
        tags: ["剧本", "文本"]
      }));
    }
    applyUploadedScript(project, uploadedDocuments);
    db.projects.unshift(project);
    await writeDb(db);
    return sendJson(res, stateResponse(), 201);
  }

  const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/);
  if (projectMatch) {
    const [, projectId, part, childId, action] = projectMatch;
    const project = findProject(db, projectId);
    if (!project) return notFound(res);

    if (!part && method === "PATCH") {
      const body = await readBody(req);
      const uploadedDocuments = Array.isArray(body.uploadedDocuments) ? body.uploadedDocuments : [];
      delete body.uploadedDocuments;
      Object.assign(project, body, { updatedAt: now() });
      applyUploadedScript(project, uploadedDocuments);
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (!part && method === "DELETE") {
      db.projects = db.projects.filter((item) => item.id !== projectId);
      Object.keys(db.stashes || {}).forEach((key) => {
        if (key.startsWith(`${projectId}:`)) delete db.stashes[key];
      });
      Object.keys(db.workspaces || {}).forEach((key) => {
        if (key.startsWith(`${projectId}:`)) delete db.workspaces[key];
      });
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (part === "duplicate" && method === "POST") {
      const clone = JSON.parse(JSON.stringify(project));
      clone.id = id("project");
      clone.name = `${project.name} 副本`;
      clone.createdAt = now();
      clone.updatedAt = now();
      db.projects.unshift(clone);
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (part === "episodes" && !childId && method === "POST") {
      const body = await readBody(req);
      createEpisode(project, body);
      project.updatedAt = now();
      await writeDb(db);
      return sendJson(res, stateResponse(), 201);
    }

    if (part === "assets" && !childId && method === "POST") {
      const body = await readBody(req);
      const bodyPatch = await assetPatchFromBody(db, body, {}, project);
      const newType = bodyPatch.type || "role";
      const newName = bodyPatch.name || "未命名资产";
      const newDescription = "description" in bodyPatch ? bodyPatch.description : "";
      const collision = project.assets.find((item) => item.type === newType && item.name === newName);
      if (collision && !body.replaceExisting) {
        return sendJson(res, { error: "同名资产已存在", collision }, 409);
      }
      if (collision && body.replaceExisting) {
        Object.assign(collision, bodyPatch, { type: newType, name: newName, description: newDescription, updatedAt: now() });
      } else {
        project.assets.unshift({ ...asset(newType, newName, newDescription), ...bodyPatch, type: newType, name: newName, description: newDescription });
      }
      project.updatedAt = now();
      await writeDb(db);
      return sendJson(res, stateResponse(), 201);
    }

    if (part === "assets" && childId === "one-click" && method === "POST") {
      const body = await readBody(req);
      const refererAssetType = String(req.headers.referer || "").match(/\/assets\/(role|scene|prop)(?:[/?#]|$)/)?.[1] || "";
      const fallbackTypes = [
        body.currentAssetType,
        refererAssetType
      ].filter(Boolean);
      const types = unique([
        ...(Array.isArray(body.types) ? body.types.map(String) : stringList(body.types)),
        ...(Array.isArray(body.selectedTypes) ? body.selectedTypes.map(String) : stringList(body.selectedTypes)),
        ...fallbackTypes
      ]).filter((type) => ["role", "scene", "prop"].includes(type));
      if (!types.length) return sendJson(res, { error: "请至少勾选一种资产类型" }, 400);
      const script = projectScriptForAssetAnalysis(project);
      if (!script) return sendJson(res, { error: "当前项目没有可分析的剧本文本" }, 400);
      const settled = await Promise.allSettled(types.map((type) => analyzeOneClickAssetType(db, project, script, type)));
      const summaries = settled.filter((item) => item.status === "fulfilled").map((item) => item.value);
      const failedTypes = settled
        .map((item, index) => item.status === "rejected" ? {
          type: types[index],
          label: ONE_CLICK_ASSET_PROMPTS[types[index]]?.typeLabel || types[index],
          message: item.reason?.message || "分析失败",
          raw: item.reason?.raw || ""
        } : null)
        .filter(Boolean);
      if (!summaries.length) {
        const first = failedTypes[0];
        const firstError = settled.find((item) => item.status === "rejected")?.reason;
        return sendJson(res, { error: first?.message || "一键资产分析失败", failedTypes }, firstError?.status || 502);
      }
      project.updatedAt = now();
      await writeDb(db);
      const total = summaries.reduce((sum, item) => ({
        created: sum.created + (item.created || 0),
        updated: sum.updated + (item.updated || 0),
        skipped: sum.skipped + (item.skipped || 0),
        parsed: sum.parsed + (item.parsed || 0),
        assetIds: [...sum.assetIds, ...(item.assetIds || [])]
      }), { created: 0, updated: 0, skipped: 0, parsed: 0, assetIds: [] });
      return sendJson(res, { ...stateResponse(), oneClickAssets: { ...total, summaries, failedTypes } });
    }

    if (part === "assets" && childId === "bulk" && method === "POST") {
      const body = await readBody(req);
      const ids = new Set(Array.isArray(body.ids) ? body.ids.map(String) : []);
      const assets = project.assets.filter((assetItem) => ids.has(assetItem.id));
      if (!assets.length) return sendJson(res, { error: "未选择资产" }, 400);

      if (body.operation === "publish") {
        assets.forEach((item) => publishProjectAsset(db, project, item));
      } else if (body.operation === "compliance") {
        const compliance = String(body.compliance || "占位通过");
        assets.forEach((item) => {
          item.compliance = compliance;
          item.updatedAt = now();
        });
      } else if (body.operation === "favorite") {
        assets.forEach((item) => {
          item.favorite = true;
          item.updatedAt = now();
        });
      } else if (body.operation === "unfavorite") {
        assets.forEach((item) => {
          item.favorite = false;
          item.updatedAt = now();
        });
      } else if (body.operation === "merge") {
        const merged = mergeProjectAssets(db, project, [body.primaryId, ...Array.from(ids)].filter(Boolean));
        if (!merged) return sendJson(res, { error: "请至少选择 2 个可合并资产" }, 400);
      } else if (body.operation === "delete") {
        project.assets = project.assets.filter((assetItem) => !ids.has(assetItem.id));
        db.publicAssets = db.publicAssets.filter((assetItem) => !ids.has(assetItem.sourceAssetId));
      } else {
        return sendJson(res, { error: "未知批量操作" }, 400);
      }
      project.updatedAt = now();
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (part === "assets" && childId && action === "generate-role-image" && method === "POST") {
      const body = await readBody(req);
      const clientPreviewId = cleanTextField(body.clientPreviewId, 200);
      const item = project.assets.find((assetItem) => assetItem.id === childId);
      if (!item) return notFound(res);
      if (item.type !== "role") return sendJson(res, { error: "仅角色资产支持角色设定图生成" }, 400);
      let prompt = "";
      let payload = {};
      let providerUrls = [];
      let providerTaskIds = [];
      const baseRecord = {
        id: id("image"),
        type: "image",
        title: `${item.name || "角色"} 资产图`,
        prompt: "",
        model: "",
        aspectRatio: "16:9",
        imageSize: "1K",
        count: 1,
        referenceCount: 0,
        assetIds: [item.id],
        targetAssetId: item.id,
        clientPreviewId,
        createdAt: now(),
        providerStatus: "running",
        status: "生成中",
        progress: 0
      };
      upsertGenerationRecord(project, baseRecord);
      project.updatedAt = now();
      await writeGenerationRecordStart(project.id, baseRecord);
      try {
        const promptConfig = blackboxPromptConfig(db, "roleAssetImage");
        prompt = buildRoleAssetPrompt(project, item, db);
        payload = imageRequestPayload(db, {
          model: blackboxModel(promptConfig, "gpt-image-2"),
          prompt,
          aspectRatio: "16:9",
          imageSize: "1K"
        }, []);
        Object.assign(baseRecord, {
          prompt,
          model: payload.model,
          aspectRatio: payload.aspectRatio,
          imageSize: payload.imageSize || "1K"
        });
        const providerResult = await callImageModel(db, payload);
        providerUrls = (providerResult?.results || []).map((resultItem) => resultItem?.url).filter(Boolean);
        providerTaskIds = [providerResult?.id].filter(Boolean);
        const generatedUrl = providerUrls[0] ? await persistGeneratedImageUrl(db, providerUrls[0], "role_asset") : "";
        if (!generatedUrl) throw httpError(502, "图片接口未返回可用图片");

        const status = providerResult?.status || "succeeded";
        const recordPatch = {
          imageUrl: generatedUrl,
          resultUrls: [generatedUrl],
          providerResultUrls: providerUrls,
          providerTaskIds,
          providerTaskId: providerResult?.id || "",
          providerStatus: status,
          status: providerStatusLabel(status),
          progress: Number(providerResult?.progress || 100)
        };
        Object.assign(baseRecord, recordPatch);
        const latestDb = await writeAssetGenerationResult(db, project.id, item.id, baseRecord, recordPatch, {
          imageUrl: generatedUrl,
          imageTitle: `${item.name || "角色"} 设定图`,
          assetPatch: {
            lastRoleAssetPrompt: prompt,
            lastRoleAssetModel: payload.model
          }
        });
        return sendJson(res, cleanState(latestDb, auth.user));
      } catch (error) {
        const recordPatch = {
          prompt: prompt || baseRecord.prompt || "",
          model: payload.model || baseRecord.model || "",
          aspectRatio: payload.aspectRatio || baseRecord.aspectRatio || "16:9",
          imageSize: payload.imageSize || baseRecord.imageSize || "1K",
          imageUrl: "",
          resultUrls: [],
          providerResultUrls: providerUrls,
          providerTaskIds,
          providerTaskId: providerTaskIds[0] || "",
          providerStatus: "failed",
          status: "失败",
          error: error.message || "角色资产生成失败"
        };
        Object.assign(baseRecord, recordPatch);
        const latestDb = await writeAssetGenerationResult(db, project.id, item.id, baseRecord, recordPatch);
        return sendJson(res, { ...cleanState(latestDb, auth.user), generationError: error.message || "角色资产生成失败" });
      }
    }

    if (part === "assets" && childId && action === "generate-role-outfit" && method === "POST") {
      const body = await readBody(req);
      const clientPreviewId = cleanTextField(body.clientPreviewId, 200);
      const item = project.assets.find((assetItem) => assetItem.id === childId);
      if (!item) return notFound(res);
      if (item.type !== "role") return sendJson(res, { error: "仅角色资产支持生成换装" }, 400);
      const profile = roleProfileFromAsset(item, project);
      const clothing = cleanTextField(profile.clothing, 4000);
      const referenceUrl = String(item.imageUrl || assetImagesFromRecord(item)[0]?.url || "").trim();
      if (!referenceUrl) return sendJson(res, { error: "生成换装需要先有当前默认图" }, 400);
      if (!clothing) return sendJson(res, { error: "生成换装需要先填写服饰内容" }, 400);
      const prompt = `参考人物形象，不改变人物样貌和构图，不改变比例、风格，仅给角色设定更换形象：${clothing}`;
      let payload = {};
      let providerUrls = [];
      let providerTaskIds = [];
      let referenceImages = [];
      const promptConfig = blackboxPromptConfig(db, "roleAssetImage");
      const baseRecord = {
        id: id("image"),
        type: "image",
        title: `${item.name || "角色"} 换装`,
        prompt,
        model: "",
        aspectRatio: "16:9",
        imageSize: "1K",
        count: 1,
        referenceCount: 1,
        assetIds: [item.id],
        targetAssetId: item.id,
        clientPreviewId,
        createdAt: now(),
        providerStatus: "running",
        status: "生成中",
        progress: 0
      };
      upsertGenerationRecord(project, baseRecord);
      project.updatedAt = now();
      await writeGenerationRecordStart(project.id, baseRecord);
      try {
        const imageInput = await imageInputForUrl(referenceUrl);
        referenceImages = imageInput ? [imageInput] : [];
        if (!referenceImages.length) throw httpError(400, "当前默认图无法作为参考图");
        payload = imageRequestPayload(db, {
          model: blackboxModel(promptConfig, "gpt-image-2"),
          prompt,
          aspectRatio: "16:9",
          imageSize: "1K"
        }, referenceImages);
        Object.assign(baseRecord, {
          model: payload.model,
          aspectRatio: payload.aspectRatio,
          imageSize: payload.imageSize || "1K",
          referenceCount: referenceImages.length
        });
        const providerResult = await callImageModel(db, payload);
        providerUrls = (providerResult?.results || []).map((resultItem) => resultItem?.url).filter(Boolean);
        providerTaskIds = [providerResult?.id].filter(Boolean);
        const generatedUrl = providerUrls[0] ? await persistGeneratedImageUrl(db, providerUrls[0], "role_outfit") : "";
        if (!generatedUrl) throw httpError(502, "图片接口未返回可用图片");
        const status = providerResult?.status || "succeeded";
        const recordPatch = {
          imageUrl: generatedUrl,
          resultUrls: [generatedUrl],
          providerResultUrls: providerUrls,
          providerTaskIds,
          providerTaskId: providerResult?.id || "",
          providerStatus: status,
          status: providerStatusLabel(status),
          progress: Number(providerResult?.progress || 100)
        };
        Object.assign(baseRecord, recordPatch);
        const latestDb = await writeAssetGenerationResult(db, project.id, item.id, baseRecord, recordPatch, {
          imageUrl: generatedUrl,
          imageTitle: `${item.name || "角色"} 换装`
        });
        return sendJson(res, cleanState(latestDb, auth.user));
      } catch (error) {
        const recordPatch = {
          model: payload.model || baseRecord.model || "",
          aspectRatio: payload.aspectRatio || baseRecord.aspectRatio || "16:9",
          imageSize: payload.imageSize || baseRecord.imageSize || "1K",
          referenceCount: referenceImages.length || baseRecord.referenceCount || 0,
          imageUrl: "",
          resultUrls: [],
          providerResultUrls: providerUrls,
          providerTaskIds,
          providerTaskId: providerTaskIds[0] || "",
          providerStatus: "failed",
          status: "失败",
          error: error.message || "生成换装失败"
        };
        Object.assign(baseRecord, recordPatch);
        const latestDb = await writeAssetGenerationResult(db, project.id, item.id, baseRecord, recordPatch);
        return sendJson(res, { ...cleanState(latestDb, auth.user), generationError: baseRecord.error });
      }
    }

    if (part === "assets" && childId && method === "PATCH") {
      const body = await readBody(req);
      const item = project.assets.find((assetItem) => assetItem.id === childId);
      if (!item) return notFound(res);
      Object.assign(item, await assetPatchFromBody(db, body, item, project), { updatedAt: now() });
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (part === "assets" && childId && method === "DELETE") {
      project.assets = project.assets.filter((assetItem) => assetItem.id !== childId);
      db.publicAssets = db.publicAssets.filter((assetItem) => assetItem.sourceAssetId !== childId);
      await writeDb(db);
      return sendJson(res, stateResponse());
    }

    if (part === "assets" && childId && action === "publish" && method === "POST") {
      const item = project.assets.find((assetItem) => assetItem.id === childId);
      if (!item) return notFound(res);
      publishProjectAsset(db, project, item);
      project.updatedAt = now();
      await writeDb(db);
      return sendJson(res, stateResponse());
    }
  }

  const publicMatch = pathname.match(/^\/api\/public-assets\/([^/]+)\/copy$/);
  if (publicMatch && method === "POST") {
    const body = await readBody(req);
    const project = findProject(db, body.projectId);
    const publicAsset = db.publicAssets.find((item) => item.id === publicMatch[1]);
    if (!project || !publicAsset) return notFound(res);
    const exists = project.assets.find((item) => item.type === publicAsset.type && item.name === publicAsset.name);
    const copy = normalizeAssetRecord({
      ...publicAsset,
      id: exists?.id || id("asset"),
      isPublic: false,
      sourcePublicAssetId: publicAsset.id,
      sourceProjectId: "",
      sourceAssetId: "",
      createdAt: exists?.createdAt || now(),
      updatedAt: now()
    });
    if (exists && !body.replaceExisting) return sendJson(res, { error: "项目中已有同名资产", collision: exists }, 409);
    if (exists) Object.assign(exists, copy);
    else project.assets.unshift(copy);
    project.updatedAt = now();
    await writeDb(db);
    return sendJson(res, stateResponse());
  }

  if (pathname === "/api/image-generate" && method === "POST") {
    const body = await readBody(req);
    const project = findProject(db, body.projectId);
    if (!project) return notFound(res);
    const prompt = String(body.prompt || "").trim();
    if (!prompt) return sendJson(res, { error: "请输入图片生成提示词" }, 400);
    const count = Math.max(1, Math.min(4, Number(body.count || 1)));
    let referenceImages = [];
    let payload = {};
    let providerResults = [];
    let providerUrls = [];
    let urls = [];
    const baseRecord = {
      id: id("image"),
      type: "image",
      title: body.title || "图片生成",
      prompt,
      model: String(body.model || ""),
      aspectRatio: String(body.aspectRatio || db.settings.defaultAspectRatio || "16:9"),
      imageSize: imageSizeFrom(body.imageSize || body.size),
      count,
      referenceCount: 0,
      assetIds: Array.isArray(body.assetIds) ? body.assetIds.map(String) : stringList(body.assetIds),
      targetAssetId: String(body.targetAssetId || ""),
      createdAt: now(),
      providerStatus: "running",
      status: "生成中",
      progress: 0
    };
    project.generationRecords.unshift(baseRecord);
    project.updatedAt = now();
    await writeDb(db);
    try {
      referenceImages = await collectReferenceImages(db, project, body);
      const promptConfig = blackboxPromptConfig(db, "imageGenerate");
      payload = imageRequestPayload(db, { ...body, model: body.model || promptConfig?.model, prompt }, referenceImages);
      Object.assign(baseRecord, {
        model: payload.model,
        aspectRatio: payload.aspectRatio,
        imageSize: payload.imageSize || imageSizeFrom(body.imageSize || body.size),
        referenceCount: referenceImages.length
      });
      for (let index = 0; index < count; index += 1) {
        providerResults.push(await callImageModel(db, payload));
      }
      providerUrls = providerResults.flatMap((item) => (item?.results || []).map((resultItem) => resultItem.url).filter(Boolean));
      for (const [index, imageUrl] of providerUrls.entries()) {
        urls.push(await persistGeneratedImageUrl(db, imageUrl, `generated_${index + 1}`));
      }
      const status = providerResults.find((item) => item?.status)?.status || (urls.length ? "succeeded" : "running");
      Object.assign(baseRecord, {
        imageUrl: urls[0] || "",
        resultUrls: urls,
        providerResultUrls: providerUrls,
        providerTaskIds: providerResults.map((item) => item?.id).filter(Boolean),
        providerTaskId: providerResults[0]?.id || "",
        providerStatus: status,
        status: providerStatusLabel(status),
        progress: Math.max(...providerResults.map((item) => Number(item?.progress || 0)), urls.length ? 100 : 0)
      });
      urls.forEach((imageUrl, index) => {
        project.assets.unshift({
          ...asset("generated", `${body.title || "生成图片"} ${project.assets.length + index + 1}`, prompt),
          imageUrl,
          model: payload.model,
          sourceGenerationId: baseRecord.id
        });
      });
      const targetAsset = body.targetAssetId ? project.assets.find((item) => item.id === body.targetAssetId) : null;
      if (targetAsset && urls.length) {
        const existingImages = assetImagesFromRecord(targetAsset);
        const nextImages = [...existingImages];
        urls.forEach((imageUrl, index) => {
          nextImages.push(assetImageRecord({ url: imageUrl, title: `${targetAsset.name || "资产"} 生成图 ${nextImages.length + 1}`, createdAt: now() }, targetAsset.name));
        });
        targetAsset.images = nextImages;
        targetAsset.imageUrl = targetAsset.imageUrl || urls[0];
        targetAsset.updatedAt = now();
      }
      project.updatedAt = now();
      await writeDb(db);
      return sendJson(res, stateResponse());
    } catch (error) {
      Object.assign(baseRecord, {
        model: payload.model || baseRecord.model || "",
        aspectRatio: payload.aspectRatio || baseRecord.aspectRatio || "",
        imageSize: payload.imageSize || baseRecord.imageSize || "",
        referenceCount: referenceImages.length || baseRecord.referenceCount || 0,
        imageUrl: "",
        resultUrls: urls,
        providerResultUrls: providerUrls,
        providerTaskIds: providerResults.map((item) => item?.id).filter(Boolean),
        providerTaskId: providerResults[0]?.id || "",
        providerStatus: "failed",
        status: "失败",
        error: error.message || "图片生成失败"
      });
      await writeDb(db);
      return sendJson(res, { ...stateResponse(), generationError: baseRecord.error });
    }
  }

  if (pathname === "/api/ai-assistant" && method === "POST") {
    const body = await readBody(req);
    const assistant = body.mode === "agent"
      ? await handleAssistantAgent(db, body)
      : await handleAssistantChat(db, body);
    return sendJson(res, { ...stateResponse(), assistant });
  }

  if (pathname === "/api/ai-assistant/stream" && method === "POST") {
    const body = await readBody(req);
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    try {
      if (body.mode === "agent") {
        const assistant = await streamAssistantAgent(db, body, req, res);
        sendSse(res, "done", { ...assistant, state: stateResponse() });
      } else {
        const promptConfig = blackboxPromptConfig(db, "assistantChat");
        const model = modelFromList(body.model || promptConfig?.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
        const project = findProject(db, body.projectId);
        const episode = findEpisode(project, body.episodeId);
        const { messages } = assistantChatMessages(db, project, episode, body, "chat");
        const result = await streamChatModel(db, messages, { model, req }, async (delta) => {
          sendSse(res, "delta", { content: delta });
        });
        sendSse(res, "done", { mode: "chat", model: result.model, actions: [], state: stateResponse() });
      }
    } catch (error) {
      const message = error?.status ? error.message : `文本生成失败：${error.message || "请求失败"}`;
      sendSse(res, "error", { message, status: error.status || 502 });
    } finally {
      res.end();
    }
    return;
  }

  if (pathname === "/api/text-generate" && method === "POST") {
    const body = await readBody(req);
    const project = findProject(db, body.projectId);
    if (!project) return notFound(res);
    const prompt = String(body.prompt || "").trim();
    if (!prompt) return sendJson(res, { error: "请输入文本生成内容" }, 400);
    const taskType = String(body.taskType || "提示词润色");
    const promptConfig = blackboxPromptConfig(db, "textGenerate");
    const model = modelFromList(body.model || promptConfig?.model || db.settings.languageModel, LANGUAGE_MODELS, "gemini-3.1-pro");
    const referenceImages = await collectReferenceImages(db, project, body);
    const userContent = fillPromptTemplate(promptConfig?.userPromptTemplate || promptDefinitionById("textGenerate")?.userPromptTemplate || "", {
      roleName: body.roleName || "",
      taskType,
      prompt
    }).split("\n").filter((line) => line.trim() && !/^角色名：\s*$/.test(line)).join("\n");
    const userMessageContent = referenceImages.length
      ? [
          { type: "text", text: userContent },
          ...referenceImages.map((url) => ({ type: "image_url", image_url: { url } }))
        ]
      : userContent;
    const baseRecord = {
      id: id("text"),
      type: "text",
      title: taskType,
      prompt,
      model,
      referenceCount: referenceImages.length,
      assetIds: Array.isArray(body.assetIds) ? body.assetIds.map(String) : stringList(body.assetIds),
      createdAt: now()
    };
    try {
      const content = await callChatModel(db, [
        { role: "system", content: fillPromptTemplate(promptConfig?.systemPrompt || promptDefinitionById("textGenerate")?.systemPrompt || "", { taskType }) },
        { role: "user", content: userMessageContent }
      ], { required: true, model });
      project.generationRecords.unshift({
        ...baseRecord,
        content,
        status: "已生成",
        providerStatus: "succeeded"
      });
      await writeDb(db);
      return sendJson(res, stateResponse());
    } catch (error) {
      const failed = {
        ...baseRecord,
        content: "",
        status: "失败",
        providerStatus: "failed",
        error: error.message || "文本生成失败"
      };
      project.generationRecords.unshift(failed);
      await writeDb(db);
      return sendJson(res, { ...stateResponse(), generationError: failed.error });
    }
  }

  if (pathname === "/api/export" && method === "GET") {
    return send(res, 200, JSON.stringify(exportPayload(db), null, 2), {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="manju-export-${Date.now()}.json"`
    });
  }

  return notFound(res);
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pdf": "application/pdf"
  }[ext] || "application/octet-stream";
}

function pathInside(baseDir, targetPath) {
  const relative = path.relative(baseDir, targetPath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

async function serveFile(res, filePath) {
  try {
    const data = await fsp.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": contentType(filePath),
      "Cache-Control": "no-store"
    });
    res.end(data);
  } catch {
    notFound(res);
  }
}

async function router(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.startsWith("/api/")) return await handleApi(req, res, pathname);
    if (pathname.startsWith("/uploads/")) {
      const uploadPath = path.join(UPLOAD_DIR, pathname.replace(/^\/uploads\/+/, ""));
      if (!pathInside(UPLOAD_DIR, uploadPath)) return notFound(res);
      return await serveFile(res, uploadPath);
    }
    const requested = pathname === "/" ? "/index.html" : pathname;
    const filePath = path.join(PUBLIC_DIR, requested);
    if (!pathInside(PUBLIC_DIR, filePath)) return notFound(res);
    if (!path.extname(filePath)) return await serveFile(res, path.join(PUBLIC_DIR, "index.html"));
    return await serveFile(res, filePath);
  } catch (error) {
    console.error(error);
    sendJson(res, { error: error.message || "Server error" }, error.status || 500);
  }
}

function startServer(port, attempts = 0) {
  const server = http.createServer(router);
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE" && attempts < 10 && !process.env.PORT) {
      const nextPort = port + 1;
      console.warn(`端口 ${port} 已占用，尝试 ${nextPort}`);
      startServer(nextPort, attempts + 1);
      return;
    }
    throw error;
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`漫剧 AI 制作工作台已启动: http://localhost:${port}`);
  });
}

ensureDb().then(() => {
  startServer(PORT);
});
