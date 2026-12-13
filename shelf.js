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
    import("./desk/js/main.js?v=10");
  }

  window.YRoomShelf = { enterAfterGate: function () { enter(true); } };
  if (window.YROOM_NEED_GATE) return;
  if (window.YRoomGate && window.YRoomGate.currentKey()) enter();
  else if (window.YRoomDoor && window.YRoomDoor.open) window.YRoomDoor.open();
})();
