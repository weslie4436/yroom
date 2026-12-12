/* After the number gate: straight to the desk. YRoom is books only. */
(function () {
  function go() { location.replace("./desk/"); }
  window.YRoomShelf = { enterAfterGate: go };
  if (window.YROOM_NEED_GATE) return;
  if (window.YRoomGate && window.YRoomGate.currentKey()) go();
  else if (window.YRoomDoor && window.YRoomDoor.open) window.YRoomDoor.open();
})();
