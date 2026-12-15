"use strict";

const galaxyHellHUD = (() => {
  let active = false, gameMetrics = null, gameValues = null, benchmarkMetrics = null, gameCanvas = null, gaugeCanvas = null, gamePanel = null;
  let benchmarkDisplay = "", panelPosition = "", gaugeAriaLabel = "", siteHeight = "", siteOverflow = "";
  const labelPixels = new Map();

  const drawLabels = game => {
    if(!gaugeCanvas || !gamePanel) return;
    if(!gameCanvas) {
      gameCanvas = document.createElement("canvas");
      gameCanvas.id = "game-gauge-labels";
      gameCanvas.setAttribute("aria-hidden", "true");
      gameCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:11";
      gamePanel.append(gameCanvas);
    }
    const pixelRatio = window.devicePixelRatio || 1;
    const width = Math.round(gamePanel.clientWidth * pixelRatio), height = Math.round(gamePanel.clientHeight * pixelRatio);
    const gaugeWidth = Math.round(gaugeCanvas.clientWidth * pixelRatio), gaugeHeight = Math.round(gaugeCanvas.clientHeight * pixelRatio);
    if(gameCanvas.width !== width || gameCanvas.height !== height) { gameCanvas.width = width; gameCanvas.height = height; }
    const context = gameCanvas.getContext("2d");
    context.clearRect(0, 0, width, height);
    const gaugeRect = gaugeCanvas.getBoundingClientRect(), panelRect = gamePanel.getBoundingClientRect();
    const offsetX = (gaugeRect.left - panelRect.left) * pixelRatio, offsetY = (gaugeRect.top - panelRect.top) * pixelRatio;
    const players = game.PlayState.Constants.Players, manager = game.ShipState.SpaceshipManager;
    const font = game.DecoState.FontManager.Fonts[7];
    game.ShipControllers.slice(0, players).forEach((_controller, player) => {
      const parts = manager.ShipParts[player], compact = players === 1;
      const scale = Math.min(pixelRatio, gaugeWidth / (players > 2 ? parts.length * 149 + 24 : compact ? 170 : 350), gaugeHeight / (compact ? parts.length * 52 + 40 : 480));
      const bottom = Math.max(100 * scale, 110 * pixelRatio);
      context.fillStyle = "white";
      parts.forEach((part, slot) => {
        const orbiter = manager.Orbiters[part], weapon = game.ShipState.WeaponManager.Weapons[orbiter.Weapon];
        const labels = [Object.keys(llc.WEAPON_LOAD).find(name => llc.WEAPON_LOAD[name] === weapon.Shot.Type) || "Projectile",
          Object.keys(llc.WEAPON_TYPE).find(name => llc.WEAPON_TYPE[name] === weapon.Type) || "Weapon"];
        const x = player < 2 ? (player ? gaugeWidth - 157 * scale : 12 * scale) : (gaugeWidth - parts.length * 149 * scale) * .5 + slot * 149 * scale;
        const y = player < 2 ? (gaugeHeight - parts.length * 52 * scale) * .5 + slot * 52 * scale : player === 2 ? gaugeHeight - bottom : 12 * scale;
        labels.forEach((label, index) => {
          let pixels = labelPixels.get(label);
          if(!pixels) {
            pixels = new llc.array_pod();
            const textMetrics = new llc.n2(label.length * font.CharSize.x, font.CharSize.y, llc.u2_t);
            if(llc.textLineRaster(textMetrics, font.CharSize, new llc.rect2(new llc.n2(0,0,llc.s2_t), textMetrics.s2(), llc.s2_t), font.Texture, label, pixels) < 0)
              throw new Error("Galaxy Hell weapon label raster failed");
            labelPixels.set(label, pixels);
          }
          const barWidth = 96 * scale, barHeight = 16 * scale, textScale = Math.min(scale, barWidth / (font.CharSize.x * label.length), barHeight / font.CharSize.y);
          const textX = offsetX + x + 49 * scale + (barWidth - font.CharSize.x * label.length * textScale) * .5;
          const textY = offsetY + y + (index ? 25 : 7) * scale + (barHeight - font.CharSize.y * textScale) * .5;
          pixels.forEach(point => context.fillRect(textX + point.x * textScale, textY + point.y * textScale, textScale, textScale));
        });
      });
    });
  };

  const enter = (game, site, metrics, element, canvas) => {
    if(!active) {
      benchmarkMetrics = metrics;
      benchmarkDisplay = metrics.style.display;
      metrics.style.display = "none";
      gameMetrics = element("div", "metrics");
      const addMetric = (name, compact) => {
        const metric = element("div", "metric"), value = element("strong", "", "0"), label = element("span", "", name);
        metric.title = name; metric.style.minHeight = "24px"; label.dataset.compactDescription = compact; metric.append(value, label);
        gameMetrics.append(metric);
        return value;
      };
      const timeValue = addMetric("Time played", "Time"), scoreValue = addMetric("Score", "Score");
      const shotValue = addMetric("Shots fired", "Shots"), bulletValue = addMetric("Bullets fired", "Bullets");
      const hitValue = addMetric("Shots hit", "Hits"), shipValue = addMetric("Ships killed", "Ships");
      const moduleValue = addMetric("Modules killed", "Modules"), nitroValue = addMetric("Player 1 nitro charge", "P1 Nitro");
      site.append(gameMetrics);
      gameValues = {time: timeValue, score: scoreValue, shots: shotValue, bullets: bulletValue, hits: hitValue, ships: shipValue, modules: moduleValue, nitro: nitroValue};
      siteHeight = site.style.height; siteOverflow = site.style.overflow;
      site.style.height = "auto"; site.style.overflow = "visible"; gameMetrics.style.height = "auto";
      gaugeCanvas = canvas;
      gamePanel = canvas.parentElement;
      panelPosition = gamePanel.style.position;
      gamePanel.style.position = "relative";
      gaugeAriaLabel = gaugeCanvas.getAttribute("aria-label");
      gaugeCanvas.setAttribute("aria-label", "Player life, weapon type, projectile load, delay, and heat gauges");
      active = true;
    }
    update(game);
  };

  const update = game => {
    if(!active) return;
    const scores = game.ShipState.SpaceshipManager.ShipScores.slice(0, game.PlayState.Constants.Players);
    gameValues.time.textContent = game.PlayState.GlobalState.UserTime.Played.toFixed(1) + " s";
    gameValues.score.textContent = scores.reduce((total, score) => total + score.Score, 0n).toLocaleString();
    gameValues.shots.textContent = scores.reduce((total, score) => total + score.Shots, 0n).toLocaleString();
    gameValues.bullets.textContent = scores.reduce((total, score) => total + score.Bullets, 0n).toLocaleString();
    gameValues.hits.textContent = scores.reduce((total, score) => total + score.Hits, 0n).toLocaleString();
    gameValues.nitro.textContent = game.ShipState.SpaceshipManager.ShipCores[0].Nitro.Value.toFixed(2);
    gameValues.modules.textContent = scores.reduce((total, score) => total + score.KilledOrbiters, 0).toLocaleString();
    gameValues.ships.textContent = scores.reduce((total, score) => total + score.KilledShips, 0).toLocaleString();
    drawLabels(game);
  };

  const exit = () => {
    if(!active) return;
    benchmarkMetrics.style.display = benchmarkDisplay;
    gameMetrics.remove();
    benchmarkMetrics.parentElement.style.height = siteHeight; benchmarkMetrics.parentElement.style.overflow = siteOverflow;
    gamePanel.style.position = panelPosition;
    gameCanvas.remove();
    if(gaugeAriaLabel === null) gaugeCanvas.removeAttribute("aria-label");
    else gaugeCanvas.setAttribute("aria-label", gaugeAriaLabel);
    active = false;
    gameMetrics = gameValues = benchmarkMetrics = gameCanvas = gaugeCanvas = gamePanel = null;
  };

  return {enter, update, exit};
})();
