{
  const nav = document.querySelector(".nav");
  const menu = document.querySelector(".menu");
  const closeMenu = () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  };

  const handleScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  menu.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(isOpen));
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest(".links a")) {
      closeMenu();
    }
  });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menu.focus();
    }
  });

  // Copy buttons are added here, so that none shows when scripts are off.
  for (const block of document.querySelectorAll(".command")) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Copy";
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(
          block.querySelector("pre").textContent.trim()
        );
        button.textContent = "Copied";
      } catch {
        getSelection().selectAllChildren(block.querySelector("pre"));
        button.textContent = "Selected";
      }
      setTimeout(() => (button.textContent = "Copy"), 2000);
    });
    block.append(button);
  }

  const video = document.querySelector(".film video");
  if (video) {
    const button = document.querySelector(".film button");
    const update = () => (button.textContent = video.paused ? "Play" : "Pause");
    button.hidden = false;
    video.addEventListener("play", update);
    video.addEventListener("pause", update);
    button.addEventListener("click", () =>
      video.paused ? video.play().catch(update) : video.pause()
    );
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.play().catch(update);
    }
    update();
  }

  const tabs = [...document.querySelectorAll("[role=tab]")];
  const selectTab = (selected) => {
    for (const tab of tabs) {
      const isSelected = tab === selected;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden =
        !isSelected;
    }
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) {
        const next = tabs[(index + step + tabs.length) % tabs.length];
        selectTab(next);
        next.focus();
      }
    });
  });

  const contents = document.querySelector("details.side");
  if (contents) {
    const wide = matchMedia("(min-width: 901px)");
    const updateContents = () => (contents.open = wide.matches);
    wide.addEventListener("change", updateContents);
    updateContents();

    const links = new Map(
      [...contents.querySelectorAll("a")].map((link) => [link.hash, link])
    );
    contents.addEventListener("click", (event) => {
      if (event.target.closest("a") && !wide.matches) {
        contents.open = false;
      }
    });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            links.forEach((link) => link.removeAttribute("aria-current"));
            links
              .get(`#${entry.target.id}`)
              ?.setAttribute("aria-current", "true");
          }
        }
      },
      { rootMargin: "-90px 0px -75% 0px" }
    );
    document
      .querySelectorAll(".prose section[id]")
      .forEach((section) => observer.observe(section));
  }
}
