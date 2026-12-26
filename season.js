/* Christmas look for the website (never the stream overlay): turns itself on December 1 and off after January 15, every year.
   Add ?xmas=1 or ?xmas=0 to a page address to preview it. */
(function () {
  const force = new URLSearchParams(location.search).get('xmas'), root = document.documentElement;
  const inSeason = d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 15);
  const check = () => root.classList.toggle('xmas', force !== null ? force === '1' : inSeason(new Date()));
  check(); setInterval(check, 60000);   // a panel can stay open for days
})();
