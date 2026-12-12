/* The door and the desk live on one page, so the home-screen app never leaves it. */
(function () {
  var started = false;

  window.DESK_ROOT = "./";
  window.DESK_NS = "yroom";
  window.DESK_ON_DENIED = function () {
    try { sessionStorage.removeItem("yroom.gateOk"); } catch (e) {}
    location.reload();
  };

  function enter() {
    if (started) return;
    started = true;
    var hall = document.getElementById("hall");
    if (hall) hall.style.display = "none";
    var blobs = document.querySelector(".blobs");
    if (blobs) blobs.style.display = "none";
    document.body.classList.add("desk-page");
    var tint = document.querySelector('meta[name="theme-color"]');
    if (tint) tint.setAttribute("content", "#a87c50");
    document.getElementById("deskRoot").hidden = false;
    import("./desk/js/main.js?v=6");
  }

  window.YRoomShelf = { enterAfterGate: enter };
  if (window.YROOM_NEED_GATE) return;
  if (window.YRoomGate && window.YRoomGate.currentKey()) enter();
  else if (window.YRoomDoor && window.YRoomDoor.open) window.YRoomDoor.open();
})();
