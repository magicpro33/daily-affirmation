(function () {
  const data = window.LUMEN_DATA;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ids = [
    "today-date", "greeting", "hero-line", "tease-tag", "tease-title",
    "word-text", "word-say", "word-origin", "word-meaning", "word-practice", "word-speak", "word-hear",
    "quote-text", "quote-by", "quote-use", "fact-track", "news-bar",
    "move-title", "move-sanskrit", "move-why", "move-benefits", "move-chips", "move-steps",
    "pose-photo", "move-source",
    "still-title", "still-why", "still-note", "breath-ring", "breath-word", "breath-cue",
    "breath-count", "breath-toggle",
    "food-title", "food-why", "food-chips", "food-ingredients", "food-steps", "food-photo",
    "food-cal", "food-protein", "food-fat", "food-carbs", "food-fiber", "food-basis"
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

  function greeting(date) {
    const hour = date.getHours();
    if (hour < 5) return "Still glowing.";
    if (hour < 12) return "Good morning.";
    if (hour < 17) return "Good afternoon.";
    return "Good evening.";
  }

  function fillList(list, items) {
    list.replaceChildren();
    items.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
  }

  function toneFor(tag) {
    const map = { Planet: "tone-planet", Health: "tone-health", Energy: "tone-energy", People: "tone-people" };
    return map[tag] || "tone-people";
  }

  function factCard(fact) {
    const card = document.createElement("article");
    card.className = `news-card ${toneFor(fact.tag)}`;
    const figure = document.createElement("figure");
    figure.className = "news-figure";
    const img = document.createElement("img");
    img.alt = fact.alt || fact.title;
    if (fact.image) img.src = fact.image;
    else figure.hidden = true;
    img.addEventListener("error", () => {
      figure.hidden = true;
    });
    const cap = document.createElement("figcaption");
    cap.className = "news-illus";
    cap.textContent = fact.imageKind || "Illustration";
    figure.append(img, cap);
    const copy = document.createElement("div");
    copy.className = "news-copy";
    const date = document.createElement("p");
    date.className = "news-date";
    date.textContent = fact.date;
    const tag = document.createElement("p");
    tag.className = "tag";
    tag.textContent = fact.tag;
    const title = document.createElement("h3");
    title.textContent = fact.title;
    const body = document.createElement("p");
    body.textContent = fact.body;
    const source = document.createElement("a");
    source.className = "source";
    source.href = fact.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = fact.source;
    source.addEventListener("click", (event) => event.stopPropagation());
    copy.append(date, tag, title, body, source);
    card.append(figure, copy);
    return card;
  }

  if (window.speechSynthesis) window.speechSynthesis.getVoices();

  function speak(text, rate) {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = rate || 0.86;
    utter.pitch = 1;
    utter.volume = 1;
    const voices = synth.getVoices();
    const voice = voices.find((item) => item.lang === "en-US")
      || voices.find((item) => item.lang && item.lang.startsWith("en"));
    if (voice) utter.voice = voice;
    const say = () => {
      synth.resume();
      synth.speak(utter);
    };
    if (synth.speaking || synth.pending) {
      synth.cancel();
      window.setTimeout(say, 80);
    } else {
      say();
    }
    return true;
  }

  let wordClip = null;
  function stopWordClip() {
    if (!wordClip) return;
    wordClip.pause();
    wordClip = null;
  }

  const now = new Date();
  const word = pick(data.words, 0);
  const quote = pick(data.quotes, 3);
  const daily = window.LUMEN_NEWS && window.LUMEN_NEWS.facts && window.LUMEN_NEWS.facts.length
    ? window.LUMEN_NEWS.facts
    : data.facts;
  const facts = daily;
  const tease = pick(facts, 1);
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

  let guiding = false;
  el["word-speak"].addEventListener("click", () => {
    if (guiding) {
      el["word-hear"].textContent = "The practice is underway. Hear the word when it rests.";
      return;
    }
    stopWordClip();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const clip = new Audio(`audio/${word.word.toLowerCase()}.wav`);
    wordClip = clip;
    clip.addEventListener("playing", () => {
      el["word-hear"].textContent = "Playing the word.";
    });
    clip.addEventListener("ended", () => {
      el["word-hear"].textContent = "Tap the word to hear it again.";
    });
    const started = clip.play();
    if (started && started.catch) {
      started.catch(() => {
        const spoken = word.say.replace(/-/g, " ");
        const ok = speak(`${word.word}. ${spoken}`, 0.82);
        el["word-hear"].textContent = ok
          ? "Playing the word."
          : "This browser cannot speak aloud. The pronunciation is written just below.";
      });
    }
  });

  el["quote-text"].textContent = quote.text;
  el["quote-by"].textContent = quote.by;
  el["quote-use"].textContent = quote.use;

  const newsGroup = document.createElement("div");
  newsGroup.className = "news-group";
  facts.forEach((fact) => newsGroup.appendChild(factCard(fact)));
  const newsClone = newsGroup.cloneNode(true);
  newsClone.setAttribute("aria-hidden", "true");
  el["fact-track"].replaceChildren(newsGroup, newsClone);

  function setNewsPaused(paused) {
    el["fact-track"].classList.toggle("is-paused", paused);
    if (el["news-bar"].getAttribute("role") === "button") {
      el["news-bar"].setAttribute("aria-pressed", String(paused));
    }
  }

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!finePointer) {
    el["news-bar"].setAttribute("role", "button");
    el["news-bar"].tabIndex = 0;
    el["news-bar"].setAttribute("aria-label", "Start or stop the news");
    el["news-bar"].setAttribute("aria-pressed", "false");
    const toggleNews = () => setNewsPaused(!el["fact-track"].classList.contains("is-paused"));
    el["news-bar"].addEventListener("click", toggleNews);
    el["news-bar"].addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleNews();
      }
    });
  }

  if (reduce) {
    el["fact-track"].classList.add("is-paused");
  }

  el["move-title"].textContent = move.name;
  el["move-sanskrit"].textContent = move.sanskrit;
  el["move-why"].textContent = move.why;
  el["move-benefits"].textContent = move.benefits;
  fillList(el["move-chips"], [move.minutes, move.energy]);
  fillList(el["move-steps"], move.steps);
  el["pose-photo"].src = move.image;
  el["pose-photo"].alt = move.alt;
  el["move-source"].href = move.sourceUrl;
  el["move-source"].textContent = move.source;

  el["still-title"].textContent = still.name;
  el["still-why"].textContent = still.why;
  el["still-note"].textContent = still.note;

  el["food-title"].textContent = food.name;
  el["food-why"].textContent = food.why;
  fillList(el["food-chips"], [food.minutes, food.serves]);
  fillList(el["food-ingredients"], food.ingredients);
  fillList(el["food-steps"], food.steps);
  el["food-photo"].src = food.image;
  el["food-photo"].alt = food.alt;
  el["food-cal"].textContent = food.nutrition.calories;
  el["food-protein"].textContent = food.nutrition.protein;
  el["food-fat"].textContent = food.nutrition.fat;
  el["food-carbs"].textContent = food.nutrition.carbs;
  el["food-fiber"].textContent = food.nutrition.fiber;
  el["food-basis"].textContent = food.nutrition.basis;

  let runId = 0;
  let pad = null;

  function strikeBowl(ctx, when, base) {
    [1, 2.02, 2.97, 4.18].forEach((ratio, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = base * ratio;
      const peak = 0.07 / (index + 1);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 5.5 + index * 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 6.4 + index * 0.6);
    });
  }

  function startPad() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || pad) return;
    const ctx = new Ctx();
    if (ctx.state === "suspended") ctx.resume();

    const frames = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let drift = 0;
    for (let i = 0; i < frames; i += 1) {
      drift = (drift + (Math.random() * 2 - 1) * 0.02) / 1.02;
      samples[i] = drift * 3.2;
    }
    const water = ctx.createBufferSource();
    water.buffer = buffer;
    water.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 1400;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 280;
    const waterGain = ctx.createGain();
    waterGain.gain.value = 0.05;
    water.connect(high);
    high.connect(low);
    low.connect(waterGain);
    waterGain.connect(ctx.destination);
    water.start();

    const bowls = [196, 247, 294];
    let bowlIndex = 1;
    strikeBowl(ctx, ctx.currentTime, bowls[0]);
    const bowlTimer = window.setInterval(() => {
      if (!pad) return;
      strikeBowl(ctx, ctx.currentTime, bowls[bowlIndex % bowls.length]);
      bowlIndex += 1;
    }, 8000);
    pad = { ctx, water, bowlTimer };
  }

  function stopPad() {
    if (!pad) return;
    window.clearInterval(pad.bowlTimer);
    try { pad.water.stop(); } catch (error) { /* already stopped */ }
    pad.ctx.close();
    pad = null;
  }

  function stopPractice(message) {
    runId += 1;
    guiding = false;
    stopPad();
    el["breath-toggle"].textContent = "Begin practice";
    el["breath-toggle"].setAttribute("aria-pressed", "false");
    el["breath-ring"].style.transitionDuration = "0.4s";
    el["breath-ring"].style.transform = "scale(0.8)";
    el["breath-word"].textContent = "Ready";
    el["breath-cue"].textContent = message || "When you are ready, begin. You can stop anytime.";
    el["breath-count"].textContent = "";
  }

  function startPractice() {
    stopWordClip();
    const id = runId + 1;
    runId = id;
    guiding = true;
    let cycle = 0;
    let step = 0;
    el["breath-toggle"].textContent = "Stop";
    el["breath-toggle"].setAttribute("aria-pressed", "true");
    startPad();

    function next() {
      if (id !== runId) return;
      if (step >= still.pattern.length) {
        step = 0;
        cycle += 1;
        if (cycle >= still.cycles) {
          runId += 1;
          guiding = false;
          stopPad();
          el["breath-toggle"].textContent = "Begin again";
          el["breath-toggle"].setAttribute("aria-pressed", "false");
          el["breath-word"].textContent = "Done";
          el["breath-cue"].textContent = "You stayed with it. That is strength.";
          el["breath-count"].textContent = "Practice complete";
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
    if (running) stopPractice("Paused. The quiet is still here when you want it.");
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
