/* 延伸閱讀：作者櫃／主題櫃／同人櫃／新到。資料全部走保險庫 /api/discover/*。 */
(function () {
  var G = window.YRoomGate;
  var KEY = G.currentKey();
  var main = document.getElementById("main");
  var crumb = document.getElementById("crumb");
  var backBtn = document.getElementById("back");
  var THUMB_HOSTS = ["https://t1.nhentai.net", "https://t2.nhentai.net", "https://t3.nhentai.net", "https://t4.nhentai.net"];
  var home = null;
  var tab = "author";
  var view = { kind: "", name: "" }; // 進入某作者／原作時

  if (!KEY) { location.href = "./"; return; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("on"); }, 2600);
  }
  function get(path) {
    return G.apiRetry(path, KEY).then(function (x) {
      if (x && x.res && x.res.status === 401) { location.href = "./"; throw new Error("key"); }
      if (!x || !x.res || !x.res.ok || !x.j) throw new Error((x && x.j && x.j.error) || "讀不到");
      return x.j;
    });
  }
  function post(path, body) {
    return G.api(path, KEY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    }).then(function (x) {
      if (!x || !x.res || !x.res.ok) throw new Error((x && x.j && x.j.error) || "送不出去");
      return x.j;
    });
  }
  function coverImg(path) {
    if (!path) return '<div class="cover ph">封面</div>';
    var url = THUMB_HOSTS[0] + path;
    return '<img class="cover" loading="lazy" src="' + esc(url) + '" data-i="0" data-p="' + esc(path) + '" onerror="window.__coverErr(this)">';
  }
  window.__coverErr = function (img) {
    var i = parseInt(img.dataset.i || "0", 10) + 1;
    if (i < THUMB_HOSTS.length) { img.dataset.i = i; img.src = THUMB_HOSTS[i] + img.dataset.p; }
    else { var d = document.createElement("div"); d.className = "cover ph"; d.textContent = "封面"; img.replaceWith(d); }
  };

  function setTab(t) {
    tab = t; view = { kind: "", name: "" };
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x.dataset.t === t); });
    render();
  }
  document.getElementById("tabs").addEventListener("click", function (e) {
    var t = e.target.closest(".tab"); if (t) setTab(t.dataset.t);
  });
  backBtn.addEventListener("click", function () { view = { kind: "", name: "" }; render(); });

  function volText(w) {
    if (!w.volumes.length) return "";
    var missing = w.missing_chinese;
    var txt = "共 " + w.volumes.length + " 集";
    if (w.any_chinese) txt += missing.length ? "・中文缺 " + missing.join("、") : "・中文齊全";
    return txt;
  }
  function wantGids(w) {
    // 整套收下＝這部作品所有中文版本、還不在書庫的
    var ids = [];
    w.cards.forEach(function (c) {
      if (c.chinese && !c.have && c.versions && c.versions.chinese) ids.push(c.versions.chinese);
    });
    return ids;
  }
  function workCard(w) {
    var first = w.cards[0];
    var badges = [];
    if (first.omnibus) badges.push('<span class="b gold">總集篇／完全版</span>');
    if (w.have_count) badges.push('<span class="b ok">已收藏 ' + w.have_count + "/" + w.cards.length + "</span>");
    if (w.any_chinese) {
      if (w.missing_chinese.length) badges.push('<span class="b warn">中文缺 ' + w.missing_chinese.join("、") + "</span>");
      else badges.push('<span class="b ok">中文齊全</span>');
      if (w.all_rough) badges.push('<span class="b mt">機翻</span>');
    } else {
      badges.push('<span class="b">僅日文</span>');
    }
    badges.push('<span class="b">' + (w.volumes.length > 1 ? w.volumes.length + " 集" : first.pages + " 頁") + "</span>");
    var want = wantGids(w);
    var act;
    if (want.length) {
      var label = w.have_count ? "補齊中文集" : (w.volumes.length > 1 || want.length > 1 ? "整套收下" : "收下");
      act = '<button class="btn" data-collect="' + want.join(",") + '">' + label + "（" + want.length + "）</button>";
    } else if (w.any_chinese) {
      act = '<span class="done">' + (w.missing_chinese.length ? "✓ 有中文的集都在書庫" : "✓ 中文都在書庫") + "</span>";
    } else {
      act = '<button class="btn ghost" disabled>站上還沒有中文</button>';
    }
    var dim = w.all_rough && !w.have_count ? " dimmed" : "";
    return (
      '<div class="work' + dim + '">' + coverImg(first.cover) +
      '<div class="body"><div class="title">' + esc(w.title) + "</div>" +
      '<div class="badges">' + badges.join("") + "</div>" +
      (volText(w) ? '<div class="vols">' + esc(volText(w)) + "</div>" : "") +
      '<div class="act">' + act + "</div></div></div>"
    );
  }

  function sourceRow(kind, s) {
    var sub = "你收了 " + s.owned + " 本";
    if (s.fetched) sub += "・站上目錄 " + (s.uploads == null ? "?" : s.uploads) + " 筆";
    else sub += "・目錄還沒收割";
    return (
      '<div class="row" data-open="' + kind + '" data-name="' + esc(s.name) + '">' +
      "<div><b>" + esc(s.name) + "</b><div class=\"sub\">" + sub + "</div></div>" +
      '<span class="go">' + (s.followed ? "追蹤中 ›" : "›") + "</span></div>"
    );
  }

  function renderHome() {
    if (!home) return;
    document.getElementById("libCount").textContent = "書庫 " + home.library + " 本";
    var html = "";
    if (tab === "author") {
      html += '<p class="hint">從你收藏過的作者進來；點一位看他的作品（各集、各版本已併好）。</p>';
      html += '<div class="group">' + home.authors.map(function (a) { return sourceRow("artist", a); }).join("") + "</div>";
      if (!home.authors.length) html += '<div class="note">書庫還沒有作者資料：先等最愛同步補完 site.json，再按下面「更新目錄」。</div>';
      html += '<div class="note">目錄每天跟最愛同步一起更新；也可以 <button class="btn ghost" data-harvest>現在更新目錄</button></div>';
    } else if (tab === "parody") {
      html += '<p class="hint">依原作列出你收過同人的作品。</p>';
      html += '<div class="group">' + home.parodies.map(function (p) { return sourceRow("parody", p); }).join("") + "</div>";
      if (!home.parodies.length) html += '<div class="note">你的收藏目前都是原創，沒有同人原作可列。</div>';
    } else if (tab === "topic") {
      html += '<p class="hint">搜尋範圍是已收割的目錄（你收藏過的作者與原作）。中文、英文標籤都可以，空格＝同時要有。</p>';
      html += '<div class="searchbar"><input id="q" placeholder="例：肉便器、寢取、milf"><button class="btn" id="qgo">找</button></div>';
      html += '<div class="chips">' + home.topics.map(function (t) {
        var label = (t.zh && t.zh.length ? t.zh : t.tags).join(" × ");
        return '<button class="chip" data-q="' + esc(t.tags.join(" ")) + '">' + esc(label) + "</button>";
      }).join("") + "</div><div id=\"topicOut\"></div>";
    }
    main.innerHTML = html;
    var q = document.getElementById("q");
    if (q) {
      var go = function () { if (q.value.trim()) loadTopic(q.value.trim()); };
      document.getElementById("qgo").addEventListener("click", go);
      q.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    }
  }

  function renderWorks(data) {
    var head =
      '<div class="group"><div class="group-head"><b>' + esc(data.name) + "</b>" +
      '<span class="stats">站上 ' + data.uploads + " 筆上傳 → 併成 " + data.works.length + " 部作品</span>" +
      '<button class="follow' + (data.followed ? " on" : "") + '" data-follow="' + esc(data.kind) + "|" + esc(data.name) + '">' +
      (data.followed ? "追蹤中" : "追蹤") + "</button></div>";
    var body = data.works.length
      ? data.works.map(workCard).join("")
      : '<div class="note">' + (data.fetched_at ? "站上沒有可列的作品。" : "這個目錄還沒收割；按首頁的「現在更新目錄」或等每日更新。") + "</div>";
    main.innerHTML = head + body + "</div>" +
      '<div class="note">排序：中文在前、新上傳在前。機翻只在沒有人工漢化時出現並標灰。</div>';
    crumb.textContent = (data.kind === "artist" ? "作者：" : "原作：") + data.name;
    backBtn.style.display = "inline-block";
  }

  function renderNew(data) {
    var html = '<p class="hint">追蹤的作者／原作的新中文本（每日同步時更新；按了「收下」才會下載）。</p>';
    if (!data.followed) html = '<p class="hint">你還沒追蹤任何作者／原作；先顯示目錄裡最新的中文本。到作者頁按「追蹤」。</p>';
    if (!data.items.length) html += '<div class="note">目前沒有新到。</div>';
    html += data.items.map(function (it) {
      return (
        '<div class="work">' + coverImg(it.cover) +
        '<div class="body"><div class="title">' + esc(it.title) + "</div>" +
        '<div class="badges">' + (it.rough ? '<span class="b mt">機翻</span>' : "") +
        '<span class="b">' + it.pages + ' 頁</span>' +
        it.sources.map(function (s) { return '<span class="b">' + esc(s) + "</span>"; }).join("") + "</div>" +
        '<div class="act"><button class="btn" data-collect="' + it.gid + '">收下</button></div></div></div>'
      );
    }).join("");
    main.innerHTML = html;
  }

  function loading() { main.innerHTML = '<div class="spin">載入中…</div>'; }

  function loadTopic(q) {
    var out = document.getElementById("topicOut");
    out.innerHTML = '<div class="spin">找書中…</div>';
    get("/api/discover/topic?q=" + encodeURIComponent(q)).then(function (data) {
      out.innerHTML = data.works.length
        ? data.works.map(workCard).join("")
        : '<div class="note">目錄裡沒有符合的。想找站上全部要等之後的全站搜尋。</div>';
    }).catch(function (e) { out.innerHTML = '<div class="note">' + esc(e.message) + "</div>"; });
  }

  function render() {
    crumb.textContent = "延伸閱讀";
    backBtn.style.display = "none";
    if (view.kind) {
      loading();
      get("/api/discover/" + (view.kind === "artist" ? "author" : "parody") + "?name=" + encodeURIComponent(view.name))
        .then(renderWorks)
        .catch(function (e) { main.innerHTML = '<div class="note">' + esc(e.message) + "</div>"; });
      return;
    }
    if (tab === "new") {
      loading();
      get("/api/discover/new").then(renderNew)
        .catch(function (e) { main.innerHTML = '<div class="note">' + esc(e.message) + "</div>"; });
      return;
    }
    renderHome();
  }

  main.addEventListener("click", function (e) {
    var open = e.target.closest("[data-open]");
    if (open) { view = { kind: open.dataset.open, name: open.dataset.name }; render(); return; }
    var fol = e.target.closest("[data-follow]");
    if (fol) {
      var parts = fol.dataset.follow.split("|");
      var on = !fol.classList.contains("on");
      post("/api/discover/follow", { kind: parts[0], name: parts[1], on: on }).then(function () {
        fol.classList.toggle("on", on);
        fol.textContent = on ? "追蹤中" : "追蹤";
        toast(on ? "已追蹤，新中文本會進「新到」" : "已取消追蹤");
      }).catch(function (err) { toast("沒成功：" + err.message); });
      return;
    }
    var col = e.target.closest("[data-collect]");
    if (col) {
      var ids = col.dataset.collect.split(",").map(Number).filter(Boolean);
      col.disabled = true;
      post("/api/discover/collect", { ids: ids }).then(function () {
        col.textContent = "已下單 ✓";
        toast("收到，開始進貨（" + ids.length + " 本）"); watchStock(true);
      }).catch(function (err) { col.disabled = false; toast("沒成功：" + err.message); });
      return;
    }
    var chip = e.target.closest(".chip");
    if (chip) {
      var box = document.getElementById("q");
      if (box) box.value = chip.dataset.q;
      loadTopic(chip.dataset.q);
      return;
    }
    var hv = e.target.closest("[data-harvest]");
    if (hv) {
      hv.disabled = true;
      post("/api/discover/harvest", {}).then(function () {
        toast("目錄收割已在背景開始，晚點回來看");
      }).catch(function (err) { hv.disabled = false; toast("沒成功：" + err.message); });
    }
  });

  // Restock progress: one line at the bottom while the worker downloads.
  var stockEl = document.getElementById("stock");
  var stockTimer = 0;
  function watchStock(justOrdered) {
    clearTimeout(stockTimer);
    get("/api/discover/status").then(function (s) {
      var c = (s && s.collect) || {};
      var q = (s && s.queue) || {};
      var left = q.pending || 0;
      var busy = left > 0 || c.state === "running" || c.state === "waiting";
      if (busy) {
        stockEl.textContent = "進貨中：還剩 " + (left || c.left || "?") + " 本" + (c.done ? "，這輪已進 " + c.done + " 本" : "");
        stockEl.className = "on";
        stockTimer = setTimeout(watchStock, 6000);
      } else if (stockEl.className === "on" || justOrdered) {
        var failed = c.failed || 0;
        stockEl.textContent = "進貨完成：" + (c.done || 0) + " 本已上書桌" + (failed ? "，" + failed + " 本失敗" : "");
        stockEl.className = "on";
        stockTimer = setTimeout(function () { stockEl.className = ""; }, 15000);
      }
    }).catch(function () { stockTimer = setTimeout(watchStock, 12000); });
  }
  watchStock(false);

  get("/api/discover/home").then(function (data) {
    home = data; render();
  }).catch(function (e) {
    main.innerHTML = '<div class="note">' + esc(e.message) + "</div>";
  });
})();
