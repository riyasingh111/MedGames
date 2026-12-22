(function () {
  const themes = {
    world: `
      <div class="organ-map-prop organ-map-heart"><span>❤️</span><small>Beating Heart Peak</small></div>
      <div class="organ-map-prop organ-map-brain"><span>🧠</span><small>Brain Observatory</small><i></i><i></i><i></i></div>
      <div class="organ-map-prop organ-map-lungs"><span>🫁</span><small>Lung Clouds · O₂</small><i>○</i><i>○</i></div>
      <div class="organ-map-prop organ-map-kidneys"><span>💧</span><small>Kidney Waterfall</small><i>⭐</i></div>
      <div class="organ-map-wbc" aria-label="Friendly white blood cell guard"><span>🛟</span><b>⚪</b><small>WBC Guard</small><i>▤</i></div>
    `,
    level1: `
      <div class="organ-map-river"></div>
      <div class="organ-map-prop organ-map-avocado"><span>🥑</span><small>Superfood raft</small></div>
      <div class="organ-map-prop organ-map-broccoli"><span>🥦</span><small>Broccoli grove</small></div>
      <div class="organ-map-prop organ-map-citrus"><span>🍊</span><small>Citrus raft</small></div>
      <div class="organ-map-prop organ-map-carrot"><span>🥕</span></div>
      <div class="organ-map-prop organ-map-milk"><span>🥛</span></div>
      <div class="organ-map-prop organ-map-vitamins"><span>A</span><span>B</span><span>C</span><span>D</span></div>
      <div class="organ-map-prop organ-map-stomach"><span>🌀</span><small>Stomach Whirlpool</small></div>
      <div class="organ-map-prop organ-map-vitc"><span>✦</span><small>Vit-C bubbles</small></div>
    `,
    level2: `
      <div class="organ-map-river organ-map-river-stones"></div>
      <div class="organ-map-prop organ-map-bone-bridge"><span>🦴</span><small>Bone bridge</small></div>
      <div class="organ-map-prop organ-map-joint"><span>🦴</span></div>
      <div class="organ-map-prop organ-map-muscle"><span>💪</span><small>Muscle gears</small><i>⚙</i></div>
      <div class="organ-map-prop organ-map-nephron-wheel"><span>⚙️</span><small>Nephron filter</small></div>
    `,
    level3: `
      <div class="organ-map-rail"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="organ-map-prop organ-map-firstaid"><span>⛑️</span><small>First-aid tent</small></div>
      <div class="organ-map-prop organ-map-bandage"><span>🩹</span><small>Bandage bridge</small></div>
      <div class="organ-map-prop organ-map-thermometer"><span>🌡️</span><small>Thermometer tower</small></div>
      <div class="organ-map-prop organ-map-rescue"><span>🚨</span><small>Rescue beacon</small></div>
      <div class="organ-map-prop organ-map-care-wbc"><span>⚪</span><small>Care guard</small><i>▤</i></div>
    `,
    level4: `
      <div class="organ-map-vessel organ-map-vessel-red"></div>
      <div class="organ-map-vessel organ-map-vessel-blue"></div>
      <div class="organ-map-synapse"><i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✦</i></div>
      <div class="organ-map-prop organ-map-rbc organ-map-rbc-one"><span>🩸</span><small>O₂</small></div>
      <div class="organ-map-prop organ-map-rbc organ-map-rbc-two"><span>🩸</span><small>O₂</small></div>
      <div class="organ-map-prop organ-map-oxygen"><span>O₂</span></div>
      <div class="organ-map-prop organ-map-nerve-heart"><span>❤️</span><small>Vital pulse</small></div>
    `
  };

  function mount(target, mapType, options = {}) {
    const container = typeof target === "string" ? document.querySelector(target) : target;
    if (!(container instanceof Element)) {
      throw new TypeError("OrganMapBackground.mount requires a map container element or selector.");
    }
    if (!Object.prototype.hasOwnProperty.call(themes, mapType)) {
      throw new RangeError(`Unknown OrganMapBackground mapType: ${mapType}`);
    }

    container.querySelector(":scope > .organ-map-background")?.remove();
    const layer = document.createElement("div");
    layer.className = `organ-map-background organ-map-theme-${mapType}`;
    layer.dataset.mapType = mapType;
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = themes[mapType];
    container.prepend(layer);
    setAnimated(layer, options.animated !== false);

    return {
      element: layer,
      setAnimated: enabled => setAnimated(layer, enabled)
    };
  }

  function setAnimated(layer, enabled) {
    if (!(layer instanceof Element)) {
      throw new TypeError("OrganMapBackground.setAnimated requires a mounted background element.");
    }
    layer.classList.toggle("organ-map-background-paused", !enabled);
  }

  window.OrganMapBackground = Object.freeze({ mount, setAnimated });
})();
