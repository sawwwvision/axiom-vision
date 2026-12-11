/* AXIOM LINK 1.0.0-draft.5 — protocol 1.0 — built 2026-12-11 */
var AxiomLinkReceiver = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/receiver-browser.js
  var receiver_browser_exports = {};
  __export(receiver_browser_exports, {
    FEATURES: () => FEATURES,
    MASTER_CHANNEL: () => MASTER_CHANNEL,
    PROTOCOL: () => PROTOCOL,
    PcmRing: () => PcmRing,
    STATE: () => STATE,
    VisualInputAdapter: () => VisualInputAdapter,
    connectToSource: () => connectToSource,
    createLocalInput: () => createLocalInput
  });

  // src/protocol.js
  var PROTOCOL = Object.freeze({ name: "axiom-link", major: 1, minor: 0 });
  var MAGIC = 1263294529;
  var HEADER_BYTES = 48;
  var MASTER_CHANNEL = 65535;
  var STREAM = Object.freeze({ FEATURE: 1, SPECTRUM: 2, PCM: 3 });
  var STREAM_NAME = Object.freeze({ 1: "feature", 2: "spectrum", 3: "pcm" });
  var STREAM_ID = Object.freeze({ feature: 1, spectrum: 2, pcm: 3 });
  var FORMAT = Object.freeze({ F32_FEATURES: 1, F32_SPECTRUM_DB: 2, F32_PCM_PLANAR: 3 });
  var FLAG = Object.freeze({ DISCONTINUITY: 1, SILENT: 2 });
  var LIMITS = Object.freeze({
    maxFrameBytes: 1 << 20,
    // 1 MiB / binary frame
    maxControlBytes: 64 * 1024,
    // 64 KiB / JSON message（文字数で近似）
    maxChannels: 64,
    maxSpectrumBins: 4096,
    maxPcmFrames: 8192,
    maxFeatureCount: 256,
    maxRateHz: 240
  });
  var FEATURES = Object.freeze([
    "rms",
    "peak",
    "bandSub",
    "bandLow",
    "bandLowMid",
    "bandMid",
    "bandHighMid",
    "bandPresence",
    "bandBrilliance",
    "centroidHz",
    "flatness",
    "rolloffHz",
    "flux",
    "onset",
    "stereoCorrelation",
    "stereoWidth",
    "bpm",
    "bpmConfidence",
    "beatPhase",
    "bpmWindowSec",
    "pitchHz",
    "pitchConfidence",
    "harmonicity",
    "analysisWindowSec"
  ]);
  var FEATURE_INDEX = Object.freeze(Object.fromEntries(FEATURES.map((k, i) => [k, i])));
  var BAND_EDGES = Object.freeze([20, 60, 250, 500, 2e3, 4e3, 6e3, 2e4]);
  var FrameError = class extends Error {
    constructor(code, msg) {
      super(msg || code);
      this.code = code;
    }
  };
  function decodeFrame(buf, { expectSession } = {}) {
    if (!(buf instanceof ArrayBuffer)) throw new FrameError("not_arraybuffer");
    if (buf.byteLength < 44) throw new FrameError("too_short");
    if (buf.byteLength > LIMITS.maxFrameBytes) throw new FrameError("too_large");
    const v = new DataView(buf);
    if (v.getUint32(0, true) !== MAGIC) throw new FrameError("bad_magic");
    const major = v.getUint8(4), minor = v.getUint8(5);
    if (major !== PROTOCOL.major) throw new FrameError("major_mismatch", `major ${major} != ${PROTOCOL.major}`);
    const headerBytes = v.getUint16(8, true);
    if (headerBytes < HEADER_BYTES || headerBytes > buf.byteLength || headerBytes % 4) throw new FrameError("bad_header_len");
    const stream = v.getUint8(6);
    if (!STREAM_NAME[stream]) throw new FrameError("unknown_stream");
    const payloadBytes = v.getUint32(44, true);
    if (payloadBytes % 4 || headerBytes + payloadBytes > buf.byteLength) throw new FrameError("bad_payload_len");
    const sampleRate = v.getUint32(20, true);
    if (sampleRate < 3e3 || sampleRate > 768e3) throw new FrameError("bad_sample_rate");
    const frame = v.getFloat64(24, true);
    if (!Number.isFinite(frame) || frame < 0) throw new FrameError("bad_frame");
    const channels = v.getUint8(43) || 1;
    if (channels > LIMITS.maxChannels) throw new FrameError("too_many_channels");
    const sessionId = v.getUint32(12, true);
    if (expectSession != null && sessionId !== expectSession) throw new FrameError("wrong_session");
    const n = payloadBytes / 4;
    if (stream === STREAM.FEATURE && n > LIMITS.maxFeatureCount) throw new FrameError("too_many_features");
    if (stream === STREAM.SPECTRUM && n > LIMITS.maxSpectrumBins) throw new FrameError("too_many_bins");
    if (stream === STREAM.PCM && (n % channels || n / channels > LIMITS.maxPcmFrames)) throw new FrameError("bad_pcm_shape");
    return {
      major,
      minor,
      stream,
      streamName: STREAM_NAME[stream],
      flags: v.getUint8(7),
      headerBytes,
      channelId: v.getUint16(10, true),
      sessionId,
      seq: v.getUint32(16, true),
      sampleRate,
      frame,
      senderMonoMs: v.getFloat64(32, true),
      windowFrames: v.getUint16(40, true),
      format: v.getUint8(42),
      channels,
      payload: new Float32Array(buf, headerBytes, n)
    };
  }
  function featuresToObject(payload, out = {}) {
    for (let i = 0; i < FEATURES.length; i++) out[FEATURES[i]] = i < payload.length ? payload[i] : NaN;
    return out;
  }
  function seqNewer(a, b) {
    return a - b >>> 0 !== 0 && a - b >>> 0 < 2147483648;
  }
  var MSG = Object.freeze([
    "DISCOVER",
    "OFFER",
    "HELLO",
    "WELCOME",
    "SUBSCRIBE",
    "SUBSCRIBED",
    "SNAPSHOT",
    "EVENT",
    "METADATA",
    "CLOCK",
    "PING",
    "PONG",
    "HEARTBEAT",
    "PERMISSIONS",
    "ERROR",
    "BYE",
    "CREDIT",
    "RESYNC"
  ]);
  var MSG_SET = new Set(MSG);
  function makeMsg(type, body = {}) {
    return { axl: PROTOCOL.major, v: `${PROTOCOL.major}.${PROTOCOL.minor}`, type, ...body };
  }
  function validateMsg(m) {
    if (!m || typeof m !== "object" || Array.isArray(m)) return { ok: false, code: "not_object" };
    if (m.axl !== PROTOCOL.major) return { ok: false, code: m.axl == null ? "not_axiom_link" : "major_mismatch" };
    if (typeof m.type !== "string" || !MSG_SET.has(m.type)) return { ok: false, code: "unknown_type" };
    try {
      if (JSON.stringify(m).length > LIMITS.maxControlBytes) return { ok: false, code: "too_large" };
    } catch {
      return { ok: false, code: "not_serializable" };
    }
    const T = (k, t) => m[k] === void 0 || typeof m[k] === t;
    if (!T("rev", "number") || !T("sessionId", "number") || !T("token", "string")) return { ok: false, code: "bad_field_type" };
    if ((m.type === "EVENT" || m.type === "SNAPSHOT") && !Number.isFinite(m.rev)) return { ok: false, code: "missing_rev" };
    if (m.type === "SUBSCRIBE" && !Array.isArray(m.streams)) return { ok: false, code: "missing_streams" };
    return { ok: true };
  }
  function defaultCaps(over = {}) {
    return {
      protocol: { major: PROTOCOL.major, minor: PROTOCOL.minor, minMinor: 0 },
      transports: ["window-port", "in-page"],
      streams: ["feature", "spectrum", "pcm"],
      events: true,
      metadata: true,
      sampleFormats: ["f32"],
      features: FEATURES.slice(),
      spectrumBands: [32, 64, 128, 256],
      maxChannels: 8,
      maxRateHz: 120,
      device: {},
      ...over
    };
  }
  function negotiate(local, remote) {
    if (!remote || !remote.protocol) return { ok: false, code: "no_caps" };
    if (remote.protocol.major !== local.protocol.major) {
      return { ok: false, code: "major_mismatch", detail: { local: local.protocol.major, remote: remote.protocol.major } };
    }
    const inter = (a, b) => Array.isArray(a) && Array.isArray(b) ? a.filter((x) => b.includes(x)) : [];
    const minor = Math.min(local.protocol.minor, remote.protocol.minor);
    if (minor < Math.max(local.protocol.minMinor || 0, remote.protocol.minMinor || 0)) return { ok: false, code: "minor_too_old" };
    const agreed = {
      protocol: { major: local.protocol.major, minor },
      transports: inter(local.transports, remote.transports),
      streams: inter(local.streams, remote.streams),
      events: !!(local.events && remote.events),
      metadata: !!(local.metadata && remote.metadata),
      sampleFormats: inter(local.sampleFormats, remote.sampleFormats),
      features: inter(local.features, remote.features),
      spectrumBands: inter(local.spectrumBands, remote.spectrumBands),
      maxChannels: Math.min(local.maxChannels | 0, remote.maxChannels | 0),
      maxRateHz: Math.min(+local.maxRateHz || 0, +remote.maxRateHz || 0)
    };
    if (!agreed.transports.length) return { ok: false, code: "no_common_transport" };
    if (!agreed.streams.length && !agreed.events) return { ok: false, code: "no_common_stream" };
    const missing = (remote.streams || []).filter((s) => !agreed.streams.includes(s));
    return { ok: true, agreed, degraded: missing.length > 0, missing };
  }
  function randomId32() {
    const a = new Uint32Array(1);
    globalThis.crypto.getRandomValues(a);
    return a[0] || 1;
  }
  function randomToken() {
    const a = new Uint8Array(16);
    globalThis.crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  // src/session.js
  var STATE = Object.freeze({
    DISCONNECTED: "DISCONNECTED",
    DISCOVERING: "DISCOVERING",
    CONNECTING: "CONNECTING",
    AUTHENTICATING: "AUTHENTICATING",
    NEGOTIATING: "NEGOTIATING",
    SYNCING: "SYNCING",
    CONNECTED: "CONNECTED",
    DEGRADED: "DEGRADED",
    RECONNECTING: "RECONNECTING"
  });
  var S = STATE;
  var NEXT = {
    DISCONNECTED: [S.DISCOVERING, S.CONNECTING],
    DISCOVERING: [S.CONNECTING, S.RECONNECTING],
    CONNECTING: [S.AUTHENTICATING, S.RECONNECTING],
    AUTHENTICATING: [S.NEGOTIATING, S.RECONNECTING],
    NEGOTIATING: [S.SYNCING, S.RECONNECTING],
    SYNCING: [S.CONNECTED, S.DEGRADED, S.RECONNECTING],
    CONNECTED: [S.DEGRADED, S.RECONNECTING, S.SYNCING],
    DEGRADED: [S.CONNECTED, S.RECONNECTING, S.SYNCING],
    RECONNECTING: [S.DISCOVERING, S.CONNECTING]
  };
  var StateMachine = class {
    constructor(clock = () => Date.now()) {
      this.state = S.DISCONNECTED;
      this.since = clock();
      this.clock = clock;
      this.history = [];
      this.listeners = /* @__PURE__ */ new Set();
      this.reason = null;
    }
    can(to) {
      return to === S.DISCONNECTED || (NEXT[this.state] || []).includes(to);
    }
    to(to, reason = null) {
      if (to === this.state) return true;
      if (!this.can(to)) {
        this.history.push({ at: this.clock(), from: this.state, to, rejected: true });
        if (this.history.length > 100) this.history.shift();
        return false;
      }
      const from = this.state;
      this.state = to;
      this.since = this.clock();
      this.reason = reason;
      this.history.push({ at: this.since, from, to, reason });
      if (this.history.length > 100) this.history.shift();
      for (const f of this.listeners) try {
        f(to, from, reason);
      } catch (e) {
      }
      return true;
    }
    on(f) {
      this.listeners.add(f);
      return () => this.listeners.delete(f);
    }
    get linked() {
      return this.state === S.CONNECTED || this.state === S.DEGRADED;
    }
  };
  var Backoff = class {
    constructor({ base = 500, max = 15e3, factor = 2, jitter = 0.2, maxAttempts = 10, rand = Math.random } = {}) {
      Object.assign(this, { base, max, factor, jitter, maxAttempts, rand });
      this.attempt = 0;
    }
    next() {
      if (this.attempt >= this.maxAttempts) return null;
      const d = Math.min(this.max, this.base * this.factor ** this.attempt++);
      return Math.round(d * (1 + this.jitter * (2 * this.rand() - 1)));
    }
    reset() {
      this.attempt = 0;
    }
    get exhausted() {
      return this.attempt >= this.maxAttempts;
    }
  };
  var StateStore = class {
    constructor(initial = {}) {
      this.rev = 0;
      this.state = structuredClone(initial);
      this.log = [];
      this.maxLog = 256;
    }
    apply(kind, data) {
      this.rev++;
      reduce(this.state, kind, data);
      const ev = { rev: this.rev, kind, data };
      this.log.push(ev);
      if (this.log.length > this.maxLog) this.log.shift();
      return ev;
    }
    snapshot() {
      return { rev: this.rev, state: structuredClone(this.state) };
    }
    since(rev) {
      if (!this.log.length || this.log[0].rev > rev + 1) return null;
      return this.log.filter((e) => e.rev > rev);
    }
  };
  var StateMirror = class {
    constructor() {
      this.rev = -1;
      this.state = null;
      this.stats = { applied: 0, duplicate: 0, gaps: 0, snapshots: 0 };
    }
    applySnapshot(s) {
      if (s.rev < this.rev) return "stale";
      this.rev = s.rev;
      this.state = structuredClone(s.state);
      this.stats.snapshots++;
      return "ok";
    }
    applyEvent(ev) {
      if (this.state == null) return "need_snapshot";
      if (ev.rev <= this.rev) {
        this.stats.duplicate++;
        return "duplicate";
      }
      if (ev.rev !== this.rev + 1) {
        this.stats.gaps++;
        return "gap";
      }
      reduce(this.state, ev.kind, ev.data);
      this.rev = ev.rev;
      this.stats.applied++;
      return "ok";
    }
  };
  function reduce(st, kind, d) {
    st.sources || (st.sources = {});
    st.transport || (st.transport = {});
    st.master || (st.master = {});
    switch (kind) {
      case "source.add":
        st.sources[d.id] = { ...d };
        break;
      case "source.remove":
        delete st.sources[d.id];
        break;
      case "source.update":
        st.sources[d.id] = { ...st.sources[d.id] || {}, ...d };
        break;
      case "transport.play":
        st.transport.playing = true;
        break;
      case "transport.stop":
        st.transport.playing = false;
        break;
      case "transport.set":
        Object.assign(st.transport, d);
        break;
      case "master.set":
        Object.assign(st.master, d);
        break;
      case "audio.state":
        st.audioState = d.state;
        break;
      case "settings.set":
        st.settings = { ...st.settings || {}, ...d };
        break;
      default:
        (st.extra || (st.extra = {}))[kind] = d;
    }
    return st;
  }

  // src/clock.js
  var monoNow = () => globalThis.performance ? performance.timeOrigin + performance.now() : Number(process.hrtime.bigint()) / 1e6;
  function fit(xs, ys) {
    const n = xs.length;
    if (!n) return null;
    const x0 = xs[n - 1];
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
      const x = xs[i] - x0, y = ys[i];
      sx += x;
      sy += y;
      sxx += x * x;
      sxy += x * y;
    }
    const d = n * sxx - sx * sx;
    const b = n > 1 && Math.abs(d) > 1e-9 ? (n * sxy - sx * sy) / d : 0;
    return { x0, a: (sy - b * sx) / n, b };
  }
  var _ContextClockMap = class _ContextClockMap {
    constructor(max = 64) {
      this.max = max;
      this.fr = [];
      this.mo = [];
      this.sr = 0;
      this.model = null;
      this.steps = 0;
    }
    add({ frame, sampleRate, mono }) {
      if (!Number.isFinite(frame) || !Number.isFinite(mono) || !sampleRate) return;
      if (this.sr && sampleRate !== this.sr) {
        this.fr.length = 0;
        this.mo.length = 0;
        this.model = null;
      }
      this.sr = sampleRate;
      if (this.fr.length && frame < this.fr[this.fr.length - 1]) {
        this.fr.length = 0;
        this.mo.length = 0;
      }
      if (this.fr.length && frame === this.fr[this.fr.length - 1]) return;
      if (this.fr.length && this.model && Math.abs(mono - this.toMono(frame)) > _ContextClockMap.STEP_MS) {
        this.fr.length = 0;
        this.mo.length = 0;
        this.steps++;
      }
      this.fr.push(frame);
      this.mo.push(mono - frame / sampleRate * 1e3);
      if (this.fr.length > this.max) {
        this.fr.shift();
        this.mo.shift();
      }
      this.model = fit(this.fr, this.mo);
    }
    toMono(frame) {
      if (!this.model) return NaN;
      const m = this.model;
      return frame / this.sr * 1e3 + m.a + m.b * (frame - m.x0);
    }
    get ready() {
      return this.fr.length > 0;
    }
  };
  __publicField(_ContextClockMap, "STEP_MS", 50);
  var ContextClockMap = _ContextClockMap;
  var ClockSync = class {
    constructor({ window: window2 = 32, keepBest = 0.5 } = {}) {
      this.window = window2;
      this.keepBest = keepBest;
      this.samples = [];
      this.model = null;
      this.rttMin = Infinity;
    }
    // t0: 送信（local）, t1: 受信（remote）, t2: 返信（remote）, t3: 受信（local）
    addExchange(t0, t1, t2, t3) {
      const rtt = t3 - t0 - (t2 - t1);
      if (!(rtt >= 0)) return null;
      const offset = (t1 - t0 + (t2 - t3)) / 2;
      const at = (t0 + t3) / 2;
      this.samples.push({ at, offset, rtt });
      if (this.samples.length > this.window) this.samples.shift();
      this.rttMin = Math.min(this.rttMin, rtt);
      const best = [...this.samples].sort((a, b) => a.rtt - b.rtt).slice(0, Math.max(2, Math.ceil(this.samples.length * this.keepBest))).sort((a, b) => a.at - b.at);
      this.model = fit(best.map((s) => s.at), best.map((s) => s.offset));
      return { offset, rtt };
    }
    offsetAt(localMs) {
      if (!this.model) return 0;
      return this.model.a + this.model.b * (localMs - this.model.x0);
    }
    get driftPpm() {
      return this.model ? this.model.b * 1e6 : 0;
    }
    remoteToLocal(remoteMs, localNow) {
      return remoteMs - this.offsetAt(localNow);
    }
    get ready() {
      return this.samples.length >= 2;
    }
  };
  var JitterEstimator = class {
    constructor() {
      this.j = 0;
      this.prev = null;
    }
    add(sendMs, recvMs) {
      const t = recvMs - sendMs;
      if (this.prev != null) {
        const d = Math.abs(t - this.prev);
        this.j += (d - this.j) / 16;
      }
      this.prev = t;
      return this.j;
    }
    get value() {
      return this.j;
    }
  };
  var Percentiles = class {
    constructor(n = 4096) {
      this.buf = new Float64Array(n);
      this.n = 0;
      this.w = 0;
      this.scratch = new Float64Array(n);
    }
    add(v) {
      if (!Number.isFinite(v)) return;
      this.buf[this.w] = v;
      this.w = (this.w + 1) % this.buf.length;
      if (this.n < this.buf.length) this.n++;
    }
    q(p) {
      if (!this.n) return NaN;
      const s = this.scratch.subarray(0, this.n);
      s.set(this.buf.subarray(0, this.n));
      s.sort();
      return s[Math.min(this.n - 1, Math.floor(p * (this.n - 1) + 0.5))];
    }
    summary() {
      return { n: this.n, p50: this.q(0.5), p95: this.q(0.95), p99: this.q(0.99), max: this.q(1) };
    }
    reset() {
      this.n = 0;
      this.w = 0;
    }
  };
  var AdaptiveDelay = class {
    constructor({ min = 0, max = 250, margin = 4 } = {}) {
      this.min = min;
      this.max = max;
      this.margin = margin;
      this.p = new Percentiles(512);
    }
    add(latencyMs) {
      this.p.add(latencyMs);
    }
    get target() {
      const v = this.p.q(0.95);
      return Number.isFinite(v) ? Math.max(this.min, Math.min(this.max, v + this.margin)) : this.min;
    }
  };

  // src/receiver.js
  var PcmRing = class {
    // チャンネルごとの上限つきリング（古いデータは上書き）
    constructor(frames = 1 << 15, channels = 2) {
      this.size = frames;
      this.ch = Array.from({ length: channels }, () => new Float32Array(frames));
      this.w = 0;
      this.frame = 0;
      this.gaps = 0;
    }
    write(payload, channels, n, endFrame) {
      if (this.frame && endFrame - n !== this.frame) this.gaps++;
      for (let i = 0; i < n; i++) {
        const o = (this.w + i) % this.size;
        for (let c = 0; c < this.ch.length; c++) this.ch[c][o] = payload[Math.min(c, channels - 1) * n + i];
      }
      this.w = (this.w + n) % this.size;
      this.frame = endFrame;
    }
    read(c, n, out = new Float32Array(n)) {
      const C = this.ch[c] || this.ch[0];
      for (let i = 0; i < n; i++) out[i] = C[(this.w - n + i + this.size * 2) % this.size];
      return out;
    }
  };
  var Receiver = class {
    constructor({ caps = defaultCaps(), subscribe = [{ stream: "feature", rate: 60 }], reconnect = null, now = monoNow, timers = globalThis, degradeMs = 1500, lostMs = 5e3, pingMs = 2e3, backoff = new Backoff(), log = () => {
    } } = {}) {
      Object.assign(this, { caps, subscribeReq: subscribe, reconnect, now, timers, degradeMs, lostMs, pingMs, backoff, log });
      this.sm = new StateMachine(() => this.now());
      this.mirror = new StateMirror();
      this.metadata = null;
      this.permissions = null;
      this.agreed = null;
      this.subscribed = null;
      this.rejected = [];
      this.link = null;
      this.sessionId = null;
      this.token = null;
      this.lastMsgAt = 0;
      this.lastDataAt = 0;
      this.pingSeq = 0;
      this.clockSync = new ClockSync();
      this.ctxMap = new ContextClockMap();
      this.jitter = new JitterEstimator();
      this.latency = new Percentiles(4096);
      this.delay = new AdaptiveDelay();
      this.latest = /* @__PURE__ */ new Map();
      this.maxSeq = [0, -1, -1, -1];
      this.window = 8;
      this.rings = /* @__PURE__ */ new Map();
      this.counters = { frames: 0, bytes: 0, invalid: 0, stale: 0, wrongSession: 0, events: 0, reconnects: 0, gaps: 0, creditsSent: 0, latencySkipped: 0 };
      this.eventListeners = /* @__PURE__ */ new Set();
      this.errors = [];
      this.adapt = { factor: 1, lastChange: 0 };
      this.timer = null;
      this.reconnectTimer = null;
      this.connectStartedAt = 0;
      this.reconnectTimes = new Percentiles(256);
    }
    start() {
      if (!this.timer) this.timer = this.timers.setInterval(() => this.tick(), 250);
    }
    stop() {
      if (this.timer) this.timers.clearInterval(this.timer);
      this.timer = null;
      if (this.reconnectTimer) this.timers.clearTimeout(this.reconnectTimer);
      this.close("stopped");
      this.sm.to(STATE.DISCONNECTED, "stopped");
    }
    discovering() {
      this.sm.to(STATE.DISCOVERING);
    }
    connect(link) {
      if (this.link) this.close("replaced");
      this.link = link;
      this.connectStartedAt = this.connectStartedAt || this.now();
      this.sm.to(STATE.CONNECTING);
      this.lastMsgAt = this.now();
      link.control.onmessage = (e) => this.onControl(e.data);
      link.data.onmessage = (e) => this.onData(e.data);
      link.control.start && link.control.start();
      link.data.start && link.data.start();
      this.sm.to(STATE.AUTHENTICATING);
      this.send("HELLO", { caps: this.caps, token: this.token || void 0, role: "receiver" });
      this.start();
    }
    close(reason) {
      const l = this.link;
      this.link = null;
      if (!l) return;
      try {
        l.control.postMessage(makeMsg("BYE", { reason }));
      } catch (e) {
      }
      try {
        l.control.close();
        l.data.close();
      } catch (e) {
      }
    }
    send(type, body = {}, transfer) {
      if (!this.link) return;
      try {
        this.link.control.postMessage(makeMsg(type, body), transfer || []);
      } catch (e) {
        this.log(e);
      }
    }
    onControl(m) {
      const v = validateMsg(m);
      this.lastMsgAt = this.now();
      if (!v.ok) {
        this.counters.invalid++;
        return;
      }
      switch (m.type) {
        case "WELCOME":
          this.sessionId = m.sessionId;
          this.token = m.token;
          this.agreed = m.agreed;
          this.permissions = m.permissions;
          this.sm.to(STATE.NEGOTIATING);
          this.sm.to(STATE.SYNCING);
          this.send("SUBSCRIBE", { streams: this.effectiveSubscribe(), id: 1 });
          this.ping();
          break;
        case "SUBSCRIBED":
          this.subscribed = m.accepted;
          this.rejected = m.rejected || [];
          this.maybeConnected();
          break;
        case "SNAPSHOT":
          this.mirror.applySnapshot(m);
          this.maybeConnected();
          this.emitEvent({ kind: "snapshot", rev: m.rev, state: this.mirror.state });
          break;
        case "EVENT": {
          const r = this.mirror.applyEvent(m);
          this.counters.events++;
          if (r === "ok") this.emitEvent(m);
          else if (r === "gap" || r === "need_snapshot") this.send("RESYNC", { rev: this.mirror.rev });
          break;
        }
        case "METADATA":
          this.metadata = m.data;
          this.emitEvent({ kind: "metadata", data: m.data });
          break;
        case "CLOCK":
          this.ctxMap.add(m);
          this.clockStale = false;
          break;
        case "PONG":
          if (Number.isFinite(m.t0)) this.clockSync.addExchange(m.t0, m.t1, m.t2, this.now());
          break;
        case "PERMISSIONS":
          this.permissions = m.permissions;
          this.subscribed = m.accepted;
          if (!(m.permissions && m.permissions.pcm)) this.rings.clear();
        // 取り消し：受け取り済みの PCM も捨てる this.emitEvent({ kind: 'permissions', data: m }); break;
        case "ERROR":
          this.errors.push({ at: this.now(), code: m.code, detail: m.detail, supported: m.supported });
          if (this.errors.length > 50) this.errors.shift();
          if (["major_mismatch", "minor_too_old", "no_common_transport", "no_common_stream"].includes(m.code)) {
            this.fatal = m.code;
            this.close("incompatible");
            this.sm.to(STATE.DISCONNECTED, m.code);
          }
          break;
        case "BYE":
          this.link = null;
          if (m.reason === "replaced") this.sm.to(STATE.DISCONNECTED, "replaced");
          else this.lost("peer_bye");
          break;
        default:
          break;
      }
    }
    maybeConnected() {
      if (this.subscribed && this.mirror.state && (this.sm.state === STATE.SYNCING || this.sm.state === STATE.DEGRADED)) {
        this.sm.to(STATE.CONNECTED);
        if (this.connectStartedAt) {
          this.reconnectTimes.add(this.now() - this.connectStartedAt);
          this.connectStartedAt = 0;
        }
        this.backoff.reset();
      }
    }
    onData(buf) {
      const now = this.now();
      this.lastMsgAt = now;
      if (!(buf instanceof ArrayBuffer)) {
        this.counters.invalid++;
        return;
      }
      let f;
      try {
        f = decodeFrame(buf);
      } catch (e) {
        this.counters.invalid++;
        return;
      }
      if (this.sessionId != null && f.sessionId !== this.sessionId) {
        this.counters.wrongSession++;
        this.credit(f.stream, buf);
        return;
      }
      const key = f.stream * 65536 + f.channelId;
      let L = this.latest.get(key);
      if (L && !seqNewer(f.seq, L.seq) && !(f.flags & 1)) {
        this.counters.stale++;
        this.credit(f.stream, buf);
        return;
      }
      if (!L && this.maxSeq[f.stream] >= 0 && !seqNewer(f.seq, this.maxSeq[f.stream]) && !(f.flags & 1)) {
      }
      const prev = this.maxSeq[f.stream];
      if (prev >= 0 && !(f.flags & 1)) {
        const d = f.seq - prev >>> 0;
        if (d > 1 && d < 1e6) this.counters.gaps += d - 1;
      }
      if (prev < 0 || seqNewer(f.seq, prev) || f.flags & 1) this.maxSeq[f.stream] = f.seq;
      if (!L || L.values.length !== f.payload.length) {
        L = { values: new Float32Array(f.payload.length) };
        this.latest.set(key, L);
      }
      L.values.set(f.payload);
      L.seq = f.seq;
      L.frame = f.frame;
      L.recvAt = now;
      L.flags = f.flags;
      L.sampleRate = f.sampleRate;
      L.windowFrames = f.windowFrames;
      L.channels = f.channels;
      L.stream = f.stream;
      L.channelId = f.channelId;
      if (f.stream === STREAM.PCM) {
        let r = this.rings.get(f.channelId);
        if (!r) {
          r = new PcmRing(1 << 15, 2);
          this.rings.set(f.channelId, r);
        }
        r.write(f.payload, f.channels, f.windowFrames, f.frame);
      }
      if (this.lastDataAt != null && now - this.lastDataAt > 1e3) this.clockStale = true;
      this.counters.frames++;
      this.counters.bytes += buf.byteLength;
      this.lastDataAt = now;
      const sMono = Number.isFinite(f.senderMonoMs) ? f.senderMonoMs : this.ctxMap.toMono(f.frame);
      if (this.clockStale && !Number.isFinite(f.senderMonoMs)) {
        L.latencyMs = NaN;
        this.counters.latencySkipped++;
      } else if (Number.isFinite(sMono)) {
        const local = this.clockSync.ready ? this.clockSync.remoteToLocal(sMono, now) : sMono;
        const lat = now - local;
        L.latencyMs = lat;
        this.latency.add(lat);
        this.delay.add(lat);
        this.jitter.add(local, now);
      }
      if (this.sm.state === STATE.DEGRADED && this.subscribed) this.sm.to(STATE.CONNECTED, "data_resumed");
      this.credit(f.stream, buf);
    }
    credit(stream, buf) {
      if (!this.link) return;
      try {
        const ack = this.maxSeq[stream];
        this.link.data.postMessage({ axl: PROTOCOL.major, type: "CREDIT", stream, ack: ack >= 0 ? ack : void 0, n: ack >= 0 ? void 0 : 1, window: this.window, buffers: [buf] }, [buf]);
        this.counters.creditsSent++;
      } catch (e) {
      }
    }
    ping() {
      this.send("PING", { t0: this.now(), id: ++this.pingSeq });
    }
    tick() {
      const now = this.now(), idle = now - this.lastMsgAt, st = this.sm.state;
      if (this.link && (st === STATE.CONNECTED || st === STATE.SYNCING || st === STATE.DEGRADED) && now - (this._lastPing || 0) > this.pingMs) {
        this._lastPing = now;
        this.ping();
      }
      const wantsData = (this.subscribed || []).length > 0, noData = now - this.lastDataAt > this.degradeMs;
      if (st === STATE.CONNECTED && (idle > this.degradeMs || wantsData && noData)) this.sm.to(STATE.DEGRADED, idle > this.degradeMs ? "no_messages" : this.mirror.state && this.mirror.state.audioState && this.mirror.state.audioState !== "running" ? "source_audio_" + this.mirror.state.audioState : "no_data");
      if ((st === STATE.DEGRADED || st === STATE.CONNECTED || st === STATE.SYNCING || st === STATE.AUTHENTICATING || st === STATE.CONNECTING) && idle > this.lostMs) this.lost("timeout");
    }
    lost(reason) {
      if (this.sm.state === STATE.RECONNECTING || this.sm.state === STATE.DISCONNECTED && this.fatal) return;
      this.close(reason);
      this.counters.reconnects++;
      this.sm.to(STATE.RECONNECTING, reason);
      this.connectStartedAt = this.now();
      this.scheduleReconnect();
    }
    scheduleReconnect() {
      const d = this.backoff.next();
      if (d == null || !this.reconnect) {
        this.sm.to(STATE.DISCONNECTED, d == null ? "gave_up" : "no_reconnect");
        return;
      }
      this.reconnectTimer = this.timers.setTimeout(async () => {
        this.reconnectTimer = null;
        if (this.sm.state !== STATE.RECONNECTING) return;
        this.sm.to(STATE.DISCOVERING);
        try {
          const link = await this.reconnect();
          if (link) {
            this.connect(link);
            return;
          }
        } catch (e) {
          this.log(e);
          this.lastError = e.code || e.message;
          if (e.code === "peer_closed" || e.code === "no_peer_window") {
            this.sm.to(STATE.DISCONNECTED, e.code);
            return;
          }
        }
        if (this.sm.state === STATE.DISCOVERING) {
          this.sm.to(STATE.RECONNECTING, "retry");
          this.scheduleReconnect();
        }
      }, d);
    }
    // 受信側の負荷に応じて購読レートを下げる・戻す（描画の FPS を渡す）
    reportRenderFps(fps) {
      const now = this.now();
      if (now - this.adapt.lastChange < 2e3 || this.sm.state !== STATE.CONNECTED) return;
      let f = this.adapt.factor;
      if (fps < 30 && f > 0.25) f /= 2;
      else if (fps > 55 && f < 1) f = Math.min(1, f * 2);
      else return;
      this.adapt.factor = f;
      this.adapt.lastChange = now;
      this.send("SUBSCRIBE", { streams: this.effectiveSubscribe(), id: 2 });
    }
    effectiveSubscribe() {
      return this.subscribeReq.map((s) => s.rate ? { ...s, rate: Math.max(5, Math.round(s.rate * this.adapt.factor)) } : s);
    }
    setSubscribe(list) {
      this.subscribeReq = list;
      if (this.agreed) this.send("SUBSCRIBE", { streams: this.effectiveSubscribe(), id: 3 });
    }
    emitEvent(e) {
      for (const f of this.eventListeners) try {
        f(e);
      } catch (x) {
      }
    }
    diagnostics() {
      return {
        state: this.sm.state,
        reason: this.sm.reason,
        sessionId: this.sessionId,
        agreed: this.agreed,
        permissions: this.permissions,
        subscribed: this.subscribed,
        rejected: this.rejected,
        latencyMs: this.latency.summary(),
        jitterMs: this.jitter.value,
        targetDelayMs: this.delay.target,
        clockOffsetMs: this.clockSync.offsetAt(this.now()),
        clockDriftPpm: this.clockSync.driftPpm,
        rttMinMs: this.clockSync.rttMin,
        reconnectMs: this.reconnectTimes.summary(),
        counters: { ...this.counters },
        adaptFactor: this.adapt.factor,
        errors: this.errors.slice(-5),
        history: this.sm.history.slice(-10),
        fatal: this.fatal || null
      };
    }
  };
  var VisualInputAdapter = class {
    constructor(receiver) {
      this.r = receiver;
      this.obj = /* @__PURE__ */ new Map();
    }
    get linked() {
      return this.r.sm.linked;
    }
    get state() {
      return this.r.sm.state;
    }
    // 自律生成モード：接続していない・データが古い時は true。映像はこれを見て止めずに自律生成へ移る。
    get autonomous() {
      return !this.linked || this.r.now() - this.r.lastDataAt > this.r.degradeMs;
    }
    features(channelId = MASTER_CHANNEL) {
      const L = this.r.latest.get(STREAM.FEATURE * 65536 + channelId);
      if (!L) return null;
      let o = this.obj.get(channelId);
      if (!o) {
        o = {};
        this.obj.set(channelId, o);
      }
      featuresToObject(L.values, o);
      o.frame = L.frame;
      o.sampleRate = L.sampleRate;
      o.ageMs = this.r.now() - L.recvAt;
      o.silent = !!(L.flags & 2);
      o.latencyMs = L.latencyMs;
      return o;
    }
    spectrum(channelId = MASTER_CHANNEL) {
      const L = this.r.latest.get(STREAM.SPECTRUM * 65536 + channelId);
      return L ? { db: L.values, frame: L.frame, sampleRate: L.sampleRate, ageMs: this.r.now() - L.recvAt } : null;
    }
    pcm(channelId = MASTER_CHANNEL) {
      return this.r.rings.get(channelId) || null;
    }
    get metadata() {
      return this.r.metadata;
    }
    get sourceState() {
      return this.r.mirror.state;
    }
    onEvent(f) {
      this.r.eventListeners.add(f);
      return () => this.r.eventListeners.delete(f);
    }
    reportRenderFps(fps) {
      this.r.reportRenderFps(fps);
    }
    diagnostics() {
      return this.r.diagnostics();
    }
  };

  // src/permission.js
  function makeGrant({ pcm = false, pcmTtlMs = 5 * 60 * 1e3, channels = [MASTER_CHANNEL], maxRateHz = 120, maxBands = 256, videoExport = true, audioExport = false, now = Date.now() } = {}) {
    return { feature: true, spectrum: true, events: true, metadata: true, pcm: !!pcm, pcmExp: pcm ? now + pcmTtlMs : 0, channels: [...channels], maxRateHz, maxBands, videoExport, audioExport: !!pcm && !!audioExport };
  }
  function filterSubscribe(req, grant, agreed, now = Date.now()) {
    const accepted = [], rejected = [];
    const list = Array.isArray(req && req.streams) ? req.streams.slice(0, 16) : [];
    for (const s of list) {
      const name = s && s.stream;
      if (!STREAM_ID[name]) {
        rejected.push({ stream: String(name), reason: "unknown_stream" });
        continue;
      }
      if (agreed && !agreed.streams.includes(name)) {
        rejected.push({ stream: name, reason: "not_negotiated" });
        continue;
      }
      if (name === "pcm" && !(grant.pcm && grant.pcmExp > now)) {
        rejected.push({ stream: name, reason: grant.pcm ? "pcm_grant_expired" : "pcm_not_permitted" });
        continue;
      }
      if (!grant[name]) {
        rejected.push({ stream: name, reason: "not_permitted" });
        continue;
      }
      const want = Array.isArray(s.channels) && s.channels.length ? s.channels : [MASTER_CHANNEL];
      const channels = want.filter((c) => Number.isInteger(c) && grant.channels.includes(c)).slice(0, LIMITS.maxChannels);
      const denied = want.filter((c) => !channels.includes(c));
      if (!channels.length) {
        rejected.push({ stream: name, reason: "channel_not_permitted", channels: denied });
        continue;
      }
      const maxRate = Math.min(grant.maxRateHz, agreed ? agreed.maxRateHz : LIMITS.maxRateHz, LIMITS.maxRateHz);
      const out = { stream: name, channels };
      if (name !== "pcm") out.rate = Math.max(1, Math.min(maxRate, +s.rate || (name === "feature" ? 60 : 30)));
      if (name === "spectrum") {
        const allowed = (agreed && agreed.spectrumBands.length ? agreed.spectrumBands : [64]).filter((b) => b <= grant.maxBands);
        out.bands = allowed.includes(s.bands) ? s.bands : allowed[allowed.length - 1] || 64;
      }
      if (name === "pcm") out.block = [256, 512, 1024, 2048, 4096].includes(s.block) ? s.block : 1024;
      accepted.push(out);
      if (denied.length) rejected.push({ stream: name, reason: "channel_not_permitted", channels: denied });
    }
    return { accepted, rejected };
  }
  function toTapConfig(accepted) {
    const cfg = { feature: { on: false }, spectrum: { on: false }, pcm: { on: false } };
    for (const a of accepted) cfg[a.stream] = { on: true, ...a };
    return cfg;
  }

  // src/sender-core.js
  var SenderCore = class {
    constructor({ caps = defaultCaps(), getGrant, store = new StateStore(), getMetadata = () => ({}), tap, now = monoNow, tokenTtlMs = 10 * 60 * 1e3, initialCredits = 8, log = () => {
    } } = {}) {
      Object.assign(this, { caps, getGrant, store, getMetadata, tap, now, tokenTtlMs, initialCredits, log });
      this.session = null;
      this.stats = { sessions: 0, replaced: 0, rejectedMsgs: 0, resumed: 0 };
    }
    // 新しい接続（control: MessagePort 互換、data: Audio Tap へ渡すポート）。resumeToken が有効なら同じセッションを続ける。
    attach({ control, data, peer = "", resumeToken = null }) {
      const old = this.session;
      let id, token, tokenExp;
      const wall = Date.now();
      if (old && resumeToken && resumeToken === old.token && old.tokenExp > wall) {
        id = old.id;
        token = old.token;
        tokenExp = old.tokenExp;
        this.stats.resumed++;
      } else {
        id = randomId32();
        token = randomToken();
        tokenExp = wall + this.tokenTtlMs;
      }
      if (old) {
        this.stats.replaced++;
        try {
          old.control.postMessage(makeMsg("BYE", { reason: "replaced" }));
        } catch (e) {
        }
        try {
          old.control.close();
        } catch (e) {
        }
      }
      const s = { id, token, tokenExp, control, agreed: null, grant: null, accepted: [], peer, helloAt: 0 };
      this.session = s;
      this.stats.sessions++;
      control.onmessage = (e) => this.onControl(s, e.data);
      if (control.start) control.start();
      this.tap.attachDataPort(data);
      this.tap.configure({ feature: { on: false }, spectrum: { on: false }, pcm: { on: false } }, id, 0);
      return s;
    }
    send(s, type, body, transfer) {
      if (!s || this.session !== s) return;
      try {
        s.control.postMessage(makeMsg(type, body), transfer || []);
      } catch (e) {
        this.log("send failed", e);
      }
    }
    onControl(s, m) {
      if (this.session !== s) return;
      const v = validateMsg(m);
      if (!v.ok) {
        this.stats.rejectedMsgs++;
        if (v.code === "major_mismatch") {
          this.send(s, "ERROR", { code: "major_mismatch", supported: this.caps.protocol });
        } else this.send(s, "ERROR", { code: v.code });
        return;
      }
      switch (m.type) {
        case "HELLO": {
          const n = negotiate(this.caps, m.caps);
          if (!n.ok) {
            this.send(s, "ERROR", { code: n.code, detail: n.detail, supported: this.caps.protocol });
            return;
          }
          s.agreed = n.agreed;
          s.grant = this.getGrant();
          s.helloAt = this.now();
          this.send(s, "WELCOME", { sessionId: s.id, token: s.token, tokenExp: s.tokenExp, agreed: n.agreed, degraded: n.degraded, missing: n.missing, permissions: publicGrant(s.grant), caps: this.caps });
          this.send(s, "SNAPSHOT", this.store.snapshot());
          if (n.agreed.metadata) this.send(s, "METADATA", { rev: this.store.rev, data: this.getMetadata() });
          if (this.onWelcome) this.onWelcome(s);
          break;
        }
        case "SUBSCRIBE": {
          if (!s.agreed) {
            this.send(s, "ERROR", { code: "not_negotiated" });
            return;
          }
          s.grant = this.getGrant();
          const r = filterSubscribe(m, s.grant, s.agreed);
          s.accepted = r.accepted;
          this.tap.configure(toTapConfig(r.accepted), s.id, this.initialCredits);
          this.send(s, "SUBSCRIBED", { accepted: r.accepted, rejected: r.rejected, id: m.id });
          break;
        }
        case "PING": {
          const t = this.now();
          this.send(s, "PONG", { t0: m.t0, t1: t, t2: this.now(), id: m.id });
          break;
        }
        case "RESYNC": {
          const missed = Number.isFinite(m.rev) ? this.store.since(m.rev) : null;
          if (missed && missed.length <= 64) for (const ev of missed) this.send(s, "EVENT", ev);
          else this.send(s, "SNAPSHOT", this.store.snapshot());
          break;
        }
        case "BYE": {
          this.detach("peer_bye");
          break;
        }
        default:
          break;
      }
    }
    // 状態変更（音源の追加・削除・再生・停止・設定変更）
    emit(kind, data) {
      const ev = this.store.apply(kind, data);
      if (this.session && this.session.agreed && this.session.agreed.events) this.send(this.session, "EVENT", ev);
      return ev;
    }
    metadata() {
      const s = this.session;
      if (s && s.agreed && s.agreed.metadata) this.send(s, "METADATA", { rev: this.store.rev, data: this.getMetadata() });
    }
    clock({ frame, sampleRate, outputLatency = null }) {
      const s = this.session;
      if (s && s.agreed) this.send(s, "CLOCK", { frame, sampleRate, mono: this.now(), outputLatency });
    }
    heartbeat() {
      const s = this.session;
      if (s && s.agreed) this.send(s, "HEARTBEAT", { t: this.now() });
    }
    // 権限の再評価（例：PRO の期限切れ）。PCM が外れたら購読を止めて知らせる。
    refreshGrant() {
      const s = this.session;
      if (!s || !s.agreed) return;
      const g = this.getGrant();
      const prevPcm = s.grant && s.grant.pcm;
      s.grant = g;
      const r = filterSubscribe({ streams: s.accepted }, g, s.agreed);
      const changed = JSON.stringify(r.accepted) !== JSON.stringify(s.accepted);
      if (changed) {
        s.accepted = r.accepted;
        this.tap.configure(toTapConfig(r.accepted), s.id, 0);
      }
      if (changed || prevPcm !== g.pcm) this.send(s, "PERMISSIONS", { permissions: publicGrant(g), accepted: r.accepted, revoked: r.rejected });
    }
    detach(reason = "closed") {
      const s = this.session;
      if (!s) return;
      this.session = null;
      this.tap.configure({ feature: { on: false }, spectrum: { on: false }, pcm: { on: false } }, s.id, 0);
      try {
        s.control.postMessage(makeMsg("BYE", { reason }));
      } catch (e) {
      }
      try {
        s.control.close();
      } catch (e) {
      }
    }
  };
  function publicGrant(g) {
    return { feature: g.feature, spectrum: g.spectrum, pcm: g.pcm, pcmExp: g.pcmExp, events: g.events, metadata: g.metadata, channels: g.channels, maxRateHz: g.maxRateHz, videoExport: g.videoExport, audioExport: g.audioExport };
  }

  // src/transports/window-port.js
  function discover({ allowedOrigins, token = null, timeoutMs = 3e3, win = window, peer = null } = {}) {
    return new Promise((resolve, reject) => {
      const peers = peer ? peer.closed ? [] : [peer] : [win.opener, win.parent !== win ? win.parent : null].filter(Boolean);
      if (peer && peer.closed) {
        reject(Object.assign(new Error("peer_closed"), { code: "peer_closed" }));
        return;
      }
      if (!peers.length) {
        reject(Object.assign(new Error("no_peer_window"), { code: "no_peer_window" }));
        return;
      }
      const allow = new Set(allowedOrigins);
      const done = (fn, v) => {
        win.removeEventListener("message", h);
        clearTimeout(t);
        fn(v);
      };
      const h = (e) => {
        const m = e.data;
        if (!m || m.axl !== PROTOCOL.major || m.type !== "OFFER" || !allow.has(e.origin) || !peers.includes(e.source) || e.ports.length !== 2) return;
        done(resolve, { control: e.ports[0], data: e.ports[1], origin: e.origin, transport: "window-port" });
      };
      win.addEventListener("message", h);
      const t = setTimeout(() => done(reject, Object.assign(new Error("discover_timeout"), { code: (peer || win.opener) && (peer || win.opener).closed ? "peer_closed" : "discover_timeout" })), timeoutMs);
      for (const p of peers) for (const o of allow) {
        try {
          p.postMessage(makeMsg("DISCOVER", { token: token || void 0, want: "audio" }), o);
        } catch (e) {
        }
      }
    });
  }
  function inPagePair() {
    const c = new MessageChannel(), d = new MessageChannel();
    return { sender: { control: c.port1, data: d.port1 }, receiver: { control: c.port2, data: d.port2, transport: "in-page" } };
  }

  // raw:/home/user/axiom-link/src/worklet/axiom-tap.worklet.js
  var axiom_tap_worklet_default = "// AXIOM LINK \u2014 Audio Tap + Feature Extractor\uFF08AudioWorklet\uFF09v1.0\n// \u30FB\u518D\u751F\u7D4C\u8DEF\u3068\u306F\u4E26\u5217\u306B\u63A5\u7D9A\u3059\u308B\uFF08\u5165\u529B\u3092\u8AAD\u3080\u3060\u3051\u3002\u51FA\u529B\u306F\u5E38\u306B\u7121\u97F3\u3067\u3001\u547C\u3073\u51FA\u3057\u5074\u304C Gain(0) \u2192 destination \u306B\u7E4B\u3044\u3067\u51E6\u7406\u3092\u7DAD\u6301\u3059\u308B\uFF09\u3002\n// \u30FBprocess() \u306E\u4E2D\u3067\u306F\u30E1\u30E2\u30EA\u3092\u78BA\u4FDD\u3057\u306A\u3044\uFF08\u30D0\u30C3\u30D5\u30A1\u306F\u8A2D\u5B9A\u6642\u306B\u78BA\u4FDD\u3057\u3001\u53D7\u4FE1\u5074\u304C\u8FD4\u3057\u305F\u3082\u306E\u3092\u518D\u5229\u7528\u3059\u308B\uFF09\u3002\n// \u30FB\u9023\u7D9A\u30C7\u30FC\u30BF\u306F\u3053\u306E\u30B9\u30EC\u30C3\u30C9\u304B\u3089 MessagePort \u3067\u53D7\u4FE1\u5074\u3078\u76F4\u9001\u3059\u308B\uFF08\u9001\u4FE1\u5074\u306E\u30E1\u30A4\u30F3\u30B9\u30EC\u30C3\u30C9\u3092\u901A\u3089\u306A\u3044\uFF09\u3002\n// \u30FB\u8A2D\u5B9A\uFF08\u8CFC\u8AAD\u30FB\u6A29\u9650\uFF09\u306F node.port\uFF08\u9001\u4FE1\u5074\u30E1\u30A4\u30F3\u30B9\u30EC\u30C3\u30C9\uFF09\u304B\u3089\u3060\u3051\u53D7\u3051\u4ED8\u3051\u308B\u3002\u30C7\u30FC\u30BF\u30DD\u30FC\u30C8\u304B\u3089\u306F CREDIT \u3060\u3051\u3092\u53D7\u3051\u4ED8\u3051\u308B\u3002\n// \u30FB\u3053\u306E\u30D5\u30A1\u30A4\u30EB\u306F\u5358\u72EC\u3067\u8AAD\u3081\u308B\u666E\u901A\u306E\u30B9\u30AF\u30EA\u30D7\u30C8\uFF08ES \u30E2\u30B8\u30E5\u30FC\u30EB\u3067\u306F\u306A\u3044\uFF09\u3002\u5B9A\u6570\u306F src/protocol.js \u3068\u540C\u3058\u5024\uFF08\u30C6\u30B9\u30C8\u3067\u7167\u5408\uFF09\u3002\n\nconst AXL_MAGIC = 0x4b4c5841, AXL_MAJOR = 1, AXL_MINOR = 0, AXL_HEADER = 48, AXL_MASTER = 0xffff;\nconst S_FEATURE = 1, S_SPECTRUM = 2, S_PCM = 3;\nconst F_FEATURES = 1, F_SPECTRUM = 2, F_PCM = 3;\nconst FLAG_DISCONT = 1, FLAG_SILENT = 2;\nconst N_FEATURES = 24;\nconst BAND_EDGES = [20, 60, 250, 500, 2000, 4000, 6000, 20000];\nconst MAX_CREDITS = 512, DEFAULT_WINDOW = 8;\n\nclass FFT {\n  constructor(n) {\n    this.n = n; this.re = new Float32Array(n); this.im = new Float32Array(n);\n    this.rev = new Uint32Array(n); const bits = Math.log2(n) | 0;\n    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); this.rev[i] = r; }\n    this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);\n    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(-2 * Math.PI * i / n); this.sin[i] = Math.sin(-2 * Math.PI * i / n); }\n  }\n  run() { // in-place on re/im\n    const { n, re, im, rev, cos, sin } = this;\n    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }\n    for (let size = 2; size <= n; size <<= 1) {\n      const half = size >> 1, step = n / size;\n      for (let s = 0; s < n; s += size) for (let k = 0; k < half; k++) {\n        const a = s + k, b = a + half, wr = cos[k * step], wi = sin[k * step];\n        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;\n        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;\n      }\n    }\n  }\n}\n\n// 1\u5165\u529B\uFF08= 1\u30C1\u30E3\u30F3\u30CD\u30EB ID\uFF09\u3076\u3093\u306E\u89E3\u6790\u5668\u3002\u3059\u3079\u3066\u4E8B\u524D\u78BA\u4FDD\u3002\nclass FeatureExtractor {\n  constructor(sr, fftSize, hop) {\n    this.sr = sr; this.N = fftSize; this.hop = hop;\n    this.ringL = new Float32Array(fftSize); this.ringR = new Float32Array(fftSize); this.w = 0; this.filled = 0;\n    this.sinceHop = 0; this.hopSumSq = 0; this.hopPeak = 0;\n    this.fft = new FFT(fftSize); this.win = new Float32Array(fftSize);\n    for (let i = 0; i < fftSize; i++) this.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (fftSize - 1));\n    this.winSum = this.win.reduce((a, b) => a + b, 0);\n    this.mag = new Float32Array(fftSize / 2); this.prevMag = new Float32Array(fftSize / 2);\n    this.feat = new Float32Array(N_FEATURES).fill(NaN);\n    // \u5E2F\u57DF \u2192 bin \u306E\u7BC4\u56F2\n    this.bandBins = new Uint16Array(BAND_EDGES.length);\n    for (let i = 0; i < BAND_EDGES.length; i++) this.bandBins[i] = Math.min(fftSize / 2, Math.round(BAND_EDGES[i] / sr * fftSize));\n    // \u30AA\u30F3\u30BB\u30C3\u30C8\u30FBBPM\n    this.hopRate = sr / hop; this.envLen = Math.round(this.hopRate * 8); this.env = new Float32Array(this.envLen); this.envW = 0; this.envFilled = 0;\n    this.fluxMean = 0; this.fluxVar = 0; this.lastOnsetHop = -1e9; this.hopCount = 0; this.onsetHold = 0;\n    this.bpm = NaN; this.bpmConf = 0; this.beatPeriodHops = 0; this.beatRefHop = 0; this.nextBpmHop = 0;\n    this.minLag = Math.max(2, Math.floor(this.hopRate * 60 / 200)); this.maxLag = Math.ceil(this.hopRate * 60 / 60);\n    this.acf = new Float32Array(this.maxLag + 2);\n    this.hps = new Float32Array(fftSize / 2);\n    this.specOut = null; this.specMap = null; this.specBands = 0;\n    this.silent = true; this.onsetLatch = 0; this.peakLatch = 0;\n  }\n  latchOut() { this.feat[13] = this.onsetLatch; this.feat[1] = this.peakLatch; this.onsetLatch = 0; this.peakLatch = 0; return this.feat; }\n  setSpectrumBands(b) {\n    if (b === this.specBands) return;\n    this.specBands = b; this.specOut = new Float32Array(b); this.specMap = new Uint16Array(b + 1);\n    const nyq = this.sr / 2, lo = 20, hi = Math.min(20000, nyq), M = this.N / 2;\n    for (let i = 0; i <= b; i++) this.specMap[i] = Math.min(M, Math.max(1, Math.round(lo * Math.pow(hi / lo, i / b) / this.sr * this.N)));\n  }\n  // 1\u30D6\u30ED\u30C3\u30AF\uFF08128 frame \u306A\u3069\uFF09\u3092\u53D6\u308A\u8FBC\u307F\u3001hop \u3054\u3068\u306B true \u3092\u8FD4\u3059\u56DE\u6570\u3092\u6570\u3048\u308B\n  push(L, R, start, len) {\n    const N = this.N; let hops = 0;\n    for (let i = start; i < start + len; i++) {\n      const l = L[i], r = R ? R[i] : l;\n      this.ringL[this.w] = l; this.ringR[this.w] = r; this.w = (this.w + 1) % N;\n      const m = (l + r) * 0.5, a = Math.abs(l) > Math.abs(r) ? Math.abs(l) : Math.abs(r);\n      this.hopSumSq += m * m; if (a > this.hopPeak) this.hopPeak = a;\n      if (this.filled < N) this.filled++;\n      if (++this.sinceHop >= this.hop) { this.sinceHop = 0; this.analyse(); hops++; }\n    }\n    return hops;\n  }\n  analyse() {\n    const N = this.N, M = N / 2, f = this.feat, re = this.fft.re, im = this.fft.im, sr = this.sr;\n    const rms = Math.sqrt(this.hopSumSq / this.hop), peak = this.hopPeak; this.hopSumSq = 0; this.hopPeak = 0;\n    let sLL = 0, sRR = 0, sLR = 0, sMM = 0, sSS = 0;\n    for (let k = 0; k < N; k++) {\n      const idx = (this.w + k) % N, l = this.ringL[idx], r = this.ringR[idx];\n      sLL += l * l; sRR += r * r; sLR += l * r; const m = (l + r) * .5, s = (l - r) * .5; sMM += m * m; sSS += s * s;\n      re[k] = m * this.win[k]; im[k] = 0;\n    }\n    this.fft.run();\n    const norm = 2 / this.winSum; let tot = 0, wsum = 0, geo = 0, ari = 0, flux = 0, nz = 0;\n    for (let k = 0; k < M; k++) {\n      const mg = Math.sqrt(re[k] * re[k] + im[k] * im[k]) * norm; this.mag[k] = mg;\n      const p = mg * mg; tot += p; wsum += p * k;\n      if (k > 0) { geo += Math.log(p + 1e-20); ari += p; nz++; }\n      const d = mg - this.prevMag[k]; if (d > 0) flux += d; this.prevMag[k] = mg;\n    }\n    f[0] = rms; f[1] = peak;\n    for (let b = 0; b < 7; b++) { let s = 0; const a = this.bandBins[b], z = Math.max(a + 1, this.bandBins[b + 1]); for (let k = a; k < z && k < M; k++) s += this.mag[k] * this.mag[k]; f[2 + b] = Math.sqrt(s); }\n    f[9] = tot > 0 ? wsum / tot * sr / N : 0;\n    f[10] = ari > 0 ? Math.exp(geo / nz) / (ari / nz) : 0;\n    let acc = 0, ro = 0; for (let k = 0; k < M; k++) { acc += this.mag[k] * this.mag[k]; if (acc >= tot * 0.85) { ro = k; break; } } f[11] = ro * sr / N;\n    f[12] = flux;\n    // \u30AA\u30F3\u30BB\u30C3\u30C8\uFF1A\u30D5\u30E9\u30C3\u30AF\u30B9\u306E\u5E73\u5747\uFF0B2\u03C3\u3092\u8D85\u3048\u305F\u3089\uFF08100ms \u306E\u4E0D\u5FDC\u671F\uFF09\n    const a = 0.05; const dv = flux - this.fluxMean; this.fluxMean += a * dv; this.fluxVar = (1 - a) * (this.fluxVar + a * dv * dv);\n    const thr = this.fluxMean + 2 * Math.sqrt(this.fluxVar) + 1e-4; let onset = 0;\n    if (flux > thr && (this.hopCount - this.lastOnsetHop) > this.hopRate * 0.1 && rms > 1e-4) { onset = Math.min(1, (flux - thr) / (thr + 1e-9)); this.lastOnsetHop = this.hopCount; }\n    f[13] = onset;\n    // \u9001\u4FE1\u30EC\u30FC\u30C8\u304C hop \u3088\u308A\u4F4E\u3044\u6642\u306B\u53D6\u308A\u3053\u307C\u3055\u306A\u3044\u3088\u3046\u3001\u6B21\u306E\u9001\u4FE1\u307E\u3067\u6700\u5927\u5024\u3092\u4FDD\u6301\u3059\u308B\n    if (onset > this.onsetLatch) this.onsetLatch = onset; if (peak > this.peakLatch) this.peakLatch = peak;\n    f[14] = sLL > 0 && sRR > 0 ? sLR / Math.sqrt(sLL * sRR) : 0;\n    f[15] = sMM > 0 ? Math.sqrt(sSS / sMM) : 0;\n    // BPM\uFF1A\u30AA\u30F3\u30BB\u30C3\u30C8\u5305\u7D61\uFF08\u534A\u6CE2\u6574\u6D41\u3057\u305F\u30D5\u30E9\u30C3\u30AF\u30B9\uFF09\u306E\u81EA\u5DF1\u76F8\u95A2\u30018 \u79D2\u7A93\u30010.5 \u79D2\u3054\u3068\u306B\u66F4\u65B0\n    this.env[this.envW] = Math.max(0, flux - this.fluxMean); this.envW = (this.envW + 1) % this.envLen; if (this.envFilled < this.envLen) this.envFilled++;\n    if (this.hopCount >= this.nextBpmHop) { this.nextBpmHop = this.hopCount + Math.round(this.hopRate * 0.5); this.estimateBpm(); }\n    f[16] = this.bpm; f[17] = this.bpmConf;\n    f[18] = this.beatPeriodHops > 0 ? (((this.hopCount - this.beatRefHop) % this.beatPeriodHops) + this.beatPeriodHops) % this.beatPeriodHops / this.beatPeriodHops : NaN;\n    f[19] = this.envFilled / this.hopRate;\n    this.estimatePitch(tot);\n    f[23] = N / sr;\n    this.silent = peak < 1e-6;\n    this.hopCount++;\n  }\n  estimateBpm() {\n    const L = this.envFilled; if (L < this.hopRate * 3) { this.bpm = NaN; this.bpmConf = 0; return; }\n    const env = this.env, W = this.envLen, start = (this.envW - L + W) % W;\n    let mean = 0; for (let i = 0; i < L; i++) mean += env[(start + i) % W]; mean /= L;\n    let e0 = 0; for (let i = 0; i < L; i++) { const x = env[(start + i) % W] - mean; e0 += x * x; }\n    if (e0 <= 1e-12) { this.bpm = NaN; this.bpmConf = 0; return; }\n    let best = 0, bestLag = 0, sum = 0, cnt = 0;\n    for (let lag = this.minLag; lag <= this.maxLag && lag < L; lag++) {\n      let s = 0; for (let i = lag; i < L; i++) s += (env[(start + i) % W] - mean) * (env[(start + i - lag) % W] - mean);\n      s /= e0; this.acf[lag] = s; sum += s; cnt++;\n      if (s > best) { best = s; bestLag = lag; }\n    }\n    if (!bestLag) { this.bpm = NaN; this.bpmConf = 0; return; }\n    // \u653E\u7269\u7DDA\u88DC\u9593\u3067\u5C0F\u6570\u30E9\u30B0\n    let lagF = bestLag; if (bestLag > this.minLag && bestLag < this.maxLag) { const y0 = this.acf[bestLag - 1], y1 = this.acf[bestLag], y2 = this.acf[bestLag + 1], d = y0 - 2 * y1 + y2; if (d < 0) lagF = bestLag + 0.5 * (y0 - y2) / d; }\n    let bpm = 60 * this.hopRate / lagF; while (bpm < 70) bpm *= 2; while (bpm > 180) bpm /= 2;\n    this.bpm = bpm; this.bpmConf = Math.max(0, Math.min(1, best - Math.max(0, sum / cnt)));\n    // \u4F4D\u76F8\uFF1A\u5468\u671F\u3067\u6298\u308A\u7573\u3093\u3060\u5305\u7D61\u304C\u6700\u5927\u306B\u306A\u308B\u4F4D\u7F6E\n    const P = Math.round(lagF); let bo = 0, bv = -1;\n    for (let o = 0; o < P; o++) { let s = 0; for (let i = L - 1 - o; i >= 0; i -= P) s += env[(start + i) % W]; if (s > bv) { bv = s; bo = o; } }\n    this.beatPeriodHops = lagF; this.beatRefHop = this.hopCount - bo;\n  }\n  estimatePitch(tot) {\n    const f = this.feat, M = this.N / 2, sr = this.sr, N = this.N, mag = this.mag;\n    const lo = Math.max(4, Math.floor(80 / sr * N)), hi = Math.min(Math.floor(M / 3), Math.ceil(2000 / sr * N));\n    let best = 0, bk = 0, s = 0, c = 0;\n    for (let k = lo; k <= hi; k++) { const v = mag[k] * mag[2 * k] * mag[3 * k]; this.hps[k] = v; s += v; c++; if (v > best) { best = v; bk = k; } }\n    if (!bk || tot <= 1e-12) { f[20] = NaN; f[21] = 0; f[22] = 0; return; }\n    let kf = bk; if (bk > lo && bk < hi) { const y0 = mag[bk - 1], y1 = mag[bk], y2 = mag[bk + 1], d = y0 - 2 * y1 + y2; if (d < 0) kf = bk + 0.5 * (y0 - y2) / d; }\n    f[20] = kf * sr / N; f[21] = Math.max(0, Math.min(1, 1 - (s / c) / best));\n    let h = 0; for (let m = 1; m * bk < M && m <= 16; m++) for (let d = -1; d <= 1; d++) { const k = m * bk + d; if (k > 0 && k < M) h += mag[k] * mag[k]; }\n    f[22] = Math.min(1, h / tot);\n  }\n  spectrumDb() {\n    const out = this.specOut, map = this.specMap, mag = this.mag;\n    for (let b = 0; b < this.specBands; b++) { let s = 0, n = 0; const a = map[b], z = Math.max(a + 1, map[b + 1]); for (let k = a; k < z; k++) { s += mag[k] * mag[k]; n++; } const v = Math.sqrt(s / n); out[b] = v > 1e-6 ? 20 * Math.log10(v) : -120; }\n    return out;\n  }\n}\n\nclass AxiomTapProcessor extends AudioWorkletProcessor {\n  constructor(options) {\n    super();\n    const o = (options && options.processorOptions) || {};\n    this.channelIds = o.channelIds || [AXL_MASTER];\n    this.fftSize = o.fftSize || 2048; this.hop = o.hop || 512;\n    this.sessionId = 0; this.data = null; this.running = true;\n    this.ex = this.channelIds.map(() => new FeatureExtractor(sampleRate, this.fftSize, this.hop));\n    this.cfg = { feature: { on: false, rate: 60, channels: [AXL_MASTER] }, spectrum: { on: false, rate: 30, bands: 64, channels: [AXL_MASTER] }, pcm: { on: false, block: 1024, channels: [AXL_MASTER] } };\n    this.credits = { 1: 0, 2: 0, 3: 0 }; this.pools = { 1: [], 2: [], 3: [] };\n    this.seq = new Uint32Array(4); this.window = DEFAULT_WINDOW; this.rot = 0; this.nextSend = new Float64Array(3 * 64);\n    this.stats = { sent: [0, 0, 0, 0], dropped: [0, 0, 0, 0], alloc: [0, 0, 0, 0], returned: [0, 0, 0, 0] };\n    this.lastFrame = -1; this.discont = true; this.statsAt = 0;\n    // \u30AF\u30EC\u30B8\u30C3\u30C8\u304C\u5931\u308F\u308C\u305F\u6642\uFF08\u6B20\u640D\u306E\u3042\u308B\u7D4C\u8DEF\u30FB\u53D7\u4FE1\u5074\u306E\u505C\u6B62\uFF09\u306E\u56DE\u5FA9\uFF1A\u4E00\u5B9A\u6642\u9593\u8FD4\u4E8B\u304C\u306A\u3051\u308C\u3070 1 \u679A\u3060\u3051\u8A66\u3057\u306B\u9001\u308B\u3002\u9593\u9694\u306F\u500D\u3005\u3067\u6700\u5927 5 \u79D2\n    this.creditAt = new Float64Array(4); this.probeGap = new Float64Array(4).fill(0); this.stats.probes = [0, 0, 0, 0];\n    this.pcmBuf = this.channelIds.map(() => null); this.pcmFill = new Uint32Array(this.channelIds.length); this.pcmFrame = new Float64Array(this.channelIds.length);\n    this.port.onmessage = e => this.onControl(e.data);\n    if (o.streams) this.onControl({ type: 'config', streams: o.streams, credits: 8 }); // \u521D\u671F\u8A2D\u5B9A\uFF08\u30AA\u30D5\u30E9\u30A4\u30F3\u63CF\u753B\u306E\u8A66\u9A13\u306A\u3069\uFF09\n  }\n  onControl(m) {\n    if (!m || typeof m !== 'object') return;\n    if (m.type === 'port' && m.port) { if (this.data) try { this.data.close(); } catch (e) {} this.data = m.port; this.data.onmessage = e => this.onData(e.data); this.discont = true; }\n    else if (m.type === 'config') {\n      if (m.sessionId) this.sessionId = m.sessionId >>> 0;\n      for (const k of ['feature', 'spectrum', 'pcm']) if (m.streams && m.streams[k]) Object.assign(this.cfg[k], m.streams[k]);\n      this.cfg.feature.rate = Math.max(1, Math.min(240, +this.cfg.feature.rate || 60));\n      this.cfg.spectrum.rate = Math.max(1, Math.min(240, +this.cfg.spectrum.rate || 30));\n      this.cfg.pcm.block = Math.max(128, Math.min(8192, (+this.cfg.pcm.block | 0) || 1024));\n      for (const ex of this.ex) ex.setSpectrumBands(Math.max(8, Math.min(1024, this.cfg.spectrum.bands | 0)));\n      if (m.credits) this.window = Math.max(1, Math.min(64, m.credits | 0));\n      if (m.credits) for (const s of [1, 2, 3]) { this.credits[s] = this.windowFor(s); this.creditAt[s] = currentFrame; this.probeGap[s] = 0; }\n      if (!this.cfg.pcm.on) { this.pcmBuf.fill(null); this.pools[3].length = 0; }\n      // \u30D7\u30FC\u30EB\u3092\u4E8B\u524D\u78BA\u4FDD\uFF08process \u306E\u5916\u3067\uFF09\n      this.prealloc(1, 4 * N_FEATURES, 8); this.prealloc(2, 4 * this.cfg.spectrum.bands, 8);\n      if (this.cfg.pcm.on) this.prealloc(3, 4 * this.cfg.pcm.block * 2, 8);\n    }\n    else if (m.type === 'stop') { this.running = false; if (this.data) try { this.data.close(); } catch (e) {} this.data = null; }\n  }\n  prealloc(s, payloadBytes, n) { const size = AXL_HEADER + payloadBytes; const p = this.pools[s]; for (let i = 0; i < p.length; i++) if (p[i].byteLength < size) p.splice(i--, 1); while (p.length < n) p.push(new ArrayBuffer(size)); }\n  onData(m) { // \u30C7\u30FC\u30BF\u30DD\u30FC\u30C8\uFF1ACREDIT \u3060\u3051\uFF08\u8CFC\u8AAD\u30FB\u6A29\u9650\u306F\u53D7\u3051\u4ED8\u3051\u306A\u3044\uFF09\n    if (!m || m.type !== 'CREDIT' || m.axl !== AXL_MAJOR) return;\n    const s = m.stream | 0; if (s < 1 || s > 3) return;\n    if (Number.isFinite(m.window)) this.window = Math.max(1, Math.min(64, m.window | 0));\n    if (Number.isFinite(m.ack)) { // \u53D7\u3051\u53D6\u3063\u305F\u6700\u5927\u306E seq\u3002\u9001\u4FE1\u4E2D\uFF08\u672A\u78BA\u8A8D\uFF09\u306E\u6570\u3092\u5F15\u3044\u305F\u5206\u3060\u3051\u9001\u308C\u308B\u3002\u6B20\u640D\u3057\u305F\u30D5\u30EC\u30FC\u30E0\u3082\u81EA\u7136\u306B\u56DE\u53CE\u3055\u308C\u308B\n      const inflight = ((this.seq[s] - 1 - (m.ack >>> 0)) >>> 0); const win = this.windowFor(s);\n      this.credits[s] = inflight > 0x7fffffff ? win : Math.max(0, Math.min(MAX_CREDITS, win - inflight));\n    } else { const n = Math.max(0, Math.min(MAX_CREDITS, m.n | 0)); this.credits[s] = Math.min(this.windowFor(s), this.credits[s] + n); }\n    this.creditAt[s] = currentFrame; this.probeGap[s] = 0;\n    if (Array.isArray(m.buffers)) for (const b of m.buffers) if (b instanceof ArrayBuffer && b.byteLength <= (1 << 20) && this.pools[s].length < 32) { this.pools[s].push(b); this.stats.returned[s]++; }\n  }\n  windowFor(s) { const k = s === S_FEATURE ? 'feature' : s === S_SPECTRUM ? 'spectrum' : 'pcm'; const c = this.cfg[k]; let n = 0; if (c.on) for (const id of this.channelIds) if (c.channels.includes(id)) n++; return Math.min(MAX_CREDITS, this.window * Math.max(1, n)); }\n  take(s, bytes) {\n    const p = this.pools[s];\n    for (let i = p.length - 1; i >= 0; i--) if (p[i].byteLength >= bytes) { const b = p[i]; p[i] = p[p.length - 1]; p.pop(); return b; }\n    this.stats.alloc[s]++; return new ArrayBuffer(bytes); // \u30D7\u30FC\u30EB\u304C\u7A7A\u306E\u6642\u3060\u3051\uFF08\u53D7\u4FE1\u5074\u304C\u8FD4\u5374\u3057\u306A\u3044\u5834\u5408\uFF09\n  }\n  send(s, chIdx, frame, payload, n, windowFrames, channels, flags) {\n    if (!this.data) return;\n    if (this.credits[s] <= 0) {\n      const gap = this.probeGap[s] || sampleRate * 0.5;\n      if (currentFrame - this.creditAt[s] < gap) { this.stats.dropped[s]++; return; } // \u53E4\u3044\u30EA\u30A2\u30EB\u30BF\u30A4\u30E0\u30C7\u30FC\u30BF\u306F\u6E9C\u3081\u305A\u306B\u6368\u3066\u308B\n      this.creditAt[s] = currentFrame; this.probeGap[s] = Math.min(sampleRate * 1, gap * 2); this.stats.probes[s]++; this.credits[s] = 1;\n    }\n    const bytes = AXL_HEADER + n * 4, buf = this.take(s, bytes), v = new DataView(buf), q = s;\n    v.setUint32(0, AXL_MAGIC, true); v.setUint8(4, AXL_MAJOR); v.setUint8(5, AXL_MINOR); v.setUint8(6, s); v.setUint8(7, flags | (this.discont ? FLAG_DISCONT : 0));\n    v.setUint16(8, AXL_HEADER, true); v.setUint16(10, this.channelIds[chIdx], true); v.setUint32(12, this.sessionId, true); v.setUint32(16, this.seq[q]++, true);\n    v.setUint32(20, sampleRate, true); v.setFloat64(24, frame, true); v.setFloat64(32, NaN, true); v.setUint16(40, Math.min(65535, windowFrames), true);\n    v.setUint8(42, s === S_FEATURE ? F_FEATURES : s === S_SPECTRUM ? F_SPECTRUM : F_PCM); v.setUint8(43, channels); v.setUint32(44, n * 4, true);\n    new Float32Array(buf, AXL_HEADER, n).set(payload.length === n ? payload : payload.subarray(0, n));\n    this.credits[s]--; this.stats.sent[s]++;\n    this.data.postMessage(buf, [buf]);\n  }\n  process(inputs) {\n    if (!this.running) return false;\n    const blockStart = currentFrame;\n    if (this.lastFrame >= 0 && blockStart - this.lastFrame > 128 * 2) this.discont = true; // \u51E6\u7406\u306E\u6B20\u843D\uFF08\u505C\u6B62\u30FB\u30B9\u30EA\u30FC\u30D7\uFF09\n    const cf = this.cfg;\n    const nch = this.channelIds.length, c0 = (this.rot++) % nch;\n    for (let cc = 0; cc < nch; cc++) {\n      const c = (c0 + cc) % nch, inp = inputs[c]; const id = this.channelIds[c];\n      const wantF = cf.feature.on && cf.feature.channels.includes(id), wantS = cf.spectrum.on && cf.spectrum.channels.includes(id), wantP = cf.pcm.on && cf.pcm.channels.includes(id);\n      if (!wantF && !wantS && !wantP) continue;\n      const L = inp && inp[0], R = inp && inp[1];\n      const len = L ? L.length : 128; const ex = this.ex[c];\n      if (L) {\n        // hop \u3054\u3068\u306B\u9001\u4FE1\u5224\u5B9A\uFF08\u7A93\u672B\u5C3E\u306E\u30B5\u30F3\u30D7\u30EB\u4F4D\u7F6E\u3092\u4ED8\u3051\u308B\uFF09\n        let pos = 0;\n        while (pos < len) {\n          const toHop = ex.hop - ex.sinceHop, n = Math.min(toHop, len - pos);\n          const hops = ex.push(L, R, pos, n); pos += n;\n          if (hops) {\n            const frameEnd = blockStart + pos;\n            if (wantF && frameEnd >= this.nextSend[c]) { this.nextSend[c] = frameEnd + sampleRate / cf.feature.rate; this.send(S_FEATURE, c, frameEnd, ex.latchOut(), N_FEATURES, ex.N, 1, ex.silent ? FLAG_SILENT : 0); }\n            if (wantS && frameEnd >= this.nextSend[64 + c]) { this.nextSend[64 + c] = frameEnd + sampleRate / cf.spectrum.rate; const sp = ex.spectrumDb(); this.send(S_SPECTRUM, c, frameEnd, sp, sp.length, ex.N, 1, ex.silent ? FLAG_SILENT : 0); }\n          }\n        }\n      }\n      if (wantP) this.pushPcm(c, inp, blockStart, len);\n    }\n    if (blockStart - this.statsAt >= sampleRate) { this.statsAt = blockStart; this.port.postMessage({ type: 'stats', frame: blockStart, stats: this.stats, credits: this.credits }); }\n    this.discont = false; this.lastFrame = blockStart;\n    return true;\n  }\n  pushPcm(c, inp, blockStart, len) {\n    const B = this.cfg.pcm.block, ch = inp && inp.length ? Math.min(2, inp.length) : 1;\n    if (!this.pcmBuf[c] || this.pcmBuf[c].length !== B * 2) { this.pcmBuf[c] = new Float32Array(B * 2); this.pcmFill[c] = 0; }\n    const buf = this.pcmBuf[c];\n    for (let i = 0; i < len; i++) {\n      const f = this.pcmFill[c];\n      if (f === 0) this.pcmFrame[c] = blockStart + i;\n      for (let k = 0; k < ch; k++) buf[k * B + f] = inp && inp[k] ? inp[k][i] : 0;\n      if (++this.pcmFill[c] === B) { this.pcmFill[c] = 0; this.send(S_PCM, c, this.pcmFrame[c] + B, buf, B * ch, B, ch, 0); }\n    }\n  }\n}\n\nif (typeof registerProcessor === 'function') registerProcessor('axiom-link-tap', AxiomTapProcessor);\nif (typeof module !== 'undefined') module.exports = { FFT, FeatureExtractor, AxiomTapProcessor };\n";

  // src/receiver-browser.js
  var DEFAULT_SUB = [{ stream: "feature", rate: 60 }, { stream: "spectrum", rate: 30, bands: 64 }];
  function connectToSource({ allowedOrigins, subscribe = DEFAULT_SUB, caps = {}, timeoutMs = null, peer = null, maxAttempts = 8 } = {}) {
    if (timeoutMs == null) timeoutMs = peer ? 1e3 : 3e3;
    const r = new Receiver({ caps: defaultCaps({ transports: ["window-port"], device: { ua: navigator.userAgent }, ...caps }), subscribe, backoff: new Backoff({ maxAttempts, max: peer ? 1e3 : 15e3 }) });
    const KEY = "axl.resume";
    try {
      r.token = sessionStorage.getItem(KEY) || null;
    } catch (e) {
    }
    r.sm.on((s) => {
      if (s === STATE.CONNECTED && r.token) try {
        sessionStorage.setItem(KEY, r.token);
      } catch (e) {
      }
    });
    r.reconnect = () => discover({ allowedOrigins, token: r.token, timeoutMs, peer });
    r.sm.to(STATE.DISCOVERING);
    discover({ allowedOrigins, token: r.token, timeoutMs, peer }).then((link) => r.connect(link)).catch((e) => {
      const code = e.code || e.message;
      r.lastError = code;
      if (code === "no_peer_window" || code === "peer_closed") {
        r.sm.to(STATE.DISCONNECTED, code);
        return;
      }
      r.sm.to(STATE.RECONNECTING, code);
      r.start();
      r.scheduleReconnect();
    });
    const a = new VisualInputAdapter(r);
    a.dispose = () => r.stop();
    return a;
  }
  async function createLocalInput({ ctx, kind, deviceId, file, subscribe = DEFAULT_SUB, monitor = false }) {
    let node, stream = null, el = null;
    if (kind === "microphone" || kind === "device") {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: deviceId ? { exact: deviceId } : void 0, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } });
      node = ctx.createMediaStreamSource(stream);
    } else if (kind === "file") {
      const buf = await ctx.decodeAudioData(await file.arrayBuffer());
      node = new AudioBufferSourceNode(ctx, { buffer: buf, loop: true });
      node.start();
      if (monitor) node.connect(ctx.destination);
    } else throw new Error("unknown kind " + kind);
    const url = URL.createObjectURL(new Blob([axiom_tap_worklet_default], { type: "application/javascript" }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const tap = new AudioWorkletNode(ctx, "axiom-link-tap", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: "explicit", processorOptions: { channelIds: [MASTER_CHANNEL] } });
    node.connect(tap);
    const sink = new GainNode(ctx, { gain: 0 });
    tap.connect(sink);
    sink.connect(ctx.destination);
    const core = new SenderCore({
      getGrant: () => makeGrant({ pcm: true }),
      getMetadata: () => ({ app: "local-" + kind, sampleRate: ctx.sampleRate }),
      tap: { attachDataPort: (p) => tap.port.postMessage({ type: "port", port: p }, [p]), configure: (cfg, sessionId, credits) => tap.port.postMessage({ type: "config", streams: cfg, sessionId, credits }) }
    });
    const pair = inPagePair();
    core.attach(pair.sender);
    const r = new Receiver({ subscribe });
    r.connect(pair.receiver);
    const clk = setInterval(() => core.clock({ frame: Math.round(ctx.currentTime * ctx.sampleRate), sampleRate: ctx.sampleRate }), 500);
    const adapter = new VisualInputAdapter(r);
    adapter.dispose = () => {
      clearInterval(clk);
      r.stop();
      core.detach();
      try {
        node.disconnect();
        tap.disconnect();
        sink.disconnect();
      } catch (e) {
      }
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (node.stop) try {
        node.stop();
      } catch (e) {
      }
    };
    return adapter;
  }
  return __toCommonJS(receiver_browser_exports);
})();
