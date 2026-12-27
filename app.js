(function () {
  "use strict";

  var config = window.WEDDING_SUPABASE || {};
  var baseUrl = (config.url || "").replace(/\/+$/, "");
  var anonKey = config.anonKey || "";
  var configured = /^https:\/\/[^/]+$/.test(baseUrl)
    && anonKey.length > 20
    && !/YOUR_PROJECT_ID|YOUR_SUPABASE_ANON_KEY/.test(baseUrl + anonKey);
  var accessToken = null;
  var allowedTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4"
  };
  var maxPhotoBytes = 10 * 1024 * 1024;
  var maxVideoBytes = 50 * 1024 * 1024;
  var envelopeIntro = document.getElementById("envelope-intro");
  var openInvitationButton = document.getElementById("open-invitation");
  var invitationSite = document.getElementById("invitation-site");

  var countdown = document.getElementById("countdown");
  var countdownNote = document.getElementById("countdown-note");
  var backendNotice = document.getElementById("backend-notice");
  var rsvpForm = document.getElementById("rsvp-form");
  var rsvpAttending = document.getElementById("rsvp-attending");
  var guestCount = document.getElementById("guest-count");
  var guestCountField = document.getElementById("guest-count-field");
  var rsvpStatus = document.getElementById("rsvp-status");
  var rsvpSubmit = document.getElementById("rsvp-submit");
  var galleryStatus = document.getElementById("gallery-status");
  var photoGallery = document.getElementById("photo-gallery");
  var galleryControls = document.getElementById("gallery-controls");
  var galleryDots = document.getElementById("gallery-dots");
  var galleryIndex = 0;
  var galleryFiles = [];
  var adminAccess = document.getElementById("admin-access");
  var adminLogin = document.getElementById("admin-login");
  var adminLoginSubmit = document.getElementById("admin-login-submit");
  var adminPanel = document.getElementById("admin-panel");
  var adminStatus = document.getElementById("admin-status");
  var rsvpRows = document.getElementById("rsvp-rows");
  var rsvpListStatus = document.getElementById("rsvp-list-status");
  var photoUploadForm = document.getElementById("photo-upload-form");
  var photoUploadSubmit = document.getElementById("photo-upload-submit");
  var photoUploadStatus = document.getElementById("photo-upload-status");

  function setStatus(element, message) {
    element.textContent = message;
  }

  function openInvitation() {
    if (envelopeIntro.classList.contains("is-opening")) return;
    openInvitationButton.disabled = true;
    envelopeIntro.classList.add("is-opening");

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(function () {
      envelopeIntro.remove();
      invitationSite.inert = false;
      invitationSite.setAttribute("aria-hidden", "false");
      document.querySelector(".nav-mark").focus({ preventScroll: true });
    }, reducedMotion ? 50 : 1800);
  }

  function api(path, options, token) {
    var requestOptions = options || {};
    var headers = new Headers(requestOptions.headers || {});
    headers.set("apikey", anonKey);
    if (token) {
      headers.set("Authorization", "Bearer " + token);
    } else {
      headers.delete("Authorization");
    }

    return fetch(baseUrl + path, Object.assign({}, requestOptions, { headers: headers }))
      .then(function (response) {
        return response.text().then(function (text) {
          var body = null;
          if (text) {
            try {
              body = JSON.parse(text);
            } catch (error) {
              body = { message: text };
            }
          }
          if (!response.ok) {
            throw new Error((body && (body.message || body.msg || body.error_description))
              || "Request failed (" + response.status + ").");
          }
          return body;
        });
      });
  }

  function updateCountdown() {
    var target = new Date("2027-02-20T13:30:00+08:00").getTime();
    var remaining = target - Date.now();
    if (remaining <= 0) {
      countdown.hidden = true;
      countdownNote.textContent = "Today is the day!";
      return;
    }

    var seconds = Math.floor(remaining / 1000);
    var values = [
      ["Days", Math.floor(seconds / 86400)],
      ["Hours", Math.floor((seconds % 86400) / 3600)],
      ["Minutes", Math.floor((seconds % 3600) / 60)],
      ["Seconds", seconds % 60]
    ];

    countdown.replaceChildren();
    values.forEach(function (value) {
      var unit = document.createElement("div");
      var number = document.createElement("strong");
      var label = document.createElement("span");
      number.textContent = value[1];
      label.textContent = value[0];
      unit.append(number, label);
      countdown.appendChild(unit);
    });
  }

  function toggleGuestCount() {
    var attending = rsvpAttending.value === "yes";
    guestCountField.hidden = !attending;
    guestCount.required = attending;
  }

  function submitRsvp(event) {
    event.preventDefault();
    if (!configured) return;

    var formData = new FormData(rsvpForm);
    var isAttending = formData.get("attending") === "yes";
    var count = isAttending ? Number(formData.get("guest_count")) : 0;
    if (isAttending && (!Number.isSafeInteger(count) || count < 1 || count > 2)) {
      setStatus(rsvpStatus, "Guest count must be 1 or 2, including yourself.");
      return;
    }

    rsvpSubmit.disabled = true;
    setStatus(rsvpStatus, "Sending your RSVP…");
    api("/rest/v1/rsvps", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({
        full_name: String(formData.get("full_name")).trim(),
        attending: isAttending,
        guest_count: count
      })
    }).then(function () {
      rsvpForm.reset();
      toggleGuestCount();
      setStatus(rsvpStatus, "Thank you! Your RSVP has been received.");
    }).catch(function (error) {
      console.error("RSVP submission failed:", error);
      setStatus(rsvpStatus, "We couldn’t send your RSVP. Please try again in a moment.");
    }).finally(function () {
      rsvpSubmit.disabled = false;
    });
  }

  function publicPhotoUrl(name) {
    var safeName = name.split("/").map(encodeURIComponent).join("/");
    return baseUrl + "/storage/v1/object/public/prenup-photos/" + safeName;
  }

  function isVideo(item) {
    return /\.mp4$/i.test(item.name);
  }

  function showGallerySlide(index) {
    if (!galleryFiles.length) return;
    var currentVideo = photoGallery.querySelector("video");
    if (currentVideo) currentVideo.pause();
    galleryIndex = (index + galleryFiles.length) % galleryFiles.length;
    var item = galleryFiles[galleryIndex];
    var figure = document.createElement("figure");
    var media;
    figure.className = "photo-card";
    if (isVideo(item)) {
      media = document.createElement("video");
      media.controls = true;
      media.playsInline = true;
      media.muted = true;
      media.autoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      media.preload = "metadata";
      media.setAttribute("aria-label", "Prenup video " + (galleryIndex + 1));
    } else {
      media = document.createElement("img");
      media.alt = "Prenup photo " + (galleryIndex + 1);
      media.decoding = "async";
      media.fetchPriority = "high";
    }
    media.src = publicPhotoUrl(item.name);
    figure.appendChild(media);

    if (accessToken) {
      var caption = document.createElement("figcaption");
      var removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "delete-button";
      removeButton.textContent = "Remove media";
      removeButton.addEventListener("click", function () {
        removePhoto(item.name, removeButton);
      });
      caption.appendChild(removeButton);
      figure.appendChild(caption);
    }

    photoGallery.replaceChildren(figure);
    if (media.tagName === "VIDEO" && media.autoplay) {
      media.play().catch(function () {
        setStatus(galleryStatus, "Tap play to watch this video on your device.");
      });
    }
    Array.from(galleryDots.children).forEach(function (dot, dotIndex) {
      dot.setAttribute("aria-current", dotIndex === galleryIndex ? "true" : "false");
    });
    setStatus(galleryStatus, "");
  }

  function renderGallery(items) {
    photoGallery.replaceChildren();
    galleryDots.replaceChildren();
    galleryFiles = (Array.isArray(items) ? items : []).filter(function (item) {
      return item && typeof item.name === "string" && item.name.indexOf("/") === -1;
    });

    if (!galleryFiles.length) {
      galleryControls.hidden = true;
      setStatus(galleryStatus, "Prenup photos and videos will appear here soon.");
      return;
    }

    galleryFiles.forEach(function (_, index) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "gallery-dot";
      dot.setAttribute("aria-label", "Show prenup " + (isVideo(galleryFiles[index]) ? "video " : "photo ") + (index + 1));
      dot.setAttribute("aria-current", "false");
      dot.addEventListener("click", function () {
        showGallerySlide(index);
      });
      galleryDots.appendChild(dot);
    });

    galleryControls.hidden = galleryFiles.length < 2;
    document.getElementById("gallery-previous").hidden = galleryFiles.length < 2;
    document.getElementById("gallery-next").hidden = galleryFiles.length < 2;
    showGallerySlide(Math.min(galleryIndex, galleryFiles.length - 1));
  }

  function loadGallery() {
    // Skip loading while the prenup section is hidden in index.html
    if (document.getElementById("prenup").hidden) return Promise.resolve();
    setStatus(galleryStatus, "Loading prenup media…");
    return api("/storage/v1/object/list/prenup-photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: "",
        limit: 100,
        offset: 0,
        sortBy: { column: "created_at", order: "desc" }
      })
    }, accessToken).then(renderGallery).catch(function (error) {
      console.error("Prenup gallery could not be loaded:", error);
      setStatus(galleryStatus, "Prenup media could not be loaded right now. Please try again later.");
    });
  }

  function loadRsvps() {
    setStatus(rsvpListStatus, "Loading replies…");
    rsvpRows.replaceChildren();
    return api("/rest/v1/rsvps?select=id,full_name,attending,guest_count,created_at&order=created_at.desc", {}, accessToken)
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) {
          setStatus(rsvpListStatus, "No replies have been submitted yet.");
          return;
        }

        rows.forEach(function (row) {
          var tr = document.createElement("tr");
          [
            row.full_name,
            row.attending ? "Accepts" : "Declines",
            row.attending ? String(row.guest_count) : "—",
            new Date(row.created_at).toLocaleString()
          ].forEach(function (value) {
            var td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);
          });
          rsvpRows.appendChild(tr);
        });
        setStatus(rsvpListStatus, rows.length + (rows.length === 1 ? " reply" : " replies"));
      }).catch(function (error) {
        console.error("RSVP list could not be loaded:", error);
        setStatus(rsvpListStatus, "Replies could not be loaded. Check the Supabase admin setup and try again.");
      });
  }

  function signIn(event) {
    event.preventDefault();
    var formData = new FormData(adminLogin);
    adminLoginSubmit.disabled = true;
    setStatus(adminStatus, "Signing in…");

    api("/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password")
      })
    }).then(function (session) {
      if (!session || !session.access_token) {
        throw new Error("Supabase did not return an admin session.");
      }
      accessToken = session.access_token;
      adminLogin.hidden = true;
      adminPanel.hidden = false;
      setStatus(adminStatus, "");
      return Promise.all([loadRsvps(), loadGallery()]);
    }).catch(function (error) {
      console.error("Admin sign-in failed:", error);
      setStatus(adminStatus, "Could not sign in: " + error.message);
    }).finally(function () {
      adminLoginSubmit.disabled = false;
    });
  }

  function signOut() {
    var token = accessToken;
    accessToken = null;
    adminLogin.hidden = false;
    adminPanel.hidden = true;
    adminLogin.reset();
    setStatus(adminStatus, "Signed out.");
    loadGallery();

    if (token) {
      api("/auth/v1/logout", { method: "POST" }, token).catch(function (error) {
        console.error("Supabase sign-out request failed:", error);
      });
    }
  }

  function removePhoto(name, button) {
    if (!window.confirm("Remove this prenup photo from the gallery?")) return;
    button.disabled = true;
    api("/storage/v1/object/prenup-photos", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: [name] })
    }, accessToken).then(loadGallery).catch(function (error) {
      console.error("Prenup photo could not be removed:", error);
      setStatus(galleryStatus, "This item could not be removed. Please try again.");
      button.disabled = false;
    });
  }

  function uploadPhotos(event) {
    event.preventDefault();
    var input = photoUploadForm.elements.photos;
    var files = Array.from(input.files || []);
    if (!files.length) return;

    var invalid = files.find(function (file) {
      return !allowedTypes[file.type]
        || (file.type === "video/mp4" ? file.size > maxVideoBytes : file.size > maxPhotoBytes);
    });
    if (invalid) {
      var isMp4 = invalid.type === "video/mp4";
      setStatus(photoUploadStatus, !allowedTypes[invalid.type]
        ? "Choose JPG, PNG, or WebP photos, or MP4 videos."
        : isMp4 ? "Each MP4 video must be 50 MB or smaller." : "Each photo must be 10 MB or smaller.");
      return;
    }

    photoUploadSubmit.disabled = true;
    setStatus(photoUploadStatus, "Uploading prenup media…");
    var uploadedPhotos = 0;
    var uploadedVideos = 0;
    var failures = [];

    files.reduce(function (chain, file) {
      return chain.then(function () {
        var path = window.crypto.randomUUID() + "." + allowedTypes[file.type];
        return api("/storage/v1/object/prenup-photos/" + encodeURIComponent(path), {
          method: "POST",
          headers: {
            "Content-Type": file.type,
            "x-upsert": "false"
          },
          body: file
        }, accessToken).then(function () {
          if (file.type === "video/mp4") uploadedVideos += 1;
          else uploadedPhotos += 1;
        }).catch(function (error) {
          console.error("Photo upload failed:", file.name, error);
          failures.push(file.name);
        });
      });
    }, Promise.resolve()).then(function () {
      photoUploadForm.reset();
      var uploadedLabels = [];
      if (uploadedPhotos) uploadedLabels.push(uploadedPhotos + (uploadedPhotos === 1 ? " photo" : " photos"));
      if (uploadedVideos) uploadedLabels.push(uploadedVideos + (uploadedVideos === 1 ? " video" : " videos"));
      var summary = uploadedLabels.length ? uploadedLabels.join(" and ") + " uploaded." : "No media was uploaded.";
      if (failures.length) summary += " Could not upload: " + failures.join(", ") + ".";
      setStatus(photoUploadStatus, summary);
      return loadGallery();
    }).finally(function () {
      photoUploadSubmit.disabled = false;
    });
  }

  rsvpAttending.addEventListener("change", toggleGuestCount);
  rsvpForm.addEventListener("submit", submitRsvp);
  openInvitationButton.addEventListener("click", openInvitation);
  adminLogin.addEventListener("submit", signIn);
  document.getElementById("admin-signout").addEventListener("click", signOut);
  photoUploadForm.addEventListener("submit", uploadPhotos);
  document.getElementById("gallery-previous").addEventListener("click", function () {
    showGallerySlide(galleryIndex - 1);
  });
  document.getElementById("gallery-next").addEventListener("click", function () {
    showGallerySlide(galleryIndex + 1);
  });
  photoGallery.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft" && galleryFiles.length > 1) {
      showGallerySlide(galleryIndex - 1);
    } else if (event.key === "ArrowRight" && galleryFiles.length > 1) {
      showGallerySlide(galleryIndex + 1);
    }
  });

  updateCountdown();
  window.setInterval(updateCountdown, 1000);
  toggleGuestCount();

  if (!configured) {
    backendNotice.hidden = false;
    setStatus(backendNotice, "RSVPs and prenup photos are being set up. Please check back soon.");
    setStatus(galleryStatus, "The prenup gallery is being set up.");
    rsvpSubmit.disabled = true;
  } else {
    adminAccess.hidden = false;
    loadGallery();
  }
}());
