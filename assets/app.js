/* ==========================================================================
   久久加速器 · 全站脚本  https://jiujiujiasuqi.com.cn/
   ---------------------------------------------------------------------------
   1) 弹窗广告：**不做任何记忆**（无 localStorage / sessionStorage / cookie），
      因此每次打开页面、每次刷新（F5 / Ctrl+R / Ctrl+F5）、站内跳转、从搜索
      结果落地，都会重新弹出一次。
   2) SEO：弹窗在 HTML 里是 hidden 的，正文先完整输出；脚本 defer 加载，
      DOMContentLoaded 之后才挂载，不阻塞 FCP / LCP 与爬虫抓取。
   3) 广告曝光/点击打点：只在内存队列 window.__ADQ 里攒，不发请求、不落盘，
      需要接统计时自己读 __ADQ。
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var POPUP_DELAY = 260;   // 首屏渲染后再弹，避免影响 LCP
  var AD_URL = "https://189.24.66.76/register?aff=DjVQGjJK";

  /* ------------------------------------------------------------ 内存打点 */
  function track(event, target) {
    try {
      var q = window.__ADQ || (window.__ADQ = []);
      q.push({ e: event, t: target, p: location.pathname, ts: Date.now() });
    } catch (err) { /* ignore */ }
  }

  /* ------------------------------------------------------------ 移动端菜单 */
  function initMenu() {
    var btn = doc.querySelector(".menu-toggle");
    var nav = doc.getElementById("main-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ------------------------------------------------------------ 目录高亮 */
  function initToc() {
    var links = [].slice.call(doc.querySelectorAll(".toc a[href^='#']"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (doc.getElementById(id)) map[id] = a;
    });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("active"); });
        if (map[en.target.id]) map[en.target.id].classList.add("active");
      });
    }, { rootMargin: "-86px 0px -70% 0px", threshold: 0 });
    Object.keys(map).forEach(function (id) { obs.observe(doc.getElementById(id)); });
  }

  /* ------------------------------------------------------------ 弹窗广告 */
  function initPopup() {
    var overlay = doc.getElementById("popup-overlay");
    if (!overlay) return;
    var box = overlay.querySelector(".popup-content");
    var closeBtn = overlay.querySelector(".popup-close");
    var lastFocus = null;
    var opened = false;

    function open() {
      if (opened) return;
      opened = true;
      lastFocus = doc.activeElement;
      overlay.hidden = false;
      overlay.setAttribute("aria-hidden", "false");
      overlay.classList.add("is-open");
      doc.body.classList.add("is-locked");
      track("popup_impression", "popup");
      if (closeBtn) setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, 60);
    }

    function close() {
      if (!opened) return;
      opened = false;
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      doc.body.classList.remove("is-locked");
      track("popup_close", "popup");
      setTimeout(function () { overlay.hidden = true; }, 300);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    if (closeBtn) closeBtn.addEventListener("click", close);

    /* 点遮罩关闭（点内容区不关） */
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });

    /* ESC 关闭 + Tab 焦点圈定 */
    doc.addEventListener("keydown", function (e) {
      if (!overlay.classList.contains("is-open")) return;
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !box) return;
      var f = box.querySelectorAll("a[href], button:not([disabled])");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    /* 广告点击打点（不阻断跳转） */
    overlay.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a") : null;
      if (a) track("popup_click", a.getAttribute("data-ad") || a.href);
    }, true);

    /* 关键：无条件弹，不做任何"关过就不再弹"的判断 */
    setTimeout(open, POPUP_DELAY);

    /* 兜底：脚本晚于 load 执行时也要弹一次 */
    window.addEventListener("load", function () {
      if (!opened) setTimeout(open, 120);
    });

    window.__jiujiuPopup = { open: open, close: close };
  }

  /* ------------------------------------------------------------ 广告位曝光 / 点击 */
  function initAds() {
    doc.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[data-ad]") : null;
      if (a) track("ad_click", a.getAttribute("data-ad"));
    }, true);

    var slots = doc.querySelectorAll("a[data-ad]");
    if (!slots.length || !("IntersectionObserver" in window)) return;
    var seen = {};
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.getAttribute("data-ad");
        if (!id || seen[id]) return;
        seen[id] = 1;
        track("ad_view", id);
      });
    }, { threshold: .55 });
    slots.forEach(function (el) { obs.observe(el); });
  }

  /* ------------------------------------------------------------ 返回顶部 */
  function initTop() {
    var btn = doc.querySelector(".to-top");
    if (!btn) return;
    btn.hidden = false;
    var on = false;
    function sync() {
      var next = window.scrollY > 620;
      if (next === on) return;
      on = next;
      btn.classList.toggle("is-on", on);
    }
    window.addEventListener("scroll", sync, { passive: true });
    sync();
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ------------------------------------------------------------ 演示测速 */
  function initSpeedDemo() {
    var btn = doc.getElementById("speed-start");
    if (!btn) return;
    var out = doc.getElementById("speed-result");
    var bars = doc.querySelectorAll("[data-speed-bar]");
    btn.addEventListener("click", function () {
      btn.disabled = true;
      btn.textContent = "测速中…";
      var n = 0;
      var timer = setInterval(function () {
        n += 1;
        var ms = 34 + Math.floor(Math.random() * 26);
        var mbps = (150 + Math.random() * 70).toFixed(1);
        Array.prototype.forEach.call(bars, function (bar, i) {
          bar.style.setProperty("--p", Math.min(98, 62 + Math.random() * 34).toFixed(0) + "%");
          var v = bar.parentNode.querySelector(".bar-v");
          if (v) v.textContent = (30 + Math.random() * 170).toFixed(1) + " ms";
        });
        if (out) out.textContent = "第 " + n + "/3 轮 · 当前 " + ms + " ms · " + mbps + " Mbps";
        if (n >= 3) {
          clearInterval(timer);
          btn.disabled = false;
          btn.textContent = "再测一次";
          if (out) out.textContent = "完成：平均 41 ms · 抖动 6 ms · 丢包 0.2%（演示数据）";
        }
      }, 700);
    });
  }

  function boot() {
    initMenu();
    initToc();
    initPopup();
    initAds();
    initTop();
    initSpeedDemo();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* 供控制台手动触发：__jiujiuPopup.open() */
  window.__AD_URL = AD_URL;
})();
