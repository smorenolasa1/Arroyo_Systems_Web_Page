const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scrollBar = document.querySelector(".scroll-meter span");
const glow = document.querySelector(".cursor-glow");
const revealItems = document.querySelectorAll(".reveal");
const capabilityButtons = document.querySelectorAll(".capability");
const capabilityCopy = document.querySelector(".capability-copy");
const heroPart = document.querySelector("[data-hero-part]");
const heroPanel = document.querySelector(".hero-visual-shell");

function updateScrollMeter() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  scrollBar.style.width = `${progress}%`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function viewOpacity(progress, center, spread) {
  return clamp(1 - Math.abs(progress - center) / spread, 0, 1);
}

function updateHeroPart() {
  if (!heroPart) return;

  const hero = document.querySelector(".hero");
  const heroStart = hero.offsetTop;
  const travel = Math.max(hero.offsetHeight - window.innerHeight * 0.48, 1);
  const progress = clamp((window.scrollY - heroStart) / travel, 0, 1);
  const viewProgress = clamp(progress * 0.96, 0, 1);

  heroPart.style.setProperty("--view-front", viewOpacity(viewProgress, 0, 0.32).toFixed(3));
  heroPart.style.setProperty("--view-side", viewOpacity(viewProgress, 0.36, 0.3).toFixed(3));
  heroPart.style.setProperty("--view-top", viewOpacity(viewProgress, 0.68, 0.3).toFixed(3));
  heroPart.style.setProperty("--view-iso", viewOpacity(viewProgress, 0.98, 0.34).toFixed(3));
  heroPart.style.setProperty("--part-x", `${(progress - 0.5) * 24}px`);
  heroPart.style.setProperty("--part-y", `${42 + progress * 54 + Math.sin(progress * Math.PI) * 10}px`);
  heroPart.style.setProperty("--part-rotate", `${-1 + progress * 3}deg`);
  heroPart.style.setProperty("--part-scale", `${0.94 + Math.sin(progress * Math.PI) * 0.04}`);

  if (heroPanel) {
    heroPanel.style.setProperty("--hero-panel-y", `${progress * Math.min(window.innerHeight * 1.05, 760)}px`);
  }
}

function handleScroll() {
  updateScrollMeter();
  updateHeroPart();
}

window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("resize", updateHeroPart);
updateScrollMeter();
updateHeroPart();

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
