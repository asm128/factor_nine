"use strict";

const profileJSON = `{
  "name": "Factor Nine",
  "email": "gontrill@gmail.com",
  "navigation": {
    "Services": "#services",
    "Studies": "#studies"
  },
  "display": {
    "groups": [
      {"id":"services", "title":"Services", "icon":"\u2699", "priority":1, "important_children":[0]},
      {"id":"codebases", "title":"Codebases", "icon":"\u25a6", "priority":2, "important_children":[0]},
      {"id":"studies", "title":"Studies", "icon":"\u2637", "priority":3, "important_children":[0]},
      {"id":"contact", "title":"Contact", "icon":"\u2709", "priority":4}
    ]
  },
  "site": {
    "browser_home": "https://www.google.com/webhp?igu=1",
    "metrics": {
      "navigation_time": {"value": "Measuring…", "description": "Navigation start → profile DOM ready", "compact_description": "Navigation", "comparison": {"value": "Comparing…", "description": "Indicative vs 2.6 s desktop median DOMContentLoaded (Jul 2025)", "source": "https://httparchive.org/reports/loading-speed"}},
      "render_time": {"value": "Measuring render…", "description": "Profile JSON → rendered DOM", "compact_description": "Render", "comparison": {"value": "Comparing…", "description": "Share of this visit’s navigation-to-DOM time"}},
      "source_size": {"value": "Measuring size…", "description": "Homepage source, uncompressed", "compact_description": "Source"},
      "size_comparison": {"value": "Comparing size…", "description": "Versus 2,862 KB desktop median (2025)", "compact_description": "Median"}
    }
  },
  "services": {
    "id": "services",
    "label": "Services",
    "title": "Problems I can help solve",
    "items": {
      "Architecture assessment": "Map ownership, dependencies, failure paths and development costs, then produce a practical improvement plan.",
      "Incremental refactoring": "Extract portable mechanisms and remove duplication without requiring a wholesale rewrite or framework replacement.",
      "Systems implementation": "Build libraries, graphics and simulation systems, firmware, and the diagnostics and configuration tools that support them.",
      "Web development": "Design, build and maintain responsive websites and web applications. Work spans interface and content design, browser graphics, mobile and keyboard interaction, APIs and backend integration, accessibility, loading and rendering performance, deployment and diagnostics."
    }
  },
  "evidence": {
    "label": "Recorded evidence",
    "title": "Selected codebases",
    "repositories": {
      "framework": {"label": "High-performance framework", "value": "1,277 commits / 46,911 LoC", "description": "403 source files · 24 projects · 2018–2026", "source": "./evidence/repository-history.md"},
      "persistent_data": {"label": "Persistent data system", "value": "122 commits / 1,859 LoC", "description": "12 source files · 5 projects · 2019–2026", "source": "./evidence/repository-history.md"},
      "firmware": {"label": "Firmware codebase", "value": "693 commits / 8,986 LoC", "description": "2 histories · 81 source files · 5 components · 2022–2024", "source": "./analysis/spaceai-firmware/README.md#measured-scope"}
    }
  },
  "studies": {
    "id": "studies",
    "title": "Architecture, history and evidence",
    "subsections": [
      {
        "title": "This website",
        "articles": {
          "Website documentation": "./documentation.html",
          "Screenshot collection": "./documentation/index.html"
        }
      },
      {
        "title": "Programming practice",
        "articles": {
          "Programming conventions and their reasoning": "./programming-conventions.md",
          "When library diagnostics become a test framework": "./when-library-diagnostics-become-a-test-framework.md",
          "The cost of unnecessary engineering: a homepage case study": "./homepage-case-study.html",
          "Every engineering choice spends or saves a budget": "./every-choice-has-a-cost.md"
        }
      },
      {
        "title": "Architecture and evolution",
        "articles": {
          "Firmware system analysis": "./analysis/spaceai-firmware/README.md",
          "System evolution": "./analysis/spaceai-firmware/system-evolution.md",
          "Final system inventory": "./analysis/spaceai-firmware/final-system-inventory.md",
          "Settings and remote management": "./analysis/spaceai-firmware/settings-and-remote-management.md",
          "NIO packet endpoint": "./analysis/spaceai-firmware/packet-endpoint.md",
          "Development lineage": "./analysis/spaceai-firmware/lineage-from-gpftw-to-firmware.md",
          "Architecture versus established frameworks": "./analysis/spaceai-firmware/architecture-versus-frameworks.md"
        }
      },
      {
        "title": "Development evidence",
        "layout": "evidence-columns",
        "articles": {
          "Manual allocation and ownership audit": "./evidence/manual-allocation-audit.md",
          "Repository history scope and counts": "./evidence/repository-history.md",
          "Homepage loading and rendering measurements": "./evidence/homepage-performance.md",
          "RGB commit evidence": "./evidence/rgb-commit-analysis.md",
          "RGB final code review": "./evidence/rgb-final-code-review.md",
          "RGB tutorial repository": "https://github.com/RGBVillain/rgb_tutorial",
          "RGB library repository": "https://github.com/RGBVillain/rgblib",
          "Graphics 101 transcript notes": "./evidence/T03-graphics-101-02-extracted-notes.md",
          "Native Windows API video notes": "./evidence/T04-windows-api-extracted-notes.md",
          "Computación Gráfica playlist inventory": "./evidence/V17-computacion-grafica-playlist-notes.md",
          "Original firmware history": "./evidence/firmware-main-spaceai-log-review.md",
          "Firmware workspace continuation": "./evidence/firmwareworks-log-review.md"
        }
      }
    ]
  }
}`;

const profile = JSON.parse(profileJSON);
const homepageSourceSnapshot = {bytes: 1006784, count: 111, types: {html: 14250, js: 945991, css: 46543}};

const homepageSourceSize = async () => {
  if(location.protocol === "file:")return homepageSourceSnapshot;
  const normalizeURL = value => {
    const result = new URL(value, document.baseURI);
    result.hash = "";
    return result.href;
  };
  const sourceURLs = new Set([normalizeURL(location.href)]);
  for(const resource of document.querySelectorAll('link[rel~="stylesheet"][href], script[src]'))
    sourceURLs.add(normalizeURL(resource.href || resource.src));
  const measuredSizes = new Map(), encodedSizes = new Map();
  const navigation = performance.getEntriesByType("navigation")[0];
  const resources = performance.getEntriesByType("resource");
  for(const entry of navigation ? [navigation, ...resources] : resources) {
    if(entry.decodedBodySize > 0)
      measuredSizes.set(normalizeURL(entry.name), entry.decodedBodySize);
    if(entry.encodedBodySize > 0)
      encodedSizes.set(normalizeURL(entry.name), entry.encodedBodySize);
  }
  const missingURLs = [...sourceURLs].filter(url => !measuredSizes.has(url));
  const responses = await Promise.all(missingURLs.map(url => fetch(url, {cache: "force-cache"})));
  if(responses.some(response => !response.ok))
    return;
  const bodies = await Promise.all(responses.map(response => response.arrayBuffer()));
  for(let iBody = 0; iBody < bodies.length; ++iBody)
    measuredSizes.set(missingURLs[iBody], bodies[iBody].byteLength);
  const bytes = [...sourceURLs].reduce((total, url) => total + measuredSizes.get(url), 0);
  const types = {}, encoded = {};
  ["html", "js", "css"].forEach(type => {
    const urls = [...sourceURLs].filter(url => type === "html" ? url === normalizeURL(location.href) : new URL(url).pathname.endsWith("." + type));
    types[type] = urls.reduce((total, url) => total + measuredSizes.get(url), 0);
    encoded[type] = urls.every(url => encodedSizes.has(url)) ? urls.reduce((total, url) => total + encodedSizes.get(url), 0) : null;
  });
  return {bytes, count: sourceURLs.size, types, encoded, live: true};
};

const formatSmallerPercentage = value => {
  let decimals = 2;
  while(100 <= Number(value.toFixed(decimals)))
    ++decimals;
  return value.toFixed(decimals);
};

const desktopMedianDOMContentLoadedMs = 2600.0; // HTTP Archive, July 2025 desktop p50.

