/**
 * Блок озвучки в классическом редакторе: ClassicPress и плагин Classic Editor.
 *
 * Делает то же, что panel.js в блочном, но без wp.element: в ClassicPress
 * его нет. Договор событий `codeep-voice:voice-now` и
 * `codeep-voice:voice-status` тот же самый.
 *
 * Движок подтягивается динамическим import() и только по нажатию кнопки:
 * открытый редактор не должен качать голос на всякий случай.
 */
(function () {
  const WPV = window.WPV || {};
  const root = document.getElementById("codeep-voice-classic");
  if (!root || !WPV.root) return;

  const postId = Number(root.dataset.post);
  const T = WPV.i18n || {};
  const t = (key, fallback) => T[key] ?? fallback;
  const f = (template, ...args) => {
    let i = 0;
    return String(template)
      .replace(/%(\d+)\$s/g, (_, n) => args[Number(n) - 1])
      .replace(/%s/g, () => args[i++])
      .replace(/%%/g, "%");
  };

  const SETTINGS = { voice: "af_heart", captions: "0", ...(WPV.settings || {}) };
  const VOICES = WPV.voices || {};
  const MB = 1048576;

  /** Версия в адресе: без неё после обновления модуль придёт из кеша. */
  const engineUrl = (file) => WPV.plugin + "assets/js/engine/" + file + (WPV.ver ? "?ver=" + encodeURIComponent(WPV.ver) : "");

  const failure = (e) => e && e.code === "download"
    ? t("downloadFailed", "Could not download the voice from Hugging Face. Check your connection and press the button again. Nothing is lost.")
    : ((e && e.message) || String(e));

  /** Одна цифра после запятой, знак дроби по языку админки. */
  const tenths = (x) => {
    try {
      return x.toLocaleString(document.documentElement.lang || "en",
        { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false });
    } catch (e) {
      return x.toFixed(1);
    }
  };

  async function api(path) {
    const res = await fetch(WPV.root + path, {
      credentials: "same-origin",
      headers: { "X-WP-Nonce": WPV.nonce },
    });
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try { const b = await res.json(); if (b && b.message) message = b.message; } catch (e) {}
      throw new Error(message);
    }
    return res.json();
  }

  const announce = (phase, extra) => {
    document.dispatchEvent(new CustomEvent("codeep-voice:voice-status", {
      detail: Object.assign({ postId, phase }, extra || {}),
    }));
  };

  // ── Разметка ───────────────────────────────────────────────────────────

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  // type="button" обязателен: блок стоит внутри формы статьи,
  // и обычная кнопка отправила бы её вместе с правками
  const button = (className, text) => {
    const node = el("button", className, text);
    node.type = "button";
    return node;
  };

  const status = el("p", "codeep-voice-state");
  const dot = el("i");
  const statusText = el("span", "", t("loading", "loading…"));
  status.append(dot, statusText);

  const audio = el("audio");
  audio.controls = true;
  audio.preload = "metadata";
  audio.hidden = true;
  audio.style.width = "100%";

  const progress = el("p", "codeep-voice-note codeep-voice-num");
  progress.setAttribute("role", "status");
  const message = el("p");
  message.setAttribute("role", "alert");
  message.hidden = true;

  const actions = el("p");
  const voiceButton = button("button button-primary", t("voiceIt", "Voice it"));
  voiceButton.disabled = true;
  const stopButton = button("button", t("stop", "Stop"));
  stopButton.hidden = true;
  actions.append(voiceButton, " ", stopButton);

  const firstTime = el("p", "codeep-voice-note");
  firstTime.hidden = true;

  const more = el("p");
  const link = el("a", "", t("openScreen", "Open the Voice screen"));
  link.href = WPV.screen;
  more.append(link);

  root.replaceChildren(status, audio, actions, progress, message, firstTime, more);

  import(engineUrl("seekable.js")).then((m) => m.makeSeekable(audio)).catch(() => {});

  // ── Состояние ──────────────────────────────────────────────────────────

  let engine = null;
  let running = false;

  const say = (text) => { progress.textContent = text; };
  const complain = (text, calm) => {
    message.className = calm ? "codeep-voice-note" : "codeep-voice-warn";
    message.textContent = text;
    message.hidden = !text;
  };

  /** Показать то, что о статье знает сервер. */
  function show(post) {
    const file = post.audio;
    const stale = post.state === "stale";
    const otherVoice = file && file.voice && file.voice !== SETTINGS.voice;

    status.className = "codeep-voice-state" + (stale ? " codeep-voice-stale" : file ? " codeep-voice-ready" : "");
    statusText.textContent = stale
      ? t("staleHint", "The post changed after it was voiced")
      : !file ? t("stateNone", "No audio")
        : otherVoice ? f(t("otherVoiceHint", "Voiced with a different voice: %s"), VOICES[file.voice] || file.voice)
          : t("stateReady", "Ready");

    audio.hidden = !(file && file.url);
    if (file && file.url && audio.getAttribute("src") !== file.url) audio.src = file.url;
    voiceButton.textContent = file ? t("voiceAgain", "Voice it again") : t("voiceIt", "Voice it");
    voiceButton.disabled = false;
  }

  /** Вес голоса до нажатия. У Kokoro он зависит от видеокарты. */
  async function showSize() {
    try {
      const bytes = (WPV.engine && WPV.engine.downloadBytes)
        || (await (await import(engineUrl("device.js"))).detect()).downloadBytes;
      if (!bytes || running || engine) return;
      firstTime.textContent = f(
        t("firstTime", "First time only: the voice downloads once (%s), then this computer is measured for about a minute. Progress shows here."),
        Math.round(bytes / MB) + " " + t("unitMb", "MB"));
      firstTime.hidden = false;
    } catch (e) { /* вес не узнали, обойдёмся без него */ }
  }

  // ── Озвучка ────────────────────────────────────────────────────────────

  // «Обновить» в классическом редакторе перезагружает страницу и обрывает счёт
  const guard = (ev) => { ev.preventDefault(); ev.returnValue = ""; };

  async function voiceIt() {
    if (running) return;
    running = true;
    window.addEventListener("beforeunload", guard);
    announce("start");
    complain("");
    firstTime.hidden = true;
    voiceButton.disabled = true;
    status.classList.add("codeep-voice-run");
    say(t("preparingFirst", "preparing the voice first…"));

    // Вестей о загрузке до сотни в секунду, показываем пять
    let shownAt = 0;
    const onLoad = (ev) => {
      const { loaded, total } = ev.detail;
      const now = Date.now();
      if (now - shownAt < 200 && loaded < total) return;
      shownAt = now;
      say(f(t("downloadedOf", "%1$s of %2$s MB"), tenths(loaded / MB), tenths(total / MB)));
    };
    const onProgress = (ev) => {
      const { index, total } = ev.detail;
      // После «Stop» последний кусок ещё досчитывается: его весть
      // не должна стирать «останавливаюсь»
      if (!stopButton.hidden) say(f(t("chunkShort", "chunk %1$s of %2$s"), index + 1, total));
      announce("progress", { index, total });
    };

    try {
      if (!engine) {
        const { Engine } = await import(engineUrl("engine.js"));
        engine = new Engine(WPV.engine || {});
      }
      engine.addEventListener("loadProgress", onLoad);
      engine.addEventListener("progress", onProgress);

      await engine.capabilities();
      await engine.load();
      say(t("measuring", "measuring your computer, the first run can take up to a minute…"));
      await engine.probe();

      const post = await api(`codeep-voice/v1/post/${postId}`);
      const blocks = engine.fromHtml(post.html, { captions: SETTINGS.captions === "1" });

      // Остановить можно только сам расчёт: загрузку и сохранение
      // движок не прерывает
      say(t("starting", "starting…"));
      stopButton.hidden = false;
      const res = await engine.synthesize(blocks, { id: `post-${postId}`, voice: SETTINGS.voice });
      stopButton.hidden = true;

      say(f(t("encoding", "encoding MP3… %s%%"), 0));
      announce("saving");
      await engine.publish({
        pcm: res.pcm, sampleRate: res.sampleRate,
        id: `post-${postId}`, title: post.title, postId,
        nonce: WPV.nonce, root: WPV.root.replace(/\/$/, ""),
        voice: SETTINGS.voice, hash: engine.hashOf(blocks),
      });

      const fresh = await api(`codeep-voice/v1/post/${postId}`);
      show(fresh);
      announce("done", { audio: fresh.audio || null });
    } catch (e) {
      const cancelled = !!(e && e.cancelled);
      complain(cancelled ? t("stopped", "stopped") : failure(e), cancelled);
      announce(cancelled ? "stopped" : "failed", { message: failure(e) || "" });
    } finally {
      if (engine) {
        engine.removeEventListener("loadProgress", onLoad);
        engine.removeEventListener("progress", onProgress);
      }
      window.removeEventListener("beforeunload", guard);
      running = false;
      stopButton.hidden = true;
      voiceButton.disabled = false;
      status.classList.remove("codeep-voice-run");
      say("");
    }
  }

  voiceButton.addEventListener("click", voiceIt);
  stopButton.addEventListener("click", () => {
    // Отмена срабатывает после текущего куска, это секунды: молчать нельзя
    stopButton.hidden = true;
    say(t("stopping", "stopping, finishing the current chunk…"));
    if (engine) engine.cancel();
  });

  document.addEventListener("codeep-voice:voice-now", (ev) => {
    const wanted = ev.detail && Number(ev.detail.postId);
    if (wanted && wanted !== postId) return;
    if (running) announce("busy");
    else voiceIt();
  });

  api(`codeep-voice/v1/post/${postId}`)
    .then((post) => { if (!running) show(post); })
    .catch((e) => { statusText.textContent = ""; complain(failure(e)); });
  showSize();
})();
