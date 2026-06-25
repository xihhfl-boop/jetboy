const STORAGE_KEY = "jetboy.memorial.messages";
const API_URL = "/api/messages";
let usingApi = window.location.protocol.startsWith("http");

const seedMessages = [
  {
    name: "Jet Boy Fan",
    text: "谢谢 Branden Nadon 把 Nathan 演得那么真实。愿这部电影继续被人看见。",
    date: "2026-06-25",
  },
  {
    name: "Shaaky",
    text: "以 Jet Boy 纪念你，也祝福 Dave Schultz。电影留下的温柔不会消失。",
    date: "2026-06-25",
  },
];

const form = document.querySelector("#message-form");
const list = document.querySelector("#message-list");
const nameInput = document.querySelector("#name");
const messageInput = document.querySelector("#message");

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });
}

function getLocalMessages() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return seedMessages;
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : seedMessages;
  } catch {
    return seedMessages;
  }
}

function saveLocalMessages(messages) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

async function getMessages() {
  if (usingApi) {
    try {
      const response = await fetch(API_URL);
      if (response.ok) {
        return await response.json();
      }
    } catch {
      usingApi = false;
    }
  }

  return getLocalMessages();
}

async function saveMessage(message) {
  if (usingApi) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message),
      });

      if (response.ok) {
        return await response.json();
      }
    } catch {
      usingApi = false;
    }
  }

  const messages = getLocalMessages();
  messages.unshift(message);
  const limited = messages.slice(0, 80);
  saveLocalMessages(limited);
  return limited;
}

async function renderMessages() {
  const messages = await getMessages();

  if (messages.length === 0) {
    list.innerHTML = '<div class="empty-state">还没有留言。第一句话可以从你这里开始。</div>';
    return;
  }

  list.innerHTML = messages
    .map(
      (message) => `
        <article class="message-card">
          <div class="message-meta">
            <span class="message-name">${escapeHtml(message.name)}</span>
            <time>${escapeHtml(message.date)}</time>
          </div>
          <p>${escapeHtml(message.text)}</p>
        </article>
      `,
    )
    .join("");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const text = messageInput.value.trim();

  if (!name || !text) {
    return;
  }

  const today = new Date();
  const date = today.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  saveMessage({ name, text, date }).then(() => {
    form.reset();
    renderMessages();
  });
});

renderMessages();

const motionTargets = [
  ...document.querySelectorAll(
    ".section-heading, .copy-block, .portrait-panel, .director-layout > *, .cover-grid figure, .gallery-strip img, .message-intro, .message-form, .message-list",
  ),
];

motionTargets.forEach((element, index) => {
  element.classList.add("reveal");
  element.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 80}ms`);
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.18,
    rootMargin: "0px 0px -8% 0px",
  },
);

document.querySelectorAll(".section-band").forEach((section) => {
  revealObserver.observe(section);
});

motionTargets.forEach((element) => {
  revealObserver.observe(element);
});

const header = document.querySelector(".site-header");
const heroImage = document.querySelector(".hero-bg");
let ticking = false;

function updateScrollMotion() {
  const scrollY = window.scrollY || 0;

  header.classList.toggle("scrolled", scrollY > 18);

  if (heroImage) {
    const shift = Math.min(scrollY * 0.08, 44);
    heroImage.style.setProperty("--hero-shift", `${shift}px`);
  }

  ticking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollMotion);
      ticking = true;
    }
  },
  { passive: true },
);

updateScrollMotion();
