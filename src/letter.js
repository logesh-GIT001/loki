import { gsap } from "gsap";
import { drawDove } from "./dove.js";

/*
 * Letter flow: write -> seal -> "Send by dove".
 * The message is posted to FormSubmit, which emails it to the address below.
 * After the first message, FormSubmit sends that address an activation link and
 * a random alias. Put the alias here to keep the address out of the source.
 */
const DELIVERY = "https://formsubmit.co/ajax/logesh.spy@gmail.com";
const TIMEOUT_MS = 20000;

async function deliver({ name, email, message, trap }) {
  const abort = new AbortController();
  const timer = window.setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(DELIVERY, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        email,
        message,
        _subject: `Portfolio letter from ${name}`,
        _template: "table",
        _honey: trap,
      }),
      signal: abort.signal,
    });
    const result = await response.json().catch(() => ({}));
    // FormSubmit answers 200 with success "false" when it did not deliver.
    if (!response.ok || String(result.success) !== "true") {
      throw new Error(result.message || `Delivery failed (${response.status})`);
    }
  } finally {
    window.clearTimeout(timer);
  }
}

/* Flies one dove across the page: in from the right, pick up, away to the left. */
function flyDove(envelope) {
  const canvas = document.createElement("canvas");
  canvas.className = "flock";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const scrollStart = window.scrollY;
  const rect = envelope.getBoundingClientRect();
  const size = Math.max(150, Math.min(250, rect.width * 0.55));
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  // The letter hangs about 0.6 body units under the dove.
  const hover = { x: cx, y: cy - size * 0.6 };
  const bird = {
    x: width + size * 1.4,
    y: Math.max(size * 0.75, hover.y - size * 1.3),
    size,
    pitch: 0.05,
    rate: 11,
    spread: 0.75,
    reach: 0,
    fan: 0,
    alpha: 1,
    letter: false,
  };
  let beat = 0;
  let swing = 0;
  let swingSpeed = 0;
  let lastX = bird.x;

  const render = (time, delta) => {
    const dt = Math.min(0.05, delta / 1000);
    beat = (beat + bird.rate * dt) % (Math.PI * 2);
    // The letter is a damped pendulum driven by the dove's own movement.
    const pull = Math.max(-1, Math.min(1, (lastX - bird.x) / Math.max(dt, 0.001) / 900));
    lastX = bird.x;
    swingSpeed += (-(swing + pull * 0.6) * 38 - swingSpeed * 4) * dt;
    swing += swingSpeed * dt;

    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = bird.alpha;
    drawDove(ctx, bird.x, bird.y - (window.scrollY - scrollStart), bird.size, {
      beat,
      swing,
      pitch: bird.pitch,
      spread: bird.spread,
      reach: bird.reach,
      fan: bird.fan,
      letter: bird.letter,
    });
    ctx.globalAlpha = 1;
  };
  gsap.ticker.add(render);

  return new Promise((resolve) => {
    gsap
      .timeline({
        onComplete: () => {
          gsap.ticker.remove(render);
          window.removeEventListener("resize", resize);
          canvas.remove();
          resolve();
        },
      })
      // Glide in, then flare the wings and tail to brake.
      .to(bird, { x: hover.x + size * 0.25, duration: 1.9, ease: "power2.out" }, 0)
      .to(bird, { y: hover.y - size * 0.12, duration: 1.9, ease: "sine.inOut" }, 0)
      .to(bird, { pitch: 0.62, fan: 1, spread: 1.05, rate: 17, duration: 0.8, ease: "sine.inOut" }, 1.05)
      .to(bird, { reach: 1, duration: 0.5, ease: "power2.out" }, 1.5)
      // Settle over the envelope and take the ribbon.
      .to(bird, { x: hover.x, y: hover.y, duration: 0.6, ease: "sine.inOut" }, 1.9)
      .to(envelope, { scale: (size * 0.5) / rect.width, duration: 0.6, ease: "power2.inOut" }, 1.9)
      .add(() => {
        bird.letter = true;
        gsap.set(envelope, { opacity: 0 });
      }, 2.5)
      .to(bird, { y: hover.y + size * 0.07, duration: 0.24, ease: "sine.out" }, 2.5)
      // Climb away into the dark.
      .to(bird, { pitch: 0.3, fan: 0.2, rate: 13, duration: 0.9, ease: "sine.inOut" }, 2.8)
      .to(bird, { x: Math.max(-size, hover.x - Math.max(width * 0.62, 420)), duration: 2.7, ease: "power1.in" }, 2.74)
      .to(bird, { y: -size * 0.4, duration: 2.7, ease: "sine.in" }, 2.74)
      .to(bird, { size: size * 0.42, duration: 2.7, ease: "power1.in" }, 2.74)
      .to(bird, { alpha: 0, duration: 0.5, ease: "none" }, 4.94);
  });
}

