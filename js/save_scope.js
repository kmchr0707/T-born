// LEAK/LOCK の記録（クリア・練習・設定など）を、遊んでいるフォルダごとに分ける。
// ZIP を開いて index.html をファイルとして開くと、ブラウザはどのフォルダのファイルも同じ保存場所を使うので、
// 前に別のフォルダで遊んだ記録が残り、新しく開いたのにチュートリアルが終わった状態になってしまう。
// そこで file:// で開いたときだけ、「leaklock.」で始まる保存の名前にフォルダの場所を足す。
// 新しく展開したフォルダはまっさらな記録から始まり、同じフォルダで遊び直すと続きから遊べる。
// Webサーバーから開いたとき（http/https）は何も変えない。
// rules.v2.saveByFolder を false にすると前の形（どのフォルダでも同じ記録）に戻る。
(() => {
  const v2 = (window.LL_DATA && window.LL_DATA.rules.v2) || {};
  if (!v2.saveByFolder || location.protocol !== "file:") return;
  const folder = decodeURIComponent(location.pathname.replace(/[^/]*$/, ""));
  const scoped = k => (typeof k === "string" && k.startsWith("leaklock.") ? "leaklock@" + folder + "." + k.slice(9) : k);
  const P = Storage.prototype, get = P.getItem, set = P.setItem, remove = P.removeItem;
  P.getItem = function (k) { return get.call(this, this === localStorage ? scoped(k) : k); };
  P.setItem = function (k, v) { return set.call(this, this === localStorage ? scoped(k) : k, v); };
  P.removeItem = function (k) { return remove.call(this, this === localStorage ? scoped(k) : k); };
})();
