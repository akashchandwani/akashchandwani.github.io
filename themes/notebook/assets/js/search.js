(function () {
  "use strict";

  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var status = document.getElementById("search-status");
  if (!input || !results || !status) return;

  var posts = null;

  function load() {
    if (posts) return Promise.resolve(posts);
    return fetch(input.dataset.index)
      .then(function (r) { return r.json(); })
      .then(function (data) { posts = data; return posts; });
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Compare text the way readers type it: lower case, straight quotes for curly ones, single spaces.
  // Every replacement is one character for one, so positions still line up with the original text.
  function fold(s) {
    return s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s/g, " ");
  }

  // Split a query into terms. Text in quotes (straight or curly) is one phrase; stray quotes are dropped.
  function parse(query) {
    var terms = [];
    var rest = fold(query).replace(/"([^"]*)"/g, function (match, phrase) {
      phrase = phrase.trim().replace(/ +/g, " ");
      if (phrase) terms.push(phrase);
      return " ";
    });
    rest.replace(/"/g, " ").split(" ").forEach(function (word) { if (word) terms.push(word); });
    return terms;
  }

  // A pattern for one term that also matches curly quotes and any run of whitespace in the post text.
  function pattern(term) {
    return escapeRegExp(term).replace(/'/g, "['\u2018\u2019]").replace(/"/g, '["\u201c\u201d]').replace(/ /g, "\\s+");
  }

  // Score every post: every term must appear; title and tag hits weigh most.
  function search(words) {
    if (!words.length) return [];
    return posts.map(function (post) {
      var title = fold(post.title);
      var tags = fold(post.tags.join(" ") + " " + post.series);
      var body = fold(post.content);
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var inTitle = title.indexOf(w) !== -1;
        var inTags = tags.indexOf(w) !== -1;
        var hits = body.split(w).length - 1;
        if (!inTitle && !inTags && !hits) return null;
        score += (inTitle ? 10 : 0) + (inTags ? 5 : 0) + Math.min(hits, 10);
      }
      return { post: post, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
  }

  // A short excerpt around the first match, with matches marked.
  function excerpt(post, words) {
    var text = post.content;
    var first = new RegExp(pattern(words[0]), "i").exec(text);
    if (!first) return escapeHtml(post.summary);
    var at = first.index;
    var start = Math.max(0, at - 70);
    if (start > 0) {
      var space = text.indexOf(" ", start);
      if (space !== -1 && space < at) start = space + 1;
    }
    var snippet = (start > 0 ? "…" : "") + text.slice(start, at + 130).trim() + "…";
    var re = new RegExp("(" + words.map(pattern).join("|") + ")", "gi");
    // split() with a capture group puts the matches at odd indexes.
    return snippet.split(re).map(function (part, i) {
      return i % 2 ? "<mark>" + escapeHtml(part) + "</mark>" : escapeHtml(part);
    }).join("");
  }

  function render(query) {
    var words = parse(query);
    var found = search(words);
    results.innerHTML = found.map(function (r) {
      var p = r.post;
      return '<li class="entry"><time class="entry-date" datetime="' + p.date + '">' + p.date + "</time>" +
        '<div class="entry-body"><h2 class="entry-title"><a href="' + p.url + '">' + escapeHtml(p.title) + "</a></h2>" +
        '<p class="entry-summary">' + excerpt(p, words) + "</p></div></li>";
    }).join("");
    if (!words.length) {
      status.textContent = "Type to search all posts. Put words in quotes to match a phrase.";
    } else {
      status.textContent = found.length
        ? found.length + (found.length === 1 ? " post matches." : " posts match.")
        : "grep: no matches. Try fewer or shorter words, or drop the quotes.";
    }
    var url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query); else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  var timer;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { load().then(function () { render(input.value.trim()); }); }, 120);
  });

  var initial = new URL(window.location.href).searchParams.get("q");
  if (initial) {
    input.value = initial;
    load().then(function () { render(initial); });
  }
  input.focus();
})();
