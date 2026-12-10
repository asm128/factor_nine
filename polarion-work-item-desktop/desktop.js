"use strict";

(() => {
  const model = globalThis.polarionModel;
  const typeOptions = globalThis.polarionTypeOptions;
  const item = model.item.data;
  const attributes = Object.entries(item.attributes);
  const relationships = Object.entries(item.relationships);
  const main = document.getElementById("site-main");
  const subtitle = document.getElementById("model-subtitle");
  const projectId = value => value.relationships?.project?.data?.id || value.id || "Unnamed project";
  const shortDate = value => String(value || "unknown").match(/^\d{4}-\d{2}-\d{2}/)?.[0] || String(value || "unknown");
  const projectSlots = [
    { label: "PheasantRun_BL", idPrefix: "PRUN_BL", document: model, item },
    { label: "Hallowford_BL", idPrefix: "HFORD_BL", document: null, item: null },
    { label: "TherryLines_BL", idPrefix: "TLINES_BL", document: null, item: null }
  ];
  let renderComparison;
  let detailViewport;
  const detailContent = element("section", "cell-detail");

  main.classList.add("sgui-workspace");
  subtitle.textContent = item.id + " · " + attributes.length + " attributes · " + relationships.length + " relationships";

  const valueType = value => {
    if(Array.isArray(value)) return "array";
    if(value && "object" === typeof value && "type" in value && "value" in value) return value.type;
    return null === value ? "null" : typeof value;
  };

  const valueText = value => {
    if(value && "object" === typeof value && !Array.isArray(value) && "type" in value && "value" in value)
      return String(value.value);
    return "object" === typeof value ? JSON.stringify(value, null, 2) : String(value);
  };

  const makeScalarValue = value => {
    if("boolean" === typeof value)
      return element("span", "value-badge " + (value ? "is-true" : "is-false"), value ? "true" : "false");
    const text = String(value);
    if(/^https?:\/\//i.test(text)) {
      const anchor = link(text, text, "value-link");
      anchor.target = "_blank";
      anchor.rel = "noopener";
      return anchor;
    }
    if(/^enu_/i.test(text))
      return element("span", "value-badge is-enum", text);
    return element("span", "field-value", text);
  };

  const makeStructuredItem = (value, className = "") => {
    const item = element("div", "structured-item" + (className ? " " + className : ""));
    Object.entries(value).forEach(([key, itemValue]) => {
      const row = element("div", "structured-row");
      row.append(element("span", "structured-key", key), makeScalarValue(itemValue));
      item.append(row);
    });
    return item;
  };

  const makeHTMLValue = value => {
    const frame = element("iframe", "html-value-frame");
    frame.title = "Rendered Polarion HTML value";
    frame.setAttribute("sandbox", "");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.loading = "lazy";
    frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>
      :root{color-scheme:dark}body{margin:0;padding:7px;color:#dce7e2;background:#07100d;font:12px/1.4 Consolas,monospace;overflow:auto}
      table{width:100%;border-collapse:collapse}th,td{padding:5px 7px;border:1px solid #285e49;text-align:left;vertical-align:top}
      th{color:#61d095;background:#0b1814}a{color:#61d095}p:first-child{margin-top:0}p:last-child{margin-bottom:0}
    </style>${String(value)}`;
    return frame;
  };

  const makeValueElement = (name, value) => {
    if(Array.isArray(value)) {
      const list = element("div", "structured-list");
      value.forEach(item => list.append(
        item && "object" === typeof item
          ? makeStructuredItem(item, "hyperlinks" === name ? "hyperlink-item" : "")
          : makeScalarValue(item)
      ));
      return list;
    }
    if(value && "object" === typeof value && "type" in value && "value" in value) {
      const rich = element("div", "rich-value");
      const source = String(value.value);
      const placeholder = "text/html" === value.type && />\s*\.{3}\s*</.test(source);
      rich.append(
        element("span", "value-badge is-rich", value.type),
        "text/html" !== value.type
          ? element("span", "field-value", source)
          : placeholder
            ? element("span", "field-value html-placeholder", /<table\b/i.test(source) ? "HTML table placeholder" : "HTML content placeholder")
            : makeHTMLValue(source)
      );
      return rich;
    }
    if(value && "object" === typeof value)
      return makeStructuredItem(value);
    return makeScalarValue(value);
  };

  const showCellDetail = (slot, name, value) => {
    const heading = slot.label + " · " + name;
    const metadata = element("div", "cell-detail-header");
    metadata.append(
      element("strong", "", heading),
      element("span", "value-badge", valueType(value))
    );
    detailContent.replaceChildren(metadata, makeValueElement(name, value));
    detailViewport.dataset.windowTitle = heading;
    detailViewport.querySelector(".window-title").textContent = heading;
    const taskbarButton = document.querySelector('[data-taskbar-window="detail"]');
    taskbarButton.textContent = "Details · " + name;
    taskbarButton.title = heading;
    detailViewport.classList.remove("is-closed", "is-minimized");
    activateViewport(detailViewport);
  };

  const makeOverview = () => {
    const content = element("section", "model-overview");
    const title = element("h1", "", item.attributes.id || item.id);
    const description = element("p", "model-title", item.attributes.title || "Polarion work item");
    const badges = element("div", "model-badges");
    [
      [item.attributes.type || "unknown type", "model-badge is-accent"],
      [item.attributes.status || "unknown status", "model-badge is-evidence"],
      [item.attributes.severity || "no severity", "model-badge"],
      [item.attributes.priority || "no priority", "model-badge"]
    ].forEach(([text, className]) => badges.append(element("span", className, text)));

    const stats = element("dl", "model-stats");
    [
      ["Attributes", attributes.length],
      ["Relationships", relationships.length],
      ["Project", item.relationships.project?.data?.id || "—"],
      ["Resource links", Object.keys(item.links || {}).length]
    ].forEach(([label, value]) => {
      const stat = element("div", "model-stat");
      stat.append(element("dt", "", label), element("dd", "", String(value)));
      stats.append(stat);
    });
    content.append(title, description, badges, stats);
    return content;
  };

  const makeFields = () => {
    const content = element("section", "field-explorer");
    const loaders = element("div", "project-loaders");
    const toolbar = element("div", "field-toolbar");
    const search = element("input");
    const count = element("output", "field-count");
    const legend = element("div", "comparison-legend");
    [
      ["equal", "Equal"],
      ["different", "Different"],
      ["added", "Added in newer"],
      ["removed", "Removed in newer"],
      ["missing", "Missing / uncertain"]
    ].forEach(([state, label]) => legend.append(element("span", "comparison-state is-" + state, label)));
    search.type = "search";
    search.placeholder = "Filter the comparison by field, type, or value";
    search.setAttribute("aria-label", search.placeholder);
    toolbar.append(search, count, legend);

    const tableWrap = element("div", "field-table-wrap");
    const table = element("table", "field-table comparison-table");
    const head = element("thead");
    const body = element("tbody");
    const statusNodes = [];
    let rows = [];
    let differenceCount = 0;

    const readProjectDocument = (document, label) => {
      const loadedItem = document?.item?.data;
      if(!loadedItem?.attributes || "object" !== typeof loadedItem.attributes)
        throw new Error(label + " is not a Polarion work-item document with item.data.attributes");
      return loadedItem;
    };

    const updateProjectStatus = index => {
      const slot = projectSlots[index];
      const status = statusNodes[index];
      if(!status) return;
      status.textContent = slot.item
        ? projectId(slot.item) + " · " + (slot.item.attributes.id || slot.item.id || slot.label) + " · updated " + shortDate(slot.item.attributes.updated)
        : slot.idPrefix + "-* not loaded";
      status.classList.toggle("is-loaded", Boolean(slot.item));
      status.classList.remove("is-error");
    };

    const setProject = (index, document, label = "Project " + (index + 1)) => {
      if(index < 0 || index >= projectSlots.length) throw new Error("Project slot index is outside the comparison table");
      const loadedItem = readProjectDocument(document, label);
      projectSlots[index] = { ...projectSlots[index], sourceLabel: label, document, item: loadedItem };
      updateProjectStatus(index);
      renderComparison();
    };

    projectSlots.forEach((slot, index) => {
      const loader = element("label", "project-loader");
      loader.dataset.projectIndex = String(index);
      const heading = element("strong", "", slot.label + (0 === index ? " · baseline" : ""));
      const status = element("span", "project-loader-status");
      const action = element("span", "project-load-action", "Load JSON");
      const input = element("input", "project-file");
      input.type = "file";
      input.accept = ".json,application/json";
      input.setAttribute("aria-label", "Load JSON for project " + (index + 1));
      input.addEventListener("change", event => {
        const [file] = event.target.files;
        if(!file) return;
        status.textContent = "Loading " + file.name + "…";
        file.text()
          .then(JSON.parse)
          .then(document => setProject(index, document, file.name.replace(/\.json$/i, "")))
          .catch(error => {
            status.textContent = error.message;
            status.classList.remove("is-loaded");
            status.classList.add("is-error");
          });
      });
      statusNodes.push(status);
      loader.append(heading, status, action, input);
      loaders.append(loader);
      updateProjectStatus(index);
    });

    const updateFilter = () => {
      const query = search.value.trim().toLocaleLowerCase();
      const visible = rows.filter(row => {
        const match = !query || row.dataset.search.includes(query);
        row.hidden = !match;
        return match;
      });
      count.textContent = visible.length + " / " + rows.length + " · " + differenceCount + " differences";
    };

    renderComparison = () => {
      const loadedSlots = projectSlots.filter(slot => slot.item);
      const fieldNames = [...new Set(loadedSlots.flatMap(slot => Object.keys(slot.item.attributes)))];
      differenceCount = 0;
      head.replaceChildren();
      body.replaceChildren();

      const header = element("tr");
      header.append(element("th", "", "Field"));
      projectSlots.forEach((slot, index) => {
        const cell = element("th", "project-column-heading");
        cell.dataset.projectIndex = String(index);
        const updated = slot.item?.attributes?.updated;
        const created = slot.item?.attributes?.created;
        cell.append(
          element("strong", "", slot.label),
          element("span", "", slot.item ? (slot.item.attributes.id || slot.item.id || slot.idPrefix) : slot.idPrefix + "-* not loaded"),
          element("span", "project-dates", slot.item ? "created " + shortDate(created) + " · updated " + shortDate(updated) : "")
        );
        header.append(cell);
      });
      head.append(header);

      rows = fieldNames.map(name => {
        const row = element("tr");
        const nameCell = element("td", "comparison-field");
        const entries = projectSlots.map((slot, projectIndex) => {
          const loaded = Boolean(slot.item);
          const hasValue = loaded && Object.hasOwn(slot.item.attributes, name);
          const timestamp = loaded ? Date.parse(slot.item.attributes.updated || slot.item.attributes.created || "") : NaN;
          return { slot, projectIndex, loaded, hasValue, timestamp, signature: hasValue ? JSON.stringify(slot.item.attributes[name]) : "__polarion_missing_field__" };
        });
        const activeEntries = entries.filter(entry => entry.loaded);
        const presentEntries = activeEntries.filter(entry => entry.hasValue);
        const missingEntries = activeEntries.filter(entry => !entry.hasValue);
        const different = activeEntries.length > 1 && new Set(activeEntries.map(entry => entry.signature)).size > 1;
        const states = new Map();
        activeEntries.forEach(entry => {
          if(!different) {
            states.set(entry.projectIndex, "equal");
            return;
          }
          if(!missingEntries.length) {
            states.set(entry.projectIndex, "different");
            return;
          }
          if(!entry.hasValue) {
            const newerThanEveryPresent = Number.isFinite(entry.timestamp)
              && presentEntries.length
              && presentEntries.every(present => Number.isFinite(present.timestamp) && entry.timestamp > present.timestamp);
            states.set(entry.projectIndex, newerThanEveryPresent ? "removed" : "missing");
            return;
          }
          const olderMissing = missingEntries.some(missing => Number.isFinite(missing.timestamp) && Number.isFinite(entry.timestamp) && missing.timestamp < entry.timestamp);
          const newerMissing = missingEntries.some(missing => Number.isFinite(missing.timestamp) && Number.isFinite(entry.timestamp) && missing.timestamp > entry.timestamp);
          states.set(entry.projectIndex, olderMissing && !newerMissing ? "added" : "different");
        });
        if(different) ++differenceCount;
        row.classList.toggle("is-different", different);
        nameCell.append(element("code", "", name));
        row.append(nameCell);

        const searchValues = [name];
        projectSlots.forEach((slot, projectIndex) => {
          const valueCell = element("td", "comparison-value");
          valueCell.dataset.projectIndex = String(projectIndex);
          if(!slot.item) {
            valueCell.classList.add("is-unloaded");
            valueCell.append(element("span", "comparison-empty", "Load this project JSON"));
          }
          else if(!Object.hasOwn(slot.item.attributes, name)) {
            const state = states.get(projectIndex) || "missing";
            valueCell.dataset.state = state;
            valueCell.append(
              element("span", "comparison-state is-" + state, "removed" === state ? "Removed in newer" : "Missing / uncertain"),
              element("span", "comparison-empty", "Not present")
            );
            searchValues.push("not present");
          }
          else {
            const value = slot.item.attributes[name];
            const state = states.get(projectIndex) || "equal";
            valueCell.dataset.state = state;
            valueCell.append(
              element("span", "comparison-state is-" + state, "added" === state ? "Added in newer" : "different" === state ? "Different" : "Equal"),
              makeValueElement(name, value)
            );
            valueCell.classList.add("has-detail");
            valueCell.tabIndex = 0;
            valueCell.title = "Open " + slot.label + " · " + name + " in a detail viewport";
            const openDetail = () => showCellDetail(slot, name, value);
            valueCell.addEventListener("click", event => {
              if(!event.target.closest("a")) openDetail();
            });
            valueCell.addEventListener("keydown", event => {
              if("Enter" === event.key || " " === event.key) {
                event.preventDefault();
                openDetail();
              }
            });
            searchValues.push(state, valueType(value), valueText(value));
          }
          row.append(valueCell);
        });
        row.dataset.search = searchValues.join(" ").toLocaleLowerCase();
        body.append(row);
        return row;
      });
      const comparisonTitle = "Project comparison (" + fieldNames.length + " fields)";
      const comparisonViewport = document.querySelector('[data-window-id="fields"]');
      if(comparisonViewport) {
        comparisonViewport.dataset.windowTitle = comparisonTitle;
        comparisonViewport.querySelector(".window-title").textContent = comparisonTitle;
        const comparisonButton = document.querySelector('[data-taskbar-window="fields"]');
        comparisonButton.textContent = comparisonTitle;
        comparisonButton.title = comparisonTitle;
      }
      updateFilter();
    };

    search.addEventListener("input", updateFilter);
    table.append(head, body);
    tableWrap.append(table);
    content.append(loaders, toolbar, tableWrap);
    globalThis.polarionComparison = { setProject };
    renderComparison();
    return content;
  };

  const makeRelationships = () => {
    const content = element("section", "relationship-list");
    relationships.forEach(([name, value]) => {
      const card = element("details", "relationship-card");
      const summary = element("summary");
      const hasData = Object.hasOwn(value, "data");
      const hasLinks = Object.hasOwn(value, "links");
      summary.append(element("strong", "", name), element("span", "", hasData && hasLinks ? "data + links" : hasData ? "data" : "links"));
      const json = element("pre", "", JSON.stringify(value, null, 2));
      card.append(summary, json);
      content.append(card);
    });
    if(!relationships.length) content.append(element("p", "model-empty", "No relationships"));
    return content;
  };

  const makeTypeOptions = () => {
    const content = element("section", "type-options");
    const current = item.attributes.type;
    const introduction = element("p", "type-options-intro", "Current value: ");
    introduction.append(element("code", "", current));
    const tableWrap = element("div", "field-table-wrap");
    const table = element("table", "field-table type-table");
    const head = element("thead");
    const header = element("tr");
    ["Type value", "Family", "Classifier", "Title/source marker"].forEach(label => header.append(element("th", "", label)));
    head.append(header);
    const body = element("tbody");
    typeOptions.forEach(option => {
      const row = element("tr", option.value === current ? "is-current" : "");
      row.append(
        element("td", "", option.value),
        element("td", "", option.family),
        element("td", "", option.classifiers.join(", ")),
        element("td", "", option.markers.join(", "))
      );
      body.append(row);
    });
    table.append(head, body);
    tableWrap.append(table);
    content.append(introduction, tableWrap);
    return content;
  };

  const makeGenerator = () => {
    const content = element("section", "generator-panel");
    const introduction = element("p", "generator-intro", "Generate reusable Polarion-shaped JSON variations from the known field model. Project base dates are jittered per item so older and newer ranges overlap.");
    const projectSection = element("section", "generator-section");
    const projectHeading = element("h2", "", "Projects");
    const projectRows = element("div", "generator-projects");
    const addProject = element("button", "generator-add-project", "Add project");
    addProject.type = "button";

    const addProjectRow = (name = "", prefix = "", baseDate = "2026-12-01") => {
      const row = element("div", "generator-project");
      const nameInput = element("input");
      const prefixInput = element("input");
      const dateInput = element("input");
      const remove = element("button", "generator-remove", "×");
      nameInput.value = name;
      nameInput.placeholder = "Project name";
      nameInput.setAttribute("aria-label", "Project name");
      prefixInput.value = prefix;
      prefixInput.placeholder = "Work-item prefix";
      prefixInput.setAttribute("aria-label", "Work-item prefix");
      dateInput.type = "date";
      dateInput.value = baseDate;
      dateInput.setAttribute("aria-label", "Base update date");
      remove.type = "button";
      remove.title = "Remove project";
      remove.setAttribute("aria-label", remove.title);
      remove.addEventListener("click", () => row.remove());
      row.append(nameInput, prefixInput, dateInput, remove);
      projectRows.append(row);
    };

    [
      ["PheasantRun_BL", "PRUN_BL", "2026-12-01"],
      ["Hallowford_BL", "HFORD_BL", "2026-12-06"],
      ["TherryLines_BL", "TLINES_BL", "2026-12-04"]
    ].forEach(project => addProjectRow(...project));
    addProject.addEventListener("click", () => addProjectRow());
    projectSection.append(projectHeading, projectRows, addProject);

    const settings = element("section", "generator-section generator-settings");
    const typeLabel = element("label", "generator-control");
    const typeSelect = element("select");
    typeSelect.multiple = true;
    typeSelect.size = typeOptions.length;
    typeOptions.forEach(option => {
      const choice = element("option", "", option.value);
      choice.value = option.value;
      choice.selected = ["wi_API", "wi_testCase", "wi_lowLevelReq"].includes(option.value);
      typeSelect.append(choice);
    });
    typeLabel.append(element("strong", "", "Item types"), typeSelect);

    const countLabel = element("label", "generator-control");
    const countInput = element("input");
    countInput.type = "number";
    countInput.min = "1";
    countInput.max = "20";
    countInput.value = "3";
    countLabel.append(element("strong", "", "Items per project"), countInput);

    const variationLabel = element("label", "generator-control");
    const variationInput = element("input");
    const variationOutput = element("output", "generator-variation", "45%");
    variationInput.type = "range";
    variationInput.min = "0";
    variationInput.max = "100";
    variationInput.value = "45";
    variationInput.addEventListener("input", () => variationOutput.textContent = variationInput.value + "%");
    variationLabel.append(element("strong", "", "Variation / deformation"), variationInput, variationOutput);

    const seedLabel = element("label", "generator-control generator-seed");
    const seedInput = element("textarea");
    seedInput.rows = 4;
    seedInput.value = "The controller validates the input and returns the current system state.";
    seedLabel.append(element("strong", "", "Example text seed"), seedInput);
    settings.append(typeLabel, countLabel, variationLabel, seedLabel);

    const actions = element("div", "generator-actions");
    const generate = element("button", "generator-generate", "Generate variations");
    const status = element("output", "generator-status", "Ready");
    generate.type = "button";
    actions.append(generate, status);
    const results = element("div", "generator-results");

    const downloadDocument = document => {
      const id = document.item.data.attributes.id;
      const url = URL.createObjectURL(new Blob([JSON.stringify(document, null, 2)], { type: "application/json" }));
      const anchor = element("a");
      anchor.href = url;
      anchor.download = id + ".json";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    };

    generate.addEventListener("click", () => {
      const projects = [...projectRows.querySelectorAll(".generator-project")].map(row => ({
        name: row.children[0].value.trim(),
        prefix: row.children[1].value.trim(),
        baseDate: row.children[2].value
      })).filter(project => project.name && project.prefix && project.baseDate);
      const types = [...typeSelect.selectedOptions].map(option => option.value);
      if(!projects.length || !types.length) {
        status.textContent = "Add at least one complete project and select one item type.";
        return;
      }
      const generated = globalThis.polarionItemGenerator.generate({
        template: model,
        projects,
        types,
        itemsPerProject: Number(countInput.value),
        variation: Number(variationInput.value),
        seedText: seedInput.value.trim() || "Generated Polarion work item."
      });
      results.replaceChildren();
      generated.forEach(entry => {
        const generatedItem = entry.document.item.data;
        const card = element("article", "generator-result");
        card.dataset.projectIndex = String(entry.projectIndex);
        const heading = element("h3", "", generatedItem.attributes.id + " · " + generatedItem.attributes.type);
        const metadata = element("p", "", generatedItem.relationships.project.data.id + " · updated " + generatedItem.attributes.updated);
        const buttons = element("div", "generator-result-actions");
        projectSlots.forEach((slot, slotIndex) => {
          const load = element("button", "", "Load → " + (slotIndex + 1));
          load.type = "button";
          load.dataset.loadSlot = String(slotIndex);
          load.title = "Load into " + slot.label;
          load.addEventListener("click", () => globalThis.polarionComparison.setProject(slotIndex, entry.document, generatedItem.attributes.id));
          buttons.append(load);
        });
        const download = element("button", "", "Download JSON");
        download.type = "button";
        download.addEventListener("click", () => downloadDocument(entry.document));
        buttons.append(download);
        card.append(heading, metadata, buttons);
        results.append(card);
      });
      globalThis.polarionGeneratedItems = generated;
      status.textContent = generated.length + " items generated across " + projects.length + " projects";
    });

    content.append(introduction, projectSection, settings, actions, results);
    return content;
  };

  const makeJSON = () => element("pre", "json-view", JSON.stringify(model, null, 2));

  const taskbar = element("nav", "desktop-taskbar");
  taskbar.setAttribute("aria-label", "Viewport bar");
  const launchers = element("div", "taskbar-launchers");
  const viewportButtons = element("div", "taskbar-windows");
  const identity = element("div", "taskbar-identity");
  identity.append(
    element("span", "name", "Polarion"),
    " · ",
    link("source model", "../../../roadmap/PRUN_BL-11.polarion.json"),
    " · ",
    link("example JSONs", "./examples/")
  );
  launchers.append(viewportButtons);
  taskbar.append(launchers, identity);

  const desktop = main;
  const viewportNodes = new Map();
  let viewportZ = 20;
  let attachViewport;
  let attachTaskbar;

  const updateViewportBar = () => {
    document.querySelectorAll("[data-taskbar-window]").forEach(button => {
      const viewport = viewportNodes.get(button.dataset.taskbarWindow);
      button.classList.toggle("is-active", viewport?.classList.contains("is-active"));
      button.classList.toggle("is-minimized", viewport?.classList.contains("is-minimized"));
      button.classList.toggle("is-closed", viewport?.classList.contains("is-closed"));
    });
  };

  const activateViewport = viewport => {
    if(!viewport || viewport.classList.contains("is-closed")) return;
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
    button.title = (maximized ? "Restore " : "Maximize ") + viewport.dataset.windowTitle;
    button.setAttribute("aria-label", button.title);
    activateViewport(viewport);
  };

  attachViewport = viewport => {
    const titlebar = viewport.querySelector(".window-titlebar");

    viewport.addEventListener("pointerdown", event => {
      activateViewport(viewport);
      if(0 === event.button) document.body.classList.add("viewport-pointer-down");
    });

    titlebar.addEventListener("dblclick", event => {
      if(event.target.closest("button")) return;
      setViewportMaximized(viewport, !viewport.classList.contains("is-maximized"));
    });

    titlebar.addEventListener("pointerdown", event => {
      if(0 !== event.button || event.target.closest("button") || viewport.classList.contains("is-maximized")) return;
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
        viewport.style.left = Math.round(left) + "px";
        viewport.style.top = Math.round(top) + "px";
        viewport.style.right = "auto";
        viewport.style.bottom = "auto";
      };
      const finish = finishEvent => {
        titlebar.removeEventListener("pointermove", move);
        titlebar.removeEventListener("pointerup", finish);
        titlebar.removeEventListener("pointercancel", finish);
        if(titlebar.hasPointerCapture(finishEvent.pointerId)) titlebar.releasePointerCapture(finishEvent.pointerId);
      };
      titlebar.addEventListener("pointermove", move);
      titlebar.addEventListener("pointerup", finish);
      titlebar.addEventListener("pointercancel", finish);
      event.preventDefault();
    });

    viewport.querySelectorAll("[data-window-command]").forEach(button => {
      button.addEventListener("click", () => {
        const command = button.dataset.windowCommand;
        if("maximize" === command) {
          setViewportMaximized(viewport, !viewport.classList.contains("is-maximized"));
          return;
        }
        if("minimize" === command) {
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

  attachTaskbar = button => {
    button.addEventListener("click", () => {
      const viewport = viewportNodes.get(button.dataset.taskbarWindow);
      if(viewport.classList.contains("is-closed") || viewport.classList.contains("is-minimized")) {
        viewport.classList.remove("is-closed", "is-minimized");
        activateViewport(viewport);
        return;
      }
      if(viewport.classList.contains("is-active")) {
        viewport.classList.add("is-minimized");
        viewport.classList.remove("is-maximized", "is-active");
        updateViewportBar();
        return;
      }
      activateViewport(viewport);
    });
  };

  const addViewport = (id, title, content, initiallyClosed = false) => {
    const viewport = element("section", "sgui-window");
    const titlebar = element("header", "window-titlebar");
    const tools = element("span", "window-tools");
    const client = element("div", "window-client");
    viewport.dataset.windowId = id;
    viewport.dataset.windowTitle = title;
    viewport.setAttribute("aria-label", title + " viewport");
    viewport.classList.toggle("is-closed", initiallyClosed);
    titlebar.append(element("span", "window-title", title), tools);
    [["minimize", "—", "Minimize"], ["maximize", "□", "Maximize"], ["close", "×", "Close"]].forEach(([command, glyph, label]) => {
      const button = element("button", "window-control" + ("close" === command ? " window-close" : ""), glyph);
      button.type = "button";
      button.dataset.windowCommand = command;
      button.title = label + " " + title;
      button.setAttribute("aria-label", button.title);
      tools.append(button);
    });
    client.append(content);
    viewport.append(titlebar, client);
    main.append(viewport);

    const button = element("button", "taskbar-window", title);
    button.type = "button";
    button.title = title;
    button.dataset.taskbarWindow = id;
    viewportButtons.append(button);

    viewportNodes.set(id, viewport);
    attachViewport(viewport);
    attachTaskbar(button);
    return viewport;
  };

  addViewport("overview", "Work item", makeOverview());
  addViewport("relationships", "Relationships (" + relationships.length + ")", makeRelationships(), innerWidth <= 760);
  addViewport("fields", "Project comparison (" + attributes.length + " fields)", makeFields());
  addViewport("types", "Type options (" + typeOptions.length + ")", makeTypeOptions(), true);
  addViewport("json", "Raw JSON", makeJSON(), true);
  addViewport("generator", "JSON generator", makeGenerator(), true);
  detailContent.append(element("p", "model-empty", "Select any populated comparison cell to inspect it here."));
  detailViewport = addViewport("detail", "Cell details", detailContent, true);

  document.body.append(taskbar);
  ["pointerup", "pointercancel", "blur"].forEach(type => window.addEventListener(type, () => document.body.classList.remove("viewport-pointer-down"), true));
  window.addEventListener("pointermove", event => {
    if(!event.buttons) document.body.classList.remove("viewport-pointer-down");
  });

  activateViewport(viewportNodes.get("fields"));
  updateViewportBar();
})();

