"use strict";

const GetawayAudio = (() => {
  const storageKey = "ckmyapps.midnight-getaway.audio.v1";
  const enabled = { music: false, effects: true };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) {
      enabled.music = saved.music === true;
      if (typeof saved.effects === "boolean") enabled.effects = saved.effects;
    }
  } catch { /* Audio still works when browser storage is unavailable. */ }

  const melody = [64, 0, 67, 69, 0, 67, 62, 0, 64, 0, 71, 69, 67, 0, 62, 0,
                  60, 0, 64, 67, 0, 64, 59, 0, 62, 0, 65, 67, 65, 62, 59, 0];
  const bass = [45, 43, 41, 43];
  const beat = 0.225;
  let context;
  let musicBus;
  let timer;
  let step = 0;
  let nextBeat = 0;

  function renderSwitches() {
    document.querySelector("#musicSwitch").checked = enabled.music;
    document.querySelector("#soundSwitch").checked = enabled.effects;
  }

  function note(output, frequency, start, duration, volume, type) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }

  function effect(frequency, duration = 0.1) {
    if (enabled.effects && context?.state === "running" && !document.hidden)
      note(context.destination, frequency, context.currentTime, duration, 0.065, "triangle");
  }

  // One continuous engine per vehicle. Harmonics keep the low revs audible on phone speakers.
  let voices;
  let nextMixTime = 0;
  function buildVoices() {
    const master = context.createGain();
    const now = context.currentTime;
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(.82, now + .065);
    master.connect(context.destination);
    const sources = [];
    const nodes = [master];
    function oscillator() {
      const osc = context.createOscillator();
      sources.push(osc);
      return osc;
    }
    function output() {
      const volume = context.createGain();
      volume.gain.value = 0;
      nodes.push(volume);
      const pan = context.createStereoPanner?.();
      if (pan) { nodes.push(pan); volume.connect(pan); pan.connect(master); }
      else volume.connect(master);
      return {volume, pan};
    }
    function engine(kind) {
      const out = output();
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;
      filter.Q.value = .74;
      nodes.push(filter);
      const motor = oscillator();
      const harmonics = kind === "cop" ? [0,.82,.43,.21,.25,.10,.12,.06] : [0,.61,.78,.28,.31,.17,.14,.09];
      motor.setPeriodicWave(context.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics)));
      motor.frequency.value = kind === "cop" ? 44 : 51;
      motor.connect(filter); filter.connect(out.volume);
      return {...out, motor, filter};
    }
    const cop = engine("cop"), robber = engine("robber");
    const siren = output(), wail = oscillator(), sweep = oscillator();
    const depth = context.createGain();
    nodes.push(depth);
    wail.type = "triangle";
    wail.frequency.value = 780;
    sweep.type = "sine";
    sweep.frequency.value = .62;
    depth.gain.value = 285;
    sweep.connect(depth); depth.connect(wail.frequency);
    wail.connect(siren.volume);
    for (const source of sources) source.start(now);
    return {master, sources, nodes, cop, robber, siren};
  }

  function stopChase() {
    if (!voices) return;
    const old = voices;
    voices = null;
    nextMixTime = 0;
    const now = context.currentTime;
    const tail = context.state === "running" ? .045 : 0;
    old.master.gain.cancelScheduledValues(now);
    old.master.gain.setTargetAtTime(0, now, .008);
    old.sources[0].onended = () => {
      for (const node of [...old.sources,...old.nodes]) node.disconnect();
    };
    for (const source of old.sources) source.stop(now + tail);
  }

  function chase(game) {
    if (!enabled.effects || document.hidden || context?.state !== "running") { stopChase(); return; }
    const now = context.currentTime;
    if (voices && now < nextMixTime) return;
    if (!voices) voices = buildVoices();
    nextMixTime = now + .05;
    const driver = game[game.role];
    const mix = (param, value) => param.setTargetAtTime(value, now, .065);
    const gap = Math.hypot(game.cop.x - game.robber.x, game.cop.y - game.robber.y);
    const near = 1 / (1 + (gap / 115) ** 2);
    for (const name of ["cop","robber"]) {
      const car = game[name], voice = voices[name];
      const speed = Math.min(1, Math.abs(car.speed) / game.maxSpeed);
      const gear = Math.min(2, Math.floor(speed * 3));
      const revs = speed * 120 - gear * 19;
      const idle = name === "cop" ? 44 : 51;
      mix(voice.motor.frequency, idle + revs + 1.4 * Math.sin(now * 9 + idle));
      mix(voice.filter.frequency, 310 + speed*940);
      mix(voice.volume.gain, (.067 + .075*speed) * (car === driver ? 1 : near*.78));
      if (voice.pan) mix(voice.pan.pan, Math.tanh((car.x - driver.x) / 150)*.75);
    }
    const patrolDistance = game.role === "cop" ? 1 : near;
    mix(voices.siren.volume.gain, .080 * patrolDistance);
    if (voices.siren.pan) mix(voices.siren.pan.pan, Math.tanh((game.cop.x-driver.x)/150)*.75);
  }


  function stopMusic() {
    clearInterval(timer);
    timer = undefined;
    if (musicBus) { musicBus.disconnect(); musicBus = undefined; }
  }

  function schedule() {
    if (!musicBus || context.state !== "running") return;
    nextBeat = Math.max(nextBeat, context.currentTime);
    const hz = midi => 440 * 2 ** ((midi - 69) / 12);
    while (nextBeat < context.currentTime + 0.15) {
      if (melody[step]) note(musicBus, hz(melody[step]), nextBeat, beat * .8, .038, "triangle");
      if (step % 2 === 0) note(musicBus, hz(bass[Math.floor(step / 8)]), nextBeat, beat * 1.3, .042, "triangle");
      nextBeat += beat;
      step = (step + 1) % melody.length;
    }
  }

  function syncMusic() {
    if (!enabled.music || document.hidden || context?.state !== "running") { stopMusic(); return; }
    if (musicBus) return;
    musicBus = context.createGain();
    musicBus.connect(context.destination);
    nextBeat = context.currentTime + .02;
    schedule();
    timer = setInterval(schedule, 85);
  }

  async function unlock() {
    if (document.hidden || (!enabled.music && !enabled.effects)) return;
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      context = new Audio();
      context.onstatechange = () => {
        if (context.state !== "running") stopChase();
        syncMusic();
      };
    }
    if (context.state !== "running") await context.resume();
    syncMusic();
  }

  function store() {
    try { localStorage.setItem(storageKey, JSON.stringify(enabled)); } catch { /* Private sessions may block storage. */ }
  }

  function bind(selector, option) {
    document.querySelector(selector).addEventListener("change", async event => {
      enabled[option] = event.target.checked;
      document.querySelector("#audioStatus").hidden = true;
      store();
      syncMusic();
      if (!enabled[option]) { if (option === "effects") stopChase(); return; }
      try {
        await unlock();
        if (option === "effects") effect(480);
      } catch {
        enabled[option] = false;
        store();
        renderSwitches();
        document.querySelector("#audioStatus").hidden = false;
      }
    });
  }

  renderSwitches();
  bind("#musicSwitch", "music");
  bind("#soundSwitch", "effects");
  const wake = () => { unlock().catch(() => {}); };
  document.addEventListener("click", wake);
  document.addEventListener("keydown", wake);
  document.addEventListener("pointerup", wake);
  document.addEventListener("visibilitychange", () => document.hidden ? stopMusic() : wake());
  window.addEventListener("pagehide", () => { stopChase(); stopMusic(); });
  window.addEventListener("pageshow", wake);
  return { effect, chase, stopChase };
})();
