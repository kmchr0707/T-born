// ZIPをダウンロードして開いた直後は、必ずまっさらな状態（チュートリアルから）にする（rules.v2.freshCopy）
// Chrome などは、file:// で開いたページの保存データ（localStorage）を、フォルダが違っても全部まとめて共有する。
// そのため、前に別の場所で遊んだ進み具合（チュートリアル済みなど）が、新しく展開したコピーに入り込んでいた。
// ここで、保存データの名前に「このフォルダの場所」を付けて、コピーごとに分ける。
// http(s) で開いたとき（公開ページなど）は、もともと場所ごとに分かれているので、何もしない。
(function () {
  "use strict";
  const v = (window.LL_DATA && window.LL_DATA.rules && window.LL_DATA.rules.v2) || {};
  if (!v.freshCopy || location.protocol !== "file:") return;
  let dir;
  try { dir = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, ""); } catch (e) { dir = location.pathname; }
  let h = 5381;
  for (let i = 0; i < dir.length; i++) h = ((h * 33) ^ dir.charCodeAt(i)) >>> 0;
  const OLD = "leaklock.", NEW = "leaklock@" + h.toString(36) + ".";
  const map = k => (typeof k === "string" && k.startsWith(OLD) ? NEW + k.slice(OLD.length) : k);
  const P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (k) { return get.call(this, this === window.localStorage ? map(k) : k); };
  P.setItem = function (k, val) { return set.call(this, this === window.localStorage ? map(k) : k, val); };
  P.removeItem = function (k) { return del.call(this, this === window.localStorage ? map(k) : k); };
})();
