"use strict";

// Browser host for the direct Galaxy Hell and LLC engine translations.
// Simulation, rendering, stage setup and weapon behavior remain owned by the
// translated source modules; this file only supplies the browser surface,
// input state and WebGL presentation target.
const galaxyHellProfileDirect = (() => {
  const gameKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "KeyC", "Home", "End", "KeyE", "KeyQ", "KeyR"]);

  const start = canvas => {
    const gl = canvas.getContext("webgl2", {alpha: false, antialias: false, depth: true});
    if(!gl)
      throw new Error("WebGL2 is unavailable.");

    const game = new galaxyHellSetup.SGalaxyHell();
    game.DrawCache = new galaxyHellDrawDirect.SGalaxyHellDrawCache();
    const renderer = new llcEngineWebGLDirect.SEngineWebGLRenderer(gl, galaxyHellWebGLDirect);
    const shipLabel = new galaxyHellGPUDirect.SWebGLShipLabel(gl);
    const matrixVP = new galaxyHellPhysics.m4f32();
    const keyState = {};
    const input = {KeyboardCurrent: {KeyState: keyState}};
    const targetMetrics = {x: 1, y: 1};

    const controls = document.createElement("div");
    controls.className = "solar-camera-controls";
    const timeRate = document.createElement("input");
    timeRate.type = "range";
    timeRate.min = "0";
    timeRate.max = "2.5";
    timeRate.step = ".01";
    timeRate.value = "1";
    timeRate.setAttribute("aria-label", "Simulation speed");
    timeRate.title = "Simulation speed: 0x to 2.5x";
    const websiteToggle = document.createElement("button");
    websiteToggle.type = "button";
    websiteToggle.className = "website-toggle";
    websiteToggle.setAttribute("aria-label", "Toggle website");
    websiteToggle.setAttribute("aria-pressed", "false");
    controls.append(timeRate, websiteToggle);
    document.body.append(controls);

    timeRate.addEventListener("input", () => {
      game.CustomTimeScale = Number(timeRate.value);
    });
    websiteToggle.addEventListener("click", () => {
      const hidden = document.body.classList.toggle("website-hidden");
      websiteToggle.setAttribute("aria-pressed", String(hidden));
    });

    const setKey = (event, value) => {
      if(!gameKeys.has(event.code))
        return;
      if(event.code === "ArrowUp" || event.code === "KeyW") keyState.W = keyState.ArrowUp = value;
      else if(event.code === "ArrowDown" || event.code === "KeyS") keyState.S = keyState.ArrowDown = value;
      else if(event.code === "ArrowLeft" || event.code === "KeyA") keyState.A = keyState.ArrowLeft = value;
      else if(event.code === "ArrowRight" || event.code === "KeyD") keyState.D = keyState.ArrowRight = value;
      else if(event.code === "ShiftLeft" || event.code === "ShiftRight") keyState.Shift = value;
      else if(event.code === "ControlLeft" || event.code === "ControlRight") keyState.Control = value;
      else if(event.code === "KeyC") keyState.C = value;
      else if(event.code === "Home") keyState.Home = value;
      else if(event.code === "End") keyState.End = value;
      else if(event.code === "KeyE") keyState.E = value;
      else if(event.code === "KeyQ") keyState.Q = value;
      else if(event.code === "KeyR") keyState.R = value;
      event.preventDefault();
    };
    window.addEventListener("keydown", event => setKey(event, true));
    window.addEventListener("keyup", event => setKey(event, false));
    window.addEventListener("blur", () => Object.keys(keyState).forEach(key => { keyState[key] = false; }));

    const resize = () => {
      const pixelRatio = window.devicePixelRatio || 1;
      const surfaceWidth = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const surfaceHeight = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
      if(canvas.width === surfaceWidth && canvas.height === surfaceHeight)
        return;
      canvas.width = surfaceWidth;
      canvas.height = surfaceHeight;
      targetMetrics.x = surfaceWidth;
      targetMetrics.y = surfaceHeight;
      game.DrawCache.RenderTargetMetrics = {x: surfaceWidth, y: surfaceHeight};
    };

    resize();
    galaxyHellSetup.solarSystemSetup(game, targetMetrics);
    game.PlayState.GlobalState.Stage = 27;
    galaxyHellSetup.stageSetup(game);
    canvas.dataset.galaxyHellStage = String(game.PlayState.GlobalState.Stage);
    canvas.dataset.galaxyHellShips = String(game.ShipState.SpaceshipManager.ShipCores.length);

    let previous = performance.now();
    let measuredFrames = 0, updateMilliseconds = 0, drawMilliseconds = 0;
    const frame = now => {
      resize();
      const elapsed = (now - previous) / 1000;
      previous = now;
      const controller = game.ShipControllers[0];
      controller.Forward = !!(keyState.ArrowUp || keyState.W);
      controller.Back = !!(keyState.ArrowDown || keyState.S);
      controller.Left = !!(keyState.ArrowLeft || keyState.A);
      controller.Right = !!(keyState.ArrowRight || keyState.D);
      controller.Turbo = !!(keyState.Control || keyState.Shift);
      const updateStarted = performance.now();
      galaxyHellUpdate.solarSystemUpdate(game, elapsed, input);
      updateMilliseconds += performance.now() - updateStarted;
      const camera = game.ShipState.Scene.Global.Camera[game.ShipState.Scene.Global.CameraMode];
      matrixVP.LookAt(camera.Position, camera.Target, new galaxyHellState.n3f32(0, 1, 0));
      matrixVP.MultiplyInPlace(game.ShipState.Scene.Global.MatrixProjection);
      galaxyHellDrawDirect.getLightArrays(game.ShipState, game.DecoState, game.DrawCache.LightPointsWorld, game.DrawCache.LightColorsWorld, galaxyHellDrawDirect.DEBRIS_COLORS);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const drawStarted = performance.now();
      if(galaxyHellGPUDirect.drawShipsGPU(renderer, null, shipLabel, game, game.DrawCache, matrixVP) < 0)
        throw new Error("Galaxy Hell WebGL ship callback failed.");
      drawMilliseconds += performance.now() - drawStarted;
      ++measuredFrames;
      canvas.dataset.galaxyHellFrame = String(now);
      canvas.dataset.galaxyHellUpdateMilliseconds = String(updateMilliseconds / measuredFrames);
      canvas.dataset.galaxyHellDrawMilliseconds = String(drawMilliseconds / measuredFrames);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return game;
  };

  return Object.freeze({start});
})();