document.addEventListener("DOMContentLoaded", () => {
  if(!document.getElementById("site-main"))return;
  const renderStarted = performance.now();

  const main = document.getElementById("site-main");

  const cubeFigure = element("figure", "hero-cube");
  const cubeCanvas = element("canvas");
  cubeCanvas.id = "hero-cube-canvas";
  cubeCanvas.width = cubeCanvas.height = 240;
  const cubeStats = element("figcaption", "cube-stats");
  const cubeFps = element("span", "", "FPS -");
  cubeFps.id = "cube-fps";
  const cubeFrameTime = element("span", "", "Frame - ms");
  cubeFrameTime.id = "cube-frame-time";
  const cubeTooltip = element("span", "cube-tooltip");
  cubeTooltip.id = "cube-tooltip";
  cubeTooltip.setAttribute("aria-hidden", "true");
  cubeStats.append(cubeFps, cubeFrameTime);
  cubeFigure.append(cubeCanvas, cubeStats, cubeTooltip);


  const site = element("section", "site-diagnostics");
  const metrics = element("div", "metrics");
  const metricValues = {};
  const metricDescriptions = {};
  const metricComparisons = {};
  for(const [id, data] of Object.entries(profile.site.metrics)) {
    const metric = element("div", "metric");
    metric.title = data.description;
    const metricValue = element("strong", "", data.value);
    const metricDescription = data.source
      ? link(data.description, data.source, "metric-source")
      : element("span", "", data.description);
    metricDescription.dataset.compactDescription = data.compact_description;
    metricValues[id] = metricValue;
    metricDescriptions[id] = metricDescription;
    metric.append(metricValue, metricDescription);
    if(data.comparison) {
      const comparison = element("div", "metric-comparison");
      const comparisonValue = element("strong", "", data.comparison.value);
      const comparisonDescription = data.comparison.source
        ? link(data.comparison.description, data.comparison.source, "metric-source")
        : element("span", "", data.comparison.description);
      metricComparisons[id] = comparisonValue;
      comparison.append(comparisonValue, comparisonDescription);
      metric.append(comparison);
    }
    metrics.append(metric);
  }
  site.append(metrics);
  main.prepend(site);

  const services = element("section");
  services.id = profile.services.id;
  const serviceGrid = element("div", "viewport-list");
  Object.entries(profile.services.items).forEach(([title, description])=>{
    const row=element("details","viewport-disclosure"),summary=element("summary");
    summary.append(element("span","",title));row.append(summary,element("p","viewport-detail",description));serviceGrid.append(row);
  });
  services.append(serviceGrid);
  main.append(services);

  const evidence = element("section", "evidence-section");
  const repositoryList = element("div", "viewport-list");
  Object.values(profile.evidence.repositories).forEach(data=>{
    const row=element("details","viewport-disclosure"),summary=element("summary");
    summary.append(element("span","",data.label),element("span","viewport-value",data.value));row.append(summary,link(data.description,data.source,"viewport-detail"));repositoryList.append(row);
  });
  evidence.append(repositoryList);
  main.append(evidence);

  const studies = element("section");
  studies.id = profile.studies.id;
  const articleColumns = element("div", "articles");
  for(const subsection of profile.studies.subsections) {
    const group = element("details", `article-group ${subsection.layout || ""}`.trim());
    const summary = element("summary");
    summary.append(element("h3", "", subsection.title));
    summary.append(element("span", "article-count", `${Object.keys(subsection.articles).length} articles`));
    group.append(summary);
    const list = element("ul");
    for(const [title, url] of Object.entries(subsection.articles)) {
      const item = element("li");
      item.append(link(title, url));
      list.append(item);
    }
    group.append(list);
    articleColumns.append(group);
  }
  studies.append(articleColumns);
  main.append(studies);

  const contact = element("section");
  contact.id = "contact";
  contact.append(link(profile.email, "mailto:" + profile.email));
  document.getElementById("site-footer").remove();

  const information=element("div","information-view"),filters=element("form","information-filters"),search=element("input"),category=element("select"),overview=element("div","information-overview"),results=element("div","information-results"),reader=element("article","information-reader"),readerBack=element("button","information-back","All information");
  search.type="search";search.id="site-search";search.placeholder="Search all information";search.setAttribute("aria-label","Search all information");category.id="site-category";category.setAttribute("aria-label","Content category");category.append(element("option","","All categories"));category.firstChild.value="";filters.append(search,category);
  const groupContents={codebases:evidence,services,studies,contact},importantChildren=[];
  profile.display.groups.slice().sort((a,b)=>a.priority-b.priority).forEach(data=>{const content=groupContents[data.id],group=element("details","information-group"),summary=element("summary"),icon=element("span","information-icon",data.icon);group.dataset.informationId=data.id;summary.title=data.title;summary.setAttribute("aria-label",data.title);icon.setAttribute("aria-hidden","true");summary.append(icon,element("span","",data.title));group.append(summary,content);overview.append(group);(data.important_children||[]).forEach(index=>{const child=content.querySelectorAll("details")[index];if(child)importantChildren.push(child);});});
  readerBack.type="button";readerBack.hidden=reader.hidden=results.hidden=true;information.append(filters,readerBack,overview,results,reader);
  const browser=element("div","browser-view"),browserBar=element("form","browser-address"),browserAddress=element("input"),browserGo=element("button","","Go"),browserExternal=link("Open in tab","about:blank"),browserFrame=element("iframe");
  browserAddress.value=profile.site.browser_home;browserExternal.href=profile.site.browser_home;
  browserAddress.type="url";browserAddress.setAttribute("aria-label","External website address");browserAddress.placeholder="https://";browserGo.type="submit";browserExternal.target="_blank";browserExternal.rel="noopener";browserExternal.dataset.externalTab="true";browserFrame.title="External website";browserBar.append(browserAddress,browserGo,browserExternal);browser.append(browserBar,browserFrame);
  const cameraReadout=element("div","camera-inspector");
  cameraReadout.innerHTML=`<table class="camera-table"><caption><span class="camera-caption"><strong id="camera-readout-name">Camera</strong><span>Distance</span></span></caption><thead><tr><th scope="col">Reference</th><th scope="col">km</th><th scope="col">AU</th></tr></thead><tbody><tr><th scope="row" id="camera-root-name">Sun</th><td id="camera-root-km"></td><td id="camera-root-au"></td></tr><tr id="camera-target-row"><th scope="row" id="camera-target-name">Target</th><td id="camera-target-km"></td><td id="camera-target-au"></td></tr></tbody></table>
<div class="camera-position"><dl aria-label="Position above target" title="Position above target"><div><dt>Height (Y)</dt><dd><span id="camera-height"></span> km</dd></div><div><dt>Elevation</dt><dd><span id="camera-elevation"></span> °</dd></div></dl></div>
<div class="camera-readout-details">
<details><summary>Coordinates</summary><table class="camera-table"><caption>Sun-aligned axes</caption><thead><tr><th scope="col" colspan="2">Axis</th><th scope="col">km</th><th scope="col">AU</th></tr></thead><tbody><tr><th scope="row" rowspan="3" id="camera-root-coordinates">Sun</th><th scope="row">X</th><td id="camera-root-x-km"></td><td id="camera-root-x-au"></td></tr><tr><th scope="row">Y</th><td id="camera-root-y-km"></td><td id="camera-root-y-au"></td></tr><tr><th scope="row">Z</th><td id="camera-root-z-km"></td><td id="camera-root-z-au"></td></tr><tr><th scope="row" rowspan="3" id="camera-target-coordinates">Target</th><th scope="row">X</th><td id="camera-target-x-km"></td><td id="camera-target-x-au"></td></tr><tr><th scope="row">Y</th><td id="camera-target-y-km"></td><td id="camera-target-y-au"></td></tr><tr><th scope="row">Z</th><td id="camera-target-z-km"></td><td id="camera-target-z-au"></td></tr></tbody></table></details>
<details><summary>View and time</summary><table class="camera-table"><tbody><tr><th scope="row">Azimuth</th><td id="camera-azimuth"></td><td>°</td></tr><tr><th scope="row">Field of view</th><td id="camera-fov"></td><td>°</td></tr><tr><th scope="row">Simulation UTC</th><td id="camera-utc" colspan="2"></td></tr></tbody></table></details></div>`;

  // Window behavior reused from asm128/pamdora ed8e8fc; content and theme remain profile-owned.
  main.classList.add("sgui-workspace");
  const taskbar=element("nav","desktop-taskbar");taskbar.setAttribute("aria-label","Viewport bar");
  const gamePanel=element('div','game-viewport'),gameControls=element('div','game-viewport-controls'),gameGauges=element('canvas');
  gameGauges.id='game-gauges';gameGauges.setAttribute('aria-label','Player module life, delay and heat gauges');
  gameControls.append(document.getElementById('game-menu'));gamePanel.append(gameControls,gameGauges);
  const gameScore=element('table','camera-table game-score');gameScore.innerHTML='<thead><tr><th scope="col">Stage</th><th scope="col">Score</th></tr></thead><tbody><tr><td id="game-stage">1</td><td id="game-score">0</td></tr></tbody>';gameControls.append(gameScore);
  const gameStatistics=element('details','game-statistics');gameStatistics.append(element('summary','','Score and loadout'));const gameStatisticsBody=element('div');gameStatisticsBody.id='game-statistics';gameStatistics.append(gameStatisticsBody);gameControls.querySelector('.game-options-menu').append(gameStatistics);
  const launchers=element("div","taskbar-launchers"),viewportButtons=element("div","taskbar-windows");
  const taskbarGroups=new Map([['document','Documents'],['image','Images']].map(([kind,title])=>{
    const group=element('details','taskbar-group'),summary=element('summary'),items=element('div','taskbar-group-items');
    group.name='viewport-groups';group.append(summary,items);group.hidden=true;viewportButtons.append(group);return [kind,{group,summary,items,title}];
  }));
  launchers.append(viewportButtons);taskbar.append(launchers);
  let attachViewport,attachTaskbar;
  const addViewport=(id,title,content)=>{
    const viewport=element("section","sgui-window"),titlebar=element("header","window-titlebar"),tools=element("span","window-tools"),client=element("div","window-client");
    viewport.dataset.windowId=id;viewport.dataset.windowTitle=title;viewport.setAttribute("aria-label",title+" viewport");
    if(id==="browser"||id==="camera"||id==='game-controls')viewport.classList.add("is-closed");
    titlebar.append(element("span","window-title",title),tools);
    [["minimize","\u2014","Minimize"],["maximize","\u25a1","Maximize"],["close","\u00d7","Close"]].forEach(([command,glyph,label])=>{
      const button=element("button","window-control"+(command==="close"?" window-close":""),glyph);button.type="button";button.dataset.windowCommand=command;button.title=label+" "+title;button.setAttribute("aria-label",button.title);tools.append(button);
    });
    client.append(content);viewport.append(titlebar,client);main.append(viewport);
    const button=element("button","taskbar-window",title);button.type="button";button.title=title;button.dataset.taskbarWindow=id;
    (id.startsWith('image-')?taskbarGroups.get('image').items:id.startsWith('document-')||id.startsWith('detail-')?taskbarGroups.get('document').items:viewportButtons).append(button);
    if(attachViewport){viewportNodes.set(id,viewport);attachViewport(viewport);attachTaskbar(button);}
    return viewport;
  };
  [["website","Factor Nine",information],["cube","Cube",cubeFigure],["browser","Browser",browser],["camera","Camera",cameraReadout],['game-controls','Game',gamePanel]].forEach(([id,title,content])=>addViewport(id,title,content));
  const benchmarks=element('div','camera-inspector benchmark-inspector'),benchmarkTable=element('table','camera-table'),benchmarkHead=element('thead'),benchmarkBody=element('tbody'),benchmarkHeading=element('tr'),benchmarkCells=new Map();
  ['Measurement','Value','Reference','Comparison'].forEach(title=>benchmarkHeading.append(element('th','',title)));benchmarkHead.append(benchmarkHeading);benchmarkTable.append(benchmarkHead,benchmarkBody);benchmarks.append(benchmarkTable);
  [['navigation','Website loading','250 ms first / 150 ms reload','Navigation start to profile DOM ready'],['webgl','WebGL scene','35 ms / 30 FPS','Running main scene frame interval, including update and WebGL submission; separate from the DOM construction meter'],['source','Source','1,000 KB target','Initial HTML + JavaScript + CSS, uncompressed; excludes separately loaded images and deferred documents'],['html','HTML','22 KiB median','2025 HTTP Archive desktop home-page HTML encoded body bytes'],['js','JavaScript','697 KiB median','2025 HTTP Archive desktop home-page JavaScript encoded body bytes'],['css','CSS','82 KiB median','2025 HTTP Archive desktop home-page CSS encoded body bytes']].forEach(([id,title,reference,basis])=>{const row=element('tr'),label=element('th','',title),value=element('td','','Pending'),comparison=element('td','','No median reference');label.scope='row';row.title=basis;value.id='benchmark-'+id;row.append(label,value,element('td','',reference),comparison);benchmarkBody.append(row);benchmarkCells.set(id,{value,comparison});});
  const benchmarkNotes=element('details','benchmark-notes'),benchmarkSummary=element('summary','','Measurement basis');benchmarkNotes.append(benchmarkSummary,element('p','','Source uses uncompressed initial files; deferred scene data, article bodies and media are excluded. Type comparisons use encoded body bytes only when the browser exposes every initial file size; local-file sizes are shown without a transfer comparison. No combined-source or WebGL scene median has been established.'),link('HTTP Archive 2025 desktop type medians','https://almanac.httparchive.org/en/2025/page-weight#median-page-by-the-bytes'));benchmarks.append(benchmarkNotes);
  addViewport('benchmarks','Benchmarks',benchmarks);
  const entityPanel=element('div','entity-inspector'),entityToolbar=element('div','entity-toolbar'),entityOwner=element('select'),entityIndex=element('select'),entityGo=element('button','','Go to'),entityState=element('button','','JS state'),entityJSON=element('button','','JSON'),entityTable=element('div'),entitySerialized=element('pre','entity-json');
  entityOwner.id='entity-owner';entityOwner.setAttribute('aria-label','Entity manager');entityIndex.id='entity-index';entityIndex.setAttribute('aria-label','Entity');entityState.type=entityJSON.type='button';entitySerialized.hidden=true;
  entityGo.id='entity-go-to';entityGo.type='button';entityGo.title='Frame the selected entity with the main camera';entityGo.addEventListener('click',()=>{document.getElementById('webgl-canvas').dispatchEvent(new CustomEvent('llc-entity-focus',{detail:{owner:entityOwner.value,id:Number(entityIndex.value)}}));entityGo.blur();});
  entityToolbar.append(entityOwner,entityIndex,entityGo,entityState,entityJSON);entityPanel.append(entityToolbar,entityTable,entitySerialized);
  const entityViewport=addViewport('entities','Entity',entityPanel);entityViewport.classList.add('is-closed');
  let entityOwners=new Map(),entityRows=new Set(),entityJSONRead=()=>null,entityJSONPath='Entity',entityFrame=0,entityCount=-1,entityIdentity=null;
  const entityEngine=()=>entityOwners.get(entityOwner.value)?.().Engine;
  const entityValue=()=>entityEngine()?.Entities.Entities[Number(entityIndex.value)];
  function entityReference(id,engine){return {Id:id,get Name(){return engine().Entities.Names[id];},get Entity(){return engine().Entities.Entities[id];},get Children(){return engine().Entities.GetChildren(id).map(child=>entityReference(child,engine));}};}
  function entityFieldReference(container,key,id,context){
    if(typeof id!=='number'||id===llc.EID_INVALID)return null;
    let kind=context.referenceKind;
    if(container instanceof llc.SEntity)kind={RenderNode:'RenderNode',RigidBody:'RigidBody',Parent:'Entity'}[key];
    else if(container instanceof llc.SRenderNode)kind={Mesh:'Mesh',Skin:'Skin',Shader:'Shader',Slice:'Slice'}[key];
    else if(key.endsWith('Id'))kind={EntityId:'Entity',RenderNodeId:'RenderNode',RigidBodyId:'RigidBody',MeshId:'Mesh',SkinId:'Skin',ShaderId:'Shader',SliceId:'Slice'}[key]||kind;
    if(key==='Id'&&container?.Entity instanceof llc.SEntity)kind='Entity';
    if(container instanceof llc.SLight&&key==='Index')kind=['DirectionalLight','PointLight','SpotLight'][container.Type];
    if(!kind)return null;
    const owner=context.engine,mesh=container instanceof llc.SRenderNode?container.Mesh:context.mesh;
    const readers={Entity:()=>owner().Entities.Entities[id],RenderNode:()=>owner().Scene.RenderNodes.RenderNodes[id],RigidBody:()=>Object.fromEntries(Object.entries(owner().Integrator).map(([name,array])=>[name,array?.[id]])),Mesh:()=>owner().Scene.Graphics.Meshes.Elements[id],Skin:()=>owner().Scene.Graphics.Skins.Elements[id],Shader:()=>owner().Scene.Graphics.Shaders.Elements[id],Buffer:()=>owner().Scene.Graphics.Buffers.Elements[id],Image:()=>owner().Scene.Graphics.Surfaces.Elements[id],Slice:()=>owner().Scene.Graphics.Meshes.Elements[mesh]?.GeometrySlices[id],DirectionalLight:()=>owner().Scene.RenderNodes.LightsDirectional[id],PointLight:()=>owner().Scene.RenderNodes.LightsPoint[id],SpotLight:()=>owner().Scene.RenderNodes.LightsSpot[id]};
    return readers[kind]?{label:kind+' '+id,read:readers[kind],context:{engine:owner,mesh,owner:context.owner,node:kind==='RenderNode'?id:undefined,struct:{Entity:'SEntity',RenderNode:'SRenderNode',RigidBody:'SRigidBody',Mesh:'SGeometryMesh',Skin:'SSkin',Shader:'Shader',Buffer:'SRenderBuffer',Image:'SSurface',Slice:'SGeometrySlice'}[kind]||kind,path:kind+' '+id+(kind==='Slice'?' mesh '+mesh:'')}}:null;
  }
  function entityPropertyTable(parent,read,context={engine:entityEngine}){
    const table=element('table','entity-properties'),head=element('thead'),header=element('tr'),body=element('tbody'),caption=element('caption','entity-struct-label',context.root?'Entity mappings':context.struct||read()?.constructor?.name||'Object');table.dataset.struct=context.root?'SEntity':caption.textContent;['Field','Type','Value'].forEach(name=>header.append(element('th','',name)));head.append(header);table.append(caption,head,body);parent.append(table);
    let offset=0;const more=element('button','entity-more','More fields');more.type='button';
    function appendPage(){
      const source=read();if(source===null||source===undefined)return;
      const array=Array.isArray(source)||ArrayBuffer.isView(source),keys=array?Array.from({length:Math.min(128,Math.max(0,source.length-offset))},(_,i)=>String(offset+i)):Object.keys(source).slice(offset,offset+128);
      keys.forEach(key=>{
        const row=element('tr'),name=element('th'),label=element('span','',key),type=element('td','entity-type'),value=element('td'),controls=element('div','entity-value'),scalar=element('span'),number=element('input'),text=element('input'),boolean=element('input'),details=element('details'),summary=element('summary'),json=element('button','entity-json-button','JSON'),separate=element('button','entity-open-reference','↗'),childRow=element('tr','entity-children'),childCell=element('td');row.dataset.field=key;number.type='number';number.step='any';number.readOnly=text.readOnly=true;text.type='text';boolean.type='checkbox';boolean.disabled=true;[number,text,boolean].forEach(control=>control.setAttribute('aria-label',key));json.type=separate.type='button';separate.title='Open referenced object in a viewport';details.append(summary);name.append(label,details);controls.append(number,text,boolean,scalar,json,separate);value.append(controls);row.append(name,type,value);childCell.colSpan=3;childRow.hidden=true;childRow.append(childCell);body.append(row,childRow);
        const current=()=>read()?.[key];let expanded=false,connected=false;
        const reference=()=>entityFieldReference(read(),key,current(),context),target=()=>reference()?.read()??current();row.dataset.struct=context.root?(reference()?.context.struct||'SEntity'):table.dataset.struct;name.title=(context.root?(reference()?.label||key):table.dataset.struct+'.'+key);
        const update=()=>{if(!row.isConnected){if(connected)entityRows.delete(update);return;}connected=true;if(row.closest('[hidden]')||row.closest('.sgui-window')?.matches('.is-closed,.is-minimized'))return;const item=current(),object=item!==null&&(typeof item==='object'||typeof item==='function'),ref=reference(),numeric=typeof item==='number'&&Number.isFinite(item);type.textContent=item===null?'null':item?.constructor?.name||typeof item;type.title=type.textContent;number.hidden=!numeric;text.hidden=typeof item!=='string'&&!(typeof item==='number'&&!numeric);boolean.hidden=typeof item!=='boolean';scalar.hidden=object||numeric||!text.hidden||!boolean.hidden;details.hidden=!(object||ref);label.hidden=!details.hidden;json.hidden=separate.hidden=!(object||ref);childRow.hidden=details.hidden||!details.open;if(numeric&&number.value!==String(item))number.value=String(item);if(!text.hidden&&text.value!==String(item))text.value=String(item);if(!boolean.hidden)boolean.checked=item;summary.textContent=key+(object&&typeof item.length==='number'?' ['+item.length+']':'');if(!scalar.hidden)scalar.textContent=String(item);};
        details.addEventListener('toggle',()=>{childRow.hidden=!details.open;if(details.open&&!expanded){expanded=true;const item=target();if(typeof item==='function')childCell.append(element('pre','',item.toString()));if(item instanceof llc.SSurface&&item.Source){const preview=element('img','entity-image');preview.loading='lazy';preview.alt='Texture image';preview.src=item.Source;childCell.append(preview);}const namedReferences={Textures:'Image',GeometryBuffers:'Buffer',ConstantBuffers:'Buffer',Children:'Entity',ShipCoreEntity:'Entity',ShipPartEntity:'Entity',ShipEngines:'Entity',ShipWeapons:'Entity'};const nested={...context,root:false,struct:Array.isArray(item)||ArrayBuffer.isView(item)?table.dataset.struct:undefined,path:context.path+'.'+key,field:key,referenceKind:namedReferences[key]||(context.field==='EntityMap'&&Array.isArray(item)?'Entity':context.field==='ModelNodes'&&key==='Values'?'RenderNode':Array.isArray(read())?context.referenceKind:undefined)};entityPropertyTable(childCell,target,reference()?.context||nested);}});
        separate.addEventListener('click',()=>{const ref=reference(),owner=context.engine,content=element('div','entity-inspector');const getter=ref?.read||current;entityPropertyTable(content,getter,ref?.context||{...context,engine:owner,root:false,struct:undefined});const viewport=showDetailViewport('entity-reference-'+context.owner+'-'+(ref?.label?(ref.label+'-'+(ref.label.startsWith('Slice ')?context.mesh:'')):context.path+'.'+key),ref?.label||key,content);viewport.style.width='480px';});
        json.addEventListener('click',()=>{entityJSONRead=target;entityJSONPath=reference()?.label||key;entityTable.hidden=true;entitySerialized.hidden=false;entityViewport.classList.remove('is-closed','is-minimized');activateViewport(entityViewport);entityJSON.setAttribute('aria-pressed','true');entityState.setAttribute('aria-pressed','false');});entityRows.add(update);update();
      });
      offset+=keys.length;more.hidden=offset>=(array?source.length:Object.keys(source).length);if(!more.isConnected)parent.append(more);
    }
    more.addEventListener('click',appendPage);appendPage();
    if(read() instanceof llc.SRenderNode&&context.node!==undefined){const owner=context.engine,id=context.node;entityPropertyTable(parent,()=>({RenderFlags:owner().Scene.RenderNodes.Flags[id],Transform:owner().Scene.RenderNodes.Transforms[id],BaseTransform:owner().Scene.RenderNodes.BaseTransforms[id],Lights:owner().Scene.RenderNodes.Lights[id],Camera:owner().Scene.RenderNodes.Cameras[id]}),{...context,node:undefined,struct:'SRenderNodeManager'});}
  }
  function entitySelection(owner,id){
    const engine=owner().Engine,value=engine.Entities.Entities[id];if(!value)return {};
    const node=engine.Scene.RenderNodes.RenderNodes[value.RenderNode];
    return {EntityId:id,Name:engine.Entities.Names[id],Children:engine.Entities.GetChildren(id).map(child=>entityReference(child,()=>owner().Engine)),RenderNodeId:value.RenderNode,RigidBodyId:value.RigidBody,MeshId:node?.Mesh,SliceId:node?.Slice,SkinId:node?.Skin,ShaderId:node?.Shader,Owner:owner()};
  }
  function selectEntity(){entityTable.replaceChildren();entityIdentity=entityValue();entityGo.disabled=!entityEngine()?.Scene.RenderNodes.Transforms[entityIdentity?.RenderNode];entityJSONRead=entityValue;entityJSONPath='Entity';const owner=entityOwners.get(entityOwner.value),id=Number(entityIndex.value);entityPropertyTable(entityTable,()=>entitySelection(owner,id),{engine:()=>owner().Engine,owner:entityOwner.value,root:true,path:'Entity '+id,mesh:entityEngine()?.Scene.RenderNodes.RenderNodes[entityValue()?.RenderNode]?.Mesh});entityViewport.querySelector('.window-title').textContent='Entity '+entityIndex.value+' · '+(entityEngine()?.Entities.Names[Number(entityIndex.value)]||'');}
  function listEntities(){const manager=entityEngine()?.Entities;if(!manager)return;const selected=entityIndex.value;entityIndex.replaceChildren();manager.Names.forEach((name,index)=>{const option=element('option','',index+' · '+name);option.value=String(index);entityIndex.append(option);});if(manager.Entities[Number(selected)])entityIndex.value=selected;entityCount=manager.size;selectEntity();}
  entityOwner.addEventListener('change',listEntities);entityIndex.addEventListener('change',selectEntity);
  entityState.addEventListener('click',()=>{entityTable.hidden=false;entitySerialized.hidden=true;entityState.setAttribute('aria-pressed','true');entityJSON.setAttribute('aria-pressed','false');});
  entityJSON.addEventListener('click',()=>{entityJSONRead=entityValue;entityJSONPath='Entity';entityTable.hidden=true;entitySerialized.hidden=false;entityJSON.setAttribute('aria-pressed','true');entityState.setAttribute('aria-pressed','false');});entityState.setAttribute('aria-pressed','true');
  const entityViewsVisible=()=>!!main.querySelector('.sgui-window:not(.is-closed):not(.is-minimized) .entity-inspector');
  function updateEntityViewer(){entityFrame=0;if(!entityViewsVisible())return;if(entityEngine()){if(entityEngine().Entities.size!==entityCount)listEntities();else if(entityValue()!==entityIdentity)selectEntity();if(!entitySerialized.hidden&&!entityViewport.matches('.is-closed,.is-minimized')){try{const text=JSON.stringify(entityJSONRead(),(_key,value)=>typeof value==='bigint'?value.toString():value,2)??String(entityJSONRead());entitySerialized.dataset.field=entityJSONPath;if(entitySerialized.textContent!==text)entitySerialized.textContent=text;}catch(error){entitySerialized.textContent=error.message;}}[...entityRows].forEach(update=>update());}entityFrame=requestAnimationFrame(updateEntityViewer);}
  new MutationObserver(()=>{if(entityViewsVisible()&&!entityFrame)entityFrame=requestAnimationFrame(updateEntityViewer);}).observe(main,{attributes:true,subtree:true,attributeFilter:['class']});
  document.getElementById('webgl-canvas').addEventListener('llc-entity-managers',event=>{entityOwners=event.detail;entityOwner.replaceChildren();entityOwners.forEach((_value,name)=>{const option=element('option','',name);option.value=name;entityOwner.append(option);});listEntities();});
  document.getElementById('webgl-canvas').addEventListener('llc-entity-select',event=>{if(!entityOwners.has(event.detail.owner))return;entityOwner.value=event.detail.owner;listEntities();entityIndex.value=String(event.detail.id);selectEntity();if(event.detail.open){entityViewport.classList.remove('is-closed','is-minimized');activateViewport(entityViewport);}});
  taskbar.append(document.querySelector(".solar-camera-controls"));document.body.append(taskbar);
const desktop = document.querySelector(".sgui-workspace");
const viewportNodes = new Map([...document.querySelectorAll(".sgui-window")].map(node => [node.dataset.windowId, node]));
const taskbarResize=new ResizeObserver(()=>{
  document.body.style.setProperty("--taskbar-height",taskbar.offsetHeight+"px");
  viewportNodes.forEach(viewport=>{
    if(!viewport.offsetParent||viewport.classList.contains('is-maximized'))return;
    const left=Math.max(0,Math.min(viewport.offsetLeft,desktop.clientWidth-viewport.offsetWidth)),top=Math.max(0,Math.min(viewport.offsetTop,desktop.clientHeight-viewport.offsetHeight));
    if(left!==viewport.offsetLeft)Object.assign(viewport.style,{left:left+'px',right:'auto'});
    if(top!==viewport.offsetTop)Object.assign(viewport.style,{top:top+'px',bottom:'auto'});
  });
});
taskbarResize.observe(taskbar);taskbarResize.observe(desktop);
let viewportZ = 20;

const updateViewportBar = () => {
  document.querySelectorAll("[data-taskbar-window]").forEach(button => {
    const viewport = viewportNodes.get(button.dataset.taskbarWindow);
    button.classList.toggle("is-active", viewport?.classList.contains("is-active"));
    button.classList.toggle("is-minimized", viewport?.classList.contains("is-minimized"));
    button.classList.toggle("is-closed", viewport?.classList.contains("is-closed"));
    button.hidden = viewport?.classList.contains("detail-viewport") && viewport.classList.contains("is-closed");
  });
  taskbarGroups.forEach(({group,summary,items,title})=>{
    const count=items.querySelectorAll('button:not([hidden])').length;group.hidden=!count;
    summary.textContent=title+' ('+count+')';group.classList.toggle('is-active',!!items.querySelector('.is-active:not([hidden])'));
  });
};

const activateViewport = viewport => {
  if (!viewport || viewport.classList.contains("is-closed")) return;
  if(viewport.dataset.windowId==='browser'&&!browserFrame.hasAttribute('src'))browserBar.requestSubmit();
  document.querySelectorAll(".sgui-window.is-active").forEach(node => node.classList.remove("is-active"));
  viewport.classList.add("is-active");
  viewport.style.zIndex = String(++viewportZ);
  updateViewportBar();
};

const setViewportMaximized = (viewport, maximized) => {
  viewport.classList.remove("is-minimized", "is-closed");
  viewport.classList.toggle("is-maximized", maximized);
  const button = viewport.querySelector('[data-window-command="maximize"]');
  button.textContent = maximized ? "❐" : "□";
  button.title = `${maximized ? "Restore" : "Maximize"} ${viewport.dataset.windowTitle}`;
  button.setAttribute("aria-label", button.title);
  activateViewport(viewport);
};

attachViewport = viewport => {
  taskbarResize.observe(viewport);
  const titlebar = viewport.querySelector(".window-titlebar");

  viewport.addEventListener("pointerdown", event => {
    activateViewport(viewport);
    if(event.button===0)document.body.classList.add('viewport-pointer-down');
  });

  titlebar.addEventListener("dblclick", event => {
    if (event.target.closest("button")) return;
    setViewportMaximized(viewport, !viewport.classList.contains("is-maximized"));
  });

  titlebar.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest("button") || viewport.classList.contains("is-maximized")) return;
    activateViewport(viewport);
    const desktopBounds = desktop.getBoundingClientRect();
    const viewportBounds = viewport.getBoundingClientRect();
    const start = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      left: viewportBounds.left - desktopBounds.left,
      top: viewportBounds.top - desktopBounds.top
    };

    titlebar.setPointerCapture(event.pointerId);
    const move = moveEvent => {
      const minimumVisible = Math.min(140, viewportBounds.width);
      const left = Math.max(-viewportBounds.width + minimumVisible, Math.min(desktop.clientWidth - minimumVisible, start.left + moveEvent.clientX - start.pointerX));
      const top = Math.max(0, Math.min(desktop.clientHeight - titlebar.offsetHeight, start.top + moveEvent.clientY - start.pointerY));
      viewport.style.left = `${Math.round(left)}px`;
      viewport.style.top = `${Math.round(top)}px`;
      viewport.style.right = "auto";
      viewport.style.bottom = "auto";
    };
    const finish = finishEvent => {
      titlebar.removeEventListener("pointermove", move);
      titlebar.removeEventListener("pointerup", finish);
      titlebar.removeEventListener("pointercancel", finish);
      if (titlebar.hasPointerCapture(finishEvent.pointerId)) titlebar.releasePointerCapture(finishEvent.pointerId);
    };
    titlebar.addEventListener("pointermove", move);
    titlebar.addEventListener("pointerup", finish);
    titlebar.addEventListener("pointercancel", finish);
    event.preventDefault();
  });

  viewport.querySelectorAll("[data-window-command]").forEach(button => {
    button.addEventListener("click", () => {
      const command = button.dataset.windowCommand;
      if (command === "maximize") {
        setViewportMaximized(viewport, !viewport.classList.contains("is-maximized"));
        return;
      }
      if (command === "minimize") {
        viewport.classList.remove("is-maximized");
        viewport.classList.toggle("is-minimized");
        activateViewport(viewport);
        updateViewportBar();
        return;
      }
      viewport.classList.add("is-closed");
      viewport.classList.remove("is-active", "is-minimized", "is-maximized");
      updateViewportBar();
    });
  });
};
viewportNodes.forEach(attachViewport);
['pointerup','pointercancel','blur'].forEach(type=>window.addEventListener(type,()=>document.body.classList.remove('viewport-pointer-down'),true));
window.addEventListener('pointermove',event=>{if(!event.buttons)document.body.classList.remove('viewport-pointer-down');});