export function initLetter({ reduced, finePointer }) {
  const find = (name) => document.querySelector(`[data-letter-${name}]`);
  const scene = find("scene");
  const form = find("form");
  if (!scene || !form) return;

  const stage = find("stage");
  const card = find("card");
  const envelope = find("envelope");
  const sealed = find("sealed");
  const panel = find("success");
  const error = find("error");
  const title = find("title");
  const status = find("status");
  const actions = find("actions");
  const retry = find("retry");
  const draft = find("draft");
  const again = find("again");
  const release = find("release");
  const seal = envelope.querySelector(".envelope-seal");
  const { name, email, message, _honey: trap } = form.elements;
  let busy = false;
  let mark = null;

  if (finePointer && !reduced) {
    gsap.set(card, { transformPerspective: 1000 });
    const rotateX = gsap.quickTo(card, "rotationX", { duration: 0.7, ease: "power3" });
    const rotateY = gsap.quickTo(card, "rotationY", { duration: 0.7, ease: "power3" });
    stage.addEventListener("mousemove", (event) => {
      if (busy || scene.classList.contains("is-sealed")) return;
      const rect = stage.getBoundingClientRect();
      rotateX(-((event.clientY - rect.top) / rect.height - 0.5) * 7);
      rotateY(((event.clientX - rect.left) / rect.width - 0.5) * 9);
    });
    stage.addEventListener("mouseleave", () => {
      if (busy || scene.classList.contains("is-sealed")) return;
      rotateX(0);
      rotateY(0);
    });
  }

  const clearError = () => {
    error.textContent = "";
    scene.classList.remove("is-error");
    [name, email, message].forEach((field) => field.removeAttribute("aria-invalid"));
  };

  const findIssue = () => {
    if (name.value.trim().length < 2) return [name, "Add your name to the letter."];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      return [email, email.value.trim() ? "That email doesn't look right." : "Add your email so I can reply."];
    }
    if (message.value.trim().length < 8) return [message, "Give the note a little more detail."];
    return null;
  };

  const showPanel = (state) => {
    const first = name.value.trim().split(/\s+/)[0];
    const copy = {
      sending: ["On its way.", "The dove is in the air. Hold on a moment."],
      sent: ["Delivered.", `Thank you, ${first}. Your letter is in my inbox and I'll reply to ${email.value.trim()}.`],
      failed: ["The dove came back.", "Your letter couldn't be delivered just now, and nothing you wrote is lost. Try again, or send it from your own email app."],
    }[state];
    title.textContent = copy[0];
    status.textContent = copy[1];
    actions.hidden = state === "sending";
    retry.hidden = state !== "failed";
    draft.hidden = state !== "failed";
    again.textContent = state === "failed" ? "Edit the letter" : "Write another";
    panel.setAttribute("aria-hidden", "false");
    panel.inert = false;
    scene.classList.add("is-delivered");
  };

  const reopen = ({ clear }) => {
    mark?.kill();
    scene.classList.remove("is-sealing", "is-sealed", "is-ready", "is-delivered", "is-error");
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    sealed.inert = true;
    form.inert = false;
    busy = false;
    if (clear) form.reset();
    clearError();
    gsap.set([card, envelope, seal], { clearProps: "transform,opacity" });
    if (finePointer && !reduced) gsap.set(card, { transformPerspective: 1000 });
    (clear ? name : message).focus({ preventScroll: true });
  };

  const ready = () => {
    busy = false;
    scene.classList.add("is-ready");
    sealed.inert = false;
    release.focus({ preventScroll: true });
  };

  form.addEventListener("input", () => error.textContent && clearError());

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;
    const issue = findIssue();
    if (issue) {
      const [field, text] = issue;
      clearError();
      error.textContent = text;
      scene.classList.add("is-error");
      field.setAttribute("aria-invalid", "true");
      field.focus({ preventScroll: true });
      if (!reduced) gsap.fromTo(card, { x: -6 }, { x: 0, duration: 0.55, ease: "elastic.out(1, 0.32)" });
      return;
    }

    clearError();
    busy = true;
    form.inert = true;
    const lift = () => -(scene.clientHeight * 0.44 - envelope.offsetHeight / 2 - 10);
    // The envelope settles at 56% of the scene; the buttons sit just under it.
    sealed.style.top = `${scene.clientHeight * 0.56 + envelope.offsetHeight / 2 + 28}px`;
    if (reduced) {
      scene.classList.add("is-sealed");
      gsap.set(envelope, { y: lift() });
      ready();
      return;
    }

    scene.classList.add("is-sealing");
    mark = gsap
      .timeline({ onComplete: ready })
      .to(card, { rotationX: 0, rotationY: 0, duration: 0.2 })
      .to(card, { y: 230, scale: 0.8, duration: 0.8, ease: "power3.in" })
      .to(card, { opacity: 0, duration: 0.25 }, "-=0.25")
      .add(() => scene.classList.add("is-sealed"), "-=0.05")
      .to(envelope, { y: lift, duration: 0.9, ease: "power3.inOut" }, "+=0.35")
      .fromTo(
        seal,
        { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 2.4, rotation: -30, opacity: 0 },
        { scale: 1, rotation: -7, opacity: 1, duration: 0.4, ease: "power4.in" },
        "-=0.15",
      )
      .to(envelope, { scale: 0.97, duration: 0.08, yoyo: true, repeat: 1 });
  });

  const send = async () => {
    if (busy) return;
    busy = true;
    sealed.inert = true;
    scene.classList.remove("is-ready");
    const note = {
      name: name.value.trim(),
      email: email.value.trim(),
      message: message.value.trim(),
      trap: trap.value,
    };
    const body = `From: ${note.name}\nEmail: ${note.email}\n\n${note.message}`;
    draft.href = `mailto:logesh.spy@gmail.com?subject=${encodeURIComponent(`A letter from ${note.name}`)}&body=${encodeURIComponent(body)}`;

    // Post straight away; the flight covers the wait.
    const posted = deliver(note).then(
      () => "sent",
      (reason) => {
        console.warn("Letter not delivered:", reason.message);
        return "failed";
      },
    );
    if (!reduced && !scene.classList.contains("is-delivered")) await flyDove(envelope);
    showPanel("sending");
    showPanel(await posted);
    busy = false;
    (retry.hidden ? again : retry).focus({ preventScroll: true });
  };

  release.addEventListener("click", send);
  retry.addEventListener("click", send);
  find("edit").addEventListener("click", () => reopen({ clear: false }));
  again.addEventListener("click", () => reopen({ clear: retry.hidden }));
}
