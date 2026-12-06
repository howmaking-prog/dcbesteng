// 공통 헤더, 푸터, 메뉴 동작을 페이지에 넣는다.
(() => {
  // Admin이 덮어쓰기 전 기본값을 남겨 둔다.
  if (!window.SITE_DEFAULT && window.SITE) {
    window.SITE_DEFAULT = JSON.parse(JSON.stringify(window.SITE));
  }
  if (!window.CONTENT_DEFAULT && window.CONTENT) {
    window.CONTENT_DEFAULT = JSON.parse(JSON.stringify(window.CONTENT));
  }

  const page = document.body.dataset.page || "home";

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));

  const siteOf = () => window.SITE;

  const header = () => {
    const site = siteOf();
    const nav = site.menu.map((item) => {
      const active = page === item.key ? " is-active" : "";
      return `<a class="${active.trim()}" href="${item.href}" data-menu-key="${item.key}">${item.label}</a>`;
    }).join("");

    const columns = site.menu.map((item) => `
      <div class="mega-col">
        <a class="mega-title" href="${item.href}" data-menu-key="${item.key}">${item.label}</a>
        ${item.items.map(([label, href], index) => `<a href="${href}" data-menu-sub="${item.key}.${index}">${label}</a>`).join("")}
      </div>
    `).join("");

    return `
      <header class="site-header" id="siteHeader">
        <div class="header-inner">
          <a class="brand" href="index.html">
            <img data-logo src="${esc(site.logo)}" alt="" width="36" height="36" />
            <span data-bind="name">${esc(site.name)}</span>
          </a>
          <nav class="nav" aria-label="주요 메뉴">${nav}</nav>
          <a class="btn btn--ghost header-cta" data-form="test" href="${esc(site.formBase)}">입학 테스트</a>
          <button class="menu-toggle" id="menuToggle" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="megaMenu">
            <span></span><span></span><span></span>
          </button>
        </div>
        <div class="mega" id="megaMenu">
          <div class="mega-inner">
            <div class="mega-actions">
              <a class="btn btn--primary" data-tel href="tel:${esc(site.phoneTel)}">전화 <span data-bind="phone">${esc(site.phone)}</span></a>
              <a class="btn btn--ghost" data-form="test" href="${esc(site.formBase)}">입학테스트 신청</a>
            </div>
            <div class="mega-cols">${columns}</div>
          </div>
        </div>
      </header>
    `;
  };

  const footer = () => {
    const site = siteOf();
    const columns = site.menu.map((item) => `
      <div>
        <a class="footer-nav-title" href="${item.href}" data-menu-key="${item.key}">${item.label}</a>
        ${item.items.map(([label, href], index) => `<a href="${href}" data-menu-sub="${item.key}.${index}">${label}</a>`).join("")}
      </div>
    `).join("");

    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-top">
            <div class="footer-brand">
              <b data-bind="name">${esc(site.name)}</b>
              <p>대치동 영어 전문 · 초등부 · 중등부 · 고등부</p>
              <div class="footer-contact">
                <span data-bind="address">${esc(site.address)}</span>
                <a data-tel data-bind="phone" href="tel:${esc(site.phoneTel)}">${esc(site.phone)}</a>
                <span data-bind="hours">${esc(site.hours)}</span>
                <span>대표 <span data-bind="owner">${esc(site.owner)}</span> · 학원등록번호 <span data-bind="registrationNo">${esc(site.registrationNo)}</span> · 사업자등록번호 <span data-bind="bizNo">${esc(site.bizNo)}</span></span>
              </div>
            </div>
            <nav class="footer-nav" aria-label="하단 메뉴">${columns}</nav>
          </div>
          <div class="footer-bottom">
            <div class="footer-bottom-row">
              <span>© <span id="year"></span> <span data-bind="name">${esc(site.name)}</span>. All rights reserved.</span>
              <button type="button" class="footer-admin" id="adminOpen" aria-label="관리자">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.65 10A5.99 5.99 0 0 0 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6a5.99 5.99 0 0 0 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
              </button>
            </div>
            <a href="privacy.html">개인정보처리방침</a>
          </div>
        </div>
      </footer>
    `;
  };

  const mount = (id, html) => {
    const node = document.getElementById(id);
    if (node) node.outerHTML = html;
  };

  // 예전 저장본에 banners가 없으면 첫 히어로 문구로 한 장을 만든다.
  const defaultBanners = () => {
    const fromDefault = window.CONTENT_DEFAULT && window.CONTENT_DEFAULT.home
      && Array.isArray(window.CONTENT_DEFAULT.home.banners)
      ? window.CONTENT_DEFAULT.home.banners
      : [];
    if (fromDefault.length) return JSON.parse(JSON.stringify(fromDefault));
    const hero = (window.CONTENT && window.CONTENT.home && window.CONTENT.home.hero) || {};
    return [{
      id: "banner-1",
      kicker: "",
      title: hero.title || "",
      lead: hero.lead || "",
      buttonLabel: "입학테스트 신청",
      buttonMode: "form",
      buttonHref: "test",
      secondaryLabel: "부서별 프로그램 보기",
      secondaryHref: "#programs",
      image: "img/about.jpg"
    }];
  };

  const normalizeBanners = (list) => {
    const source = Array.isArray(list) && list.length ? list : defaultBanners();
    return source.map((item, index) => ({
      id: item.id || `banner-${index + 1}`,
      kicker: item.kicker || "",
      title: item.title || "",
      lead: item.lead || "",
      buttonLabel: item.buttonLabel || "",
      buttonMode: item.buttonMode === "form" ? "form" : "link",
      buttonHref: item.buttonHref || "",
      secondaryLabel: item.secondaryLabel || "",
      secondaryHref: item.secondaryHref || "",
      image: item.image || "img/about.jpg"
    }));
  };

  const cssUrl = (value) => {
    const raw = String(value || "").trim() || "img/about.jpg";
    return `url("${raw.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}")`;
  };

  let bannerController = null;

  // 홈 배너를 content.home.banners로 다시 그린다.
  const renderHomeBanners = () => {
    const root = document.querySelector("[data-banner]");
    const viewport = document.querySelector("[data-banner-viewport]");
    const dotsWrap = document.querySelector("[data-banner-dots]");
    if (!root || !viewport || !dotsWrap || !window.CONTENT) return;

    if (bannerController) bannerController.abort();
    bannerController = new AbortController();
    const { signal } = bannerController;

    const site = siteOf();
    const banners = normalizeBanners(window.CONTENT.home && window.CONTENT.home.banners);
    window.CONTENT.home.banners = banners;
    if (!window.CONTENT.home.hero) window.CONTENT.home.hero = {};
    window.CONTENT.home.hero.title = banners[0].title;
    window.CONTENT.home.hero.lead = banners[0].lead;

    // 배너가 1장이면 화살표·점·자동 슬라이드를 끈다.
    const isSingle = banners.length < 2;
    // 작은제목이 하나라도 있으면 그 높이 기준으로 모든 슬라이드를 맞춘다.
    const hasKicker = banners.some((item) => String(item.kicker || "").trim());
    const ui = root.querySelector(".banner-ui");
    root.classList.toggle("banner--single", isSingle);
    root.classList.toggle("banner--multi", !isSingle);
    root.classList.toggle("banner--has-kicker", hasKicker);
    root.classList.toggle("banner--no-kicker", !hasKicker);
    if (ui) {
      ui.hidden = isSingle;
      ui.setAttribute("aria-hidden", isSingle ? "true" : "false");
    }
    if (isSingle) root.removeAttribute("aria-roledescription");
    else root.setAttribute("aria-roledescription", "carousel");

    viewport.innerHTML = banners.map((banner, index) => {
      const titleTag = index === 0 ? "h1" : "p";
      const titleClass = index === 0 ? "" : ' class="banner-title"';
      const kicker = banner.kicker
        ? `<p class="banner-kicker">${esc(banner.kicker)}</p>`
        : "";
      const primary = banner.buttonLabel
        ? (banner.buttonMode === "form"
          ? `<a class="btn btn--light" data-form="${esc(banner.buttonHref || "test")}" href="${esc(site.formBase)}">${esc(banner.buttonLabel)}</a>`
          : `<a class="btn btn--light" href="${esc(banner.buttonHref || "#")}">${esc(banner.buttonLabel)}</a>`)
        : "";
      const secondary = banner.secondaryLabel
        ? `<a class="btn btn--line-light" href="${esc(banner.secondaryHref || "#")}">${esc(banner.secondaryLabel)}</a>`
        : "";
      const actions = primary && secondary
        ? `<div class="btn-row">${primary}${secondary}</div>`
        : (primary || secondary);
      return `
        <article class="banner-slide${index === 0 ? " is-active" : ""}" data-banner-slide${index === 0 ? "" : ' aria-hidden="true"'} style="--banner-image: ${cssUrl(banner.image)}">
          <div class="container banner-copy">
            ${kicker}
            <${titleTag}${titleClass} style="white-space: pre-line">${esc(banner.title)}</${titleTag}>
            <p class="banner-lead" style="white-space: pre-line">${esc(banner.lead)}</p>
            ${actions}
          </div>
        </article>
      `;
    }).join("");

    dotsWrap.innerHTML = isSingle
      ? ""
      : banners.map((_, index) => `
      <button class="${index === 0 ? "is-active" : ""}" type="button" data-banner-dot aria-label="${index + 1}번 배너" aria-selected="${index === 0 ? "true" : "false"}"></button>
    `).join("");

    const slides = [...viewport.querySelectorAll("[data-banner-slide]")];
    const dots = [...dotsWrap.querySelectorAll("[data-banner-dot]")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = 0;
    let timer = 0;

    // 슬라이드마다 내용 높이를 재서, 전환 시 흔들림 없이 같은 높이를 쓴다.
    const syncBannerHeight = () => {
      viewport.style.minHeight = "";
      let maxH = 0;
      slides.forEach((slide) => {
        const copy = slide.querySelector(".banner-copy");
        if (!copy) return;
        const style = getComputedStyle(slide);
        const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        maxH = Math.max(maxH, copy.getBoundingClientRect().height + pad);
      });
      const cssMin = parseFloat(getComputedStyle(viewport).minHeight) || 0;
      viewport.style.minHeight = `${Math.ceil(Math.max(maxH, cssMin))}px`;
    };

    const showBanner = (next) => {
      if (!slides.length) return;
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
        slide.toggleAttribute("inert", !active);
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
    };

    const startBanner = () => {
      clearInterval(timer);
      // 1장이거나 모션 감소 설정이면 자동 넘김을 쓰지 않는다.
      if (reducedMotion || isSingle || slides.length < 2) return;
      timer = setInterval(() => showBanner(index + 1), 5500);
    };

    const moveBanner = (step) => {
      if (isSingle) return;
      showBanner(index + step);
      startBanner();
    };

    const prev = root.querySelector("[data-banner-prev]");
    const next = root.querySelector("[data-banner-next]");
    if (!isSingle) {
      if (prev) prev.addEventListener("click", () => moveBanner(-1), { signal });
      if (next) next.addEventListener("click", () => moveBanner(1), { signal });
      dots.forEach((dot, dotIndex) => {
        dot.addEventListener("click", () => {
          showBanner(dotIndex);
          startBanner();
        }, { signal });
      });
      root.addEventListener("mouseenter", () => clearInterval(timer), { signal });
      root.addEventListener("mouseleave", startBanner, { signal });
      root.addEventListener("focusin", () => clearInterval(timer), { signal });
      root.addEventListener("focusout", (event) => {
        if (!root.contains(event.relatedTarget)) startBanner();
      }, { signal });
    }
    window.addEventListener("resize", syncBannerHeight, { signal });
    showBanner(0);
    syncBannerHeight();
    // 폰트·이미지 로드 후에도 한 번 더 맞춰 잘림을 막는다.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!signal.aborted) syncBannerHeight();
      }).catch(() => {});
    }
    startBanner();
  };

  // Admin 저장 후 같은 페이지에 바로 반영한다.
  const applySiteContent = () => {
    const site = siteOf();
    const readPath = (root, path) => path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), root);
    renderHomeBanners();
    if (window.CONTENT) {
      document.querySelectorAll("[data-c]").forEach((node) => {
        const value = readPath(window.CONTENT, node.dataset.c);
        if (typeof value !== "string") return;
        node.textContent = value;
        // 줄바꿈이 있는 문구는 화면에 그대로 보이게 한다.
        if (value.includes("\n")) node.style.whiteSpace = "pre-line";
      });
    }
    document.querySelectorAll("[data-bind]").forEach((node) => {
      const value = site[node.dataset.bind];
      if (value != null && value !== "") node.textContent = value;
    });
    // 메뉴 이름은 헤더·푸터·페이지 탭에 같이 맞춘다.
    (site.menu || []).forEach((item) => {
      document.querySelectorAll(`[data-menu-key="${item.key}"]`).forEach((node) => {
        node.textContent = item.label;
      });
      (item.items || []).forEach((entry, index) => {
        const label = entry && entry[0];
        if (!label) return;
        document.querySelectorAll(`[data-menu-sub="${item.key}.${index}"]`).forEach((node) => {
          node.textContent = label;
        });
      });
    });
    document.querySelectorAll("[data-form]").forEach((node) => {
      node.href = site.formLink(node.dataset.form || "test", node.dataset.formGrade || "");
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    });
    document.querySelectorAll("[data-tel]").forEach((node) => {
      node.href = `tel:${site.phoneTel}`;
    });
    document.querySelectorAll("[data-map]").forEach((node) => {
      node.innerHTML = `<iframe src="${esc(site.mapEmbed)}" title="대치베스트어학원 위치" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    });
    document.querySelectorAll("[data-logo]").forEach((img) => {
      if (site.logo) img.src = site.logo;
    });
  };

  window.DcbestApply = applySiteContent;

  mount("site-header", header());
  mount("site-footer", footer());

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  applySiteContent();

  const headerNode = document.getElementById("siteHeader");
  const toggle = document.getElementById("menuToggle");
  const mobileQuery = window.matchMedia("(max-width: 899px)");
  let closeTimer = 0;

  const setMenu = (open) => {
    headerNode.classList.toggle("is-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    }
  };

  const nav = headerNode ? headerNode.querySelector(".nav") : null;
  const mega = headerNode ? headerNode.querySelector(".mega") : null;
  const cancelClose = () => clearTimeout(closeTimer);
  const scheduleClose = () => {
    if (mobileQuery.matches) return;
    closeTimer = setTimeout(() => setMenu(false), 160);
  };
  const openFromMenu = () => {
    if (mobileQuery.matches) return;
    cancelClose();
    setMenu(true);
  };

  // PC에서는 메뉴와 펼친 목록 위에 있을 때만 연다.
  if (nav) {
    nav.addEventListener("mouseenter", openFromMenu);
    nav.addEventListener("mouseleave", scheduleClose);
  }
  if (mega) {
    mega.addEventListener("mouseenter", openFromMenu);
    mega.addEventListener("mouseleave", scheduleClose);
  }
  if (headerNode) {
    headerNode.addEventListener("focusin", (event) => {
      if (event.target.closest(".nav, .mega")) openFromMenu();
    });
    headerNode.addEventListener("focusout", (event) => {
      if (!headerNode.contains(event.relatedTarget)) setMenu(false);
    });
  }

  if (toggle && headerNode) {
    toggle.addEventListener("click", () => {
      setMenu(!headerNode.classList.contains("is-open"));
    });
    headerNode.querySelectorAll(".mega a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  const tabs = document.querySelectorAll(".page-tabs a");
  if (tabs.length) {
    const mark = () => {
      const hash = window.location.hash || tabs[0].getAttribute("href");
      tabs.forEach((tab) => {
        tab.classList.toggle("is-active", tab.getAttribute("href") === hash || tab.getAttribute("href").endsWith(hash));
      });
    };
    mark();
    window.addEventListener("hashchange", mark);
  }

  // 배너는 applySiteContent → renderHomeBanners에서 그리고 넘긴다.

  // 공지 게시판. 분류와 검색어에 맞는 글만 표에 그린다.
  const board = document.querySelector("[data-board]");
  if (board && window.CONTENT) {
    const posts = Array.isArray(window.CONTENT.notices?.posts) ? window.CONTENT.notices.posts : [];
    const body = board.querySelector("[data-board-body]");
    const catButtons = [...board.querySelectorAll("[data-board-cat]")];
    const form = board.querySelector("[data-board-search]");
    const queryInput = board.querySelector("[data-board-query]");
    let category = "all";
    let query = "";

    const sorted = [...posts].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    const drawBoard = () => {
      const words = query.trim().toLowerCase();
      const rows = sorted.filter((post) => {
        const inCategory = category === "all" || post.category === category;
        const text = `${post.category || ""} ${post.title || ""}`.toLowerCase();
        return inCategory && (!words || text.includes(words));
      });
      if (!rows.length) {
        const message = posts.length ? "검색 결과가 없습니다." : "현재 게시된 공지가 없습니다.";
        body.innerHTML = `<tr><td class="board-empty" colspan="5">${message}</td></tr>`;
        return;
      }
      body.innerHTML = rows.map((post, index) => {
        const number = post.pinned ? `<span class="is-pinned" aria-label="고정">★</span>` : esc(post.no ?? rows.length - index);
        const views = Number.isFinite(post.views) ? esc(post.views) : "—";
        const title = post.href
          ? `<a href="${esc(post.href)}">${esc(post.title)}</a>`
          : esc(post.title);
        return `<tr><td>${number}</td><td>${esc(post.category)}</td><td>${title}</td><td>${esc(post.date)}</td><td>${views}</td></tr>`;
      }).join("");
    };

    catButtons.forEach((button) => {
      button.addEventListener("click", () => {
        category = button.dataset.boardCat || "all";
        catButtons.forEach((item) => item.classList.toggle("is-active", item === button));
        drawBoard();
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      query = queryInput.value;
      drawBoard();
    });

    queryInput.addEventListener("input", () => {
      query = queryInput.value;
      drawBoard();
    });

    drawBoard();
  }

  // 홈 화면에 저장한 앱이 온라인이면 최신 파일을 받고, 갱신되면 한 번 다시 연다.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js?v=52").then((registration) => {
      registration.update();
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "activated" && navigator.serviceWorker.controller) window.location.reload();
        });
      });
    }).catch(() => {});
  }
})();
