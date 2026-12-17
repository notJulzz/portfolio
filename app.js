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
        "</div>";
      grid.appendChild(card);
    });
  }

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest(".clip-play");
    if (btn) play(btn.closest(".clip"));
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
    })
    .catch(function (err) {
      grid.innerHTML = '<p class="muted grid-status">Couldn\'t load clips.json (' + esc(err.message) +
        "). If you opened the file directly, run a local server instead (see README).</p>";
    });

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById("copy-email");
  var emailText = document.getElementById("email-address").textContent.trim();
  copyBtn.addEventListener("click", function () {
    function done() { toast("Copied!"); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(emailText).then(done, fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = emailText;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast(emailText); }
      document.body.removeChild(ta);
    }
  });

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  var statusEl = form.querySelector(".form-status");
  var submitBtn = form.querySelector('button[type="submit"]');

  function setError(input, msg) {
    var field = input.closest(".field");
    field.classList.toggle("invalid", !!msg);
    field.querySelector(".error").textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function validate() {
    var ok = true;
    var name = form.elements.name;
    var email = form.elements.email;
    var url = form.elements.channel_url;
    var msg = form.elements.message;

    if (name.value.trim().length < 2) { setError(name, "Please enter your name."); ok = false; } else setError(name);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      setError(email, "Please enter a valid email address."); ok = false;
    } else setError(email);

    var u = url.value.trim();
    if (u && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u)) {
      setError(url, "Please enter a full link starting with https://"); ok = false;
    } else setError(url);

    if (msg.value.trim().length < 10) { setError(msg, "Please add a few words about your show."); ok = false; } else setError(msg);

    return ok;
  }

  form.addEventListener("input", function (e) {
    if (e.target.closest(".field.invalid")) validate();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    statusEl.className = "form-status";
    statusEl.textContent = "";

    if (!validate()) {
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }

    var data = Object.fromEntries(new FormData(form).entries());
    if (data.botcheck) return; // honeypot

    if (!data.access_key || data.access_key === "YOUR_WEB3FORMS_ACCESS_KEY") {
      // No Web3Forms key yet: open the visitor's email app with the message filled in.
      var body = "Name: " + data.name + "\nEmail: " + data.email +
        (data.channel_url ? "\nChannel: " + data.channel_url : "") +
        "\nLooking for: " + data.looking_for + "\n\n" + data.message;
      window.location.href = "mailto:" + emailText +
        "?subject=" + encodeURIComponent("Inquiry from your portfolio") +
        "&body=" + encodeURIComponent(body);
      statusEl.className = "form-status ok";
      statusEl.textContent = "Your email app should open with the message ready to send.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";

    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
      .then(function (res) {
        if (res.ok && res.body.success) {
          form.reset();
          statusEl.className = "form-status ok";
          statusEl.textContent = "Thanks! Your message is in. I'll reply within 24 hours.";
        } else {
          throw new Error((res.body && res.body.message) || "Something went wrong.");
        }
      })
      .catch(function (err) {
        statusEl.className = "form-status err";
        statusEl.textContent = "Couldn't send: " + err.message + " You can also email me directly.";
      })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send inquiry";
      });
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
