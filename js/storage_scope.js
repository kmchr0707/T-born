// ZIPをダウンロードして開いた直後は、必ずまっさらな状態（チュートリアルから）にする（rules.v2.freshCopy）
// Chrome などは、file:// で開いたページの保存データ（localStorage）を、フォルダが違っても全部まとめて共有する。
// そのため、前に別の場所で遊んだ進み具合（チュートリアル済みなど）が、新しく展開したコピーに入り込んでいた。
// ここで、保存データの名前に「このフォルダの場所」を付けて、コピーごとに分ける。
// http(s) で開いたとき（公開ページなど）は、もともと場所ごとに分かれているので、何もしない。
// 開発者モード（rules.v2.devMode、URL に ?dev=1）のときは、保存データを開発者用の名前にさらに分ける。
// 開発者モードで遊んだクリア記録・練習済み・設定などは、ふつうの進み具合に一切入らない。
(function () {
  "use strict";
  const v = (window.LL_DATA && window.LL_DATA.rules && window.LL_DATA.rules.v2) || {};
  let dev = false;
  try { dev = !!v.devMode && new URLSearchParams(location.search).get("dev") === "1"; } catch (e) {}
  window.LL_DEV = dev;
  const OLD = "leaklock.";
  let base = "leaklock";
  if (v.freshCopy && location.protocol === "file:") {
    let dir;
    try { dir = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, ""); } catch (e) { dir = location.pathname; }
    let h = 5381;
    for (let i = 0; i < dir.length; i++) h = ((h * 33) ^ dir.charCodeAt(i)) >>> 0;
    base += "@" + h.toString(36);
  }
  if (dev) base += "~dev";
  const NEW = base + ".";
  if (NEW === OLD) return;
  const map = k => (typeof k === "string" && k.startsWith(OLD) ? NEW + k.slice(OLD.length) : k);
  const P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (k) { return get.call(this, this === window.localStorage ? map(k) : k); };
  P.setItem = function (k, val) { return set.call(this, this === window.localStorage ? map(k) : k, val); };
  P.removeItem = function (k) { return del.call(this, this === window.localStorage ? map(k) : k); };
  window.LL_SAVE_PREFIX = NEW; // 開発者モードの reset で、このモードの保存データだけを消すのに使う
})();
