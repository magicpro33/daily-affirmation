(function () {
  const data = window.LUMEN_DATA;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ids = [
    "today-date", "greeting", "hero-line", "tease-tag", "tease-title",
    "lamp-move", "lamp-still", "lamp-nourish", "charge-count", "charge-hint", "charge-status",
    "word-text", "word-say", "word-origin", "word-meaning", "word-practice",
    "quote-text", "quote-by", "quote-use", "fact-grid",
    "move-title", "move-why", "move-chips", "move-steps", "move-done",
    "still-title", "still-why", "still-note", "breath-ring", "breath-word", "breath-cue",
    "breath-count", "breath-toggle", "still-done",
    "food-title", "food-why", "food-chips", "food-ingredients", "food-steps", "food-done",
    "dawn", "dawn-close"
  ];
  const el = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function dayNumber(date) {
    const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const epoch = Date.UTC(2026, 0, 1);
    return Math.floor((utc - epoch) / 86400000);
  }

  function pick(list, shift) {
    return list[mod(dayNumber(new Date()) + (shift || 0), list.length)];
  }

  function take(list, count) {
    const start = mod(dayNumber(new Date()) * count, list.length);
    const out = [];
    for (let i = 0; i < list.length && out.length < count; i += 1) {
      out.push(list[(start + i) % list.length]);
    }
    return out;
  }

  function storageKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `lumen-${y}-${m}-${d}`;
  }

  function emptyCharge() {
    return { move: false, still: false, nourish: false };
  }

  function loadCharge() {
    try {
      const raw = localStorage.getItem(storageKey(new Date()));
      if (!raw) return emptyCharge();
      const parsed = JSON.parse(raw);
      return {
        move: Boolean(parsed.move),
        still: Boolean(parsed.still),
        nourish: Boolean(parsed.nourish)
      };
    } catch (error) {
      return emptyCharge();
    }
  }

  function saveCharge(state) {
    try {
      localStorage.setItem(storageKey(new Date()), JSON.stringify(state));
    } catch (error) {
      /* Private mode can block storage. The lights still work for this visit. */
    }
  }

  function greeting(date) {
    const hour = date.getHours();
    if (hour < 5) return "Still glowing.";
    if (hour < 12) return "Good morning.";
    if (hour < 17) return "Good afternoon.";
    return "Good evening.";
  }

  function countLine(state) {
    const n = [state.move, state.still, state.nourish].filter(Boolean).length;
    return ["Three lights waiting.", "One light on.", "Two lights on.", "The day is lit."][n];
  }

  function flash() {
    document.body.classList.add("is-flash");
    window.setTimeout(() => document.body.classList.remove("is-flash"), 700);
  }

  let dawnTimer = 0;

  function showDawn() {
    el.dawn.hidden = false;
    window.clearTimeout(dawnTimer);
    dawnTimer = window.setTimeout(() => {
      el.dawn.hidden = true;
    }, 8000);
  }

  function renderCharge(state) {
    const map = [
      [el["lamp-move"], state.move, "Move"],
      [el["lamp-still"], state.still, "Still"],
      [el["lamp-nourish"], state.nourish, "Nourish"]
    ];
    map.forEach(([lamp, on, name]) => {
      lamp.classList.toggle("is-lit", on);
      lamp.setAttribute(
        "aria-label",
        on ? `${name}, lit. Go to that practice.` : `${name}, not yet lit. Go to that practice.`
      );
    });
    el["charge-count"].textContent = countLine(state);
    el["charge-hint"].hidden = !(state.move || state.still || state.nourish);
    if (!(state.move && state.still && state.nourish)) {
      el.dawn.hidden = true;
      window.clearTimeout(dawnTimer);
    }
    paintDone(el["move-done"], state.move, "I moved", "Move is lit");
    paintDone(el["still-done"], state.still, "I practiced", "Stillness is lit");
    paintDone(el["food-done"], state.nourish, "I nourished", "Nourish is lit");
  }

  function paintDone(button, on, offLabel, onLabel) {
    button.textContent = on ? onLabel : offLabel;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", String(on));
  }

  function announce(state, key) {
    const names = { move: "Move", still: "Stillness", nourish: "Nourish" };
    const n = [state.move, state.still, state.nourish].filter(Boolean).length;
    const verb = state[key] ? "is lit" : "is dimmed";
    el["charge-status"].textContent = `${names[key]} ${verb}. ${n} of 3.`;
  }

  function toggleCharge(key) {
    const state = loadCharge();
    const wasFull = state.move && state.still && state.nourish;
    state[key] = !state[key];
    saveCharge(state);
    renderCharge(state);
    if (state[key]) flash();
    if (state.move && state.still && state.nourish && !wasFull) showDawn();
    announce(state, key);
  }

  function light(key) {
    const state = loadCharge();
    if (state[key]) {
      renderCharge(state);
      return;
    }
    const wasFull = state.move && state.still && state.nourish;
    state[key] = true;
    saveCharge(state);
    renderCharge(state);
    flash();
    if (state.move && state.still && state.nourish && !wasFull) showDawn();
    announce(state, key);
  }

  function fillList(list, items) {
    list.replaceChildren();
    items.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
  }

  function factCard(fact) {
    const card = document.createElement("article");
    card.className = `card ${fact.kind}`;
    const tag = document.createElement("p");
    tag.className = "tag";
    tag.textContent = fact.tag;
    card.appendChild(tag);
    if (fact.kind === "stat") {
      const num = document.createElement("p");
      num.className = "stat-num";
      num.textContent = fact.stat;
      card.appendChild(num);
    }
    const title = document.createElement("h3");
    title.textContent = fact.title;
    const body = document.createElement("p");
    body.textContent = fact.body;
    const source = document.createElement("p");
    source.className = "source";
    source.textContent = fact.source;
    card.append(title, body, source);
    return card;
  }

  const now = new Date();
  const word = pick(data.words, 0);
  const quote = pick(data.quotes, 3);
  const facts = take(data.facts, 4);
  const move = pick(data.moves, 1);
  const still = pick(data.stills, 4);
  const food = pick(data.foods, 2);

  el["today-date"].textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(now);
  el.greeting.textContent = greeting(now);
  el["hero-line"].textContent = pick(data.heroLines, 2);
  const tease = facts.find((fact) => fact.kind === "story") || facts[0];
  el["tease-tag"].textContent = tease.tag;
  el["tease-title"].textContent = tease.title;

  document.title = `Lumen — ${word.word}`;
  el["word-text"].textContent = word.word;
  el["word-say"].textContent = word.say;
  el["word-origin"].textContent = word.origin;
  el["word-meaning"].textContent = word.meaning;
  const carry = document.createElement("strong");
  carry.textContent = "Carry it today";
  const carryBody = document.createElement("span");
  carryBody.textContent = word.practice;
  el["word-practice"].replaceChildren(carry, carryBody);

  el["quote-text"].textContent = quote.text;
  el["quote-by"].textContent = quote.by;
  el["quote-use"].textContent = quote.use;

  el["fact-grid"].replaceChildren(...facts.map(factCard));

  el["move-title"].textContent = move.name;
  el["move-why"].textContent = move.why;
  fillList(el["move-chips"], [move.minutes, move.energy]);
  fillList(el["move-steps"], move.steps);

  el["still-title"].textContent = still.name;
  el["still-why"].textContent = still.why;
  el["still-note"].textContent = still.note;

  el["food-title"].textContent = food.name;
  el["food-why"].textContent = food.why;
  fillList(el["food-chips"], [food.minutes, food.serves]);
  fillList(el["food-ingredients"], food.ingredients);
  fillList(el["food-steps"], food.steps);

  renderCharge(loadCharge());

  el["move-done"].addEventListener("click", () => toggleCharge("move"));
  el["still-done"].addEventListener("click", () => toggleCharge("still"));
  el["food-done"].addEventListener("click", () => toggleCharge("nourish"));
  el["dawn-close"].addEventListener("click", () => {
    el.dawn.hidden = true;
    window.clearTimeout(dawnTimer);
  });

  let runId = 0;

  function stopPractice(message) {
    runId += 1;
    el["breath-toggle"].textContent = "Begin";
    el["breath-toggle"].setAttribute("aria-pressed", "false");
    el["breath-ring"].style.transitionDuration = "0.4s";
    el["breath-ring"].style.transform = "scale(0.8)";
    el["breath-word"].textContent = "Ready";
    el["breath-cue"].textContent = message || "When you are ready, begin. You can stop anytime.";
    el["breath-count"].textContent = "";
  }

  function startPractice() {
    const id = runId + 1;
    runId = id;
    let cycle = 0;
    let step = 0;
    el["breath-toggle"].textContent = "Stop";
    el["breath-toggle"].setAttribute("aria-pressed", "true");

    function next() {
      if (id !== runId) return;
      if (step >= still.pattern.length) {
        step = 0;
        cycle += 1;
        if (cycle >= still.cycles) {
          runId += 1;
          el["breath-toggle"].textContent = "Begin again";
          el["breath-toggle"].setAttribute("aria-pressed", "false");
          el["breath-word"].textContent = "Done";
          el["breath-cue"].textContent = "You stayed with it. That is strength.";
          el["breath-count"].textContent = "Practice complete";
          light("still");
          return;
        }
      }
      const phase = still.pattern[step];
      el["breath-word"].textContent = phase.label;
      el["breath-cue"].textContent = phase.cue;
      el["breath-count"].textContent = `Round ${cycle + 1} of ${still.cycles}`;
      el["breath-ring"].style.transitionDuration = reduce ? "0s" : `${phase.seconds}s`;
      el["breath-ring"].style.transform = `scale(${phase.scale})`;
      window.setTimeout(() => {
        if (id !== runId) return;
        step += 1;
        next();
      }, phase.seconds * 1000);
    }

    next();
  }

  el["breath-toggle"].addEventListener("click", () => {
    const running = el["breath-toggle"].getAttribute("aria-pressed") === "true";
    if (running) stopPractice("Paused. The light does not leave just because you stopped.");
    else startPractice();
  });

  const links = Array.from(document.querySelectorAll(".node"));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function setActive(id) {
    links.forEach((link) => {
      const on = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function centerNav(link) {
    const nav = document.querySelector(".charge");
    const left = link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2;
    nav.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }

  links.forEach((link) => {
    link.addEventListener("click", () => {
      setActive(link.getAttribute("href").slice(1));
      centerNav(link);
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-20% 0px -55% 0px", threshold: [0.2, 0.45, 0.7] });
    sections.forEach((section) => observer.observe(section));
  } else {
    setActive("today");
  }
})();
