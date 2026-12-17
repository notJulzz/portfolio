(function () {
  "use strict";

  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

  /* ---------- Toast ---------- */
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  /* ---------- Mobile nav ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var navLinks = document.getElementById("nav-links");
  function setNav(open) {
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    navLinks.classList.toggle("open", open);
  }
  navToggle.addEventListener("click", function () {
    setNav(navToggle.getAttribute("aria-expanded") !== "true");
  });
  navLinks.addEventListener("click", function (e) {
    if (e.target.closest("a")) setNav(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setNav(false);
  });

  /* ---------- Clips ---------- */
  var grid = document.getElementById("clip-grid");
  var activeCard = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function isRealId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
  }

  function facadeHTML(clip) {
    var media;
    if (clip.poster || isRealId(clip.youtubeId)) {
      var src = clip.poster || "https://i.ytimg.com/vi/" + clip.youtubeId + "/hqdefault.jpg";
      media = '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" width="480" height="360">';
    } else {
      media = '<div class="clip-placeholder">Add a YouTube ID<br>in clips.json</div>';
    }
    return (
      '<button type="button" class="clip-play" aria-label="Play: ' + esc(clip.title) + '">' +
        media +
        '<span class="clip-shade"></span>' +
        '<span class="play-btn">' + PLAY_ICON + "</span>" +
      "</button>"
    );
  }

  function resetCard(card) {
    var media = card.querySelector(".clip-media");
    media.innerHTML = facadeHTML(card._clip);
  }

  function play(card) {
    var clip = card._clip;
    var media = card.querySelector(".clip-media");

    if (clip.video) {
      if (activeCard && activeCard !== card) resetCard(activeCard);
      var video = document.createElement("video");
      video.src = clip.video;
      if (clip.poster) video.poster = clip.poster;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = "auto";
      video.setAttribute("aria-label", clip.title);
      media.innerHTML = "";
      media.appendChild(video);
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      activeCard = card;
      return;
    }

    if (!isRealId(clip.youtubeId)) {
      toast("Add a video file or YouTube ID to this clip in clips.json");
      return;
    }
    if (activeCard && activeCard !== card) resetCard(activeCard);
    var iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(clip.youtubeId) +
      "?autoplay=1&rel=0&playsinline=1&modestbranding=1";
    iframe.title = clip.title;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    media.innerHTML = "";
    media.appendChild(iframe);
    iframe.focus();
    activeCard = card;
  }

  function renderClips(clips) {
    grid.innerHTML = "";
    clips.forEach(function (clip) {
      var card = document.createElement("article");
      card.className = "clip";
      if (clip.id) card.id = clip.id;
      card._clip = clip;
      card.innerHTML =
        '<div class="clip-media">' + facadeHTML(clip) + "</div>" +
        '<div class="clip-body">' +
          ((clip.category || clip.duration)
            ? '<p class="clip-meta">' + esc([clip.category, clip.duration].filter(Boolean).join(" · ")) + "</p>"
            : "") +
          '<h3 class="clip-title">' + esc(clip.title) + "</h3>" +
          (clip.clientOrShow ? '<p class="clip-client">' + esc(clip.clientOrShow) + "</p>" : "") +
          (clip.note ? '<p class="clip-note">' + esc(clip.note) + "</p>" : "") +
          (clip.id ? '<button type="button" class="clip-link">Copy link to this clip</button>' : "") +
        "</div>";
      grid.appendChild(card);
    });
  }

  // A link like .../portfolio/#wsh-meme-coins scrolls to that clip and outlines it.
  function showHashTarget() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var card = document.getElementById(id);
    if (!card || !card.classList.contains("clip")) return;
    grid.querySelectorAll(".clip.is-target").forEach(function (c) { c.classList.remove("is-target"); });
    card.classList.add("is-target");
    card.scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", showHashTarget);

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".clip-play");
    if (btn) { play(btn.closest(".clip")); return; }
    var link = e.target.closest(".clip-link");
    if (link) {
      var id = link.closest(".clip").id;
      copyText(location.origin + location.pathname + "#" + id, "Link copied!");
    }
  });

  fetch("clips.json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (clips) {
      if (!Array.isArray(clips) || !clips.length) {
        grid.innerHTML = '<p class="muted grid-status">No clips yet. Add some to clips.json.</p>';
        return;
      }
      renderClips(clips);
      showHashTarget();
    })
    .catch(function (err) {
      grid.innerHTML = '<p class="muted grid-status">Couldn\'t load clips.json (' + esc(err.message) +
        "). If you opened the file directly, run a local server instead (see README).</p>";
    });

  /* ---------- Copy to clipboard ---------- */
  function copyText(text, msg) {
    function done() { toast(msg); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast(text); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  var emailText = document.getElementById("email-address").textContent.trim();
  document.getElementById("copy-email").addEventListener("click", function () {
    copyText(emailText, "Copied!");
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
