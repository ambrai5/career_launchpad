/* Career Launchpad: talk to the student's own AI account.
 * The browser calls the AI company directly with the student's key. There is no Career Launchpad server.
 * The key is kept in this tab only (sessionStorage) unless the student ticks "Remember on this device"
 * (localStorage). It is never written to career-data.json, exports or the AI bundle.
 * The page's Content-Security-Policy only lets it connect to the three addresses below.
 */
(function () {
  "use strict";

  const SETTINGS_KEY = "careerLaunchpad.aiSettings";
  const KEY_PREFIX = "careerLaunchpad.aiKey.";

  const PROVIDERS = {
    openrouter: {
      label: "OpenRouter (free models)",
      short: "OpenRouter",
      free: true,
      keyPage: "https://openrouter.ai/settings/keys",
      keyHint: "Starts with sk-or-",
      keyPattern: /^sk-or-/,
      modelsUrl: "https://openrouter.ai/api/v1/models",
      chatUrl: "https://openrouter.ai/api/v1/chat/completions"
    },
    anthropic: {
      label: "Claude by Anthropic (paid)",
      short: "Claude",
      keyPage: "https://console.anthropic.com/settings/keys",
      keyHint: "Starts with sk-ant-",
      keyPattern: /^sk-ant-/,
      modelsUrl: "https://api.anthropic.com/v1/models?limit=100",
      chatUrl: "https://api.anthropic.com/v1/messages"
    },
    openai: {
      label: "ChatGPT models by OpenAI (paid)",
      short: "OpenAI",
      keyPage: "https://platform.openai.com/api-keys",
      keyHint: "Starts with sk-",
      keyPattern: /^sk-/,
      modelsUrl: "https://api.openai.com/v1/models",
      chatUrl: "https://api.openai.com/v1/chat/completions"
    }
  };

  /* ---------- Settings and key storage ---------- */
  function store(kind) { try { return kind === "local" ? window.localStorage : window.sessionStorage; } catch (e) { return null; } }
  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
      return { provider: PROVIDERS[s.provider] ? s.provider : "openrouter", models: s.models && typeof s.models === "object" ? s.models : {}, showPaid: !!s.showPaid };
    } catch (e) { return { provider: "openrouter", models: {}, showPaid: false }; }
  }
  let settings = loadSettings();
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } }

  function getKey(p) {
    p = p || settings.provider;
    const s = store("session"), l = store("local");
    return (s && s.getItem(KEY_PREFIX + p)) || (l && l.getItem(KEY_PREFIX + p)) || "";
  }
  function keyRemembered(p) { const l = store("local"); return !!(l && l.getItem(KEY_PREFIX + (p || settings.provider))); }
  function setKey(p, key, remember) {
    const s = store("session"), l = store("local");
    if (s) s.removeItem(KEY_PREFIX + p);
    if (l) l.removeItem(KEY_PREFIX + p);
    if (!key) return;
    const target = remember ? l : s;
    if (target) target.setItem(KEY_PREFIX + p, key);
  }
  function forgetAllKeys() { Object.keys(PROVIDERS).forEach(p => setKey(p, "", false)); }

  /* ---------- HTTP helpers ---------- */
  function headersFor(p, key) {
    if (p === "anthropic") return {
      "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true", "content-type": "application/json"
    };
    const h = { "authorization": "Bearer " + key, "content-type": "application/json" };
    if (p === "openrouter") h["x-title"] = "Career Launchpad";
    return h;
  }
  class AiError extends Error { constructor(msg, code, status) { super(msg); this.code = code; this.status = status; } }

  async function readError(res, p) {
    let detail = "";
    try { const j = await res.json(); detail = (j.error && (j.error.message || j.error.type)) || j.message || ""; } catch (e) { /* ignore */ }
    detail = String(detail || "").slice(0, 300);
    const name = PROVIDERS[p].short;
    if (res.status === 401 || res.status === 403) return new AiError(`${name} didn't accept that key. Check that you copied the whole key, or make a new one.`, "auth", res.status);
    if (res.status === 402) return new AiError(`${name} says this account is out of credit. Pick a free model, or add credit on ${name}'s site.`, "credit", res.status);
    if (res.status === 429) return new AiError(p === "openrouter"
      ? "You've reached today's limit for free models, or you're sending messages too fast. Wait a minute, try again tomorrow, or pick another model."
      : `${name} says you're sending too much too fast. Wait a minute and try again.`, "rate", res.status);
    if (p === "openrouter" && res.status === 404 && /data policy|data_collection|training/i.test(detail)) {
      return new AiError("This model's providers may keep or train on what you send, so Career Launchpad didn't use it.", "datapolicy", res.status);
    }
    if (res.status === 404) return new AiError(`${name} couldn't find that model. Pick another one in AI settings.`, "model", res.status);
    if (res.status >= 500) return new AiError(`${name} is having trouble right now. Try again in a minute.`, "server", res.status);
    return new AiError(`${name} returned an error${detail ? ": " + detail : "."}`, "other", res.status);
  }
  async function safeFetch(url, opts, p) {
    try { return await fetch(url, opts); }
    catch (e) {
      if (e && e.name === "AbortError") throw e;
      throw new AiError(`Couldn't reach ${PROVIDERS[p].short}. Check your internet connection. Some school networks block AI sites; if so, try at home.`, "network", 0);
    }
  }

  /* ---------- Models ---------- */
  const OPENAI_SKIP = /(audio|realtime|tts|transcribe|whisper|image|dall-e|embedding|moderation|search|instruct|babbage|davinci|codex|computer)/i;
  async function listModels(p, key) {
    const prov = PROVIDERS[p];
    if (p === "openrouter") {
      const res = await safeFetch(prov.modelsUrl, { headers: key ? { authorization: "Bearer " + key } : {} }, p);
      if (!res.ok) throw await readError(res, p);
      const j = await res.json();
      return (j.data || []).filter(m => m && m.id && (!m.architecture || !m.architecture.output_modalities || m.architecture.output_modalities.includes("text")))
        .map(m => {
          const pin = parseFloat((m.pricing || {}).prompt) || 0, pout = parseFloat((m.pricing || {}).completion) || 0;
          const free = /:free$/.test(m.id) || (pin === 0 && pout === 0);
          return { id: m.id, name: m.name || m.id, free, context: m.context_length || 0, priceIn: pin * 1e6, priceOut: pout * 1e6 };
        }).filter(m => m.id !== "openrouter/auto" || !m.free);
    }
    if (!key) throw new AiError("Paste your key first.", "auth", 0);
    const res = await safeFetch(prov.modelsUrl, { headers: headersFor(p, key) }, p);
    if (!res.ok) throw await readError(res, p);
    const j = await res.json();
    if (p === "anthropic") return (j.data || []).map(m => ({ id: m.id, name: m.display_name || m.id }));
    return (j.data || []).map(m => m.id).filter(id => /^(gpt-|o\d|chatgpt-)/.test(id) && !OPENAI_SKIP.test(id)).sort().reverse().map(id => ({ id, name: id }));
  }

  /* Check that a key works before the student starts chatting. */
  async function checkKey(p, key) {
    if (!key) throw new AiError("Paste your key first.", "auth", 0);
    const prov = PROVIDERS[p];
    if (prov.keyPattern && !prov.keyPattern.test(key)) {
      throw new AiError(`That doesn't look like a ${prov.short} key. ${prov.keyHint}.`, "auth", 0);
    }
    if (p === "openai" && /^sk-(or|ant)-/.test(key)) throw new AiError("That looks like an OpenRouter or Claude key, not an OpenAI key. Pick the matching service above.", "auth", 0);
    if (p === "openrouter") {
      let res = await safeFetch("https://openrouter.ai/api/v1/key", { headers: { authorization: "Bearer " + key } }, p);
      if (res.status === 404) res = await safeFetch("https://openrouter.ai/api/v1/auth/key", { headers: { authorization: "Bearer " + key } }, p);
      if (!res.ok) throw await readError(res, p);
      let info = {}; try { info = (await res.json()).data || {}; } catch (e) { /* ignore */ }
      return { freeTier: info.is_free_tier !== false, limit: info.limit, usage: info.usage };
    }
    await listModels(p, key); // fails with a clear message if the key is wrong
    return {};
  }

  /* Pick a sensible default when the student hasn't chosen. */
  const FREE_PREFERENCE = [/gpt-oss-120b/, /deepseek.*(chat|v3|r1)/, /llama-[34].*70b/, /qwen.*(235b|72b|32b)/, /gemma.*27b/, /mistral.*(small|medium)/, /llama/, /qwen/];
  function defaultModel(p, models) {
    if (!models || !models.length) return "";
    if (p === "openrouter") {
      const free = models.filter(m => m.free && m.context >= 16000);
      for (const re of FREE_PREFERENCE) { const m = free.find(x => re.test(x.id)); if (m) return m.id; }
      return (free[0] || models[0]).id;
    }
    if (p === "anthropic") {
      const pref = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"];
      for (const id of pref) if (models.some(m => m.id === id)) return id;
      return models[0].id;
    }
    const plain = models.find(m => /^gpt-\d+(\.\d+)?$/.test(m.id));
    return (plain || models.find(m => /^gpt-/.test(m.id)) || models[0]).id;
  }

  /* ---------- Streaming ---------- */
  async function* sseLines(res, signal) {
    const reader = res.body.getReader();
    if (signal) signal.addEventListener("abort", () => { try { reader.cancel(); } catch (e) { /* ignore */ } }, { once: true });
    const dec = new TextDecoder();
    let buf = "";
    while (true) {
      if (signal && signal.aborted) { try { reader.cancel(); } catch (e) { /* ignore */ } return; }
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).replace(/\r$/, ""); buf = buf.slice(i + 1);
        if (line.startsWith("data:")) yield line.slice(5).trim();
      }
    }
    if (buf.startsWith("data:")) yield buf.slice(5).trim();
  }

  // Claude models that support the server-side fallback on a safety decline.
  const CLAUDE_FALLBACK = /^claude-(opus-5-5|sonnet-5-5|opus-5|fable-5)/;

  function abortError() { try { return new DOMException("Stopped", "AbortError"); } catch (e) { const x = new Error("Stopped"); x.name = "AbortError"; return x; } }

  /* chat({ system, messages:[{role:"user"|"assistant", content}], onText, signal }) -> { text, stopReason, model } */
  async function chat(opts) {
    const p = settings.provider, key = getKey(p), model = settings.models[p];
    if (!key) throw new AiError("Set up your AI first: pick a service and paste your key.", "nokey", 0);
    if (!model) throw new AiError("Pick a model in AI settings first.", "model", 0);
    const prov = PROVIDERS[p];
    let text = "", stopReason = "", usedModel = model;
    const emit = t => { if (t) { text += t; if (opts.onText) opts.onText(t, text); } };

    if (p === "anthropic") {
      const body = { model, max_tokens: 16000, system: opts.system, messages: opts.messages, stream: true };
      const headers = headersFor(p, key);
      let useFallback = CLAUDE_FALLBACK.test(model);
      if (useFallback) { headers["anthropic-beta"] = "server-side-fallback-2026-07-01"; body.fallbacks = "default"; }
      let res = await safeFetch(prov.chatUrl, { method: "POST", headers, body: JSON.stringify(body), signal: opts.signal }, p);
      if (res.status === 400 && useFallback) {
        // Some accounts or models don't take the fallback option; send the plain request instead.
        const plain = { ...body }; delete plain.fallbacks;
        res = await safeFetch(prov.chatUrl, { method: "POST", headers: headersFor(p, key), body: JSON.stringify(plain), signal: opts.signal }, p);
      }
      if (!res.ok) throw await readError(res, p);
      for await (const data of sseLines(res, opts.signal)) {
        let ev; try { ev = JSON.parse(data); } catch (e) { continue; }
        if (ev.type === "content_block_delta" && ev.delta && ev.delta.type === "text_delta") emit(ev.delta.text);
        else if (ev.type === "message_start" && ev.message && ev.message.model) usedModel = ev.message.model;
        else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) stopReason = ev.delta.stop_reason;
        else if (ev.type === "error") throw new AiError("Claude stopped with an error: " + ((ev.error && ev.error.message) || "unknown") + ". Try again.", "server", 0);
      }
      if (opts.signal && opts.signal.aborted) throw abortError();
      return { text, stopReason, model: usedModel };
    }

    // OpenAI and OpenRouter use the same chat format.
    const body = { model, stream: true, messages: [{ role: "system", content: opts.system }, ...opts.messages] };
    // OpenRouter: only use providers that don't collect or train on prompts.
    // Providers this app never routes through.
    if (p === "openrouter") body.provider = { data_collection: "deny", ignore: ["groq"] };
    const res = await safeFetch(prov.chatUrl, { method: "POST", headers: headersFor(p, key), body: JSON.stringify(body), signal: opts.signal }, p);
    if (!res.ok) throw await readError(res, p);
    for await (const data of sseLines(res, opts.signal)) {
      if (data === "[DONE]") break;
      let ev; try { ev = JSON.parse(data); } catch (e) { continue; }
      if (ev.error) throw new AiError(`${prov.short} stopped with an error: ${String(ev.error.message || "unknown").slice(0, 200)}. Try again.`, "server", 0);
      if (ev.model) usedModel = ev.model;
      const c = ev.choices && ev.choices[0];
      if (!c) continue;
      if (c.delta && typeof c.delta.content === "string") emit(c.delta.content);
      if (c.finish_reason) stopReason = c.finish_reason;
    }
    if (opts.signal && opts.signal.aborted) throw abortError();
    return { text, stopReason, model: usedModel };
  }

  window.CareerAI = {
    PROVIDERS, AiError,
    get settings() { return settings; },
    setProvider(p) { if (PROVIDERS[p]) { settings.provider = p; saveSettings(); } },
    setModel(p, m) { settings.models[p] = m; saveSettings(); },
    setShowPaid(v) { settings.showPaid = !!v; saveSettings(); },
    getKey, setKey, keyRemembered, forgetAllKeys,
    isReady() { return !!(getKey() && settings.models[settings.provider]); },
    listModels, defaultModel, checkKey, chat,
    resetSettings() { settings = { provider: "openrouter", models: {}, showPaid: false }; try { localStorage.removeItem(SETTINGS_KEY); } catch (e) { /* ignore */ } }
  };
})();