attachTaskbar = button => {
  button.addEventListener("click", () => {
    button.closest('.taskbar-group')?.removeAttribute('open');
    const viewport = viewportNodes.get(button.dataset.taskbarWindow);
    if (viewport.classList.contains("is-closed") || viewport.classList.contains("is-minimized")) {
      viewport.classList.remove("is-closed", "is-minimized");
      activateViewport(viewport);
      return;
    }
    if (viewport.classList.contains("is-active")) {
      viewport.classList.add("is-minimized");
      viewport.classList.remove("is-maximized", "is-active");
      updateViewportBar();
      return;
    }
    activateViewport(viewport);
  });
};
document.querySelectorAll("[data-taskbar-window]").forEach(attachTaskbar);

viewportNodes.forEach(viewport=>viewport.classList.add("is-minimized"));updateViewportBar();

  const planetViewports=new Map();let planetWorld;
  const openPlanetViewport=(body,selected=false)=>{
    if(!planetWorld)return;
    let viewport=selected?viewportNodes.get('cube'):planetViewports.get(body);
    const name=planetWorld.SolarSystem.PlanetarySystem.Body.Keys[body],created=!viewport?.Renderer;
    if(created){
      const figure=selected?cubeFigure:cubeFigure.cloneNode(true);
      if(!selected){
        figure.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));figure.querySelectorAll('.planet-controls,.planet-facts').forEach(node=>node.remove());
        const stats=cubeFigure.querySelector('.cube-stats').cloneNode(true);stats.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));figure.querySelector('.cube-stats')?.remove();figure.append(stats);
        viewport=addViewport('planet-'+body,name,figure);viewport.style.left=Math.max(8,desktop.clientWidth-270-planetViewports.size*22)+'px';viewport.style.top=(12+planetViewports.size*22)+'px';viewport.style.width='240px';viewport.style.height='320px';planetViewports.set(body,viewport);
      }
      viewport.classList.add('planet-viewport');initLogo(planetWorld,body,figure.querySelector('canvas'));
      if(selected){const separate=element('button','planet-separate','↗');separate.type='button';separate.title='Open this planet in a separate viewport';separate.setAttribute('aria-label',separate.title);separate.addEventListener('click',()=>openPlanetViewport(viewport.Body));figure.querySelector('.planet-controls').append(separate);}
    }
    viewport.Body=body;viewport.dataset.windowTitle=selected?'Selected · '+name:name;viewport.querySelector('.window-title').textContent=viewport.dataset.windowTitle;document.querySelector('[data-taskbar-window="'+viewport.dataset.windowId+'"]').textContent=selected?'Selected planet':name;
    if(!selected){viewport.classList.remove('is-closed','is-minimized');activateViewport(viewport);}
    return viewport;
  };
  document.getElementById('webgl-canvas').addEventListener('llc-entity-managers',event=>{planetWorld=event.detail.get('Solar system')();openPlanetViewport(3,true);updateViewportBar();});
  document.getElementById('webgl-canvas').addEventListener('llc-entity-select',event=>{if(event.detail.owner!=='Solar system'||!planetWorld)return;const body=planetWorld.SolarSystem.EntityMap.Bodies.indexOf(event.detail.id);if(body>=0)openPlanetViewport(body,true);});
  const contentDecoder=new TextDecoder(),decodeContent=value=>contentDecoder.decode(Uint8Array.from(atob(value),byte=>byte.charCodeAt(0)));
  const contentIndex=globalThis.websiteIndex,contentRecords=contentIndex.records.map((fields,index)=>{const [path,,title,category,kind]=fields.map((value,index)=>index===1?value:decodeContent(value));let body;const record={path,get text(){return body??=decodeContent(contentIndex.records[index][1]);},title,category,kind};record.title=kind==="home"?profile.name:title;return record;});let names;
  const contentByURL=new Map(contentRecords.map(record=>[new URL(record.path,document.baseURI).href,record])),contentAssets=new Map(contentIndex.assets.map(fields=>{const url=new URL(decodeContent(fields[0]),document.baseURI).href;return [url,url];}));
  [["./documentation.html","./documentation.md"],["./documentation/index.html","./documentation/gallery.md"]].forEach(([url,source])=>contentByURL.set(new URL(url,document.baseURI).href,contentByURL.get(new URL(source,document.baseURI).href)));
  [...new Set(contentRecords.map(record=>record.category))].forEach(name=>{const option=element("option","",name);option.value=name;category.append(option);});
  const allDocuments=element("details","article-group"),allDocumentsTitle=element("summary"),allDocumentsList=element("div","information-results");allDocumentsTitle.append(element("h3","","All documents"),element("span","article-count",contentRecords.length+" documents"));allDocuments.append(allDocumentsTitle,allDocumentsList);articleColumns.append(allDocuments);
  contentRecords.forEach(record=>{const item=link(record.title,record.path,"information-result");item.append(element("span","information-category",record.category));allDocumentsList.append(item);});
  let currentContent=null;
  function showDetailViewport(id,title,content) {
    let viewport=viewportNodes.get(id);
    if(!viewport){
      const source=desktop.querySelector('.sgui-window.is-active');
      viewport=addViewport(id,title,content);viewport.classList.add("detail-viewport");
      if(source){
        const bounds=desktop.getBoundingClientRect(),origin=source.getBoundingClientRect(),right=bounds.right-origin.right-14,left=origin.left-bounds.left-14;
        if(right>=260||left>=260){
          const width=Math.min(840,right>=260?right:left);
          viewport.style.left=(right>=260?origin.right-bounds.left+2:origin.left-bounds.left-width-2)+'px';
          viewport.style.top=origin.top-bounds.top+'px';viewport.style.width=width+'px';
        }
      }
    }
    viewport.classList.remove("is-closed","is-minimized");activateViewport(viewport);return viewport;
  }
  function showInformation(record=null,hash="") {
    if(record?.kind==="home"){const viewport=viewportNodes.get("website");viewport.classList.remove("is-closed","is-minimized");activateViewport(viewport);readerBack.click();return;}
    if(record?.path==='documentation.md'||record?.path==='documentation/gallery.md') {
      const frame=document.createElement('iframe');frame.title=record.title;
      frame.src=(record.path==='documentation.md'?'./documentation.html':'./documentation/index.html')+hash;
      return showDetailViewport("document-"+contentRecords.indexOf(record),record.title,frame);
    }
    if(!contentIndex.bodiesLoaded){
      let script=document.getElementById('website-bodies');
      if(!script){script=document.createElement('script');script.id='website-bodies';script.src='./website-bodies.js?v=deferred-search-1';script.addEventListener('error',()=>{script.remove();console.error('Article bodies could not be loaded');},{once:true});}
      script.addEventListener('load',()=>showInformation(record,hash),{once:true});if(!script.isConnected)document.head.append(script);return;
    }
    if(!record)return obeSearch(search.value);
    const documentReader=element("article","information-reader");documentReader.dataset.source=record.path;
    if(record.kind==="article")renderArticle(JSON.parse(record.text),documentReader);
    else renderMarkdown(record.text,documentReader);
    documentReader.querySelectorAll("img[src]").forEach(picture=>{const url=new URL(picture.getAttribute("src"),new URL(record.path,document.baseURI)).href;picture.src=contentAssets.get(url)||url;});
    const viewport=showDetailViewport("document-"+contentRecords.indexOf(record),record.title,documentReader),visibleReader=viewport.querySelector(".information-reader");
    viewport.querySelector(".window-client").scrollTop=0;
    if(hash){const target=visibleReader.querySelector('[id="'+CSS.escape(decodeURIComponent(hash.slice(1)))+'"]');target?.closest('details')?.setAttribute('open','');target?.scrollIntoView({block:"start"});}
  }
  // Obelisco filter.js consumer: union matching word postings, then apply the category.
  function obeSearch(textToFind) {
    const wordsToFind=textToFind.toLowerCase().split(" ").filter(Boolean),matches=new Set();
    if(wordsToFind.length&&!contentIndex.bodiesLoaded)return showInformation();
    if(!wordsToFind.length)contentRecords.forEach((_record,index)=>matches.add(index));
    else (names??=contentIndex.names.map(decodeContent)).forEach((name,index)=>{if(wordsToFind.some(word=>name.includes(word)))contentIndex.indices[index].forEach(item=>matches.add(item));});
    results.replaceChildren();currentContent=null;reader.hidden=readerBack.hidden=true;
    overview.hidden=Boolean(textToFind||category.value);results.hidden=!overview.hidden;
    contentRecords.forEach((record,index)=>{if(!matches.has(index)||(category.value&&category.value!==record.category))return;const item=link(record.title,record.path,"information-result");item.append(element("span","information-category",record.category));results.append(item);});
    if(!results.childElementCount)results.append(element("p","information-empty","No matching information"));
  }
  filters.addEventListener("submit",event=>event.preventDefault());search.addEventListener("input",()=>obeSearch(search.value));category.addEventListener("change",()=>obeSearch(search.value));readerBack.addEventListener("click",()=>obeSearch(search.value));
  browserBar.addEventListener("submit",event=>{event.preventDefault();const url=new URL(browserAddress.value);if(!["https:","http:"].includes(url.protocol))return;browserFrame.src=url.href;browserExternal.href=url.href;});
  document.addEventListener("click",event=>{
    const anchor=event.target.closest("a[href]");if(!anchor||anchor.dataset.externalTab)return;
    const href=anchor.getAttribute("href"),source=anchor.closest(".information-reader")?.dataset.source,base=source?new URL(source,document.baseURI):document.baseURI,url=new URL(href,base);
    if(["mailto:","tel:"].includes(url.protocol))return;
    if(url.origin!==location.origin||(["http:","https:"].includes(url.protocol)&&location.protocol==="file:")){
      if(!["http:","https:"].includes(url.protocol))return;event.preventDefault();browserAddress.value=url.href;browserBar.requestSubmit();const viewport=viewportNodes.get("browser");viewport.classList.remove("is-closed","is-minimized");activateViewport(viewport);return;
    }
    event.preventDefault();
    const key=new URL(url.href);key.hash="";
    const record=contentByURL.get(key.href);
    if(record?.kind==="home"&&url.hash){const target=document.querySelector(url.hash),group=target?.closest(".information-group");readerBack.click();if(group){group.open=true;manualGroups.set(group,true);}const viewport=viewportNodes.get("website");viewport.classList.remove("is-closed","is-minimized");activateViewport(viewport);target?.scrollIntoView({block:"nearest"});return;}
    if(record){showInformation(record,url.hash);return;}
    const asset=contentAssets.get(key.href);if(asset){const imageReader=element("article","information-reader image-reader"),picture=element("img");picture.src=asset;picture.alt=anchor.querySelector("img")?.alt||anchor.textContent;imageReader.append(picture);showDetailViewport("image-"+Array.from(contentAssets.keys()).indexOf(key.href),picture.alt||"Screenshot",imageReader);return;}
    reader.replaceChildren(element("p","information-empty","This reference is not included in the local website bundle."));reader.hidden=readerBack.hidden=false;overview.hidden=results.hidden=true;
  });

  const informationViewport=viewportNodes.get("website"),informationClient=informationViewport.querySelector(".window-client"),rootGroups=[...overview.querySelectorAll(":scope > .information-group")],manualGroups=new WeakMap();
  function fitInformation() {
    let compact=informationClient.clientHeight<180;
    const keypadOnly=informationClient.clientHeight<180;
    informationViewport.dataset.compact=String(compact);informationViewport.dataset.keypadOnly=String(keypadOnly);
    if(overview.hidden)return;
    rootGroups.concat(importantChildren).forEach(group=>{group.open=false;});
    const fits=()=>informationClient.scrollHeight<=informationClient.clientHeight&&informationClient.scrollWidth<=informationClient.clientWidth;
    if(!compact&&!fits()){compact=true;informationViewport.dataset.compact="true";}
    if(compact){if(!fits())informationViewport.dataset.keypadOnly="true";informationClient.scrollTop=informationClient.scrollLeft=0;return;}
    rootGroups.slice().sort((a,b)=>Number(manualGroups.get(b)===true)-Number(manualGroups.get(a)===true)).forEach(group=>{if(manualGroups.get(group)===false)return;group.open=true;if(!fits())group.open=false;});
    if(rootGroups.every(group=>group.open))importantChildren.forEach(group=>{if(manualGroups.get(group)===false)return;group.open=true;if(!fits())group.open=false;});
    informationClient.scrollTop=informationClient.scrollLeft=0;
  }
  overview.addEventListener("click",event=>{
    const summary=event.target.closest("summary"),group=summary?.parentElement;if(!group||!overview.contains(group))return;
    if(informationViewport.dataset.compact==="true"){
      event.preventDefault();const content=group.cloneNode(true);content.open=true;content.querySelectorAll("[id]").forEach(node=>node.removeAttribute("id"));showDetailViewport("detail-"+(group.dataset.informationId||summary.textContent),summary.textContent,content);return;
    }
    manualGroups.set(group,!group.open);
    requestAnimationFrame(()=>{if(group.open&&informationClient.scrollHeight>informationClient.clientHeight+1){group.open=false;manualGroups.set(group,false);const content=group.cloneNode(true);content.open=true;content.querySelectorAll("[id]").forEach(node=>node.removeAttribute("id"));showDetailViewport("detail-"+(group.dataset.informationId||summary.textContent),summary.textContent,content);}});
  });
  const informationResize=new ResizeObserver(fitInformation);informationResize.observe(informationClient);fitInformation();
  search.addEventListener("input",()=>requestAnimationFrame(fitInformation));category.addEventListener("change",()=>requestAnimationFrame(fitInformation));readerBack.addEventListener("click",()=>requestAnimationFrame(fitInformation));
  if(location.hash==="#documentation")showInformation(contentByURL.get(new URL("./documentation.html",document.baseURI).href));
  if(location.hash==="#screenshots")showInformation(contentByURL.get(new URL("./documentation/gallery.md",document.baseURI).href));


  const renderFinished = performance.now();
  const renderDuration = renderFinished - renderStarted;
  metricValues.navigation_time.textContent = `${renderFinished.toFixed(2)} ms`;
  metricValues.render_time.textContent = `${renderDuration.toFixed(2)} ms`;
  benchmarkCells.get('navigation').value.textContent=renderFinished.toFixed(2)+' ms';
  benchmarkCells.get('navigation').comparison.textContent=(renderFinished<=(performance.getEntriesByType('navigation')[0]?.type==='reload'?150:250)?'Within':'Above')+' target';
  const navigationDifference = (1.0 - renderFinished / desktopMedianDOMContentLoadedMs) * 100.0;
  const navigationPercentage = navigationDifference >= 0
    ? formatSmallerPercentage(navigationDifference)
    : Math.abs(navigationDifference).toFixed(2);
  metricComparisons.navigation_time.textContent = `${navigationPercentage}% ${navigationDifference >= 0 ? "below" : "above"} median`;
  metricComparisons.render_time.textContent = renderFinished > 0
    ? `${(renderDuration / renderFinished * 100.0).toFixed(2)}% of total`
    : "Unavailable";
  window.addEventListener("load", async () => {
    const sizeMetric = metricValues.source_size;
    const comparisonMetric = metricValues.size_comparison;
    let source;
    try {
      source = await homepageSourceSize();
    }
    catch {
    }
    if(!(source?.bytes > 0))
      source = homepageSourceSnapshot;
    const difference = (1.0 - source.bytes / 2862000.0) * 100.0; // 2025 HTTP Archive desktop median, in bytes.
    const percentage = difference >= 0 ? formatSmallerPercentage(difference) : Math.abs(difference).toFixed(2);
    sizeMetric.textContent = `${(source.bytes / 1024.0).toFixed(2)} KiB`;
    metricDescriptions.source_size.textContent = `${source.count} initial source files, uncompressed`;
    comparisonMetric.textContent = `${percentage}% ${difference >= 0 ? "smaller" : "larger"}`;
    benchmarkCells.get('source').value.textContent=(source.bytes/1024).toFixed(2)+' KiB';
    benchmarkCells.get('source').comparison.textContent=source.bytes<=1000000?'Within target':'Above target';
    [['html',22],['js',697],['css',82]].forEach(([type,median])=>{const cells=benchmarkCells.get(type),encoded=source.encoded?.[type],bytes=encoded??source.types?.[type];cells.value.textContent=bytes===undefined?'Unavailable':(bytes/1024).toFixed(2)+' KiB';cells.value.dataset.basis=encoded===undefined||encoded===null?'uncompressed':'encoded';if(encoded===undefined||encoded===null){cells.comparison.textContent='Transfer size unavailable';return;}const difference=(1-encoded/(median*1024))*100;cells.comparison.textContent=(difference>=0?formatSmallerPercentage(difference):Math.abs(difference).toFixed(2))+'% '+(difference>=0?'less':'more')+' than median';});
  }, {once: true});


});

