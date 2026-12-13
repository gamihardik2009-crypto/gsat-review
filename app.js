const nominationKey = "gsat:nomination:";
const nominationIdPattern = /^[a-f0-9]{32}$/;
const sampleNomination = {
  sender: "Jamie Reed",
  recipient: "Maya Lane",
  message: "I heard this on a late walk home and thought of you. Here’s a small pocket of quiet for the next time the world feels a little too loud."
};

function isNomination(value) {
  const ranges = { sender: 80, recipient: 80, message: 400 };
  return value && Object.entries(ranges).every(([field, limit]) => {
    const text = value[field];
    return typeof text === "string" && text.trim().length > 0 && text.length <= limit;
  });
}

function createNominationLink(nomination) {
  const { id, sender, recipient, message } = nomination;
  const url = new URL("certificate.html", window.location.href);
  url.searchParams.set("nomination", id);

  // The fragment is read by the browser and carries the note when local storage is empty.
  const bytes = new TextEncoder().encode(JSON.stringify([1, id, sender, recipient, message]));
  const payload = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  url.hash = `note=${payload}`;
  return review.withColor(url.href);
}

function readSharedNomination(id) {
  const payload = new URLSearchParams(window.location.hash.slice(1)).get("note");
  if (!payload || payload.length > 6000 || !/^[A-Za-z0-9_-]+$/.test(payload)) return null;

  try {
    const bytes = Uint8Array.from(atob(payload.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0));
    const [version, linkId, sender, recipient, message] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    const nomination = { sender, recipient, message };
    return version === 1 && linkId === id && isNomination(nomination) ? nomination : null;
  } catch {
    return null;
  }
}

function findNomination(id) {
  if (id === "sample") return sampleNomination;
  if (!nominationIdPattern.test(id)) return null;

  try {
    const stored = JSON.parse(localStorage.getItem(nominationKey + id));
    if (stored?.id === id && isNomination(stored)) return stored;
  } catch {
    // The shared link also works when storage is blocked or the saved record is unreadable.
  }

  return readSharedNomination(id);
}

function initializeReleasePrompt() {
  const prompt = document.getElementById("release-message");
  const link = document.getElementById("release-link");
  const preview = document.getElementById("release-preview");
  const status = document.getElementById("release-status");
  const releaseTime = Date.parse(release.releaseAt);
  const phase = new URLSearchParams(location.search).get("release");
  const override = release.demo && (phase === "before" || phase === "after");

  function updatePrompt() {
    const remaining = releaseTime - Date.now();
    const released = override ? phase === "after" : remaining <= 0;
    const url = released ? release.streamUrl : release.preSaveUrl;
    const action = released ? "Stream" : "Pre-save";

    prompt.textContent = released
      ? "Listen to the song that inspired this"
      : "Pre-save the song that inspired this";
    const hasLink = /^https?:\/\//i.test(url);
    link.hidden = !hasLink;
    preview.hidden = hasLink;
    if (hasLink) link.href = url;
    const control = hasLink ? link : preview;
    control.querySelector("[data-release-label]").textContent = action + " " + release.title;
    status.textContent = "";
    preview.onclick = () => {
      status.textContent = released
        ? "Streaming isn’t available yet. You can play the preview below."
        : "Pre-save isn’t available yet. You can play the preview below.";
    };

    // Recheck long waits in chunks within the browser's setTimeout limit.
    if (remaining > 0 && !override) {
      window.setTimeout(updatePrompt, Math.min(remaining, 2147483647));
    }
  }

  updatePrompt();
}

