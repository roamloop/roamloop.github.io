if(location.protocol==="file:") {
  for(const a of document.querySelectorAll("a[data-content][download]")) {
    const bytes=Uint8Array.from(atob(a.dataset.content), c=>c.charCodeAt(0));
    if(!a.download) a.download=a.getAttribute("href").split("/").pop();
    a.href=URL.createObjectURL(new Blob([bytes],{type:"application/octet-stream"}));
  }
}
