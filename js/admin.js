// daechibest Admin과 같은 흐름: 비밀번호 → 큰 편집 창 → 기기 저장 / GitHub 동기화.
(() => {
  const STORE_KEY = "dcbesteng_sync_v1";
  const TOKEN_KEY = "dcbesteng_github_token";
  const ADMIN_PASS_KEY = "dcbesteng_admin_pass";
  const ADMIN_PASS_DEFAULT = "best1369";
  const ADMIN_SESSION_KEY = "dcbesteng_admin_session";
  const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;
  const REPO_FILE = "data/site.json";
  const REPO_RAW_URL = "https://raw.githubusercontent.com/howmaking-prog/dcbesteng/main/data/site.json";
  const REPO_API_URL = "https://api.github.com/repos/howmaking-prog/dcbesteng/contents/data/site.json";
  const LOGO_FILE_PATH = "img/logo-custom.png";
  const LOGO_API_URL = "https://api.github.com/repos/howmaking-prog/dcbesteng/contents/img/logo-custom.png";
  const TOKEN_CREATE_URL = "https://github.com/settings/tokens/new?scopes=public_repo&description=dcbesteng";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const deepClone = (value) => JSON.parse(JSON.stringify(value));

  // 편집 폼에 올릴 문구 경로. content.js / config.js 값을 그대로 쓴다.
  const CONTENT_SECTIONS = [
    {
      id: "home",
      label: "홈",
      fields: [
        { path: "home.hero.title", label: "히어로 제목", type: "textarea", wide: true },
        { path: "home.hero.lead", label: "히어로 안내", type: "textarea", wide: true },
        { path: "home.programsLead", label: "부서 소개 안내", type: "textarea", wide: true },
        { path: "home.systemTitle", label: "학습 자료 제목", type: "text", wide: true },
        { path: "home.systemLead", label: "학습 자료 안내", type: "textarea", wide: true },
        { path: "home.infoLead", label: "입시정보 안내", type: "textarea", wide: true },
        { path: "home.ctaTitle", label: "상담 CTA 제목", type: "text" },
        { path: "home.ctaLead", label: "상담 CTA 안내", type: "textarea", wide: true },
        { path: "programs.elementary", label: "초등부 카드 설명", type: "textarea", wide: true },
        { path: "programs.middle", label: "중등부 카드 설명", type: "textarea", wide: true },
        { path: "programs.high", label: "고등부 카드 설명", type: "textarea", wide: true }
      ]
    },
    {
      id: "depts",
      label: "부서",
      fields: [
        { path: "elementary.regular", label: "초등 정규프로그램", type: "textarea", wide: true },
        { path: "elementary.clinic", label: "초등 클리닉", type: "textarea", wide: true },
        { path: "elementary.care", label: "초등 관리시스템", type: "textarea", wide: true },
        { path: "middle.lead", label: "중등 소개", type: "textarea", wide: true },
        { path: "middle.regular", label: "중등 정규프로그램", type: "textarea", wide: true },
        { path: "middle.exam", label: "중등 내신프로그램", type: "textarea", wide: true },
        { path: "middle.care", label: "중등 관리시스템", type: "textarea", wide: true },
        { path: "high.lead", label: "고등 소개", type: "textarea", wide: true },
        { path: "high.regular", label: "고등 정규프로그램", type: "textarea", wide: true },
        { path: "high.exam", label: "고등 내신프로그램", type: "textarea", wide: true },
        { path: "high.care", label: "고등 관리시스템", type: "textarea", wide: true }
      ]
    },
    {
      id: "info",
      label: "안내·공지",
      fields: [
        { path: "admission.lead", label: "입학테스트 안내", type: "textarea", wide: true },
        { path: "admission.applyLead", label: "입학테스트 신청 안내", type: "textarea", wide: true },
        { path: "notices.news", label: "교육정보 안내", type: "textarea", wide: true },
        { path: "notices.event", label: "설명회 안내", type: "textarea", wide: true },
        { path: "notices.timetableNote", label: "시간표 공통 안내", type: "textarea", wide: true }
      ]
    }
  ];

  const SITE_FIELDS = [
    { key: "name", label: "학원 이름", type: "text" },
    { key: "phone", label: "전화", type: "text" },
    { key: "address", label: "주소", type: "text", wide: true },
    { key: "hours", label: "운영 시간", type: "textarea", wide: true },
    { key: "owner", label: "대표", type: "text" },
    { key: "bizNo", label: "사업자등록번호", type: "text" },
    { key: "registrationNo", label: "학원등록번호", type: "text" }
  ];

  let adminUnlocked = false;
  let pendingLogoImage = null;
  let editStamp = { updatedAt: 0, site: null, content: null };
  let memory = { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };

  const defaults = () => ({
    site: deepClone(window.SITE_DEFAULT || window.SITE || {}),
    content: deepClone(window.CONTENT_DEFAULT || window.CONTENT || {})
  });

  const readPath = (root, path) => path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), root);

  const writePath = (root, path, value) => {
    const parts = path.split(".");
    let cursor = root;
    parts.forEach((key, index) => {
      if (index === parts.length - 1) {
        cursor[key] = value;
        return;
      }
      if (!cursor[key] || typeof cursor[key] !== "object") cursor[key] = {};
      cursor = cursor[key];
    });
  };

  const mergeDeep = (base, patch) => {
    if (!patch || typeof patch !== "object") return deepClone(base);
    const out = Array.isArray(base) ? [...base] : { ...base };
    Object.keys(patch).forEach((key) => {
      const next = patch[key];
      if (next && typeof next === "object" && !Array.isArray(next)) {
        out[key] = mergeDeep(base && base[key] ? base[key] : {}, next);
      } else {
        out[key] = next;
      }
    });
    return out;
  };

  const phoneTel = (phone) => String(phone || "").replace(/\D/g, "");

  const isDataImage = (src) => String(src || "").startsWith("data:image/");

  const getToken = () => {
    try {
      return String(localStorage.getItem(TOKEN_KEY) || "").trim();
    } catch (error) {
      return "";
    }
  };

  const setToken = (token) => {
    try {
      const value = String(token || "").trim();
      if (value) localStorage.setItem(TOKEN_KEY, value);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      console.error("토큰을 저장하는 중 문제가 발생했습니다.", error);
    }
  };

  const adminPassword = () => {
    try {
      return localStorage.getItem(ADMIN_PASS_KEY) || ADMIN_PASS_DEFAULT;
    } catch (error) {
      return ADMIN_PASS_DEFAULT;
    }
  };

  const ensureAdminPass = () => {
    try {
      if (!localStorage.getItem(ADMIN_PASS_KEY)) localStorage.setItem(ADMIN_PASS_KEY, ADMIN_PASS_DEFAULT);
    } catch (error) {
      console.error("관리자 비밀번호를 저장하지 못했습니다.", error);
    }
  };

  const hasAdminSession = () => {
    try {
      const until = Number(sessionStorage.getItem(ADMIN_SESSION_KEY)) || 0;
      if (until > Date.now()) return true;
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch (error) {
      console.error("관리자 세션을 읽지 못했습니다.", error);
    }
    return false;
  };

  const keepAdminSession = () => {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, String(Date.now() + ADMIN_SESSION_MS));
    } catch (error) {
      console.error("관리자 세션을 저장하지 못했습니다.", error);
    }
  };

  const bytesToBase64 = (bytes) => {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  };

  const base64ToBytes = (text) => {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  const toBase64 = (text) => {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  };

  const deriveSyncKey = async (password, salt) => {
    const material = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  };

  const sealSyncToken = async (token, password) => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveSyncKey(password, salt);
    const cipher = new Uint8Array(await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(token)
    ));
    const packed = new Uint8Array(salt.length + iv.length + cipher.length);
    packed.set(salt, 0);
    packed.set(iv, salt.length);
    packed.set(cipher, salt.length + iv.length);
    return `v1.${bytesToBase64(packed)}`;
  };

  const openSyncToken = async (packed, password) => {
    const raw = String(packed || "");
    if (!raw.startsWith("v1.")) return "";
    const bytes = base64ToBytes(raw.slice(3));
    if (bytes.length < 29) return "";
    const salt = bytes.slice(0, 16);
    const iv = bytes.slice(16, 28);
    const cipher = bytes.slice(28);
    const key = await deriveSyncKey(password, salt);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
    return new TextDecoder().decode(plain).trim();
  };

  const adoptSharedToken = async (password) => {
    if (getToken() || !memory.syncToken) return;
    try {
      const token = await openSyncToken(memory.syncToken, password);
      if (token) setToken(token);
    } catch (error) {
      console.error("공유 토큰을 열지 못했습니다.", error);
    }
  };

  const readLocalPayload = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };
      const parsed = JSON.parse(raw);
      return {
        v: 1,
        updatedAt: Number(parsed.updatedAt) || 0,
        site: parsed.site || null,
        content: parsed.content || null,
        syncToken: typeof parsed.syncToken === "string" ? parsed.syncToken : ""
      };
    } catch (error) {
      console.error("공유 저장 내용을 읽는 중 문제가 발생했습니다.", error);
      return { v: 1, updatedAt: 0, site: null, content: null, syncToken: "" };
    }
  };

  const writeLocalPayload = (payload) => {
    memory = {
      v: 1,
      updatedAt: Number(payload.updatedAt) || Date.now(),
      site: payload.site || null,
      content: payload.content || null,
      syncToken: typeof payload.syncToken === "string" ? payload.syncToken : (memory.syncToken || "")
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(memory));
      return true;
    } catch (error) {
      console.error("저장 중 문제가 발생했습니다.", error);
      showToast("저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.");
      return false;
    }
  };

  const currentSite = () => mergeDeep(defaults().site, memory.site || {});
  const currentContent = () => mergeDeep(defaults().content, memory.content || {});

  const attachSiteHelpers = (site) => {
    site.phoneTel = phoneTel(site.phone);
    if (site.address) {
      site.mapEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(site.address)}&z=16&output=embed`;
      site.naverMap = `https://map.naver.com/p/search/${encodeURIComponent(site.address)}`;
    }
    // JSON 저장본에는 함수가 없으므로 폼 주소 헬퍼를 다시 붙인다.
    site.formLink = (intent, grade) => {
      const url = new URL(site.formBase);
      url.searchParams.set("usp", "pp_url");
      const intentValue = site.formIntentChoices && site.formIntentChoices[intent];
      if (intentValue) url.searchParams.set(site.formFields.intent, intentValue);
      if (grade && site.formGradeChoices && site.formGradeChoices.includes(grade)) {
        url.searchParams.set(site.formFields.grade, grade);
      }
      return url.toString();
    };
    return site;
  };

  const applyToGlobals = () => {
    const site = attachSiteHelpers(currentSite());
    const content = currentContent();
    window.SITE = site;
    window.CONTENT = content;
    if (typeof window.DcbestApply === "function") window.DcbestApply();
  };

  const parseRemote = (data) => {
    if (!data || typeof data !== "object") return null;
    return {
      v: 1,
      updatedAt: Number(data.updatedAt) || 0,
      site: data.site || null,
      content: data.content || null,
      syncToken: typeof data.syncToken === "string" ? data.syncToken : ""
    };
  };

  const fetchJson = async (url) => {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!res.ok) throw new Error("remote");
    return res.json();
  };

  const pullRemote = async () => {
    const urls = [REPO_RAW_URL, REPO_FILE];
    const found = await Promise.all(urls.map(async (url) => {
      try {
        return parseRemote(await fetchJson(url));
      } catch (error) {
        return null;
      }
    }));
    return found
      .filter(Boolean)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0] || null;
  };

  const remoteShouldReplace = (remote, local) => {
    if (!remote) return false;
    const localTime = Number(local && local.updatedAt) || 0;
    return !localTime || Number(remote.updatedAt) >= localTime;
  };

  const githubHeaders = (token) => ({
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28"
  });

  const putGithubContents = async (apiUrl, contentBase64, message, token) => {
    const headers = githubHeaders(token);
    const send = async () => {
      let sha = "";
      const meta = await fetch(`${apiUrl}?ref=main`, { headers, cache: "no-store" });
      if (meta.ok) {
        const info = await meta.json();
        sha = info && info.sha ? info.sha : "";
      }
      const body = { message, content: contentBase64, branch: "main" };
      if (sha) body.sha = sha;
      return fetch(apiUrl, { method: "PUT", headers, body: JSON.stringify(body) });
    };
    try {
      let res = await send();
      if (res.status === 409) res = await send();
      if (!res.ok) {
        console.error("공유 저장에 실패했습니다.", res.status);
        return false;
      }
      return true;
    } catch (error) {
      console.error("공유 저장 중 문제가 발생했습니다.", error);
      return false;
    }
  };

  const pushRemotePayload = async (payload) => {
    const token = getToken();
    if (!token) return false;
    const ok = await putGithubContents(
      REPO_API_URL,
      toBase64(JSON.stringify(payload, null, 2)),
      "학원 사이트 내용을 저장합니다.",
      token
    );
    if (!ok) return false;
    writeLocalPayload(payload);
    return true;
  };

  const showToast = (message, duration = 3200) => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), duration);
  };

  const setAdminStatus = (message, kind) => {
    const status = $("#adminSaveStatus");
    if (!status) return;
    if (!message) {
      status.hidden = true;
      status.textContent = "";
      delete status.dataset.kind;
      return;
    }
    status.hidden = false;
    status.dataset.kind = kind || "info";
    status.textContent = message;
  };

  const updateSyncStatus = () => {
    const status = $("#syncStatus");
    if (!status) return;
    const token = getToken();
    const connected = !!token;
    status.textContent = connected ? "연결됨" : "미연결";
    status.classList.toggle("is-on", connected);
    status.classList.toggle("is-off", !connected);
    const mask = $("#githubTokenMask");
    const maskField = $("#tokenMaskField");
    if (mask) mask.value = connected ? "*".repeat(Math.min(token.length, 12)) : "";
    if (maskField) maskField.hidden = !connected;
    const disconnect = $("#disconnectToken");
    if (disconnect) disconnect.hidden = !connected;
    const saveBtn = $("#saveBtn");
    if (saveBtn && !saveBtn.disabled) {
      saveBtn.textContent = connected ? "저장하고 모든 기기에 반영" : "이 기기에 저장";
    }
    const fold = $("#syncFold");
    if (fold && fold.dataset.ready !== "1") {
      fold.open = !connected;
      fold.dataset.ready = "1";
    }
  };

  const fieldMarkup = (field) => {
    const wide = field.wide ? " admin-field--wide" : "";
    const name = field.path || field.key;
    if (field.type === "textarea") {
      return `<div class="admin-field${wide}"><label>${field.label}</label><textarea name="${name}" rows="4"></textarea></div>`;
    }
    return `<div class="admin-field${wide}"><label>${field.label}</label><input name="${name}" type="text" /></div>`;
  };

  const mountAdminUi = () => {
    if ($("#adminOverlay")) return;
    const siteFields = SITE_FIELDS.map(fieldMarkup).join("");
    const panes = CONTENT_SECTIONS.map((section, index) => `
      <div class="admin-pane${index === 0 ? " is-active" : ""}" data-admin-pane="${section.id}">
        <div class="admin-fields">${section.fields.map(fieldMarkup).join("")}</div>
      </div>
    `).join("");
    const tabs = CONTENT_SECTIONS.map((section, index) => `
      <button type="button" class="${index === 0 ? "is-active" : ""}" data-admin-tab="${section.id}">${section.label}</button>
    `).join("");

    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="admin-lock" id="adminLock" hidden>
        <form class="admin-lock-card" id="adminLockForm">
          <h2>관리자 확인</h2>
          <p>비밀번호를 입력해 주세요.</p>
          <input type="password" id="adminPassInput" autocomplete="current-password" required />
          <p class="admin-lock-error" id="adminLockError" hidden>비밀번호가 맞지 않습니다.</p>
          <div class="admin-lock-actions">
            <button type="button" class="admin-lock-cancel" id="adminLockCancel">취소</button>
            <button type="submit" class="admin-lock-ok">확인</button>
          </div>
        </form>
      </div>
      <div class="admin-overlay" id="adminOverlay">
        <aside class="admin-panel" role="dialog" aria-modal="true" aria-labelledby="adminTitle">
          <div class="admin-head">
            <div>
              <h2 id="adminTitle">홈페이지 내용 수정</h2>
              <p>학원 정보와 공개 문구를 고칩니다. 창이 넓어 긴 문장도 편하게 수정할 수 있습니다.</p>
            </div>
            <button class="admin-icon-btn" id="adminClose" type="button" aria-label="닫기">×</button>
          </div>
          <form class="admin-body" id="adminForm">
            <details class="admin-fold" id="syncFold">
              <summary>
                <span>PC와 휴대폰 함께 저장</span>
                <span class="sync-status is-off" id="syncStatus">미연결</span>
              </summary>
              <div class="admin-fold-body">
                <p class="sync-note">토큰은 한 번만 넣으면 됩니다. 다른 기기는 관리자 비밀번호만으로 저장됩니다.</p>
                <div class="admin-field" id="tokenMaskField" hidden>
                  <label>연결된 토큰</label>
                  <input id="githubTokenMask" type="text" readonly tabindex="-1" aria-label="연결된 토큰" />
                </div>
                <div class="admin-field">
                  <label>GitHub 토큰 <span class="hint">바꿀 때만 입력하세요. 비워 두면 기존 연결을 유지합니다.</span></label>
                  <input name="githubToken" type="password" autocomplete="off" placeholder="ghp_ 로 시작하는 값" />
                  <a class="token-link" href="${TOKEN_CREATE_URL}" target="_blank" rel="noopener noreferrer">토큰 만들기 (Generate token 클릭)</a>
                </div>
                <div class="admin-sync-actions">
                  <button type="button" class="text-btn" id="disconnectToken" hidden>연결 끊기</button>
                </div>
                <div class="admin-pass-change">
                  <p class="sync-note">이 기기의 관리자 비밀번호입니다. 다른 기기에 이미 저장돼 있으면, 그 기기에서도 같은 비밀번호로 바꿔 주세요.</p>
                  <div class="admin-field">
                    <label>현재 비밀번호</label>
                    <input type="password" name="currentPass" autocomplete="current-password" />
                  </div>
                  <div class="admin-field">
                    <label>새 비밀번호</label>
                    <input type="password" name="newPass" autocomplete="new-password" />
                  </div>
                  <div class="admin-field">
                    <label>새 비밀번호 확인</label>
                    <input type="password" name="newPassAgain" autocomplete="new-password" />
                  </div>
                  <button type="button" class="admin-mini-btn" id="changePassBtn">비밀번호 변경</button>
                </div>
              </div>
            </details>

            <details class="admin-fold" open>
              <summary><span>학원 정보</span></summary>
              <div class="admin-fold-body">
                <div class="admin-fields">
                  ${siteFields}
                  <div class="admin-field admin-field--wide">
                    <label>로고</label>
                    <div class="admin-logo-row">
                      <img id="logoPreview" src="" alt="로고 미리보기" />
                      <input id="logoFile" type="file" accept="image/*" />
                      <button type="button" class="admin-mini-btn" id="logoClear">기본 로고</button>
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <div class="admin-tabs" id="adminContentTabs">${tabs}</div>
            ${panes}
          </form>
          <div class="admin-foot">
            <p class="admin-save-status" id="adminSaveStatus" hidden></p>
            <div class="admin-foot-actions">
              <button class="reset-btn" id="resetBtn" type="button">문구 되돌리기</button>
              <button class="save-btn" id="saveBtn" type="button">이 기기에 저장</button>
            </div>
          </div>
        </aside>
      </div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    `;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  };

  const fillAdminForm = () => {
    const form = $("#adminForm");
    if (!form) return;
    const site = currentSite();
    const content = currentContent();
    SITE_FIELDS.forEach((field) => {
      const input = form.elements[field.key];
      if (input) input.value = site[field.key] == null ? "" : String(site[field.key]);
    });
    CONTENT_SECTIONS.forEach((section) => {
      section.fields.forEach((field) => {
        const input = form.elements[field.path];
        const value = readPath(content, field.path);
        if (input) input.value = value == null ? "" : String(value);
      });
    });
    pendingLogoImage = null;
    const preview = $("#logoPreview");
    if (preview) preview.src = site.logo || "img/logo-custom.png";
    const file = $("#logoFile");
    if (file) file.value = "";
    const tokenField = form.elements.githubToken;
    if (tokenField) tokenField.value = "";
    updateSyncStatus();
  };

  const readAdminForm = () => {
    const form = $("#adminForm");
    const site = deepClone(currentSite());
    const content = deepClone(currentContent());
    if (!form) return { site, content };
    SITE_FIELDS.forEach((field) => {
      const input = form.elements[field.key];
      if (input) site[field.key] = String(input.value || "").trim();
    });
    site.phoneTel = phoneTel(site.phone);
    CONTENT_SECTIONS.forEach((section) => {
      section.fields.forEach((field) => {
        const input = form.elements[field.path];
        if (input) writePath(content, field.path, String(input.value || "").trim());
      });
    });
    if (pendingLogoImage !== null) site.logo = pendingLogoImage;
    return { site, content };
  };

  const isAdminDirty = () => {
    const form = $("#adminForm");
    if (!form || !editStamp.site || !editStamp.content) return false;
    if (pendingLogoImage !== null) return true;
    const tokenField = form.elements.githubToken;
    if (tokenField && String(tokenField.value || "").trim()) return true;
    if (["currentPass", "newPass", "newPassAgain"].some((name) => form.elements[name] && String(form.elements[name].value || "").trim())) {
      return true;
    }
    for (const field of SITE_FIELDS) {
      const input = form.elements[field.key];
      if (!input) continue;
      const saved = editStamp.site[field.key] == null ? "" : String(editStamp.site[field.key]);
      if (String(input.value).trim() !== saved.trim()) return true;
    }
    for (const section of CONTENT_SECTIONS) {
      for (const field of section.fields) {
        const input = form.elements[field.path];
        if (!input) continue;
        const saved = readPath(editStamp.content, field.path);
        if (String(input.value).trim() !== String(saved == null ? "" : saved).trim()) return true;
      }
    }
    return false;
  };

  const openAdmin = () => {
    const fold = $("#syncFold");
    if (fold) delete fold.dataset.ready;
    fillAdminForm();
    editStamp = {
      updatedAt: Number(memory.updatedAt) || 0,
      site: deepClone(currentSite()),
      content: deepClone(currentContent())
    };
    $("#adminOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
  };

  const closeAdmin = ({ force } = {}) => {
    if (!force && isAdminDirty()) {
      const ok = window.confirm("저장하지 않은 수정이 있습니다. 닫으면 이번 수정은 사라집니다. 닫을까요?");
      if (!ok) return;
    }
    setAdminStatus("");
    $("#adminOverlay").classList.remove("open");
    document.body.style.overflow = "";
  };

  const openAdminGate = async () => {
    ensureAdminPass();
    if (hasAdminSession()) {
      adminUnlocked = true;
      await adoptSharedToken(adminPassword());
      openAdmin();
      return;
    }
    const lock = $("#adminLock");
    const input = $("#adminPassInput");
    const error = $("#adminLockError");
    if (!lock) {
      openAdmin();
      return;
    }
    if (error) error.hidden = true;
    if (input) input.value = "";
    lock.hidden = false;
    if (input) input.focus();
  };

  const closeAdminGate = () => {
    const lock = $("#adminLock");
    if (lock) lock.hidden = true;
  };

  const submitAdminGate = async (event) => {
    event.preventDefault();
    ensureAdminPass();
    const input = $("#adminPassInput");
    const error = $("#adminLockError");
    let saved = ADMIN_PASS_DEFAULT;
    try {
      saved = localStorage.getItem(ADMIN_PASS_KEY) || ADMIN_PASS_DEFAULT;
    } catch (readError) {
      console.error("관리자 비밀번호를 읽지 못했습니다.", readError);
    }
    if (!input || input.value.trim() !== saved) {
      if (error) error.hidden = false;
      return;
    }
    adminUnlocked = true;
    keepAdminSession();
    await adoptSharedToken(input.value.trim());
    closeAdminGate();
    openAdmin();
  };

  const readLogoFile = (file) => new Promise((resolve, reject) => {
    try {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("이미지 파일만 올릴 수 있습니다."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const max = 512;
          const scale = Math.min(1, max / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        };
        image.onerror = () => reject(new Error("이미지를 읽지 못했습니다."));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
      reader.readAsDataURL(file);
    } catch (error) {
      reject(error);
    }
  });

  const stripLogoDataUrl = (site) => {
    const next = { ...site };
    if (!isDataImage(next.logo)) return next;
    const prev = memory.site && memory.site.logo;
    next.logo = prev && !isDataImage(prev) ? prev : (defaults().site.logo || "img/logo-custom.png");
    return next;
  };

  const uploadLogoIfNeeded = async (site, token) => {
    const next = { ...site };
    if (!isDataImage(next.logo)) return next;
    const raw = String(next.logo).split(",")[1];
    if (!raw) return stripLogoDataUrl(next);
    const ok = await putGithubContents(LOGO_API_URL, raw, "학원 로고를 저장합니다.", token);
    if (!ok) throw new Error("logo");
    next.logo = `${LOGO_FILE_PATH}?v=${Date.now()}`;
    return next;
  };

  const rememberTokenFromForm = () => {
    const form = $("#adminForm");
    const field = form && form.elements.githubToken;
    if (field && String(field.value || "").trim()) setToken(field.value);
  };

  const applyRemote = (remote) => {
    if (!remote) return;
    writeLocalPayload({
      updatedAt: remote.updatedAt || Date.now(),
      site: remote.site,
      content: remote.content,
      syncToken: remote.syncToken || memory.syncToken || ""
    });
    applyToGlobals();
    if ($("#adminOverlay") && $("#adminOverlay").classList.contains("open")) fillAdminForm();
    if (adminUnlocked) adoptSharedToken(adminPassword()).then(() => updateSyncStatus());
  };

  const disconnectSharedToken = async () => {
    const ok = window.confirm(isAdminDirty()
      ? "연결을 끊을까요? 저장하지 않은 수정은 포함되지 않고, 다른 기기도 비밀번호만으로는 다시 연결되지 않습니다."
      : "GitHub 연결을 끊을까요? 다른 기기도 비밀번호만으로는 다시 연결되지 않습니다.");
    if (!ok) return;
    if (!getToken()) {
      setToken("");
      updateSyncStatus();
      setAdminStatus("이 기기에는 연결된 토큰이 없습니다.", "info");
      return;
    }
    setAdminStatus("연결을 끊는 중입니다.", "busy");
    try {
      const remote = await pullRemote();
      const remoteNewer = remote && Number(remote.updatedAt) > Number(memory.updatedAt || 0);
      const payload = {
        v: 1,
        updatedAt: Date.now(),
        site: remoteNewer ? remote.site : currentSite(),
        content: remoteNewer ? remote.content : currentContent(),
        syncToken: ""
      };
      const pushed = await pushRemotePayload(payload);
      if (!pushed) {
        setAdminStatus("서버 연결 정보는 지우지 못했습니다. 토큰 권한을 확인해 주세요.", "error");
        return;
      }
      setToken("");
      updateSyncStatus();
      setAdminStatus("연결을 끊었습니다. 다시 연결하려면 토큰을 새로 넣어야 합니다.", "ok");
      showToast("연결을 끊었습니다.");
    } catch (error) {
      console.error("연결을 끊지 못했습니다.", error);
      setAdminStatus("연결을 끊지 못했습니다. 네트워크를 확인해 주세요.", "error");
    }
  };

  const changeAdminPassword = async () => {
    const form = $("#adminForm");
    if (!form) return;
    const current = String(form.elements.currentPass?.value || "").trim();
    const next = String(form.elements.newPass?.value || "").trim();
    const again = String(form.elements.newPassAgain?.value || "").trim();
    if (!current || current !== adminPassword()) {
      setAdminStatus("현재 비밀번호가 맞지 않습니다.", "error");
      return;
    }
    if (next.length < 4) {
      setAdminStatus("새 비밀번호는 4자 이상으로 입력해 주세요.", "error");
      return;
    }
    if (next !== again) {
      setAdminStatus("새 비밀번호가 서로 다릅니다.", "error");
      return;
    }
    try {
      localStorage.setItem(ADMIN_PASS_KEY, next);
    } catch (error) {
      console.error("관리자 비밀번호를 바꾸지 못했습니다.", error);
      setAdminStatus("비밀번호를 저장하지 못했습니다.", "error");
      return;
    }
    ["currentPass", "newPass", "newPassAgain"].forEach((name) => {
      if (form.elements[name]) form.elements[name].value = "";
    });
    const token = getToken();
    if (!token) {
      setAdminStatus("비밀번호를 바꿨습니다. 다른 기기에 이전 비밀번호가 있으면 그 기기에서도 바꿔 주세요.", "ok");
      showToast("비밀번호를 바꿨습니다.", 5200);
      return;
    }
    setAdminStatus("비밀번호를 바꿨습니다. 다른 기기용 연결 정보를 갱신하는 중입니다.", "busy");
    try {
      const remote = await pullRemote();
      const remoteNewer = remote && Number(remote.updatedAt) > Number(memory.updatedAt || 0);
      const payload = {
        v: 1,
        updatedAt: Date.now(),
        site: remoteNewer ? remote.site : currentSite(),
        content: remoteNewer ? remote.content : currentContent(),
        syncToken: await sealSyncToken(token, next)
      };
      const pushed = await pushRemotePayload(payload);
      if (!pushed) {
        setAdminStatus("이 기기 비밀번호는 바꿨습니다. 다른 기기용 연결 정보는 올리지 못했습니다.", "error");
        return;
      }
      setAdminStatus("비밀번호를 바꿨습니다. 다른 기기에 이전 비밀번호가 있으면 그 기기에서도 바꿔 주세요.", "ok");
      showToast("비밀번호를 바꿨습니다.", 5200);
    } catch (error) {
      console.error("비밀번호로 연결 정보를 잠그지 못했습니다.", error);
      setAdminStatus("이 기기 비밀번호는 바꿨습니다. 다른 기기용 연결 정보는 잠그지 못했습니다.", "error");
    }
  };

  const initAdmin = () => {
    mountAdminUi();
    const openBtn = $("#adminOpen");
    const closeBtn = $("#adminClose");
    const overlay = $("#adminOverlay");
    const saveBtn = $("#saveBtn");
    const resetBtn = $("#resetBtn");
    if (!openBtn || !overlay) return;

    openBtn.addEventListener("click", openAdminGate);
    const lockForm = $("#adminLockForm");
    const lockCancel = $("#adminLockCancel");
    if (lockForm) lockForm.addEventListener("submit", submitAdminGate);
    if (lockCancel) lockCancel.addEventListener("click", closeAdminGate);
    if (closeBtn) closeBtn.addEventListener("click", closeAdmin);
    overlay.addEventListener("click", (event) => {
      if (event.target.id === "adminOverlay") closeAdmin();
    });

    const tabs = $("#adminContentTabs");
    if (tabs) {
      tabs.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-admin-tab]");
        if (!btn) return;
        const id = btn.dataset.adminTab;
        tabs.querySelectorAll("[data-admin-tab]").forEach((node) => {
          node.classList.toggle("is-active", node === btn);
        });
        $$("[data-admin-pane]").forEach((pane) => {
          pane.classList.toggle("is-active", pane.dataset.adminPane === id);
        });
      });
    }

    const file = $("#logoFile");
    const clearBtn = $("#logoClear");
    const preview = $("#logoPreview");
    if (file) {
      file.addEventListener("change", () => {
        const picked = file.files && file.files[0];
        if (!picked) return;
        readLogoFile(picked)
          .then((dataUrl) => {
            pendingLogoImage = dataUrl;
            if (preview) preview.src = dataUrl;
            showToast("로고를 올렸습니다. 저장을 누르면 반영됩니다.");
          })
          .catch((error) => {
            console.error("로고를 읽는 중 문제가 발생했습니다.", error);
            showToast(error.message || "로고를 올리지 못했습니다.");
          });
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const fallback = defaults().site.logo || "img/logo-custom.png";
        pendingLogoImage = fallback;
        if (preview) preview.src = fallback;
        if (file) file.value = "";
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        rememberTokenFromForm();
        updateSyncStatus();
        const data = readAdminForm();
        if (!data.site.name) {
          setAdminStatus("학원 이름은 반드시 입력해 주세요.", "error");
          showToast("학원 이름은 반드시 입력해 주세요.");
          return;
        }
        saveBtn.disabled = true;
        setAdminStatus("저장 중입니다. 서버에 반영될 때까지 이 창을 닫지 마세요.", "busy");
        try {
          const remote = await pullRemote();
          const remoteAt = Number((remote && remote.updatedAt) || 0);
          if (remoteAt && editStamp.updatedAt && remoteAt > editStamp.updatedAt) {
            const ok = window.confirm("다른 기기에서 더 최근에 저장되었습니다. 지금 수정한 내용으로 덮어쓸까요?");
            if (!ok) return;
          }
          if (!writeLocalPayload({
            updatedAt: Date.now(),
            site: data.site,
            content: data.content,
            syncToken: memory.syncToken || ""
          })) return;
          applyToGlobals();
          editStamp = {
            updatedAt: Number(memory.updatedAt) || 0,
            site: deepClone(currentSite()),
            content: deepClone(currentContent())
          };
          pendingLogoImage = null;
          const token = getToken();
          if (!token) {
            closeAdmin({ force: true });
            showToast("이 기기에 저장했습니다. 토큰을 연결하면 다른 기기에도 올라갑니다.", 5200);
            return;
          }

          let siteForRemote = data.site;
          let logoFailed = false;
          try {
            siteForRemote = await uploadLogoIfNeeded(data.site, token);
          } catch (error) {
            console.error("로고 파일을 올리지 못했습니다.", error);
            siteForRemote = stripLogoDataUrl(data.site);
            logoFailed = true;
          }
          if (isDataImage(siteForRemote.logo)) siteForRemote = stripLogoDataUrl(siteForRemote);

          const payload = {
            v: 1,
            updatedAt: Date.now(),
            site: siteForRemote,
            content: data.content,
            syncToken: memory.syncToken || ""
          };
          try {
            payload.syncToken = await sealSyncToken(token, adminPassword());
          } catch (sealError) {
            console.error("공유 토큰을 잠그지 못했습니다.", sealError);
          }
          const synced = await pushRemotePayload(payload);
          applyToGlobals();
          if (synced && logoFailed) {
            closeAdmin({ force: true });
            showToast("글은 저장했습니다. 로고 파일은 올리지 못했습니다. 토큰 권한을 확인해 주세요.", 5200);
          } else if (synced) {
            closeAdmin({ force: true });
            showToast("저장했습니다. PC와 휴대폰에 함께 반영됩니다.", 4200);
          } else {
            setAdminStatus("이 기기에는 저장했습니다. 서버에는 반영되지 않았습니다. 토큰 권한을 확인해 주세요.", "error");
            showToast("서버에는 반영되지 않았습니다. 토큰 권한을 확인해 주세요.", 5200);
          }
        } finally {
          saveBtn.disabled = false;
          const status = $("#adminSaveStatus");
          if (status && status.dataset.kind === "busy") setAdminStatus("");
          updateSyncStatus();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        const ok = window.confirm("학원 정보와 공개 문구를 처음 내용으로 되돌릴까요?\n저장해야 반영됩니다.");
        if (!ok) return;
        memory.site = null;
        memory.content = null;
        fillAdminForm();
        pendingLogoImage = defaults().site.logo || "img/logo-custom.png";
        const previewNode = $("#logoPreview");
        if (previewNode) previewNode.src = pendingLogoImage;
        showToast("기본 문구로 되돌렸습니다. 저장을 눌러야 반영됩니다.");
      });
    }

    const disconnectBtn = $("#disconnectToken");
    if (disconnectBtn) disconnectBtn.addEventListener("click", disconnectSharedToken);
    const changePassBtn = $("#changePassBtn");
    if (changePassBtn) changePassBtn.addEventListener("click", changeAdminPassword);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("#adminOverlay") && $("#adminOverlay").classList.contains("open")) closeAdmin();
    });

    if (window.location.hash === "#admin") openAdminGate();
  };

  const boot = () => {
    try {
      if (!window.SITE_DEFAULT && window.SITE) window.SITE_DEFAULT = deepClone(window.SITE);
      if (!window.CONTENT_DEFAULT && window.CONTENT) window.CONTENT_DEFAULT = deepClone(window.CONTENT);
      memory = readLocalPayload();
      applyToGlobals();
      initAdmin();
      const syncFromRemote = () => {
        pullRemote()
          .then((remote) => {
            if (remoteShouldReplace(remote, memory)) applyRemote(remote);
          })
          .catch((error) => {
            console.error("공유 저장 내용을 동기화하지 못했습니다.", error);
          });
      };
      syncFromRemote();
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) syncFromRemote();
      });
    } catch (error) {
      console.error("관리자 화면을 준비하는 중 문제가 발생했습니다.", error);
    }
  };

  window.DcbestAdmin = { open: openAdminGate, apply: applyToGlobals };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
