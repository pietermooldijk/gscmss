/* <gs-journal-list [data-limit="0"] [data-eyebrow="..."] [data-title="..."]>
   Liest Posts aus data/journal/<lang>/*.md
   Optional: data-eyebrow und data-title rendern einen Inline-Header
   (z.B. "Mehr aus dem Journal" auf der Detail-Seite). Sonst kein Header — die
   Seite hat normalerweise eine Hero-Section darüber. */

import { loadAllPosts } from "../core/markdown.js";
import { lang, formatDate } from "../core/i18n.js";
import { animateReveal, animateParallax } from "../core/animations.js";

class GsJournalList extends HTMLElement {
  async connectedCallback() {
    const limit = parseInt(this.dataset.limit || "0", 10);
    const eyebrow = this.dataset.eyebrow || "";
    const title = this.dataset.title || "";

    const isPreview = new URLSearchParams(location.search).get("cms_preview") === "1";
    const today = new Date().toISOString().slice(0, 10);
    const posts = (await loadAllPosts()).filter((p) => {
      if (isPreview) return true;
      if (p?.status === "draft") return false;
      const pub = p?.publishAt || p?.date;
      if (pub && String(pub).slice(0, 10) > today) return false;
      return true;
    });
    const items = posts.slice(0, limit || undefined);

    const dir = "journal";

    const headHtml =
      eyebrow || title
        ? `<div class="gs-journal__head">
            ${eyebrow ? `<div class="eyebrow" data-reveal>${eyebrow}</div>` : ""}
            ${title ? `<h2 class="gs-features__title" data-reveal>${title}</h2>` : ""}
          </div>`
        : "";

    const showSearch = !limit && posts.length > 0;
    const searchPlaceholder = lang === "de" ? "Journal durchsuchen..." : "Search journal...";
    const searchHtml = showSearch
      ? `<div class="gs-journal__search" style="margin-bottom:2rem; display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;">
           <input
             type="search"
             class="gs-journal__search-input"
             placeholder="${searchPlaceholder}"
             aria-label="${searchPlaceholder}"
             style="flex:1; min-width:220px; max-width:440px; padding:0.75rem 1.1rem; border-radius:999px; border:1px solid rgba(255,255,255,0.14); background:rgba(255,255,255,0.04); color:#fff; font:inherit; font-size:0.95rem; outline:none;"
           />
           <span class="gs-journal__search-meta" style="font-size:0.85rem; color:rgba(255,255,255,0.55);"></span>
         </div>`
      : "";

    const renderListHtml = (list) => {
      if (!list.length) {
        const msg =
          lang === "de"
            ? "Keine passenden Einträge gefunden."
            : "No matching journal entries found.";
        return `<p class="gs-journal__empty">${msg}</p>`;
      }
      return `<div class="gs-journal__list">${list
        .map((p) => {
          const href = `/${lang}/${dir}/${p.slug}`;
          const media = p.cover
            ? `<div class="gs-parallax-layer" data-parallax="0.08"><img src="${p.cover}" alt="${p.title}" loading="lazy" /></div>`
            : `<div class="gs-project-card__media-fallback">${p.title?.[0] || "·"}</div>`;
          return `
            <a class="gs-journal-card" href="${href}" data-reveal>
              <div class="gs-journal-card__media">${media}</div>
              <div class="gs-journal-card__body">
                <div class="gs-journal-card__meta">
                  <span>${formatDate(p.date)}</span>
                  ${p.category ? `<span>·</span><span>${p.category}</span>` : ""}
                </div>
                <h3 class="gs-journal-card__title">${p.title}</h3>
                <p class="gs-journal-card__excerpt">${p.excerpt || ""}</p>
              </div>
            </a>`;
        })
        .join("")}</div>`;
    };

    const bodyHtml = items.length === 0
      ? `<p class="gs-journal__empty" data-reveal>${lang === "de" ? "Noch keine Einträge im Journal." : "No journal entries yet."}</p>`
      : renderListHtml(items);

    this.innerHTML = `
      <section class="gs-journal">
        <div class="container">
          ${headHtml}
          ${searchHtml}
          <div class="gs-journal__results">${bodyHtml}</div>
        </div>
      </section>
    `;

    const inputEl = this.querySelector(".gs-journal__search-input");
    const resultsEl = this.querySelector(".gs-journal__results");
    const metaEl = this.querySelector(".gs-journal__search-meta");
    if (inputEl && resultsEl) {
      let timer = null;
      inputEl.addEventListener("input", () => {
        clearTimeout(timer);
        const q = inputEl.value.trim();
        if (!q) {
          resultsEl.innerHTML = renderListHtml(items);
          if (metaEl) metaEl.textContent = "";
          animateReveal(resultsEl);
          animateParallax(resultsEl);
          return;
        }
        timer = setTimeout(async () => {
          let filtered = [];
          try {
            const res = await fetch(`/api/cms.php?action=journal_search&q=${encodeURIComponent(q)}`);
            const data = await res.json();
            if (data?.ok && Array.isArray(data.hits)) {
              const slugMap = new Map(posts.map((p) => [p.slug, p]));
              const seen = new Set();
              for (const h of data.hits) {
                const s = String(h.slug || h.id || "").replace(/^journal:/, "");
                if (slugMap.has(s) && !seen.has(s)) {
                  seen.add(s);
                  filtered.push(slugMap.get(s));
                }
              }
            }
          } catch {
            const needle = q.toLowerCase();
            filtered = posts.filter((p) =>
              `${p.title || ""} ${p.excerpt || ""} ${p.category || ""} ${p.body || ""}`.toLowerCase().includes(needle)
            );
          }
          resultsEl.innerHTML = renderListHtml(filtered);
          if (metaEl) {
            metaEl.textContent = lang === "de"
              ? `${filtered.length} Treffer`
              : `${filtered.length} results`;
          }
          animateReveal(resultsEl);
          animateParallax(resultsEl);
        }, 220);
      });
    }

    queueMicrotask(() => {
      animateReveal(this);
      animateParallax(this);
    });
  }
}

customElements.define("gs-journal-list", GsJournalList);
