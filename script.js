const siteConfig = window.SITE_CONFIG || {};

const body = document.body;
const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.querySelector(".nav-menu");
const messengerLinks = document.querySelectorAll("[data-telegram-link]");
const whatsappLinks = document.querySelectorAll("[data-whatsapp-link]");
const telegramLabels = document.querySelectorAll("[data-telegram-label]");
const whatsappLabels = document.querySelectorAll("[data-whatsapp-label]");
const emailLinks = document.querySelectorAll("[data-email-link]");
const emailLabels = document.querySelectorAll("[data-email-label]");
const leadForms = document.querySelectorAll(".lead-form");
const floatingBar = document.querySelector(".floating-bar");
const currentPage = body.dataset.page || "home";

function closeNavMenu() {
  if (!navToggle || !navMenu) {
    return;
  }

  navMenu.classList.remove("is-open");
  navToggle.classList.remove("is-open");
  body.classList.remove("menu-open");
}

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const nextState = !navMenu.classList.contains("is-open");
    navMenu.classList.toggle("is-open", nextState);
    navToggle.classList.toggle("is-open", nextState);
    body.classList.toggle("menu-open", nextState);
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeNavMenu);
  });
}

function syncHeaderState() {
  if (!siteHeader) {
    return;
  }

  siteHeader.classList.toggle("is-scrolled", window.scrollY > 18);
}

window.addEventListener("scroll", syncHeaderState, { passive: true });
syncHeaderState();

function buildTelegramLink() {
  if (!siteConfig.telegramUsername || siteConfig.telegramUsername === "your_telegram") {
    return "contacts.html#contact-form";
  }

  return `https://t.me/${siteConfig.telegramUsername.replace("@", "")}`;
}

function buildWhatsAppLink(message = "Здравствуйте! Хочу получить консультацию по услугам в Польше.") {
  if (!siteConfig.whatsappNumber || siteConfig.whatsappNumber === "48000000000") {
    return "contacts.html#contact-form";
  }

  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

messengerLinks.forEach((link) => {
  link.href = buildTelegramLink();
});

whatsappLinks.forEach((link) => {
  const serviceLabel = link.dataset.package || link.dataset.service || "консультация";
  link.href = buildWhatsAppLink(`Здравствуйте! Интересует пакет или услуга: ${serviceLabel}.`);
});

telegramLabels.forEach((label) => {
  label.textContent = siteConfig.telegramUsername
    ? `@${siteConfig.telegramUsername.replace("@", "")}`
    : "@your_telegram";
});

whatsappLabels.forEach((label) => {
  label.textContent =
    !siteConfig.whatsappNumber || siteConfig.whatsappNumber === "48000000000"
      ? "+48 000 000 000"
      : `+${siteConfig.whatsappNumber}`;
});

emailLinks.forEach((link) => {
  const email = siteConfig.primaryEmail || "hello@example.com";
  link.href = `mailto:${email}`;
});

emailLabels.forEach((label) => {
  label.textContent = siteConfig.primaryEmail || "hello@example.com";
});

function collectSource() {
  const params = new URLSearchParams(window.location.search);
  return params.get("utm_source") || params.get("source") || document.referrer || "direct";
}

async function submitLead(lead) {
  if (!siteConfig.crmWebhookUrl) {
    const queue = JSON.parse(localStorage.getItem("leadQueue") || "[]");
    queue.push({
      ...lead,
      savedAt: new Date().toISOString(),
    });
    localStorage.setItem("leadQueue", JSON.stringify(queue));
    return { ok: true, mode: "local" };
  }

  const response = await fetch(siteConfig.crmWebhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(lead),
  });

  if (!response.ok) {
    throw new Error("CRM request failed");
  }

  return { ok: true, mode: "crm" };
}

