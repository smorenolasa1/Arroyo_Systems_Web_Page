const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scrollBar = document.querySelector(".scroll-meter span");
const glow = document.querySelector(".cursor-glow");
const revealItems = document.querySelectorAll(".reveal");
const capabilityButtons = document.querySelectorAll(".capability");
const capabilityCopy = document.querySelector(".capability-copy");
const explodedView = document.querySelector("[data-exploded]");
const explodedParts = explodedView ? explodedView.querySelectorAll(".exploded-part") : [];

function updateScrollMeter() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  scrollBar.style.width = `${progress}%`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function updateExplodedView() {
  if (!explodedView) return;

  const rect = explodedView.getBoundingClientRect();
  const travel = rect.height - window.innerHeight;
  const rawProgress = travel > 0 ? (window.innerHeight * 0.18 - rect.top) / travel : 0;
  const progress = clamp(rawProgress, 0, 1);
  const easedProgress = 1 - Math.pow(1 - progress, 3);

  explodedView.style.setProperty("--open", easedProgress.toFixed(3));
  explodedView.style.setProperty("--glow-x", `${28 + easedProgress * 24}%`);
  explodedView.style.setProperty("--stage-shadow", (0.62 - easedProgress * 0.24).toFixed(3));
  explodedView.style.setProperty("--stress-opacity", (0.88 - easedProgress * 0.04).toFixed(3));
  explodedView.style.setProperty("--top-opacity", (0.9 - easedProgress * 0.22).toFixed(3));
  explodedView.style.setProperty("--callout-opacity", easedProgress.toFixed(3));
  explodedView.style.setProperty("--callout-y", `${(1 - easedProgress) * 12}px`);
  explodedView.style.setProperty("--callout-a-left", `${18 + easedProgress * 8}%`);
  explodedView.style.setProperty("--callout-b-right", `${16 - easedProgress * 4}%`);
  explodedView.style.setProperty("--callout-c-left", `${34 + easedProgress * 10}%`);

  explodedParts.forEach((part) => {
    const slide = Number(part.dataset.slide || 0);
    const lift = Number(part.dataset.lift || 0);
    const depth = Number(part.dataset.depth || 0);
    part.style.setProperty("--tx", `${slide * easedProgress}px`);
    part.style.setProperty("--ty", `${lift * easedProgress}px`);
    part.style.setProperty("--tz", `${depth * easedProgress}px`);
    part.style.setProperty("--rx", `${58 - easedProgress * 14}deg`);
    part.style.setProperty("--rz", `${-28 + easedProgress * 15}deg`);
  });
}

function handleScroll() {
  updateScrollMeter();
  updateExplodedView();
}

window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("resize", updateExplodedView);
updateScrollMeter();
updateExplodedView();

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);

revealItems.forEach((item) => observer.observe(item));

capabilityButtons.forEach((button) => {
  button.addEventListener("click", () => {
    capabilityButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    capabilityCopy.textContent = button.dataset.copy;
  });
});

if (!prefersReducedMotion) {
  const tiltItems = document.querySelectorAll("[data-tilt]");
  const magneticItems = document.querySelectorAll(".magnetic");

  window.addEventListener(
    "pointermove",
    (event) => {
      glow.style.opacity = "1";
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
      document.documentElement.style.setProperty("--mx", event.clientX / window.innerWidth);
      document.documentElement.style.setProperty("--my", event.clientY / window.innerHeight);
    },
    { passive: true }
  );

  tiltItems.forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * -10;
      item.style.transform = `perspective(900px) rotateY(${x}deg) rotateX(${y}deg) translateY(-2px)`;
    });

    item.addEventListener("pointerleave", () => {
      item.style.transform = "";
    });
  });

  magneticItems.forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.18;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.18;
      item.style.transform = `translate(${x}px, ${y}px)`;
    });

    item.addEventListener("pointerleave", () => {
      item.style.transform = "";
    });
  });

  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  const points = [];
  let width = 0;
  let height = 0;

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    points.length = 0;

    const count = Math.min(76, Math.floor((width * height) / 15500));
    for (let index = 0; index < count; index += 1) {
      points.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18
      });
    }
  }

  function drawNetwork() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(84, 216, 255, 0.34)";
    ctx.strokeStyle = "rgba(125, 240, 192, 0.13)";

    points.forEach((point, index) => {
      point.x += point.vx;
      point.y += point.vy;

      if (point.x < 0 || point.x > width) point.vx *= -1;
      if (point.y < 0 || point.y > height) point.vy *= -1;

      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.3, 0, Math.PI * 2);
      ctx.fill();

      for (let next = index + 1; next < points.length; next += 1) {
        const other = points[next];
        const distance = Math.hypot(point.x - other.x, point.y - other.y);
        if (distance < 130) {
          ctx.globalAlpha = 1 - distance / 130;
          ctx.beginPath();
          ctx.moveTo(point.x, point.y);
          ctx.lineTo(other.x, other.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    });

    requestAnimationFrame(drawNetwork);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  drawNetwork();
}
