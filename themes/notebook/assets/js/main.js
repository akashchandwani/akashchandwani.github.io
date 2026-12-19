(function () {
  "use strict";

  // Theme switch in the header: auto (follow the system), then the opposite of the system theme, then the other one.
  // The inline script in <head> applies a saved choice before first paint; this keeps everything else in step.
  var root = document.documentElement;
  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  var themeMetas = Array.prototype.slice.call(document.querySelectorAll('meta[name="theme-color"]'));
  var themeColour = {};
  themeMetas.forEach(function (meta) {
    meta.dataset.auto = meta.content;
    themeColour[/dark/.test(meta.media) ? "dark" : "light"] = meta.content;
  });
  var toggle = document.querySelector(".theme-toggle");
  var toggleState = toggle && toggle.querySelector(".theme-state");
  var themeLive = document.getElementById("theme-status");

  function savedTheme() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }
  function applyTheme(choice) {
    if (choice === "light" || choice === "dark") root.dataset.theme = choice;
    else { choice = "auto"; delete root.dataset.theme; }
    themeMetas.forEach(function (meta) {
      meta.content = choice === "auto" ? meta.dataset.auto : themeColour[choice];
    });
    if (toggleState) toggleState.textContent = choice;
    // giscus picks its theme when it loads; a later switch has to be posted to its frame.
    var giscus = document.querySelector("iframe.giscus-frame");
    if (giscus) {
      giscus.contentWindow.postMessage({ giscus: { setConfig: { theme: choice === "auto" ? "preferred_color_scheme" : choice } } }, "https://giscus.app");
    }
    return choice;
  }
  applyTheme(savedTheme());
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      // The first click always changes what you see: on a light system it goes to dark first.
      var order = systemDark.matches ? ["auto", "light", "dark"] : ["auto", "dark", "light"];
      var next = order[(order.indexOf(toggleState.textContent) + 1) % order.length];
      try {
        if (next === "auto") localStorage.removeItem("theme");
        else localStorage.setItem("theme", next);
      } catch (e) { /* storage blocked: the switch still works for this page */ }
      applyTheme(next);
      if (themeLive) themeLive.textContent = "Theme: " + next + (next === "auto" ? ", following your system" : "");
    });
  }
  // A choice made in another tab applies here too.
  window.addEventListener("storage", function (event) {
    if (event.key === "theme") applyTheme(event.newValue);
  });

  // Copying. The async Clipboard API needs a secure context and permission, so fall back to execCommand.
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var focused = document.activeElement;
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(area);
      if (focused && focused.focus) focused.focus();
      if (ok) resolve(); else reject(new Error("copy refused"));
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  // Each code window gets a copy button in its bar. vim answers like vim ("3 lines yanked"), the terminal plainly.
  document.querySelectorAll(".vim, .term").forEach(function (win) {
    var code = win.querySelector("pre code");
    var bar = win.querySelector(".vim-status, .term-bar");
    if (!code || !bar) return;
    var vim = win.classList.contains("vim");
    var idle = vim ? "yank" : "copy";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = idle;
    button.setAttribute("aria-label", vim ? "yank: copy code to clipboard" : "copy commands to clipboard");
    var live = document.createElement("span");
    live.className = "sr-only";
    live.setAttribute("role", "status");
    var timer;
    function say(label, message) {
      button.textContent = label;
      live.textContent = message;
      clearTimeout(timer);
      timer = setTimeout(function () { button.textContent = idle; live.textContent = ""; }, 1600);
    }
    button.addEventListener("click", function () {
      // textContent, not innerText: each line is a block that already ends in "\n", so innerText doubles every break.
      var text = code.textContent.replace(/\n$/, "");
      copyText(text).then(function () {
        var lines = text.split("\n").length;
        say(vim ? lines + (lines === 1 ? " line" : " lines") + " yanked" : "copied", "Copied to clipboard");
      }, function () {
        // Nothing worked: select the code so the reader can copy it with the keyboard.
        var range = document.createRange();
        range.selectNodeContents(code);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        say("selected, copy it", "Copy failed. The code is selected so you can copy it yourself.");
      });
    });
    bar.appendChild(button);
    bar.appendChild(live);
  });

  // Reading progress bar on post pages.
  var bar = document.querySelector(".progress");
  var prose = document.querySelector(".prose");
  if (bar && prose) {
    var ticking = false;
    var update = function () {
      var rect = prose.getBoundingClientRect();
      var total = rect.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      bar.style.transform = "scaleX(" + done + ")";
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Highlight the section being read in the sticky table of contents.
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[decodeURIComponent(a.hash.slice(1))] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove("active"); });
        var link = byId[entry.target.id];
        if (link) link.classList.add("active");
      });
    }, { rootMargin: "0px 0px -70% 0px" });
    document.querySelectorAll(".prose [id]").forEach(function (heading) {
      if (byId[heading.id]) observer.observe(heading);
    });
  }

  // vi keys. On lists, j and k move between posts and Enter (or o) opens one; elsewhere j and k scroll.
  // gg and G go to the top and bottom, and "/" jumps to search. A switch in the footer turns them all off,
  // because single-letter shortcuts can fire by accident for speech-input users (WCAG 2.1.4).
  var keysToggle = document.querySelector(".keys-toggle");
  var keysState = keysToggle && keysToggle.querySelector(".keys-state");
  function keysOn() {
    try { return localStorage.getItem("keys") !== "off"; } catch (e) { return true; }
  }
  function showKeys() {
    if (keysState) keysState.textContent = keysOn() ? "on" : "off";
    if (keysToggle) keysToggle.closest(".footer-keys").classList.toggle("is-off", !keysOn());
  }
  if (keysToggle) {
    keysToggle.closest(".footer-keys").hidden = false;
    showKeys();
    keysToggle.addEventListener("click", function () {
      try { localStorage.setItem("keys", keysOn() ? "off" : "on"); } catch (e) { /* storage blocked */ }
      showKeys();
    });
  }

  function items() {
    return Array.prototype.slice.call(document.querySelectorAll(".entries > li, .series-list > li"));
  }
  function itemLink(item) {
    return item.querySelector(".entry-title a, .series-card-title a") || item.querySelector("a");
  }
  function select(item) {
    var link = itemLink(item);
    if (!link) return;
    link.focus({ preventScroll: true });
    item.scrollIntoView({ block: "nearest" });
  }
  // Move the cursor by one item. With no cursor yet, start from what is on screen.
  function step(list, by) {
    var current = list.findIndex(function (item) { return item.contains(document.activeElement); });
    if (current === -1) {
      var visible = list.filter(function (item) {
        var r = item.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
      });
      var start = visible.length ? visible[by > 0 ? 0 : visible.length - 1] : list[0];
      return select(start);
    }
    select(list[Math.min(list.length - 1, Math.max(0, current + by))]);
  }

  // Starts far in the past: event.timeStamp counts from page load, so 0 would make one early g count as gg.
  var lastG = -Infinity;
  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    var target = event.target;
    var typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
    var search = document.getElementById("search-input");

    if (typing) {
      // In the search box, Esc leaves it (like leaving insert mode) and Enter jumps to the first result.
      if (target === search && (event.key === "Escape" || event.key === "Enter")) {
        event.preventDefault(); // also stops Esc from clearing the query
        search.blur();
        var results = items();
        if (event.key === "Enter" && results.length) select(results[0]);
      }
      return;
    }
    if (!keysOn()) return;

    var list = items();
    var key = event.key;
    if (key === "/") {
      event.preventDefault();
      if (search) { search.focus(); search.select(); return; }
      var link = document.querySelector('.site-nav a[href$="/search/"]');
      if (link) window.location.href = link.href;
    } else if (key === "j" || key === "k") {
      event.preventDefault();
      if (list.length) step(list, key === "j" ? 1 : -1);
      else window.scrollBy(0, key === "j" ? 80 : -80);
    } else if (key === "o" && list.length) {
      var open = list.filter(function (item) { return item.contains(document.activeElement); })[0];
      if (open) { event.preventDefault(); window.location.href = itemLink(open).href; }
    } else if (key === "G") {
      event.preventDefault();
      if (list.length) select(list[list.length - 1]);
      else window.scrollTo(0, document.documentElement.scrollHeight);
    } else if (key === "g") {
      // gg: two presses of g within half a second.
      if (event.timeStamp - lastG < 500) {
        event.preventDefault();
        lastG = -Infinity;
        if (list.length) select(list[0]);
        else window.scrollTo(0, 0);
      } else {
        lastG = event.timeStamp;
      }
    }
  });
})();
