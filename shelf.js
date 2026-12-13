/* The door and the desk live on one page, so the home-screen app never leaves it. */
(function () {
  var started = false;

  window.DESK_ROOT = "./";
  window.DESK_LINKS = [{ href: "./discover.html", label: "找新書" }];
  window.DESK_NS = "yroom";
  window.DESK_ON_DENIED = function () {
    try { sessionStorage.removeItem("yroom.gateOk"); } catch (e) {}
    location.reload();
  };

  function enter(fromGate) {
    if (started) return;
    started = true;
    var hall = document.getElementById("hall");
    if (hall && fromGate === true) {
      // the lock springs and the cover swings open while the desk loads underneath
      hall.classList.add("is-open");
      setTimeout(function () { hall.style.display = "none"; }, 1400);
    } else if (hall) {
      hall.style.display = "none";
    }
    document.body.classList.add("desk-page");
    document.getElementById("deskRoot").hidden = false;
    // This file is cached by the phone for a while (and the home-screen app keeps its start page),
    // so the desk's version is asked for fresh every time: a new desk arrives on the next open.
    var fallback = 11;
    fetch("./desk-version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (j) { import("./desk/js/main.js?v=" + (parseInt(j && j.main, 10) || fallback)); });
  }

  window.YRoomShelf = { enterAfterGate: function () { enter(true); } };
  if (window.YROOM_NEED_GATE) return;
  if (window.YRoomGate && window.YRoomGate.currentKey()) enter();
  else if (window.YRoomDoor && window.YRoomDoor.open) window.YRoomDoor.open();
})();