llc.FileBaseURI=new URL("./ssiege/",document.currentScript.src).href;
window[typeof window.requestIdleCallback==="function"?"requestIdleCallback":"setTimeout"](async function () {
 "use strict";
 const canvas = document.getElementById("webgl-canvas"), status = document.getElementById("status");
 const cameraSelect = document.getElementById("camera"), timeControl = document.getElementById("time"), timeValue = document.getElementById("time-value");
 timeControl.setAttribute("aria-label","Solar system time scale");const solarTimeReset=element("button","solar-time-reset","1×");solarTimeReset.id="solar-time-reset";solarTimeReset.type="button";solarTimeReset.title="Reset solar time to real time";solarTimeReset.setAttribute("aria-label",solarTimeReset.title);timeValue.after(solarTimeReset);solarTimeReset.addEventListener("click",()=>{timeControl.value="25";timeControl.dispatchEvent(new Event("input"));solarTimeReset.blur();});const timeLabel=element("label","solar-time-label","Solar");timeLabel.htmlFor=timeControl.id;timeControl.before(timeLabel);
 document.getElementById("interface-toggle").addEventListener("click", function () { const hidden=document.body.classList.toggle("interface-hidden");this.setAttribute("aria-checked",String(!hidden)); });

 try {
  await new Promise((resolve,reject)=>{
   const frame=document.createElement("iframe");frame.hidden=true;frame.title="Scene resources";
   frame.onload=()=>{try{const files=frame.contentDocument.querySelectorAll("script[data-llc-file]");if(!files.length)throw new Error("Scene resources could not be loaded");document.head.append(...files);resolve();}catch(error){reject(error);}finally{frame.remove();}};
   frame.srcdoc='<script src="./scene-files.js?v=phone-trial-749dcd8"><\/script>';document.body.append(frame);
  });
  canvas.width = Math.round(innerWidth * devicePixelRatio); canvas.height = Math.round(innerHeight * devicePixelRatio);
  const device = canvas.getContext("webgl2", {alpha:false, antialias:false});
  if (!device) throw new Error("WebGL2 is unavailable");
  device.clearColor(0,0,0,1);device.clear(device.COLOR_BUFFER_BIT);
  const world = {SolarSystem:new llc.SEnginePlanetarySystem(), Camera:new llc.SCamera(), ShipCore:llc.EID_INVALID, ShipRing:llc.EID_INVALID, ShipEngines:[], ShipWeapons:[], Engine:new llc.SEngine()};
  world.Engine.WebTrueScale=true;
  world.Engine.WebTextureSources=JSON.parse(document.getElementById("planet-texture-data").textContent);
  llc.rasterFontDefaults(world.Engine.Scene.Graphics.Fonts);
  if (ssg.ssiegeGameSetup(world) < 0) throw new Error("ssiegeGameSetup failed");
  world.Engine.SetColorDiffuse(world.SolarSystem.EntityMap.Bodies[3],new llc.SColorFloat(llc.WHITE));
  world.Engine.Update(0);
  const distanceControl=element("span","camera-distance"),distanceLabel=element("label","",world.SolarSystem.PlanetarySystem.Body.Keys[0]),distanceOutput=element("output"),distanceUnit=element("select");
  distanceOutput.id="camera-distance";distanceOutput.setAttribute("aria-label","Camera distance from "+distanceLabel.textContent);distanceUnit.id="camera-distance-unit";distanceUnit.setAttribute("aria-label","Camera distance unit");distanceLabel.htmlFor=distanceUnit.id;
  const kilometersPerAU=1/(llc.ASTRONOMICAL_UNIT_SCALE*1000),distanceUnits=new Map([["AU",kilometersPerAU],["km",1],["Mkm",1e6],["ly",299792.458*31557600],["pc",kilometersPerAU*648000/Math.PI]]),distanceFormat=new Intl.NumberFormat(undefined,{maximumSignificantDigits:6});
  distanceUnits.forEach((scale,unit)=>{const option=element("option","",unit);option.value=unit;distanceUnit.append(option);});
  distanceControl.append(distanceLabel,distanceOutput,distanceUnit);document.querySelector(".solar-camera-controls").prepend(distanceControl);
  const coordinateControl=element("span","camera-coordinates"),latitudeLabel=element("label","","Lat"),latitudeInput=element("input"),longitudeLabel=element("label","","Lon"),longitudeInput=element("input");
  latitudeInput.type=longitudeInput.type="number";latitudeInput.step=longitudeInput.step="any";latitudeInput.min="-90";latitudeInput.max="90";longitudeInput.min="-180";longitudeInput.max="180";latitudeInput.value=longitudeInput.value="0";
  latitudeInput.id="camera-latitude";longitudeInput.id="camera-longitude";latitudeLabel.htmlFor=latitudeInput.id;longitudeLabel.htmlFor=longitudeInput.id;
  latitudeInput.title="Latitude in degrees, from -90 to 90";longitudeInput.title="East-positive longitude in degrees, from -180 to 180";latitudeInput.setAttribute("aria-label","Planet latitude in degrees");longitudeInput.setAttribute("aria-label","Planet east longitude in degrees");
  coordinateControl.hidden=true;coordinateControl.append(latitudeLabel,latitudeInput,longitudeLabel,longitudeInput);distanceControl.before(coordinateControl);
  world.SolarSystem.PlanetarySystem.Body.Keys.forEach((name,index)=>{if(name==="Earth")return;const option=document.createElement("option");option.value="body-"+index;option.textContent=name;cameraSelect.insertBefore(option,cameraSelect.querySelector('[value="game"]'));});
  let game = new ghg.SGalaxyHell(); game.PilotsReset();
  if (ghg.solarSystemSetup(game,new llc.n2(canvas.width,canvas.height,llc.u1_t),true) < 0) throw new Error("Galaxy Hell setup failed");
  game.ShipState.Engine.Update(0);
  const nativeCoreUnit=world.Engine.Integrator.BoundingVolumes[world.Engine.GetRigidBody(world.ShipCore)].HalfSizes.x*2;
  const earthNode=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[3]);
  const earthDiameter=world.Engine.Scene.RenderNodes.BaseTransforms[earthNode].NodeSize.x;
  // Convert the complete fleet domain to the solar-system scale.
  world.WebShipScale=earthDiameter*.01/.01554;
  world.WebHullScale=1;
  world.WebShipDomain=new llc.m4(null,llc.f3_t);world.WebShipDomain.Scale(new llc.n3(world.WebShipScale,world.WebShipScale,world.WebShipScale,llc.f3_t),true);
  world.WebShipNodes=new Set(world.Engine.Entities.Entities.slice(world.ShipCore).map(entity=>entity.RenderNode).filter(node=>node!==llc.EID_INVALID));
  world.WebSceneOrigin=new llc.n3(0,0,0,llc.f3_t);
  const coreUnit=nativeCoreUnit*world.WebShipScale;
  const gameCoreUnit = game.ShipState.Engine.Integrator.BoundingVolumes[game.ShipState.Engine.GetRigidBody(game.ShipState.ShipCoreEntity[0])].HalfSizes.x * 2;
  const gameScale=coreUnit/gameCoreUnit,gameLocalScale=nativeCoreUnit/gameCoreUnit,gameDomain=new llc.m4(null,llc.f3_t);
  gameDomain.Scale(new llc.n3(gameScale,gameScale,gameScale,llc.f3_t),true);
  const gameInput = {KeyboardCurrent:{KeyState:new Uint8Array(256)}};
  let controller = game.ShipControllers[0];
  const gaugeCanvas=document.getElementById('game-gauges');
  const gameViewport=document.querySelector('[data-window-id="game-controls"]'),gameMenu=document.getElementById('game-menu'),gameControls=gameViewport.querySelector('.game-viewport-controls'),gameScore=gameViewport.querySelector('.game-score'),gameTaskbar=element('div','game-taskbar');
  document.querySelector('.desktop-taskbar').append(gameTaskbar);
  function showGameControls(){const playing=cameraSelect.value==='game';document.body.classList.toggle('galaxy-hell-mode',playing);if(playing)gameTaskbar.append(quickPause,gameScore);else gameControls.prepend(quickPause,gameScore);if(playing)galaxyHellHUD.enter(game,document.querySelector('.site-diagnostics'),document.querySelector('.site-diagnostics > .metrics'),element,gaugeCanvas);else galaxyHellHUD.exit();Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);}
  cameraSelect.addEventListener("change",showGameControls);
  const pauseButton=document.getElementById("pause-game");
  const quickPause=document.createElement("button");quickPause.id="scene-pause";quickPause.type="button";document.getElementById("game-menu").before(quickPause);
  function showPauseState(){const paused=Boolean(game.PlayState.GlobalState.Paused);pauseButton.textContent=paused?"Resume":"Pause";quickPause.textContent=paused?"▶":"Ⅱ";quickPause.title=paused?"Resume game":"Pause game";quickPause.setAttribute("aria-label",quickPause.title);quickPause.setAttribute("aria-pressed",String(paused));}
  quickPause.addEventListener("click",()=>{pauseButton.click();quickPause.blur();});showPauseState();showGameControls();
  document.querySelector('[data-taskbar-window="game-controls"]').addEventListener('click',()=>{if(!gameViewport.matches('.is-closed,.is-minimized'))gameMenu.open=true;});
  const saveButton=document.createElement("button"),loadButton=document.createElement("button"),saveNotice=document.createElement("output");saveButton.id="save-game";saveButton.type="button";saveButton.textContent="Save game";loadButton.id="load-game";loadButton.type="button";loadButton.textContent="Load game";saveNotice.id="game-save-notice";saveNotice.setAttribute("aria-live","polite");pauseButton.after(saveButton,loadButton,saveNotice);
  const saveKey="factor-nine-galaxy-hell-v1",autoSaveKey=saveKey+"-autosave",stateTypes=new Map(),stateFunctions=new Map();
  Object.entries({llc,ghg,ssg}).forEach(([space,values])=>Object.entries(values).forEach(([name,value])=>{if(typeof value==="function"&&!stateFunctions.has(value)){const id=space+"."+name;stateFunctions.set(value,id);stateTypes.set(id,value);}}));
  Object.entries({Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,BigUint64Array,BigInt64Array,Number,Boolean,BigInt}).forEach(([name,type])=>{stateTypes.set(name,type);if(!stateFunctions.has(type))stateFunctions.set(type,name);});
  function saveGame(announce=true){
   try{
    const snapshot={version:1,savedAt:Date.now(),game,players,camera:cameraSelect.value==='entity'?'original':cameraSelect.value};
    const text=JSON.stringify(snapshot,function(key,value){
     if(["DrawCache","RenderCache","PNGCache","Graphics","FontManager"].includes(key))return undefined;
     if(key==="Paused")return true;
     if(typeof value==="bigint")return {$bigint:String(value)};
     if(typeof value==="number"&&(!Number.isFinite(value)||Object.is(value,-0)))return {$number:Object.is(value,-0)?"-0":String(value)};
     if(typeof value==="function"){const id=stateFunctions.get(value);if(!id)throw new Error("Unregistered game function");return {$function:id};}
     if(ArrayBuffer.isView(value)){const encoded=[];if(llc.base64Encode(new Uint8Array(value.buffer,value.byteOffset,value.byteLength),encoded)<0)throw new Error("Game data encoding failed");return {$typed:value.constructor.name,bytes:encoded.map(byte=>String.fromCharCode(byte)).join("")};}
     if(value&&typeof value==="object"&&stateFunctions.has(value.constructor)){const id=stateFunctions.get(value.constructor);return Array.isArray(value)?{$type:id,items:Array.from(value)}:{$type:id,fields:{...value}};}
     return value;
    });
    localStorage.setItem(announce?saveKey:autoSaveKey,text);loadButton.disabled=false;canvas.dataset.saveBytes=String(text.length);canvas.dataset.savedAt=String(snapshot.savedAt);canvas.dataset.saveError="";saveNotice.textContent=announce?"Saved in this browser":"Progress saved automatically";return true;
   }catch(error){canvas.dataset.saveError=error.message;saveNotice.textContent="Could not save: "+error.message;return false;}
  }
  function loadGame(announce=true){
   try{
    const text=localStorage.getItem(announce?saveKey:autoSaveKey)||localStorage.getItem(announce?autoSaveKey:saveKey);if(!text)return false;
    const snapshot=JSON.parse(text,(_key,value)=>{
     if(!value||typeof value!=="object")return value;
     if(value.$bigint!==undefined)return BigInt(value.$bigint);
     if(value.$number!==undefined)return value.$number==="-0"?-0:Number(value.$number);
     if(value.$function!==undefined){const fn=stateTypes.get(value.$function);if(!fn)throw new Error("Saved game function is unavailable");return fn;}
     if(value.$typed!==undefined){const type=stateTypes.get(value.$typed),bytes=[];if(!type||llc.base64Decode(value.bytes,bytes)<0)throw new Error("Saved game data is invalid");return new type(Uint8Array.from(bytes).buffer);}
     if(value.$type!==undefined){const type=stateTypes.get(value.$type);if(!type)throw new Error("Saved game type is unavailable");return value.items?Object.setPrototypeOf(value.items,type.prototype):Object.assign(Object.create(type.prototype),value.fields);}
     return value;
    });
    if(snapshot.version!==1||!(snapshot.game instanceof ghg.SGalaxyHell)||!snapshot.game.ShipState.SpaceshipManager.ShipCores.length)throw new Error("Saved game is incomplete");
    const restored=snapshot.game;restored.DrawCache=new ghg.SGalaxyHellDrawCache();restored.ShipState.Engine.Scene.Graphics=game.ShipState.Engine.Scene.Graphics;restored.DecoState.FontManager=game.DecoState.FontManager;restored.ShipState.Engine.Scene.RenderCache=new llc.SEngineRenderCache();restored.ShipState.Engine.PNGCache=new llc.SPNGData();restored.PlayState.GlobalState.Paused=true;
    gameRenderer.ReleaseDeviceResources();if(gameRenderer.Initialize(device)<0)throw new Error("Saved scene could not be displayed");gameRenderer.WebProjectilePresentation=true;
    game=restored;game.CustomTimeScale=1;controller=game.ShipControllers[0];Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);snapshot.players.forEach((pilot,index)=>{Object.assign(players[index],pilot);});document.getElementById("player-count").value=String(game.PlayState.Constants.Players);if(announce)cameraSelect.value=snapshot.camera;updatePilotNames();showPauseState();showGameControls();canvas.dataset.loadedAt=String(snapshot.savedAt);canvas.dataset.loadError="";saveNotice.textContent=announce?"Loaded · paused":"Saved game ready · paused";return true;
   }catch(error){canvas.dataset.loadError=error.message;saveNotice.textContent="Could not load: "+error.message;return false;}
  }
  saveButton.addEventListener("click",()=>{game.PlayState.GlobalState.Paused=true;showPauseState();saveGame();});loadButton.addEventListener("click",()=>loadGame());
  try{loadButton.disabled=!localStorage.getItem(saveKey)&&!localStorage.getItem(autoSaveKey);}catch(error){loadButton.disabled=true;saveNotice.textContent="Browser storage unavailable";}
  const players=Array.from({length:ghg.MAX_PLAYERS},(_,index)=>Object.assign(new llc.SPlayer(),{Name:game.Pilots[index]?.Name||"Player "+(index+1),Color:ghg.PLAYER_COLORS[index]}));
  const nameGUI=new llc.SGUI(),nameBox=new llc.SInputBox();
  if(llc.inputBoxCreate(nameBox,nameGUI)<0)throw new Error("Native name editor setup failed");
  const nameDialog=document.createElement("dialog");nameDialog.id="pilot-name-editor";nameDialog.className="pilot-name-editor";nameDialog.tabIndex=0;nameDialog.setAttribute("aria-labelledby","pilot-name-title");
  const nameTitle=document.createElement("h2");nameTitle.id="pilot-name-title";nameDialog.append(nameTitle);
  const namePreview=document.createElement("canvas");namePreview.id="pilot-name-text";namePreview.setAttribute("role","textbox");namePreview.setAttribute("aria-label","Pilot name");namePreview.setAttribute("aria-readonly","true");nameDialog.append(namePreview);
  const keyboardScroll=document.createElement("div"),keyboardSurface=document.createElement("div");keyboardScroll.className="pilot-keyboard-scroll";keyboardSurface.className="pilot-keyboard";keyboardSurface.style.width=nameGUI.Controls.Placement[nameBox.VirtualKeyboard.IdRoot].Area.Size.x+"px";keyboardSurface.style.height=nameGUI.Controls.Placement[nameBox.VirtualKeyboard.IdRoot].Area.Size.y+"px";keyboardScroll.append(keyboardSurface);nameDialog.append(keyboardScroll);
  const nameHint=document.createElement("p");nameHint.textContent="16 characters · Enter to apply · Escape to cancel";nameDialog.append(nameHint);document.body.append(nameDialog);
  let editingPlayer=0;
  // Browser bitmap painting consumes the existing LLC font/raster facilities.
  function paintNameText(target,text,fontIndex=7){const font=world.Engine.Scene.Graphics.Fonts.Fonts[fontIndex];target.width=llc.max(1,text.length)*font.CharSize.x;target.height=font.CharSize.y;const pixels=new llc.array_pod(),metrics=new llc.n2(target.width,target.height,llc.u2_t);if(llc.textLineRaster(metrics,font.CharSize,new llc.rect2(new llc.n2(0,0,llc.s2_t),metrics.s2(),llc.s2_t),font.Texture,text,pixels)<0)throw new Error("Native name glyph rendering failed");const context=target.getContext("2d");context.fillStyle="#dcebe5";pixels.forEach(point=>context.fillRect(point.x,point.y,1,1));}
  function updatePilotNames(){document.querySelectorAll("[data-pilot-name]").forEach(button=>{const index=Number(button.dataset.pilotName);button.hidden=index>=Number(document.getElementById("player-count").value);paintNameText(button.firstChild,players[index].Name,10);button.dataset.bytes=JSON.stringify(Array.from(players[index].Name,character=>character.charCodeAt(0)));});canvas.dataset.pilotNames=JSON.stringify(game.Pilots.map(pilot=>Array.from(pilot.Name,character=>character.charCodeAt(0))));}
  function updateNameEditor(events=[],id=llc.CID_INVALID){
   const processable=new llc.array_pod();llc.guiGetProcessableControls(nameGUI,processable);
   if(id!==llc.CID_INVALID){nameGUI.Controls.SetHovered(id,true);nameGUI.Controls.SetPressed(id,true);nameGUI.Controls.SetPressed(id,false);}
   const result=nameBox.Update(nameGUI,nameBox.VirtualKeyboard,events,processable);
   if(id!==llc.CID_INVALID){nameGUI.Controls.SetAction(id,false);nameGUI.Controls.SetHovered(id,false);}nameGUI.Controls.EventQueue.clear();
   if(result<0)throw new Error("Native name editor event failed");
   if(result===2147483647){const bytes=Uint8Array.from(Array.from(nameBox.Text.slice(0,16),character=>character.charCodeAt(0))),trimmed=new llc.view(bytes);llc.trim(trimmed);if(trimmed.size()){players[editingPlayer].Name=String.fromCharCode(...trimmed.begin());if(game.Pilots[editingPlayer])game.Pilots[editingPlayer].Name=players[editingPlayer].Name;}nameBox.Edit(nameGUI,false);updatePilotNames();}
   namePreview.dataset.bytes=JSON.stringify(Array.from(nameBox.Text,character=>character.charCodeAt(0)));paintNameText(namePreview,nameBox.Text,10);namePreview.setAttribute("aria-valuetext",Array.from(nameBox.Text,character=>character.charCodeAt(0)).join(","));
   if(!nameBox.Editing){nameDialog.close();document.querySelector('[data-pilot-name="'+editingPlayer+'"]').focus();if(result===2147483647)saveGame(false);}
  }
  nameBox.VirtualKeyboard.Characters.concat(nameBox.VirtualKeyboard.Commands).forEach((key,index)=>{const id=key.IdControl,placement=nameGUI.Controls.Placement[id],button=document.createElement("button"),glyph=document.createElement("canvas");button.type="button";button.dataset.control=String(id);button.style.width=placement.Area.Size.x+"px";button.style.height=placement.Area.Size.y+"px";button.style.top=placement.Area.Offset.y+"px";if(index<nameBox.VirtualKeyboard.Characters.length){button.style.left=placement.Area.Offset.x+"px";button.dataset.character=String(key.Character);button.title="0x"+key.Character.toString(16).toUpperCase().padStart(2,"0");button.setAttribute("aria-label","Character "+button.title);}else{button.style.right="0";button.dataset.command=nameGUI.Controls.Text[id].Text;button.setAttribute("aria-label",button.dataset.command);}paintNameText(glyph,nameGUI.Controls.Text[id].Text);button.append(glyph);button.addEventListener("click",()=>updateNameEditor([],id));keyboardSurface.append(button);});
  const pilotList=document.createElement("div");pilotList.className="pilot-name-list";document.getElementById("new-game").before(pilotList);
  players.forEach((pilot,index)=>{const button=document.createElement("button"),glyph=document.createElement("canvas");button.type="button";button.dataset.pilotName=String(index);button.setAttribute("aria-label","Edit player "+(index+1)+" name");button.append(glyph);button.addEventListener("click",()=>{editingPlayer=index;nameTitle.textContent="Player "+(index+1)+" name";nameBox.SetText(nameGUI,players[index].Name);nameBox.Edit(nameGUI,true);updateNameEditor();nameDialog.showModal();nameDialog.focus();});pilotList.append(button);});
  document.getElementById("player-count").addEventListener("change",updatePilotNames);updatePilotNames();
  nameDialog.addEventListener("cancel",event=>{event.preventDefault();const events=[];llc.eventEnqueueKeyboardDown(events,llc.SYSTEM_KEY.Escape);updateNameEditor(events);});
  nameDialog.addEventListener("keydown",event=>{if(event.key==="Tab")return;event.stopPropagation();if(event.ctrlKey||event.metaKey||event.altKey)return;const events=[];if(["Enter","Escape","Backspace","Clear","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))llc.eventEnqueueKeyboardDown(events,event.keyCode);else if(event.key.length===1)llc.eventEnqueueTextChar(events,event.key.charCodeAt(0));else return;event.preventDefault();updateNameEditor(events);},true);
  pauseButton.addEventListener("click",function(){
   game.PlayState.GlobalState.Paused=!game.PlayState.GlobalState.Paused;Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);showPauseState();
   if(!game.PlayState.GlobalState.Paused){
    if(cameraSelect.value!=="game"&&cameraSelect.value!=="ship"){cameraSelect.value="game";cameraSelect.dispatchEvent(new Event("change"));}
   }else saveGame(false);
   gameMenu.open=false;if(!gameViewport.matches('.is-closed,.is-minimized'))gameViewport.querySelector('[data-window-command="minimize"]').click();
   pauseButton.blur();
  });
  document.getElementById("game-menu").addEventListener("toggle",function(){if(this.open){game.PlayState.GlobalState.Paused=true;showPauseState();Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);saveGame(false);}});
  document.getElementById("new-game").addEventListener("click",function(){
   game.CustomTimeScale=1;
   if(ghg.solarSystemReset(game)<0)throw new Error("Game reset failed");
   game.PlayState.Constants.Players=Number(document.getElementById("player-count").value);
   if(ghg.stageSetup(game)<0){canvas.dataset.error="New game failed";status.textContent=canvas.dataset.error;status.hidden=false;return;}
   if(game.PlayState.Constants.Players===1)game.ShipState.Scene.Global.CameraMode=ghg.CAMERA_MODE_FOLLOW;
   game.Pilots.slice(0,game.PlayState.Constants.Players).forEach((pilot,index)=>{pilot.Name=players[index].Name;});updatePilotNames();
   game.ShipState.Engine.Update(0);controller=game.ShipControllers[0];gameInput.KeyboardCurrent.KeyState.fill(0);pauseButton.textContent="Pause";document.getElementById("game-menu").open=false;
   canvas.dataset.restarts=String(Number(canvas.dataset.restarts||0)+1);
   cameraSelect.value='game';cameraSelect.dispatchEvent(new Event('change'));if(!gameViewport.matches('.is-closed,.is-minimized'))gameViewport.querySelector('[data-window-command="minimize"]').click();
   showPauseState();saveGame(false);
  });
  function gameKey(event,value) {
   const owner=event.target.closest?.('.sgui-window');
   if(value&&(nameDialog.open||(cameraSelect.value!=="game"&&cameraSelect.value!=="ship")||(owner&&owner.dataset.windowId!=='game-controls')||event.target.isContentEditable||["INPUT","TEXTAREA","SELECT","BUTTON","SUMMARY"].includes(event.target.tagName)))return;
   const keys = gameInput.KeyboardCurrent.KeyState; keys[event.keyCode] = value;
   if (event.code === "ShiftLeft") keys[160] = value; if (event.code === "ShiftRight") keys[161] = value; if (event.code === "ControlLeft") keys[162] = value; if (event.code === "ControlRight") keys[163] = value;
   controller.Forward = keys[38] || keys[87]; controller.Back = keys[40] || keys[83]; controller.Left = keys[37] || keys[65]; controller.Right = keys[39] || keys[68]; controller.Turbo = keys[163] || keys[17] || keys[160] || keys[16];
   if (event.code.startsWith("Arrow")) event.preventDefault();
  }
  addEventListener("keydown",function (event) { gameKey(event,1); }); addEventListener("keyup",function (event) { gameKey(event,0); });
  let gameTouch=null;
  function releaseGameTouch(){if(!gameTouch)return;gameTouch=null;Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);}
  addEventListener('touchstart',event=>{
   releaseGameTouch();if(cameraSelect.value!=='game'||game.PlayState.GlobalState.Paused||event.touches.length!==1)return;
   const touch=event.touches[0];if(touch.target!==canvas&&!touch.target.matches?.('#site-main.sgui-workspace'))return;
   event.preventDefault();gameTouch={id:touch.identifier,x:touch.clientX,y:touch.clientY};
  },{passive:false});
  addEventListener('touchmove',event=>{
   if(!gameTouch)return;if(cameraSelect.value!=='game'||game.PlayState.GlobalState.Paused||event.touches.length!==1){releaseGameTouch();return;}
   const touch=Array.from(event.touches).find(touch=>touch.identifier===gameTouch.id);if(!touch){releaseGameTouch();return;}
   event.preventDefault();const x=touch.clientX-gameTouch.x,y=touch.clientY-gameTouch.y;
   controller.Left=x<-4;controller.Right=x>4;controller.Forward=y<-4;controller.Back=y>4;
  },{passive:false});
  addEventListener('touchend',releaseGameTouch);addEventListener('touchcancel',releaseGameTouch);addEventListener('blur',releaseGameTouch);addEventListener('resize',releaseGameTouch);cameraSelect.addEventListener('change',releaseGameTouch);
  function pauseAndSave(){Object.assign(controller,new ghg.SShipController());gameInput.KeyboardCurrent.KeyState.fill(0);game.PlayState.GlobalState.Paused=true;showPauseState();saveGame(false);}
  addEventListener("blur",pauseAndSave);addEventListener("pagehide",pauseAndSave);addEventListener("beforeunload",pauseAndSave);
  addEventListener("keydown",function(event){if(event.code==="Escape"&&!event.repeat&&!event.defaultPrevented&&!nameDialog.open&&(cameraSelect.value==="game"||cameraSelect.value==="ship")){event.preventDefault();pauseButton.click();}});
  document.addEventListener("visibilitychange",function(){if(document.hidden)pauseAndSave();});
  const renderer = new llc.Sample3DSceneRenderer();
  if (renderer.Initialize(device) < 0) throw new Error("Renderer initialization failed");
  const gameRenderer = new llc.Sample3DSceneRenderer(); if (gameRenderer.Initialize(device) < 0) throw new Error("Game renderer initialization failed");
  gameRenderer.WebShowGauges=false;
  let gaugeRenderer=null;
  document.getElementById('site-main').append(gaugeCanvas);
  const scoreStage=document.getElementById('game-stage'),scoreOutput=document.getElementById('game-score'),scoreDetails=document.getElementById('game-statistics');
  scoreDetails.parentElement.addEventListener('toggle',()=>{scoreDetails.dataset.rendered='';});
  document.getElementById('game-menu').addEventListener('toggle',()=>{scoreDetails.dataset.rendered='';});
  gameRenderer.WebProjectilePresentation=true;
  gameRenderer.WebHullScale=world.WebHullScale;gameRenderer.WebReuseHullModels=true;
  const sceneTarget = new llc.SD3DRenderTarget();
  const orbitRenderNodes=new Set(world.SolarSystem.EntityMap.Orbits.map(entity=>world.Engine.GetRenderNode(entity)));
  const spaceChases=llc.createSpaceChases(game.ShipState,world,new llc.n2(canvas.width,canvas.height,llc.u1_t),game.DecoState.FontManager);
  const graphics = world.Engine.Scene.Graphics;
  const updateSpaceshipPresentation=llc.createSpaceshipPresentation(renderer,world);
  if (llc.d3dCreateBuffersFromEngineMeshes(device, graphics.Meshes, graphics.Buffers, renderer.IndexBuffer, renderer.VertexBuffer) < 0) throw new Error("Mesh upload failed");
  if (llc.d3dCreateTexturesFromEngineSurfaces(device, graphics.Surfaces, renderer.ShaderResourceView) < 0) throw new Error("Texture upload failed");
  if(llc.restorePlanetaryTextures(renderer,graphics,document.getElementById("planet-texture-data"))<0)throw new Error("Planet texture table failed");
  if (llc.d3dCreatePixelShadersFromEngineShaders(device, graphics.Shaders, renderer.PixelShader,"#define LLC_WEB_PRESENTATION\n") < 0) throw new Error("Shader compilation failed");
  const planetaryVertex = renderer.CreateVertexShader("SampleVertexShader", "#define LLC_GSOLARSYSTEM_VERTEX\n");
  if (planetaryVertex < 0) throw new Error("GSolarSystem vertex shader compilation failed");
  renderer.WebPresentation.VertexShaders = new Map(graphics.Shaders.Names.flatMap((name,index)=>["psSun","psEarth","psCloud","psTerrestrial","psGasGiant","psIceGiant","psDwarf","psMassiveSolid"].includes(name)?[[index,planetaryVertex]]:[]));
  spaceChases.forEach(function(chase){const shipRenderer=chase.Renderer=new llc.Sample3DSceneRenderer();if(shipRenderer.Initialize(device)<0)throw new Error('Chase renderer initialization failed');shipRenderer.IndexBuffer=renderer.IndexBuffer;shipRenderer.VertexBuffer=renderer.VertexBuffer;shipRenderer.ShaderResourceView=renderer.ShaderResourceView;shipRenderer.PixelShader=renderer.PixelShader;chase.Player.WebHullScale=world.WebHullScale;chase.UpdatePresentation=llc.createSpaceshipPresentation(shipRenderer,chase.Player);shipRenderer.WebPresentation.FieldOfView=llc.math_pi/3;});
  const drawPlanetReadouts=llc.createPlanetReadouts(renderer,canvas,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine);
  const spaceTraffic=llc.createSpaceTraffic(game.ShipState),trafficPlanets=Array.from(renderer.PlanetaryFacts).filter(([name,body])=>body.type==='planet'),trafficAxis=new llc.n3(0,1,0,llc.f2_t);
  const trafficLocations=Array.from(renderer.PlanetaryFacts).filter(([name,body])=>body.type==='planet'||name==='Io').flatMap(function([name,body]){
    const moon=body.type==='moon',nearest=(moon?body.distance_from_sun:Math.min(...trafficPlanets.filter(([other])=>other!==name).map(([,other])=>Math.abs(other.distance_from_sun-body.distance_from_sun))))*1000000*world.Engine.KilometersToScene,scale=Math.min(world.WebShipScale*(moon?.25:1),nearest*.4/18),node=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[world.SolarSystem.PlanetarySystem.Body.Keys.indexOf(name)]),radius=world.Engine.Scene.RenderNodes.BaseTransforms[node].NodeSize.x*.5,giant=body.subtype==='gas_giant',groups=2*(giant?4:moon?2:1),clearance=giant||moon?radius*1.05+3.5*scale:0,phase=Math.random()*llc.math_2pi;
    return Array.from({length:groups},(_value,index)=>({name,node,radius,scale,phase:phase+index*llc.math_2pi/groups,height:index%2===0?clearance:-clearance,side:giant?(index<2?-9:9)*scale:0,renderFar:2*radius*(30-15*index/groups),chase:index===0?0:index===groups-1?1:-1}));
  });
  // GTerrain's X/Z tile neighborhood, using the existing LLC grid. Planets keep their own range.
  const trafficGrid=new llc.grid(Array.from({length:9},()=>[]),3,3),trafficCellSize=5000*world.WebShipScale*spaceTraffic.HullUnit*1.2;
  const trafficRadius=Math.max(...spaceTraffic.Traffic.map(ship=>ship.Radius*Math.max(1,ship.Aspect)))+.01554;
  let trafficSeconds=0;Object.assign(spaceTraffic,{WebAreaGrid:trafficGrid,WebAreas:trafficLocations,WebAreaCellSize:trafficCellSize});
  spaceChases.forEach(chase=>{const ambient=chase.Game,cache=ambient.DrawCache;cache.LightPointsWorld.clear();cache.LightColorsWorld.clear();ghg.getLightArrays(ambient.ShipState,ambient.DecoState,cache.LightPointsWorld,cache.LightColorsWorld,ghg.DEBRIS_COLORS);chase.AreaRadius=cache.LightPointsWorld.reduce((radius,point)=>Math.max(radius,point.Length()),0)+.01554/chase.HullUnit;});
  const updateCelestial=llc.createPlanetaryMotion(world.Engine,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,renderer.PlanetaryFacts);
  const updateCamera=llc.createCameraControls(canvas,world,cameraSelect,renderer.PlanetaryFacts,renderer.PlanetaryReadoutLabels);
  const updateCoordinateVisibility=()=>{const value=cameraSelect.value,index=value==="earth"?3:value.startsWith("body-")?Number(value.slice(5)):-1;coordinateControl.hidden=index<0||world.SolarSystem.PlanetarySystem.Type[index]!==llc.CELESTIAL_BODY.Planet;};
  const applyPlanetCoordinates=()=>{if(!coordinateControl.hidden)updateCamera.setPlanetCoordinates(Number(latitudeInput.value),Number(longitudeInput.value));};
  latitudeInput.addEventListener("change",applyPlanetCoordinates);longitudeInput.addEventListener("change",applyPlanetCoordinates);cameraSelect.addEventListener("change",()=>{updateCoordinateVisibility();applyPlanetCoordinates();});updateCoordinateVisibility();
  world.ReadoutRenderer=renderer;
  const entityManagers=new Map([['Solar system',()=>world],['Galaxy Hell',()=>game.ShipState],['Civilian traffic',()=>spaceTraffic],...spaceChases.flatMap((chase,index)=>[['Chase '+(index+1),()=>chase.Game.ShipState],['Chase '+(index+1)+' SsiegE',()=>chase.Player]])]);
  let focusedEntityTarget=null;
  canvas.dispatchEvent(new CustomEvent('llc-entity-managers',{detail:entityManagers}));
  canvas.addEventListener('llc-entity-focus',event=>{
    const owner=entityManagers.get(event.detail.owner)?.(),engine=owner?.Engine,id=event.detail.id,node=engine?.Entities.Entities[id]?.RenderNode;
    if(!engine?.Scene.RenderNodes.Transforms[node])return;
    const chaseIndex=spaceChases.findIndex(chase=>owner===chase.Game.ShipState||owner===chase.Player),chase=spaceChases[chaseIndex],player=chase&&owner===chase.Player;
    const ship=owner.ShipCoreEntity?.findIndex(core=>core===id||core===engine.Entities.Entities[id].Parent||core===engine.Entities.Entities[engine.Entities.Entities[id].Parent]?.Parent)??-1;
    const components=engine.Scene.RenderNodes.Cameras;
    if(components[node]?.[0]?.EntityNode!==undefined&&components[node][0].EntityNode!==node)components[node]=null;
    const cameras=components[node]??=([]),entityCamera=cameras[0]??=(new llc.SCamera());entityCamera.EntityNode=node;
    const location=entityCamera.FleetLocation===undefined?(owner===spaceTraffic||chase?trafficLocations.filter(area=>area.Domain&&(chase?area.chase===chaseIndex:true)).sort((a,b)=>a.Distance-b.Distance):[])[0]:trafficLocations[entityCamera.FleetLocation];
    if(location&&entityCamera.FleetLocation===undefined)entityCamera.FleetLocation=trafficLocations.indexOf(location);
    let option=cameraSelect.querySelector('[value="entity"]');if(!option){option=element('option');option.value='entity';cameraSelect.append(option);}option.textContent=event.detail.owner+' · '+id;option.title=engine.Entities.Names[id];
    updateCamera.focus(()=>{
      const nodes=engine.Scene.RenderNodes,members=id===owner.ShipCore&&owner.WebShipNodes?Array.from(owner.WebShipNodes):ship>=0&&id===owner.ShipCoreEntity[ship]?owner.SpaceshipManager.ShipParts[ship].map(part=>engine.GetRenderNode(owner.GetShipPartEntity(part))):[node];
      const spheres=members.filter(member=>members.length===1||!nodes.Flags[member].NoDraw).map(node=>{
      const renderNode=nodes.RenderNodes[node],base=nodes.BaseTransforms[node];
      let model=owner.WebHullModels?.[node]||new llc.m4(base.Model.Value,llc.f3_t).operatorMultiply(owner===world&&!world.WebShipNodes.has(node)||player&&chase.Active!==false?nodes.Transforms[node].Model:owner.WebNativeModels?.[node]||nodes.Transforms[node].Model);
      if(location){
        let domain=new llc.m4(location.Domain.Value,llc.f3_t);const offset=new llc.n3(location.side,location.height,0,llc.f3_t);if(!location.height)offset.RotateY(location.phase);domain.SetTranslation(world.Engine.Scene.RenderNodes.Transforms[location.node].Model.GetTranslation().operatorAdd(offset),false);if(chase)domain=chase.Carrier.operatorMultiply(domain);
        if(player){const hull=new llc.m4(null,llc.f3_t),scale=(owner.WebHullScale||1)/chase.HullUnit,center=(owner.WebNativeModels?.[engine.GetRenderNode(owner.ShipCore)]||nodes.Transforms[engine.GetRenderNode(owner.ShipCore)].Model).GetTranslation();hull.Scale(new llc.n3(scale,scale,scale,llc.f3_t),true);hull.SetTranslation(center.operatorMultiply((1-(owner.WebHullScale||1))/chase.HullUnit),false);model=model.operatorMultiply(hull);}
        else if(!owner.WebHullModels?.[node]){const trafficShip=owner.Traffic?.find(ship=>ship.Nodes.includes(node)),center=ship>=0?owner.GetShipPosition(ship).f3():trafficShip?engine.GetBodyCenter(trafficShip.Entity).Position.f3():null;if(center){const scale=chase?.Player.WebHullScale||gameRenderer.WebHullScale||1,hull=new llc.m4(null,llc.f3_t);hull.Scale(new llc.n3(scale,scale,scale,llc.f3_t),true);hull.SetTranslation(center.operatorMultiply(1-scale),false);model=model.operatorMultiply(hull);}}
        model=model.operatorMultiply(domain);
      }else if(owner===game.ShipState){if(ship>=0&&!owner.WebHullModels?.[node]){const hull=new llc.m4(null,llc.f3_t),scale=gameRenderer.WebHullScale||1;hull.Scale(new llc.n3(scale,scale,scale,llc.f3_t),true);hull.SetTranslation(owner.GetShipPosition(ship).f3().operatorMultiply(1-scale),false);model=model.operatorMultiply(hull);}model=model.operatorMultiply(gameDomain);}
      else if(owner===world&&world.WebShipNodes.has(node)){
        const hull=new llc.m4(null,llc.f3_t),scale=world.WebHullScale||1,center=(owner.WebNativeModels?.[engine.GetRenderNode(world.ShipCore)]||nodes.Transforms[engine.GetRenderNode(world.ShipCore)].Model).GetTranslation();hull.Scale(new llc.n3(scale,scale,scale,llc.f3_t),true);hull.SetTranslation(center.operatorMultiply(1-scale),false);model=model.operatorMultiply(hull).operatorMultiply(world.WebShipDomain);
      }
      const bounds=(owner===world||player?renderer:gameRenderer).VertexBuffer.Bounds?.[renderNode.Mesh];
      const actual=model.Value,meshScale=Math.max(Math.hypot(actual[0],actual[1],actual[2]),Math.hypot(actual[4],actual[5],actual[6]),Math.hypot(actual[8],actual[9],actual[10]));
      return bounds?{target:model.Transform(bounds.Center),ready:owner===world||player||ship>=0||!!owner.WebHullModels?.[node],radius:bounds.Radius*meshScale}:null;
      }).filter(Boolean);
      focusedEntityTarget=spheres[0]?.target||engine.GetBodyCenter(id).Position.f3();return {target:focusedEntityTarget,ready:spheres.length>0&&spheres.every(sphere=>sphere.ready),radius:Math.max(1e-12,...spheres.map(sphere=>sphere.target.operatorSubtract(focusedEntityTarget).Length()+sphere.radius))};
    },entityCamera);
  });
  document.addEventListener('click',event=>{if(event.target!==canvas&&!event.target.matches?.('#site-main.sgui-workspace'))return;const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height,hit=(renderer.PlanetaryHitRegions||[]).filter(entry=>!entry.hidden&&entry.opacity>0&&(Math.hypot(x-entry.screenX,y-entry.screenY)<=Math.max(6,entry.radius)||x>=entry.labelX&&x<=entry.labelX+entry.planet.title.width&&y>=entry.labelY&&y<=entry.labelY+entry.planet.title.height)).sort((a,b)=>a.distance-b.distance)[0];if(hit)canvas.dispatchEvent(new CustomEvent('llc-entity-select',{detail:{owner:'Solar system',id:world.SolarSystem.EntityMap.Bodies[world.SolarSystem.PlanetarySystem.Body.Keys.indexOf(hit.planet.name)]}}));});
  cameraSelect.addEventListener('change',()=>{const selected=cameraSelect.value,index=selected==='earth'?3:selected.startsWith('body-')?Number(selected.slice(5)):selected==='original'?0:-1;if(index>=0)canvas.dispatchEvent(new CustomEvent('llc-entity-select',{detail:{owner:'Solar system',id:world.SolarSystem.EntityMap.Bodies[index]}}));});
  const cameraCells=new Map(Array.from(document.querySelectorAll(".camera-inspector [id]"),cell=>[cell.id,cell])),cameraNumber=new Intl.NumberFormat(undefined,{maximumSignificantDigits:9}),cameraNumberText=value=>value!==0&&Math.abs(value)<.00001?value.toExponential(4):cameraNumber.format(value);
  const cameraReadoutViewport=document.querySelector('[data-window-id="camera"]');
  renderer.WebPresentation.FieldOfView=llc.math_pi/3;
  canvas.dataset.entities = String(world.Engine.Entities.size); canvas.dataset.bodies = String(world.SolarSystem.PlanetarySystem.Body.size);
  canvas.dataset.cranes = String(world.Engine.GetChildren(world.ShipCore).filter(function (id) { return world.Engine.Entities.Names[id] === "Ship Crane"; }).length);
  canvas.dataset.depthClamp = String(Boolean(device.getExtension("EXT_depth_clamp")));
  canvas.dataset.gameEntities = String(game.ShipState.Engine.Entities.size); canvas.dataset.gameShips = String(game.ShipState.SpaceshipManager.ShipCores.length);
  const inputEvents = [], outputEvents = [];
  let lastTime = performance.now(), secondsTotal = 0, elapsed = 0, frameCount = 0, meterFrames = 0, meterStart = lastTime;
  loadGame(false);
  // The camera-centered sky pass owns the background instead of the finite native shell.
  world.Engine.Scene.RenderNodes.Flags[world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Background)].NoDraw=true;
  renderer.WebPresentation.Background=function(){if(llc.drawPlanetarySky(renderer,elapsed)<0)throw new Error("Sky draw failed");};
  function frame(now) {
   try {
    if(canvas.dataset.error)throw new Error(canvas.dataset.error);
    if(renderer.PlanetaryTextureCount!==renderer.PlanetaryTextureExpected||!renderer.PlanetaryReadoutLabels.length){lastTime=now;requestAnimationFrame(frame);return;}
    const actualSeconds = (now - lastTime) * .001, seconds = actualSeconds * updateCamera.updateTimeScale(actualSeconds); lastTime = now; secondsTotal += seconds;
    elapsed+=actualSeconds;
    updateCelestial(secondsTotal);
    if (ssg.ssiegeGameUpdate(world, inputEvents, outputEvents, seconds / 86400) < 0) throw new Error("ssiegeGameUpdate failed");
    const width = Math.round(innerWidth * devicePixelRatio), height = Math.round(innerHeight * devicePixelRatio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    game.CustomTimeScale = 1; game.DrawCache.RenderTargetMetrics = new llc.n2(width,height,llc.u1_t);
    if (ghg.solarSystemUpdate(game,actualSeconds,gameInput,[]) < 0) throw new Error("Galaxy Hell update failed");
    spaceChases.forEach(chase=>{
      if(chase.Active===false)return;
      chase.Update(Math.max(0,seconds));const ambient=chase.Game,cache=ambient.DrawCache;if(ambient.ShipState.WebHullModels)ambient.ShipState.WebHullModels.length=0;
      cache.LightPointsWorld.clear();cache.LightColorsWorld.clear();ghg.getLightArrays(ambient.ShipState,ambient.DecoState,cache.LightPointsWorld,cache.LightColorsWorld,ghg.DEBRIS_COLORS);
      const radius=cache.LightPointsWorld.reduce((value,point)=>Math.max(value,point.Length()),0)+.01554/chase.HullUnit;chase.AreaRadius=Math.max(radius,chase.PreviousAreaRadius||0);chase.PreviousAreaRadius=radius;
    });
    if(game.ShipState.WebHullModels)game.ShipState.WebHullModels.length=0;const fleetCenter=new llc.m4(world.Engine.Scene.RenderNodes.Transforms[earthNode].Model.Value,llc.f3_t).GetTranslation();
    fleetCenter.y+=earthDiameter*.5*1.05+3.5*world.WebShipScale;
    world.WebShipDomain.SetTranslation(fleetCenter,false);gameDomain.SetTranslation(fleetCenter,false);
    const playerPivot=game.ShipState.GetShipPivot(0),playerWorld=gameDomain.Transform(playerPivot.Position);
    world.Engine.SetPosition(world.ShipCore,playerPivot.Position.operatorMultiply(gameLocalScale));
    const playerOrbit=game.ShipState.SpaceshipManager.ShipParts[0][0],orbitPose=game.ShipState.Engine.GetBodyCenter(game.ShipState.ShipPartEntity[playerOrbit]).Orientation;
    world.Engine.SetOrientation(world.ShipCore,playerPivot.Orientation.operatorMultiply(orbitPose));
    let position = world.Camera.Position, target = world.Camera.Target, nearFar = world.Camera.NearFar;
    const selectedBody=cameraSelect.value==="earth"?3:cameraSelect.value.startsWith("body-")?Number(cameraSelect.value.slice(5)):-1;
    if (selectedBody>=0) {
     const node=world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[selectedBody]);target = new llc.m4(world.Engine.Scene.RenderNodes.Transforms[node].Model.Value,llc.f3_t).GetTranslation();
     const radius=world.Engine.Scene.RenderNodes.BaseTransforms[node].NodeSize.x*.5,distance=6*radius;position=target.operatorAdd(new llc.n3(world.Camera.Position.x,world.Camera.Position.y,world.Camera.Position.z,llc.f3_t).operatorSubtract(world.Camera.Target).Normalized().operatorMultiply(distance));nearFar=new llc.minmax(Math.max(1e-14,Math.min(.1,distance*.005)),world.Camera.NearFar.Max,llc.f2_t);
    } else if (cameraSelect.value === "game") {
     const camera = game.ShipState.Scene.Global.Camera[game.ShipState.Scene.Global.CameraMode]; position = gameDomain.Transform(camera.Position); target = game.ShipState.Scene.Global.CameraMode===ghg.CAMERA_MODE_FOLLOW?playerWorld:gameDomain.Transform(camera.Target);
    } else if (cameraSelect.value === "ship") {
     target = playerWorld;
     position = target.operatorAdd(new llc.n3(.025*world.WebShipScale,.02*world.WebShipScale,-.035*world.WebShipScale,llc.f3_t));
    }
    if(cameraSelect.value==="game"||cameraSelect.value==="ship")nearFar=new llc.minmax(Math.max(1e-14,position.operatorSubtract(target).Length()*.005),world.Camera.NearFar.Max,llc.f2_t);
    const cameraPose=updateCamera(actualSeconds,{position,target,nearFar,fieldOfView:renderer.WebPresentation.FieldOfView});({position,target,nearFar}=cameraPose);renderer.WebPresentation.CameraUp=cameraPose.up;
    if(!coordinateControl.hidden&&document.activeElement!==latitudeInput&&document.activeElement!==longitudeInput){const coordinates=updateCamera.getPlanetCoordinates();if(coordinates){const latitude=coordinates.latitude.toFixed(5),longitude=coordinates.longitude.toFixed(5);if(Number(latitudeInput.value).toFixed(5)!==latitude)latitudeInput.value=latitude;if(Number(longitudeInput.value).toFixed(5)!==longitude)longitudeInput.value=longitude;}}
    const sunPosition=world.Engine.Scene.RenderNodes.Transforms[world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[0])].Model.GetTranslation(),distanceKm=position.operatorSubtract(sunPosition).Length()/world.Engine.KilometersToScene,distanceValue=distanceKm/distanceUnits.get(distanceUnit.value);
    distanceOutput.value=distanceValue>0&&distanceValue<.0001?distanceValue.toExponential(3):distanceFormat.format(distanceValue);distanceOutput.dataset.kilometers=String(distanceKm);
    if(!cameraReadoutViewport.classList.contains("is-closed")&&!cameraReadoutViewport.classList.contains("is-minimized")){
    const targetName=cameraSelect.value==="entity"?cameraSelect.selectedOptions[0].textContent:selectedBody>=0?world.SolarSystem.PlanetarySystem.Body.Keys[selectedBody]:cameraSelect.value==="game"||cameraSelect.value==="ship"?"Player":distanceLabel.textContent,targetOrigin=cameraSelect.value==="entity"?focusedEntityTarget:selectedBody>=0?world.Engine.Scene.RenderNodes.Transforms[world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[selectedBody])].Model.GetTranslation():cameraSelect.value==="game"||cameraSelect.value==="ship"?playerWorld:sunPosition,targetOffset=position.operatorSubtract(targetOrigin),rootOffset=position.operatorSubtract(sunPosition),kilometersPerScene=1/world.Engine.KilometersToScene,auKilometers=distanceUnits.get("AU");
    cameraCells.get("camera-readout-name").textContent=cameraSelect.selectedOptions[0].textContent;cameraCells.get("camera-root-name").textContent=cameraCells.get("camera-root-coordinates").textContent=distanceLabel.textContent;cameraCells.get("camera-target-name").textContent=cameraCells.get("camera-target-coordinates").textContent=targetName;cameraCells.get("camera-target-row").hidden=targetName===distanceLabel.textContent;
    cameraCells.get("camera-root-km").textContent=cameraNumberText(distanceKm);cameraCells.get("camera-root-au").textContent=cameraNumberText(distanceKm/auKilometers);cameraCells.get("camera-target-km").textContent=cameraNumberText(targetOffset.Length()*kilometersPerScene);cameraCells.get("camera-target-au").textContent=cameraNumberText(targetOffset.Length()*kilometersPerScene/auKilometers);
    ["x","y","z"].forEach(axis=>{const rootKm=rootOffset[axis]*kilometersPerScene,targetKm=targetOffset[axis]*kilometersPerScene;cameraCells.get("camera-root-"+axis+"-km").textContent=cameraNumberText(rootKm);cameraCells.get("camera-root-"+axis+"-au").textContent=cameraNumberText(rootKm/auKilometers);cameraCells.get("camera-target-"+axis+"-km").textContent=cameraNumberText(targetKm);cameraCells.get("camera-target-"+axis+"-au").textContent=cameraNumberText(targetKm/auKilometers);});
    cameraCells.get("camera-height").textContent=cameraNumberText(targetOffset.y*kilometersPerScene);cameraCells.get("camera-elevation").textContent=(Math.atan2(targetOffset.y,Math.hypot(targetOffset.x,targetOffset.z))*180/Math.PI).toFixed(2);cameraCells.get("camera-azimuth").textContent=(Math.atan2(targetOffset.x,targetOffset.z)*180/Math.PI).toFixed(2);cameraCells.get("camera-fov").textContent=(renderer.WebPresentation.FieldOfView*180/Math.PI).toFixed(2);cameraCells.get("camera-utc").textContent=new Date(world.Engine.WebCelestialEpochMilliseconds+secondsTotal*1000).toISOString();
    }
    world.WebSceneOrigin=new llc.n3(position.x,position.y,position.z,llc.f3_t);
    const renderPosition=position.operatorSubtract(world.WebSceneOrigin),renderTarget=target.operatorSubtract(world.WebSceneOrigin),renderSun=new llc.n3(0,0,0,llc.f3_t).operatorSubtract(world.WebSceneOrigin);
    if (sceneTarget.Begin(device,new llc.n2(width,height,llc.u2_t),new llc.SColorFloat(0,0,0,1)) < 0) throw new Error("Scene target failed");
    // The fleet domain already converts native hull sizes to the reference scene scale.
    gameRenderer.WebHullScale=world.WebHullScale;
    renderer.WebClipNearFar=new llc.minmax(nearFar.Min,Math.min(nearFar.Max,5000*gameScale),llc.f3_t);renderer.WebPresentation.DetailFar=renderer.WebClipNearFar.Max;updateSpaceshipPresentation(secondsTotal,game.ShipState.SpaceshipManager.ShipParts[0].map(part=>game.ShipState.SpaceshipManager.Orbiters[part]),frameCount);
    if(renderer.WebPresentation.Nodes?.length!==world.Engine.Scene.RenderNodes.size-orbitRenderNodes.size)renderer.WebPresentation.Nodes=Array.from(world.Engine.Scene.RenderNodes.RenderNodes.keys()).filter(node=>!orbitRenderNodes.has(node));
    if (llc.d3dDrawEngineScene(renderer, world.Engine.Scene, new llc.n2(width, height, llc.u1_t), renderSun, renderPosition, renderTarget, nearFar, secondsTotal) < 0) throw new Error("Scene draw failed");
    canvas.dataset.sky=String(renderer.PlanetarySky.count);
    canvas.dataset.planetTextures=String(renderer.PlanetaryTextureCount);canvas.dataset.planetTexturesExpected=String(renderer.PlanetaryTextureExpected);
    if(llc.drawPlanetaryOrbits(renderer,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine)<0)throw new Error("Orbit/link draw failed");canvas.dataset.orbitLinks=String(renderer.PlanetaryOrbitCount);
    if(llc.drawPlanetaryHalos(renderer,world.SolarSystem.PlanetarySystem,world.SolarSystem.EntityMap,world.Engine,world.Camera.NearFar.Max)<0) throw new Error("Atmosphere draw failed");canvas.dataset.atmospheres=String(renderer.PlanetaryHaloCount);
    if(llc.drawSpaceshipPlumes(renderer,world)<0)throw new Error("Spaceship plume draw failed");canvas.dataset.plumes=String(renderer.WebPlumes?.VisibleCount||0);
    drawPlanetReadouts(nearFar.Min,width,height,selectedBody>=0?world.Engine.GetRenderNode(world.SolarSystem.EntityMap.Bodies[selectedBody]):llc.EID_INVALID);canvas.dataset.planetReadouts=String(renderer.PlanetaryReadoutCount);canvas.dataset.planetNames=String(renderer.PlanetaryReadoutBodies);
    // Select the camera tile and its eight neighbors before any local simulation or draw preparation.
    const trafficCell=new llc.n2(Math.floor(position.x/trafficCellSize),Math.floor(position.z/trafficCellSize),llc.s2_t);
    trafficGrid.Data.forEach(area=>area.length=0);
    trafficLocations.forEach(function(location){
      const center=world.Engine.Scene.RenderNodes.Transforms[location.node].Model.GetTranslation();
      const size=location.scale*spaceTraffic.HullUnit,scale=new llc.m4(null,llc.f3_t),rotation=new llc.m4(null,llc.f3_t);scale.Scale(new llc.n3(size,size,size,llc.f3_t),true);rotation.SetOrientation(new llc.quat(0,0,0,1,llc.f3_t).CreateFromAxisAngle(trafficAxis,location.phase));const domain=scale.operatorMultiply(rotation),offset=new llc.n3(location.side,location.height,0,llc.f3_t);if(!location.height)offset.RotateY(location.phase);domain.SetTranslation(center.operatorAdd(offset),false);
      const radius=Math.max(trafficRadius*location.scale,location.chase>=0?4.7*location.scale+spaceChases[location.chase].AreaRadius*size:0),origin=domain.GetTranslation().operatorAdd(world.WebSceneOrigin);
      location.Center=center;location.Domain=domain;location.AreaOrigin=origin;location.Active=false;location.Size=size;location.AreaRadius=radius;location.Distance=domain.GetTranslation().Length();location.RenderFar=Math.min(nearFar.Max,location.renderFar);location.ActivityRadius=radius+location.RenderFar*1.2;
      const minimum=new llc.n2(Math.floor((origin.x-location.ActivityRadius)/trafficCellSize),Math.floor((origin.z-location.ActivityRadius)/trafficCellSize),llc.s2_t),maximum=new llc.n2(Math.floor((origin.x+location.ActivityRadius)/trafficCellSize),Math.floor((origin.z+location.ActivityRadius)/trafficCellSize),llc.s2_t);
      trafficGrid.Data.forEach((area,index)=>{const x=trafficCell.x+index%3-1,z=trafficCell.y+Math.floor(index/3)-1;if(x>=minimum.x&&x<=maximum.x&&z>=minimum.y&&z<=maximum.y)area.push(location);});
    });
    const activeLocations=Array.from(new Set(trafficGrid.Data.flat())).filter(location=>location.Active=location.Distance<=location.ActivityRadius);
    if(activeLocations.length&&seconds>0){trafficSeconds+=seconds;spaceTraffic.Update(trafficSeconds);if(spaceTraffic.WebHullModels)spaceTraffic.WebHullModels.length=0;}
    spaceChases.forEach((chase,index)=>{chase.Active=activeLocations.some(location=>location.chase===index);});
    let trafficNodes=0,trafficPlumes=0,trafficGroups=0,chaseShips=0,chaseShots=0;
    canvas.dataset.activeAreas=String(activeLocations.length);canvas.dataset.activeChases=String(spaceChases.filter(chase=>chase.Active).length);canvas.dataset.areaCell=JSON.stringify([trafficCell.x,trafficCell.y]);
    if(gameRenderer.VertexBuffer.length===game.ShipState.Engine.Scene.Graphics.Meshes.size&&gameRenderer.PixelShader.length){
      activeLocations.forEach(function(location){
        const center=location.Center,size=location.Size,domain=location.Domain,radius=Math.max(trafficRadius*location.scale,location.chase>=0?4.7*location.scale+spaceChases[location.chase].AreaRadius*size:0);
        if(location.Distance>radius+location.RenderFar)return;
        gameRenderer.WebClipNearFar=new llc.minmax(nearFar.Min,location.RenderFar,llc.f3_t);if(llc.drawSpaceTraffic(gameRenderer,spaceTraffic,domain,renderer.ConstantBufferScene)<0)throw new Error('Civilian ship draw failed');trafficNodes+=spaceTraffic.VisibleNodes.length;
        if(llc.drawSpaceshipPlumes(gameRenderer,spaceTraffic,domain,renderer.ConstantBufferScene)<0)throw new Error('Civilian plume draw failed');trafficPlumes+=(gameRenderer.WebPlumes?.VisibleCount||0);++trafficGroups;
        if(location.chase>=0){
          const chase=spaceChases[location.chase],ambient=chase.Game,shipRenderer=chase.Renderer,player=chase.Player,metrics=new llc.n2(width,height,llc.u1_t),scene=renderer.ConstantBufferScene,chaseDomain=chase.Carrier.operatorMultiply(domain),projection=chaseDomain.operatorMultiply(scene.VPS),inverse=chaseDomain.GetInverse();
          gameRenderer.WebClipView=chaseDomain.operatorMultiply(scene.View);gameRenderer.WebClipPerspective=scene.Perspective;gameRenderer.WebCameraFront=inverse.TransformDirection(scene.CameraFront).Normalized();gameRenderer.WebShotCamera=inverse.Transform(scene.CameraPosition);gameRenderer.WebSunPosition=inverse.Transform(scene.LightPosition);gameRenderer.WebSunDirection=gameRenderer.WebSunPosition.Normalized();gameRenderer.WebSunBlocker={Position:inverse.Transform(center),Radius:location.radius/size};gameRenderer.WebShotProjection=chaseDomain.operatorMultiply(scene.VP);gameRenderer.WebShowPilotLabels=false;gameRenderer.WebShotCount=0;
          // The active native simulation already collected its unchanged light arrays once this frame.
          if(ghg.drawShipsGPU(gameRenderer,ambient,ambient.DrawCache,projection,metrics,0)<0)throw new Error('Chase ship draw failed');
          if(llc.drawSpaceshipPlumes(gameRenderer,ambient.ShipState,chaseDomain,scene)<0)throw new Error('Chase plume draw failed');
          const playerScale=new llc.m4(null,llc.f3_t);playerScale.Scale(new llc.n3(1/chase.HullUnit,1/chase.HullUnit,1/chase.HullUnit,llc.f3_t),true);player.WebShipDomain=playerScale.operatorMultiply(chaseDomain);player.WebShipScale=location.scale;player.WebSceneOrigin=new llc.n3(0,0,0,llc.f3_t);shipRenderer.WebClipNearFar=gameRenderer.WebClipNearFar;shipRenderer.WebPresentation.DetailFar=gameRenderer.WebClipNearFar.Max;chase.UpdatePresentation(secondsTotal,ambient.ShipState.SpaceshipManager.ShipParts[0].map(part=>ambient.ShipState.SpaceshipManager.Orbiters[part]),frameCount);shipRenderer.WebPresentation.CameraUp=cameraPose.up;
          if(llc.d3dDrawEngineScene(shipRenderer,player.Engine.Scene,metrics,renderSun,renderPosition,renderTarget,nearFar,secondsTotal)<0||llc.drawSpaceshipPlumes(shipRenderer,player)<0)throw new Error('Chase SSiege draw failed');
          gameRenderer.ShotSourceTarget=sceneTarget;gameRenderer.ShotFrameSerial=frameCount*100+trafficGroups;
          ambient.ShipState.SpaceshipManager.ShipParts.forEach((parts,ship)=>parts.forEach(function(part){const orbiter=ambient.ShipState.SpaceshipManager.Orbiters[part],weapon=ambient.ShipState.WeaponManager.Weapons[orbiter.Weapon];if(ghg.drawShots(gameRenderer,ambient.ShipState,ambient.ShipState.WeaponManager.Shots[orbiter.Weapon],projection,llc.f2_t(ambient.DecoState.AnimationTime),ambient.ShipState.SpaceshipManager.ShipCores[ship],weapon,ambient.DrawCache)<0)throw new Error('Chase projectile draw failed');}));
          if(ghg.drawDebrisGPU(gameRenderer,ambient)<0)throw new Error('Chase debris draw failed');chaseShips+=ambient.ShipState.SpaceshipManager.ShipCores.filter(ship=>ship.Health>0).length;chaseShots+=gameRenderer.WebShotCount;
        }
      });
    }
    canvas.dataset.civilianShips=String(spaceTraffic.Traffic.length);canvas.dataset.civilianGroups=String(trafficGroups);canvas.dataset.civilianNodes=String(trafficNodes);canvas.dataset.civilianPlumes=String(trafficPlumes);
    canvas.dataset.chaseShips=String(chaseShips);canvas.dataset.chaseShots=String(chaseShots);
    game.DrawCache.LightPointsWorld.clear(); game.DrawCache.LightColorsWorld.clear(); ghg.getLightArrays(game.ShipState,game.DecoState,game.DrawCache.LightPointsWorld,game.DrawCache.LightColorsWorld,ghg.DEBRIS_COLORS);
    const renderGameDomain=new llc.m4(gameDomain.Value,llc.f3_t);renderGameDomain.SetTranslation(gameDomain.GetTranslation().operatorSubtract(world.WebSceneOrigin),false);
    const gameVP=renderGameDomain.operatorMultiply(renderer.ConstantBufferScene.VPS);
    const gameInverse=gameDomain.GetInverse();gameRenderer.WebClipView=renderGameDomain.operatorMultiply(renderer.ConstantBufferScene.View);gameRenderer.WebClipPerspective=renderer.ConstantBufferScene.Perspective;gameRenderer.WebClipNearFar=new llc.minmax(nearFar.Min,Math.min(nearFar.Max,5000*gameScale),llc.f3_t);gameRenderer.WebCameraFront=gameInverse.TransformDirection(renderer.ConstantBufferScene.CameraFront).Normalized();
    gameRenderer.WebShotCamera=gameInverse.Transform(position);
    gameRenderer.WebSunDirection=gameInverse.TransformDirection(new llc.n3(0,0,0).operatorSubtract(gameDomain.GetTranslation()).Normalized()).Normalized();
    gameRenderer.WebSunPosition=gameInverse.Transform(new llc.n3(0,0,0));gameRenderer.WebSunBlocker={Position:gameInverse.Transform(world.Engine.Scene.RenderNodes.Transforms[earthNode].Model.GetTranslation().operatorAdd(world.WebSceneOrigin)),Radius:earthDiameter*.5/gameScale};
    gameRenderer.WebShotProjection=renderGameDomain.operatorMultiply(renderer.ConstantBufferScene.VP);gameRenderer.WebShotCount=0;
    gameRenderer.WebHullScale=world.WebHullScale;gameRenderer.WebShowPilotLabels=cameraSelect.value==="game"||cameraSelect.value==="ship";gameRenderer.ScoreParticleDrawCount=0;
    if (ghg.drawShipsGPU(gameRenderer,game,game.DrawCache,gameVP,new llc.n2(width,height,llc.u1_t),0) < 0) throw new Error("Galaxy Hell draw failed"); canvas.dataset.gameShips=String(game.ShipState.SpaceshipManager.ShipCores.length);canvas.dataset.gameEntities=String(game.ShipState.Engine.Entities.size);canvas.dataset.gameNodes = String(gameRenderer.DrawnNodes);canvas.dataset.stage=String(game.PlayState.GlobalState.Stage);canvas.dataset.players=String(game.PlayState.Constants.Players);canvas.dataset.paused=String(Boolean(game.PlayState.GlobalState.Paused));
    if(llc.drawSpaceshipPlumes(gameRenderer,game.ShipState,renderGameDomain,renderer.ConstantBufferScene)<0)throw new Error("Fleet plume draw failed");canvas.dataset.fleetPlumes=String(gameRenderer.WebPlumes?.VisibleCount||0);canvas.dataset.scoreParticles=String(game.DecoState.ScoreParticles.Scores.length);canvas.dataset.scoreParticlesDrawn=String(gameRenderer.ScoreParticleDrawCount);
    canvas.dataset.celestialEpoch=String(world.Engine.WebCelestialEpochMilliseconds);canvas.dataset.celestialSeconds=String(world.Engine.WebCelestialSeconds);canvas.dataset.trueScale="true";canvas.dataset.kilometersToScene=String(world.Engine.KilometersToScene);canvas.dataset.earthDiameter=String(earthDiameter);canvas.dataset.shipScale=String(world.WebShipScale);canvas.dataset.coreUnit=String(coreUnit);canvas.dataset.gameCoreUnit=String(gameCoreUnit);canvas.dataset.gameScale=String(gameScale);canvas.dataset.playerWorld=JSON.stringify([playerWorld.x,playerWorld.y,playerWorld.z]);
    const replacementWorld=world.Engine.Scene.RenderNodes.Transforms[world.Engine.GetRenderNode(world.ShipCore)].Model.GetTranslation().operatorAdd(world.WebSceneOrigin);canvas.dataset.replacementWorld=JSON.stringify([replacementWorld.x,replacementWorld.y,replacementWorld.z]);canvas.dataset.playerReplacement="SsiegE";
    gameRenderer.CannonballCopiedPixels = 0;
    gameRenderer.ShotSourceTarget = sceneTarget; gameRenderer.ShotFrameSerial = frameCount;
    for (let ship = 0; ship < game.ShipState.SpaceshipManager.ShipCores.length; ++ship) for (const part of game.ShipState.SpaceshipManager.ShipParts[ship]) { const orbiter = game.ShipState.SpaceshipManager.Orbiters[part], weapon = game.ShipState.WeaponManager.Weapons[orbiter.Weapon]; if (ghg.drawShots(gameRenderer,game.ShipState,game.ShipState.WeaponManager.Shots[orbiter.Weapon],gameVP,llc.f2_t(game.DecoState.AnimationTime),game.ShipState.SpaceshipManager.ShipCores[ship],weapon,game.DrawCache) < 0) throw new Error("Projectile draw failed"); }
    canvas.dataset.projectileCopiedPixels = String(gameRenderer.CannonballCopiedPixels);
    canvas.dataset.webShotCount=String(gameRenderer.WebShotCount);canvas.dataset.projectileRenderer="WebGL geometry";
    if(ghg.drawDebrisGPU(gameRenderer,game)<0)throw new Error("Debris GPU draw failed");canvas.dataset.sparks=String(game.DecoState.Debris.Particles.Position.length);canvas.dataset.sparksDrawn=String(gameRenderer.WebDebris?gameRenderer.WebDebris.count:0);
    canvas.dataset.shotDepth = gameRenderer.ShotRenderTarget ? "uint32" : "pending"; canvas.dataset.shotLineCapacity = String(game.DrawCache.ShotPixelCoords.LineCapacity || 0);
    device.bindFramebuffer(device.READ_FRAMEBUFFER,sceneTarget.Target); device.bindFramebuffer(device.DRAW_FRAMEBUFFER,null); device.blitFramebuffer(0,0,width,height,0,0,width,height,device.COLOR_BUFFER_BIT,device.NEAREST); device.bindFramebuffer(device.FRAMEBUFFER,null); canvas.dataset.gpuTarget = "RGBA8/D32F";
    canvas.dataset.frame = String(++frameCount); canvas.dataset.camera = cameraSelect.value; canvas.dataset.seconds = String(secondsTotal);
    if(cameraSelect.value==='game'&&getComputedStyle(gaugeCanvas).visibility!=='hidden'){
      if(!gaugeRenderer){gaugeRenderer=new llc.Sample3DSceneRenderer();const gaugeDevice=gaugeCanvas.getContext('webgl2',{alpha:true,antialias:false});if(!gaugeDevice||gaugeRenderer.Initialize(gaugeDevice)<0)throw new Error('Gauge viewport initialization failed');gaugeRenderer.WebGaugesOnly=true;}
      const gaugeWidth=Math.max(1,Math.round(gaugeCanvas.clientWidth*devicePixelRatio)),gaugeHeight=Math.max(1,Math.round(gaugeCanvas.clientHeight*devicePixelRatio));
      if(gaugeCanvas.width!==gaugeWidth||gaugeCanvas.height!==gaugeHeight){gaugeCanvas.width=gaugeWidth;gaugeCanvas.height=gaugeHeight;}
      const gaugeDevice=gaugeRenderer.DeviceResources,gaugeMetrics=new llc.n2(gaugeWidth,gaugeHeight,llc.u1_t);gaugeDevice.clearColor(0,0,0,0);gaugeDevice.clear(gaugeDevice.COLOR_BUFFER_BIT);
      game.ShipControllers.forEach((_value,index)=>{if(index<game.PlayState.Constants.Players&&ghg.drawShipLabelGPU(gaugeRenderer,game,index,gameVP,gaugeMetrics)<0)throw new Error('Gauge viewport draw failed');});
      gaugeCanvas.dataset.frame=String(frameCount);gaugeCanvas.dataset.players=String(game.PlayState.Constants.Players);
    }
    const playerPosition = game.ShipState.GetShipPosition(0); canvas.dataset.playerPosition = JSON.stringify([playerPosition.x,playerPosition.y,playerPosition.z]); canvas.dataset.playerController = JSON.stringify(controller); canvas.dataset.playerHealth = String(game.ShipState.SpaceshipManager.ShipCores[0].Health); canvas.dataset.playerBullets = String(game.ShipState.SpaceshipManager.ShipScores[0].Bullets); canvas.dataset.explosions = String(game.DecoState.Explosions.length);
    ++meterFrames;
    if (now - meterStart >= 500) {
     scoreStage.textContent=String(game.PlayState.GlobalState.Stage);scoreOutput.textContent=game.ShipState.SpaceshipManager.ShipScores.slice(0,game.PlayState.Constants.Players).reduce((total,score)=>total+score.Score,0n).toLocaleString();
     if(cameraSelect.value==='game')galaxyHellHUD.update(game);
     if(document.getElementById('game-menu').open&&scoreDetails.parentElement.open&&!scoreDetails.dataset.rendered){
      const manager=game.ShipState.SpaceshipManager;scoreDetails.replaceChildren();
      game.Pilots.slice(0,game.PlayState.Constants.Players).forEach(function(pilot,index){
       const group=element('details'),summary=element('summary','',pilot.Name),table=element('table','camera-table'),score=manager.ShipScores[index],ship=manager.ShipCores[index];group.open=game.PlayState.Constants.Players===1;group.append(summary,table);
       [['Score',score.Score],['Shots',score.Shots],['Projectiles',score.Bullets],['Hits',score.Hits],['Damage dealt',score.DamageDone],['Damage received',score.DamageReceived],['Ships destroyed',score.KilledShips],['Modules destroyed',score.KilledOrbiters],['Modules lost',score.OrbitersLost],['Nitro',ship.Nitro.Value.toFixed(2)],['Stage time',game.PlayState.TimeRealStage.toFixed(1)+' s'],['Total time',game.PlayState.GlobalState.UserTime.Played.toFixed(1)+' s']].forEach(function([label,value]){const row=element('tr');row.append(element('th','',label),element('td','',String(value)));table.append(row);});
       manager.ShipParts[index].forEach(function(part,slot){const orbiter=manager.Orbiters[part],weapon=game.ShipState.WeaponManager.Weapons[orbiter.Weapon],module=element('details'),type=Object.keys(llc.SHIP_PART_TYPE).find(key=>llc.SHIP_PART_TYPE[key]===orbiter.Type),table=element('table','camera-table');module.append(element('summary','',(slot+1)+' '+type),table);[['Projectile',Object.keys(llc.WEAPON_LOAD).find(key=>llc.WEAPON_LOAD[key]===weapon.Shot.Type)],['Life',orbiter.Health.Value],['Maximum life',orbiter.Health.Limit],['Delay',weapon.Trigger.Delay.Value.toFixed(2)],['Heat',weapon.Trigger.Overheat.Value.toFixed(2)]].forEach(function([label,value]){const row=element('tr');row.append(element('th','',label),element('td','',String(value)));table.append(row);});group.append(module);});scoreDetails.append(group);
      });scoreDetails.dataset.rendered='true';
     }
     distanceOutput.title=Array.from(distanceUnits,([unit,scale])=>{const value=distanceKm/scale;return (value>0&&value<.0001?value.toExponential(3):distanceFormat.format(value))+" "+unit;}).join(" · ");
     const fps = meterFrames * 1000 / (now - meterStart);
     const sceneMeasurement=document.getElementById('benchmark-webgl');sceneMeasurement.textContent=(1000/fps).toFixed(2)+' ms / '+fps.toFixed(1)+' FPS';sceneMeasurement.parentElement.lastChild.textContent='Median unavailable';
     status.textContent = "SsiegE + Galaxy Hell · " + canvas.dataset.bodies + " bodies · " + canvas.dataset.gameShips + " ships · " + canvas.dataset.cranes + " cranes\n" + fps.toFixed(1) + " FPS · " + (1000 / fps).toFixed(2) + " ms";
     canvas.dataset.fps = fps.toFixed(2); meterStart = now; meterFrames = 0;
    }
    requestAnimationFrame(frame);
   } catch (error) { canvas.dataset.error = error.message; status.textContent = error.message;status.hidden=false; console.error(error); }
  }
  if(document.hidden||!document.hasFocus())pauseAndSave();
  requestAnimationFrame(frame);
 } catch (error) { canvas.dataset.error = error.message; status.textContent = error.message;status.hidden=false; console.error(error); }
});
