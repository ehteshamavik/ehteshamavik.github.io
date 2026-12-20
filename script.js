// One cubic curve drives the bars, the line and the ball.
(function () {
  const X0 = 40, Y0 = 330, W = 520, H = 290, N = 16;
  const $ = (id) => document.getElementById(id);
  const svg = $("graph"), ball = $("ball"), toggle = $("toggle");
  const p = [{ x: 0.5, y: 0 }, { x: 0.5, y: 1 }];
  const px = (x) => X0 + x * W, py = (y) => Y0 - y * H;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const cubic = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;

  function ease(x) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (cubic(p[0].x, p[1].x, mid) < x) lo = mid; else hi = mid;
    }
    return cubic(p[0].y, p[1].y, (lo + hi) / 2);
  }

  const step = W / N;
  const bars = Array.from({ length: N }, (_, i) => {
    const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("class", "bar");
    r.setAttribute("x", X0 + i * step + 4);
    r.setAttribute("width", step - 8);
    $("bars").append(r);
    return r;
  });

  function draw() {
    const [a, b] = p;
    $("line").setAttribute("d", `M${px(0)} ${py(0)}C${px(a.x)} ${py(a.y)} ${px(b.x)} ${py(b.y)} ${px(1)} ${py(1)}`);
    p.forEach((pt, i) => {
      const h = $("h" + (i + 1)), arm = $("arm" + (i + 1));
      h.setAttribute("transform", `translate(${px(pt.x)} ${py(pt.y)})`);
      h.setAttribute("aria-valuenow", Math.round(pt.x * 100));
      h.setAttribute("aria-valuetext", `across ${Math.round(pt.x * 100)}%, up ${Math.round(pt.y * 100)}%`);
      arm.setAttribute("x2", px(pt.x));
      arm.setAttribute("y2", py(pt.y));
    });
    bars.forEach((r, i) => {
      const h = Math.max(2, ease((i + 0.5) / N) * H);
      r.setAttribute("y", Y0 - h);
      r.setAttribute("height", h);
    });
  }

  p.forEach((pt, i) => {
    const h = $("h" + (i + 1));
    h.addEventListener("pointerdown", (e) => { h.setPointerCapture(e.pointerId); });
    h.addEventListener("pointermove", (e) => {
      if (!h.hasPointerCapture(e.pointerId)) return;
      const m = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      pt.x = clamp((m.x - X0) / W);
      pt.y = clamp((Y0 - m.y) / H);
      draw();
    });
    h.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      pt.x = clamp(pt.x + d[0] * 0.05);
      pt.y = clamp(pt.y + d[1] * 0.05);
      draw();
    });
  });

  // The ball goes across, waits, then comes back.
  const MOVE = 1500, REST = 500, LOOP = 2 * (MOVE + REST);
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let clock = 0, last = null;
  function frame(now) {
    if (!playing) return;
    if (last !== null) clock = (clock + Math.min(now - last, 100)) % LOOP;
    last = now;
    const half = MOVE + REST, back = clock >= half;
    const v = ease(Math.min(1, (clock % half) / MOVE));
    ball.setAttribute("cx", px(back ? 1 - v : v));
    requestAnimationFrame(frame);
  }
  function label() { toggle.textContent = playing ? "Pause" : "Play"; }
  toggle.addEventListener("click", () => {
    playing = !playing; last = null; label();
    if (playing) requestAnimationFrame(frame);
  });

  draw(); label();
  if (playing) requestAnimationFrame(frame);
})();

// Swap a preview for the YouTube player on click. Without JavaScript the link opens YouTube.
(function () {
  let open = null;
  document.querySelectorAll("a[data-video]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (open) open.frame.replaceWith(open.link);
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + link.dataset.video + "?autoplay=1&playsinline=1&rel=0";
      frame.title = link.getAttribute("aria-label").replace("Play video: ", "");
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      link.replaceWith(frame);
      open = { frame, link };
      frame.focus();
    });
  });
})();
