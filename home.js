(() => {
  "use strict";
  const prefs = document.querySelector(".switches");
  prefs.hidden = false;
  for (const button of prefs.children) {
    button.addEventListener("click", () => {
      for (const other of prefs.children) {
        const current = button === other;
        other.setAttribute("aria-pressed", String(current));
        document.getElementById(other.getAttribute("aria-controls")).hidden = !current;
      }
    });
  }
  const en = document.documentElement.lang === "en";
  for (const button of document.querySelectorAll(".copy")) {
    const initial = button.textContent;
    button.hidden = false;
    let timer;
    button.addEventListener("click", async () => {
      const content = button.previousElementSibling;
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(content.textContent);
        button.textContent = en ? "Copied" : "已复制";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(content);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = en ? "Selected" : "已选中";
      }
      timer = setTimeout(() => { button.textContent = initial; }, 2000);
    });
  }
  const archive = document.getElementById("experiments");
  function openGroup() {
    const target = document.getElementById(location.hash.slice(1));
    if (target && archive.contains(target)) {
      archive.open = true;
      requestAnimationFrame(() => target.scrollIntoView());
    }
  }
  window.addEventListener("hashchange", openGroup);
  openGroup();
})();
