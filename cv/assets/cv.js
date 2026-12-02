/*
 * Screen view of the CV. Apart from the "Upcoming" labels, it runs after
 * paged.js has laid out the pages, so it changes nothing in the layout of a
 * page or in the PDF.
 */
{
  // On a screen narrower than a page (a phone, a narrow window) the pages
  // shrink to the width of the screen, so that nothing is cut off. cv.css
  // applies the factor to .pagedjs_pages in screen media only.
  let fullWidth = 0;

  // The pages are scaled with a transform, not with the CSS zoom property:
  // Safari lays the content out again under zoom, so entries moved and the
  // page clipped them. A transform only scales what paged.js laid out.
  const fitPages = () => {
    const pages = document.querySelector(".pagedjs_pages");
    const page = document.querySelector(".pagedjs_page");
    if (!pages || !page) return;
    if (!fullWidth) {
      const root = getComputedStyle(document.documentElement);
      const spacing = parseFloat(root.getPropertyValue("--viewer-pages-spacing")) || 0;
      fullWidth = page.offsetWidth + 2 * spacing;
    }
    const screen = document.documentElement.clientWidth;
    const zoom = Math.min(1, screen / fullWidth);
    if (zoom < 1) {
      pages.style.transformOrigin = "top left";
      pages.style.transform = `scale(${zoom})`;
      // The box keeps its full size, so take back the room it no longer uses
      pages.style.marginLeft = `${(screen - pages.offsetWidth * zoom) / 2}px`;
      pages.style.marginBottom = `${-(1 - zoom) * pages.offsetHeight}px`;
    } else {
      pages.style.transform = "";
      pages.style.marginLeft = "";
      pages.style.marginBottom = "";
    }
  };

  // The animated logo is a muted video. It starts only in the laid-out
  // pages, so that it is fetched once, and it does not start when "reduce
  // motion" is set or when it is hidden (in the copy that is printed). Its
  // poster, the static logo, shows instead.
  const playLogo = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const video of document.querySelectorAll(".pagedjs_pages video.logo")) {
      if (!video.getClientRects().length) continue;
      video.muted = true;
      video.play().catch(() => {});
    }
  };

  // A talk is "Upcoming" on the day the page was built (see cv.R). Once its
  // date has come, the label goes, before paged.js lays out the pages.
  const dropPastUpcoming = (content) => {
    const d = new Date();
    const today = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    for (const label of content.querySelectorAll(".upcoming[data-date]")) {
      if (label.dataset.date > today) continue;
      const next = label.nextSibling;
      if (next && next.nodeType === Node.TEXT_NODE) {
        next.textContent = next.textContent.replace(/^\s+/, "");
      }
      label.remove();
    }
  };

  Paged.registerHandlers(class extends Paged.Handler {
    beforeParsed(content) {
      dropPastUpcoming(content);
    }

    // A heading at the top of a page keeps no space above it, so that every
    // page starts at the same height
    afterPageLayout(page) {
      let el = page.querySelector(".pagedjs_page_content");
      while (el && el.firstElementChild) {
        el = el.firstElementChild;
        el.style.marginTop = "0";
        if (/^H[1-6]$/.test(el.tagName)) break;
      }
    }

    afterRendered(pages) {
      fitPages();
      window.addEventListener("resize", fitPages);
      playLogo();
    }
  });
}