function initializeForm(form) {
  const { sender, recipient, message, email } = form.elements;
  const fields = [sender, recipient, message, email];
  const messageCount = document.getElementById("message-count");
  const formView = document.getElementById("form-view");
  const shareView = document.getElementById("share-view");
  const linkField = document.getElementById("share-url");
  const copyStatus = document.getElementById("copy-status");
  const openCertificate = document.getElementById("open-certificate");
  const releaseStatus = document.getElementById("release-status");
  const missingMessages = {
    sender: "Enter your name.",
    recipient: "Enter the recipient’s name.",
    message: "Write a short message for the recipient."
  };

  function validate(field) {
    const value = field.value.trim();
    const error = document.getElementById(`${field.id}-error`);
    let feedback = "";

    if (field.required && !value) {
      feedback = missingMessages[field.name];
    } else if (field.validity.typeMismatch) {
      feedback = "Enter an email address like you@example.com.";
    } else if (value.length > field.maxLength) {
      feedback = `Use ${field.maxLength} characters or fewer.`;
    }

    error.textContent = feedback;
    error.hidden = !feedback;
    if (feedback) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    return !feedback;
  }

  function selectLink() {
    linkField.focus();
    linkField.select();
  }

  for (const field of fields) {
    field.addEventListener("input", () => {
      if (field.hasAttribute("aria-invalid")) validate(field);
    });
  }

  message.addEventListener("input", () => {
    messageCount.textContent = message.value.length;
  });

  function showShare(nomination) {
    const link = createNominationLink(nomination);
    const shareRecipient = document.getElementById("share-recipient");
    shareRecipient.textContent = nomination.recipient;
    shareRecipient.dir = "auto";
    linkField.value = link;
    openCertificate.href = link;
    formView.hidden = true;
    shareView.hidden = false;
    shareView.parentElement.setAttribute("aria-labelledby", "share-title");
    document.getElementById("share-title").focus();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    const randomBytes = crypto.getRandomValues(new Uint8Array(16));
    const id = Array.from(randomBytes, byte => byte.toString(16).padStart(2, "0")).join("");
    const nomination = {
      id,
      sender: sender.value.trim(),
      recipient: recipient.value.trim(),
      message: message.value.trim()
    };

    try {
      localStorage.setItem(nominationKey + id, JSON.stringify(nomination));
    } catch {
      // The portable link remains usable without local storage.
    }

    showShare(nomination);
  });

  linkField.addEventListener("click", selectLink);

  document.getElementById("copy-link").addEventListener("click", async () => {
    const link = linkField.value;
    let copied = false;
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch {
      // Some browsers and demo hosts require the document-level clipboard fallback.
    }

    if (shareView.hidden || linkField.value !== link) return;

    if (!copied) {
      selectLink();
      try {
        copied = document.execCommand("copy");
      } catch {
        // The selected URL can still be copied using the browser or keyboard.
      }
    }
    copyStatus.textContent = copied ? "Link copied." : "Link selected. Copy it from the field above.";
  });

  document.getElementById("start-over").addEventListener("click", () => {
    form.reset();
    messageCount.textContent = "0";
    copyStatus.textContent = "";
    if (releaseStatus) releaseStatus.textContent = "";
    linkField.value = "";
    openCertificate.removeAttribute("href");
    shareView.hidden = true;
    formView.hidden = false;
    formView.parentElement.setAttribute("aria-labelledby", "form-title");
    sender.focus();
  });

  if (releaseStatus) initializeReleasePrompt();
  const draft = review.takeDraft();
  if (draft) {
    for (const field of fields) field.value = draft[field.name] || "";
    messageCount.textContent = message.value.length;
    if (draft.ready && nominationIdPattern.test(draft.id) && isNomination(draft)) {
      showShare(draft);
    }
  }
  form.querySelector('button[type="submit"]').disabled = false;
}

function renderCertificate(certificate) {
  const id = new URLSearchParams(window.location.search).get("nomination");
  const nomination = findNomination(id);
  const emptyState = document.getElementById("empty-state");

  if (!nomination) {
    document.getElementById("empty-message").textContent = id
      ? "Check that you have the complete link, or ask the sender to share it again."
      : "Open the link from the person who sent you a song to see your certificate.";
    document.title = "Nomination unavailable · Good Songs Are Therapy";
    certificate.querySelector("audio").pause();
  } else {
    for (const field of ["recipient", "sender", "message"]) {
      document.getElementById(`certificate-${field}`).textContent = nomination[field];
    }
    document.getElementById("certificate-recipient").classList.toggle("long-name", nomination.recipient.length > 20);
    document.title = `A music prescription for ${nomination.recipient} · Good Songs Are Therapy`;
  }

  certificate.hidden = !nomination;
  emptyState.hidden = Boolean(nomination);
}

function initializePlayer(player) {
  const audio = player.querySelector("audio");
  if (review.version === "v3") {
    audio.src = release.audio;
    player.querySelector("[data-track-title]").textContent = release.title;
    player.querySelector(".demo-label").hidden = !release.demo;
  }
  const button = player.querySelector("[data-play]");
  const buttonText = button.querySelector("[data-play-text]");
  const status = player.querySelector("[data-audio-status]");

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    player.classList.toggle("is-playing", playing);
    const labels = (buttonText || button).dataset;
    const label = playing ? labels.pauseLabel : labels.playLabel;
    if (buttonText) buttonText.textContent = label;
    else button.setAttribute("aria-label", label);
  }

  button.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }

    status.textContent = "";
    status.classList.add("visually-hidden");
    try {
      await audio.play();
    } catch (error) {
      if (error.name === "AbortError") return;
      status.textContent = "Playback failed. Try pressing play again.";
      status.classList.remove("visually-hidden");
    }
  });

  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, updateButton);
}

const form = document.getElementById("nomination-form");
const certificate = document.getElementById("certificate");
document.querySelectorAll("[data-artist]").forEach(element => {
  element.textContent = release.artist;
});
if (form) initializeForm(form);
if (certificate) {
  renderCertificate(certificate);
  window.addEventListener("hashchange", () => renderCertificate(certificate));
}
document.querySelectorAll("[data-player]").forEach(initializePlayer);
