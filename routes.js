// Preserve published fragments without borrowing historical feedback IDs.
(() => {
  const scriptBase = document.currentScript.src;
  function routeArchive() {
    const id = location.hash.slice(1);
    let page;
    if (location.pathname.endsWith("/retrospective.html")) {
      if (/^(workload|cloud|receipt|dispatch|recovery|pools|limits|capacity|chatops|evaluation|rollout|sources|eval-[\w-]+|[a-z]+-title)$/.test(id))
        page = "archive-article.html";
    } else if (/^(s0[1-8](-[2-4])?|comments)$/.test(id)) page = "legacy.html";
    else if (/^doc-(intake|retrieval|draft|gate)(-\d+)?$/.test(id)) page = "archive-board.html";
    else if (/^(cloud|recovery|chatops|review|evaluation|veto|rollout)(\/\d+)?$/.test(id)) page = "archive-talk.html";
    if (page) location.replace(new URL(page, scriptBase).href + location.search + location.hash);
  }
  routeArchive();
  addEventListener("hashchange", routeArchive);
})();