leadForms.forEach((form) => {
  const status = form.querySelector(".form-status");
  const packageField = form.querySelector('input[name="package"]');
  const serviceField = form.querySelector('input[name="service"]');
  const sourceField = form.querySelector('input[name="source"]');

  if (packageField && form.dataset.package) {
    packageField.value = form.dataset.package;
  }

  if (serviceField && form.dataset.service) {
    serviceField.value = form.dataset.service;
  }

  if (sourceField) {
    sourceField.value = collectSource();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    const lead = {
      name: String(formData.get("name") || "").trim(),
      contact: String(formData.get("contact") || "").trim(),
      package: String(formData.get("package") || "").trim(),
      service: String(formData.get("service") || "").trim(),
      source: String(formData.get("source") || "").trim() || collectSource(),
      page: currentPage,
      note: String(formData.get("note") || "").trim(),
      submittedAt: new Date().toISOString(),
    };

    if (!lead.name || !lead.contact) {
      status.textContent = "Заполните имя и контакт, чтобы мы могли связаться с вами.";
      status.dataset.state = "error";
      return;
    }

    submitButton.disabled = true;
    status.textContent = "Отправляем заявку...";
    status.dataset.state = "loading";

    try {
      const result = await submitLead(lead);
      form.reset();

      if (packageField && form.dataset.package) {
        packageField.value = form.dataset.package;
      }

      if (serviceField && form.dataset.service) {
        serviceField.value = form.dataset.service;
      }

      if (sourceField) {
        sourceField.value = collectSource();
      }

      status.dataset.state = "success";
      status.textContent =
        result.mode === "crm"
          ? "Заявка отправлена. Мы свяжемся с вами в ближайшее время."
          : "Форма готова. Пока CRM не подключена, заявка сохранена локально для теста.";
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = "Не удалось отправить заявку. Напишите нам в Telegram или WhatsApp.";
    } finally {
      submitButton.disabled = false;
    }
  });
});

function setupFloatingBar() {
  if (!floatingBar) {
    return;
  }

  const links = Array.from(floatingBar.querySelectorAll(".floating-link"));
  if (!links.length) {
    return;
  }

  const actions = document.createElement("div");
  actions.className = "floating-actions";
  links.forEach((link) => actions.appendChild(link));

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "floating-toggle";
  toggle.setAttribute("aria-label", "Открыть быстрые действия");
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = "<span>?</span>";

  floatingBar.appendChild(actions);
  floatingBar.appendChild(toggle);

  function closeFloatingBar() {
    floatingBar.classList.remove("is-open");
    body.classList.remove("floating-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", () => {
    const nextState = !floatingBar.classList.contains("is-open");
    floatingBar.classList.toggle("is-open", nextState);
    body.classList.toggle("floating-open", nextState);
    toggle.setAttribute("aria-expanded", String(nextState));
  });

  actions.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeFloatingBar);
  });

  document.addEventListener("click", (event) => {
    if (!floatingBar.contains(event.target)) {
      closeFloatingBar();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 640) {
      closeFloatingBar();
    }
  });
}

