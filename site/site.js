// 只做一件事：页脚年份随当前时间走（页内有 2026 兜底，脚本不执行也不会空）。
(function () {
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();
