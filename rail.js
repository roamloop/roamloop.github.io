(() => {
  "use strict";
  // Native language controls in a few tools redraw without a page load.
  const rail = document.getElementById("collection-rail");
  if (!rail) return;
  const sync = () => {
    const lang = document.documentElement.lang === "en" ? "en" : "zh";
    const tpl = document.getElementById("rail-" + lang);
    if(tpl && rail.lang !== lang) {
      rail.lang = lang;
      rail.setAttribute("aria-label",lang === "en" ? "Collection" : "实验目录");
      rail.replaceChildren(tpl.content.cloneNode(true));
    }
  };
  new MutationObserver(sync).observe(document.documentElement, {attributes:true,attributeFilter:["lang"]});
  sync();
})();
