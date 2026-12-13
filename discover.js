/* 找新書：一個搜尋框。沒搜尋時是捷徑＋新到；資料全部走保險庫 /api/discover/*。 */
(function () {
  var G = window.YRoomGate;
  var KEY = G.currentKey();
  var main = document.getElementById("main");
  var crumb = document.getElementById("crumb");
  var backBtn = document.getElementById("back");
  var qBox = document.getElementById("q");
  var THUMB_HOSTS = ["https://t1.nhentai.net", "https://t2.nhentai.net", "https://t3.nhentai.net", "https://t4.nhentai.net"];
  var AUTHORS_SHOWN = 18;
  var home = null;
  var query = "";                    // 搜尋中的字
  var view = { kind: "", name: "" }; // 進入某作者／原作時
  var allAuthors = false;
  var seq = 0;                       // 丟掉過期的回應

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
    if (w.tossed_count) badges.push('<span class="b toss">丟過' + (w.cards.length > 1 ? " " + w.tossed_count + "/" + w.cards.length : "") + "</span>");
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
  function newCard(it) {
    return (
      '<div class="work">' + coverImg(it.cover) +
      '<div class="body"><div class="title">' + esc(it.title) + "</div>" +
      '<div class="badges">' + (it.tossed ? '<span class="b toss">丟過</span>' : "") +
      (it.rough ? '<span class="b mt">機翻</span>' : "") +
      '<span class="b">' + it.pages + " 頁</span></div>" +
      '<div class="act"><button class="btn" data-collect="' + it.gid + '">收下</button></div></div></div>'
    );
  }
  function sourceChip(kind, s) {
    return (
      '<button class="chip' + (s.followed ? " star" : "") + '" data-open="' + kind + '" data-name="' + esc(s.name) + '">' +
      esc(s.zh || s.name) + (s.followed ? " ★" : "") + "</button>"
    );
  }
  function note(text) { return '<div class="note">' + esc(text) + "</div>"; }
  function loading(text) { main.innerHTML = '<div class="spin">' + (text || "載入中…") + "</div>"; }

  function renderHome() {
    document.getElementById("libCount").textContent = "書庫 " + home.library + " 本";
    var html = "";
    if (home.topics.length) {
      html += '<div class="sec">你常收的主題</div><div class="chips">' + home.topics.map(function (t) {
        var label = (t.zh && t.zh.length ? t.zh : t.tags).join(" × ");
        return '<button class="chip" data-q="' + esc(t.tags.join(" ")) + '">' + esc(label) + "</button>";
      }).join("") + "</div>";
    }
    if (home.authors.length) {
      var list = allAuthors ? home.authors : home.authors.slice(0, AUTHORS_SHOWN);
      html += '<div class="sec">你收過的作者</div><div class="chips">' +
        list.map(function (a) { return sourceChip("artist", a); }).join("") +
        (home.authors.length > AUTHORS_SHOWN && !allAuthors
          ? '<button class="chip more" data-more>全部 ' + home.authors.length + " 位</button>" : "") + "</div>";
    }
    if (home.parodies.length) {
      html += '<div class="sec">你收過同人的原作</div><div class="chips">' +
        home.parodies.map(function (p) { return sourceChip("parody", p); }).join("") + "</div>";
    }
    html += '<div class="sec" id="newHead">新到的中文本</div><div id="newOut"><div class="spin">載入中…</div></div>';
    html += '<div class="note">目錄每天自動更新，只收你收過的作者與原作。<button class="btn ghost" data-harvest>現在更新</button></div>';
    main.innerHTML = html;
    var mine = ++seq;
    get("/api/discover/new").then(function (data) {
      if (mine !== seq) return;
      var out = document.getElementById("newOut");
      if (!out) return;
      document.getElementById("newHead").textContent = data.followed ? "追蹤對象的新中文本" : "新到的中文本";
      out.innerHTML = data.items.length ? data.items.map(newCard).join("") : note("目前沒有新到。");
    }).catch(function (e) {
      var out = document.getElementById("newOut");
      if (out && mine === seq) out.innerHTML = note(e.message);
    });
  }

  function renderSearch() {
    loading("找書中…");
    var mine = ++seq;
    get("/api/discover/topic?q=" + encodeURIComponent(query)).then(function (data) {
      if (mine !== seq) return;
      main.innerHTML = data.works.length
        ? '<div class="sec">「' + esc(query) + "」找到 " + data.works.length + (data.works.length >= 60 ? "+" : "") + " 部</div>" +
          data.works.map(workCard).join("")
        : note("目錄裡沒有符合「" + query + "」的。目錄只涵蓋你收過的作者與原作；換個說法，或用空格拆成兩個詞試試。");
    }).catch(function (e) { if (mine === seq) main.innerHTML = note(e.message); });
  }

  function renderSource() {
    loading();
    var mine = ++seq;
    get("/api/discover/" + (view.kind === "artist" ? "author" : "parody") + "?name=" + encodeURIComponent(view.name))
      .then(function (data) {
        if (mine !== seq) return;
        var shown = data.zh ? data.zh + "（" + data.name + "）" : data.name;
        var head =
          '<div class="group"><div class="group-head"><b>' + esc(shown) + "</b>" +
          '<span class="stats">' + data.uploads + " 筆上傳，併成 " + data.works.length + " 部</span>" +
          '<button class="follow' + (data.followed ? " on" : "") + '" data-follow="' + esc(data.kind) + "|" + esc(data.name) + '">' +
          (data.followed ? "追蹤中" : "追蹤") + "</button></div>";
        var body = data.works.length
          ? data.works.map(workCard).join("")
          : note(data.fetched_at ? "站上沒有可列的作品。" : "這個目錄還沒收到，等每日更新。");
        main.innerHTML = head + body + "</div>" +
          note("中文在前、新上傳在前。機翻只在沒有人工漢化時出現並標灰。");
      }).catch(function (e) { if (mine === seq) main.innerHTML = note(e.message); });
  }

  function render() {
    var deep = !!(view.kind || query);
    backBtn.style.display = deep ? "inline-block" : "none";
    crumb.textContent = view.kind ? (view.kind === "artist" ? "作者" : "原作") : "找新書";
    window.scrollTo(0, 0);
    if (view.kind) renderSource();
    else if (query) renderSearch();
    else if (home) renderHome();
  }
  function search(text) {
    query = String(text || "").trim();
    qBox.value = query;
    view = { kind: "", name: "" };
    qBox.blur();
    render();
  }

  backBtn.addEventListener("click", function () {
    if (view.kind) view = { kind: "", name: "" };   // 從作者頁退回搜尋結果或首頁
    else { query = ""; qBox.value = ""; }
    render();
  });
  document.getElementById("qgo").addEventListener("click", function () { search(qBox.value); });
  qBox.addEventListener("keydown", function (e) { if (e.key === "Enter") search(qBox.value); });
  qBox.addEventListener("search", function () { if (!qBox.value && query) search(""); });

  main.addEventListener("click", function (e) {
    var open = e.target.closest("[data-open]");
    if (open) { view = { kind: open.dataset.open, name: open.dataset.name }; render(); return; }
    var chip = e.target.closest("[data-q]");
    if (chip) { search(chip.dataset.q); return; }
    if (e.target.closest("[data-more]")) { allAuthors = true; renderHome(); return; }
    var fol = e.target.closest("[data-follow]");
    if (fol) {
      var parts = fol.dataset.follow.split("|");
      var on = !fol.classList.contains("on");
      post("/api/discover/follow", { kind: parts[0], name: parts[1], on: on }).then(function () {
        fol.classList.toggle("on", on);
        fol.textContent = on ? "追蹤中" : "追蹤";
        (parts[0] === "artist" ? home.authors : home.parodies).forEach(function (s) {
          if (s.name === parts[1]) s.followed = on;
        });
        toast(on ? "已追蹤，他的新中文本會排在首頁" : "已取消追蹤");
      }).catch(function (err) { toast("沒成功：" + err.message); });
      return;
    }
    var col = e.target.closest("[data-collect]");
    if (col) {
      var ids = col.dataset.collect.split(",").map(Number).filter(Boolean);
      col.disabled = true;
      post("/api/discover/collect", { ids: ids }).then(function () {
        col.textContent = "已下單 ✓";
        toast("收到，開始進貨（" + ids.length + " 本）");
        watchStock(true);
      }).catch(function (err) { col.disabled = false; toast("沒成功：" + err.message); });
      return;
    }
    var hv = e.target.closest("[data-harvest]");
    if (hv) {
      hv.disabled = true;
      post("/api/discover/harvest", {}).then(function () {
        toast("目錄更新已在背景開始，晚點回來看");
      }).catch(function (err) { hv.disabled = false; toast("沒成功：" + err.message); });
    }
  });

  // 進貨進度：進貨員下載時，底部一行。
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

  loading();
  get("/api/discover/home").then(function (data) {
    home = data; render();
  }).catch(function (e) { main.innerHTML = note(e.message); });
})();