function setupRevealAnimations() {
  const groupSelectors = [
    ".hero-main > *",
    ".hero-trust-grid > *",
    ".hero-side-panel > *",
    ".hero-side-stack > *",
    ".page-intro .container > *",
    ".section-head > *",
    ".cards-grid > *",
    ".package-grid > *",
    ".testimonial-grid > *",
    ".services-grid > *",
    ".faq-grid > *",
    ".stat-grid > *",
    ".hero-metrics > *",
    ".process-list > *",
    ".results-list > *",
    ".contact-links > *",
    ".lead-form > *",
    ".footer-box > *",
    ".two-column > *",
    ".split-grid > *",
    ".contact-grid > *",
  ];

  const standaloneSelectors = [
    ".cta-band",
    ".panel",
    ".form-card",
    ".metric-card",
    ".contact-pill",
    ".feature-card",
    ".package-card",
    ".quote-card",
    ".card",
  ];

  const targets = [];
  const seen = new Set();

  function registerTarget(element, delay, duration = "0.8s") {
    if (!element || seen.has(element)) {
      return;
    }

    seen.add(element);
    element.setAttribute("data-reveal", "");
    const extraDelay = element.matches(".hero-note, .section-lead, .page-intro p") ? 200 : 0;
    element.style.setProperty("--reveal-delay", `${delay + extraDelay}ms`);
    element.style.setProperty("--reveal-duration", duration);
    targets.push(element);
  }

  groupSelectors.forEach((selector) => {
    const elements = Array.from(document.querySelectorAll(selector));
    elements.forEach((element, index) => {
      const duration =
        element.closest(".hero-main") || element.closest(".hero-side-panel") || element.closest(".hero-side-stack") || element.closest(".page-intro")
          ? "0.9s"
          : "0.8s";
      registerTarget(element, index * 100, duration);
    });
  });

  standaloneSelectors.forEach((selector) => {
    Array.from(document.querySelectorAll(selector)).forEach((element) => {
      registerTarget(element, 0, "0.8s");
    });
  });

  const immediate = document.querySelectorAll(
    ".hero-main > *, .hero-trust-grid > *, .hero-side-panel > *, .hero-side-stack > *, .page-intro .container > *"
  );
  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      immediate.forEach((element) => {
        element.classList.add("is-visible");
      });
    }, 60);
  });

  if (!("IntersectionObserver" in window)) {
    targets.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.14,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  targets.forEach((element) => {
    if (!element.classList.contains("is-visible")) {
      observer.observe(element);
    }
  });
}

function setupSectionDepth() {
  const sections = Array.from(document.querySelectorAll(".hero, .section, .page-intro"));
  if (!sections.length) {
    return;
  }

  sections[0]?.classList.add("is-inview");

  if (!("IntersectionObserver" in window)) {
    sections.forEach((section) => section.classList.add("is-inview"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-inview");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -10% 0px",
    }
  );

  sections.forEach((section) => {
    if (!section.classList.contains("is-inview")) {
      observer.observe(section);
    }
  });
}

function setupPackageCards() {
  const cards = Array.from(document.querySelectorAll("[data-package-card]"));
  if (!cards.length) {
    return;
  }

  function closeCard(card) {
    const button = card.querySelector("[data-package-toggle]");
    const detail = card.querySelector("[data-package-detail]");
    if (!button || !detail) {
      return;
    }

    card.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    detail.style.maxHeight = "0px";

    window.setTimeout(() => {
      if (!card.classList.contains("is-open")) {
        detail.hidden = true;
      }
    }, 560);
  }

  function openCard(card) {
    const button = card.querySelector("[data-package-toggle]");
    const detail = card.querySelector("[data-package-detail]");
    if (!button || !detail) {
      return;
    }

    cards.forEach((item) => {
      if (item !== card) {
        closeCard(item);
      }
    });

    detail.hidden = false;
    card.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    detail.style.maxHeight = `${detail.scrollHeight}px`;
  }

  cards.forEach((card, index) => {
    card.style.setProperty("--reveal-delay", `${index * 110}ms`);

    const button = card.querySelector("[data-package-toggle]");
    const detail = card.querySelector("[data-package-detail]");

    if (detail) {
      detail.hidden = true;
      detail.style.maxHeight = "0px";
    }

    if (!button) {
      return;
    }

    button.addEventListener("click", () => {
      const isOpen = card.classList.contains("is-open");
      if (isOpen) {
        closeCard(card);
        return;
      }

      openCard(card);
    });
  });

  if ("IntersectionObserver" in window) {
    const focusObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-focused", entry.isIntersecting);
        });
      },
      {
        threshold: 0.45,
      }
    );

    cards.forEach((card) => focusObserver.observe(card));
  }
}

setupFloatingBar();
setupRevealAnimations();
setupSectionDepth();
setupPackageCards();
