"use strict";

globalThis.polarionItemGenerator = (() => {
  const randomUint = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const randomInt = (minimum, maximum) => minimum + randomUint() % (maximum - minimum + 1);
  const choose = values => values[randomInt(0, values.length - 1)];
  const chance = percentage => randomInt(0, 99) < percentage;
  const shiftDate = (value, days) => new Date(new Date(value).getTime() + days * 86400000).toISOString();
  const fieldLabel = name => name.replace(/^fld_/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ");

  const substitutions = {
    controller: ["service", "module", "worker"],
    validates: ["checks", "normalizes", "filters"],
    input: ["request", "sample", "payload"],
    returns: ["publishes", "stores", "reports"],
    current: ["latest", "cached", "verified"],
    system: ["flight", "runtime", "device"],
    state: ["status", "result", "condition"]
  };

  const deformText = (source, variation) => {
    const changed = String(source).trim().split(/\s+/).map(word => {
      const key = word.toLocaleLowerCase().replace(/[^a-z]/g, "");
      const replacement = substitutions[key];
      if(!replacement || !chance(variation)) return word;
      const punctuation = word.match(/[^a-z]+$/i)?.[0] || "";
      return choose(replacement) + punctuation;
    }).join(" ");
    const suffix = choose([
      "The result is traceable to the selected component.",
      "Invalid values are rejected before state changes.",
      "The operation records enough context for verification.",
      "The caller receives an explicit success or failure outcome."
    ]);
    return changed + (chance(Math.round(variation / 2)) ? " " + suffix : "");
  };

  const tableValue = (name, context) => ({
    type: "text/html",
    value: `<table><tr><th>Field</th><th>Value</th></tr><tr><td>${fieldLabel(name)}</td><td>${context.id}</td></tr><tr><td>Variant</td><td>${context.variant}</td></tr></table>`
  });

  const valueFor = (name, source, context) => {
    if("boolean" === typeof source) return chance(50);
    if("number" === typeof source) return randomInt(1, 99);
    if(Array.isArray(source)) return [{ role: "ref_src", uri: `https://git.example/${context.project.name}/${context.id}` }];
    if(source && "object" === typeof source && "type" in source && "value" in source) {
      if("text/html" === source.type)
        return /parameters|returns|globals|errors|inputs|outputs/i.test(name)
          ? tableValue(name, context)
          : { type: "text/html", value: `<p>${deformText(context.seedText, context.variation)}</p>` };
      return { type: source.type, value: deformText(context.seedText, context.variation) };
    }
    if(/URL$/i.test(name)) return `https://example.invalid/${context.project.name}/${context.id}/${name}`;
    if("fld_component" === name) return choose(["comp_HRFSO", "comp_BOOT_APP0", "comp_FS_CORE0", "comp_XBD0"]);
    if("fld_scope" === name) return choose(["scope_nonAPI", "scope_appCall", "scope_library"]);
    if(/^fld_(chk|PDI_)|Criteria|unique|oneShall|positive|functionality|traceability|fulfills|verifiable|compatible|returns|timing|partitioning|algorithms|consistent|deactivatable/i.test(name))
      return choose(["enu_chkPass", "enu_chkFail", "enu_chkNA"]);
    if("fld_sequence" === name) return randomInt(1, 99);
    return deformText(fieldLabel(name) + ": " + context.seedText, context.variation);
  };

  const fieldsByType = {
    wi_API: ["fld_component", "fld_helpURL", "fld_prototype", "fld_parameters", "fld_returnValues", "fld_globals", "fld_staticGlobals", "fld_errors", "fld_scope", "fld_sourceFile", "fld_chkcorrect", "fld_chkprototype", "fld_chkparameters", "fld_chkreturns", "fld_reuse"],
    wi_testCase: ["fld_component", "fld_helpURL", "fld_dlTestStepsURL", "fld_ulTestStepsURL", "fld_dlTraceabilityTableURL", "fld_ulTraceabilityTableURL", "fld_testCaseLevel", "fld_inputDataTypeAndValue", "fld_inputs", "fld_outputs", "fld_expectedResults", "fld_passFailCriteria", "fld_initialCondition", "fld_reuse"],
    wi_testProcedure: ["fld_component", "fld_helpURL", "fld_parameters", "fld_inputs", "fld_outputs", "fld_expectedResults", "fld_passFailCriteria", "fld_initialCondition"],
    wi_testResult: ["fld_component", "fld_additionalDetails", "fld_testingComments", "fld_expectedResults", "fld_passFailCriteria"],
    wi_lowLevelReq: ["fld_component", "fld_helpURL", "fld_sequence", "fld_srcAnnotation", "fld_unique", "fld_oneShall", "fld_positive", "fld_functionality", "fld_traceability", "fld_fulfills", "fld_in_out", "fld_verifiable", "fld_compatible", "fld_returns", "fld_timing", "fld_partitioning", "fld_algorithms", "fld_complyWithStandard", "fld_timing_just", "fld_partitioning_just"],
    wi_highLevelReq: ["fld_component", "fld_helpURL", "fld_annotation", "fld_hlrType", "fld_unique", "fld_oneShall", "fld_positive", "fld_functionality", "fld_traceability", "fld_fulfills", "fld_verifiable", "fld_compatible"],
    wi_sourceCode: ["fld_component", "fld_helpURL", "fld_sourceFile", "fld_srcAnnotation", "fld_sequence", "fld_derived", "fld_derivedJustification"],
    wi_testcase_checklist: ["fld_component", "fld_boundary", "fld_minMaxInputs", "fld_twoInputValues", "fld_effects", "fld_minMaxOutputs", "fld_twoOutputValues", "fld_inputsIndependent", "fld_robustnessChkList", "fld_integerInflections", "fld_floatInflections", "fld_outputsIndependent", "fld_initialConditions", "fld_fullyVerified"],
    wi_problemReport: ["fld_component", "fld_additionalDetails", "fld_errors", "fld_testingComments", "fld_helpURL"],
    wi_hazard: ["fld_component", "fld_additionalDetails", "fld_robustness", "fld_testingComments", "fld_helpURL"]
  };

  const makeItem = (template, project, type, itemIndex, variation, seedText) => {
    const jitter = Math.max(1, Math.round(variation / 8));
    const overlapOffsets = [-jitter, 0, jitter];
    const updated = shiftDate(project.baseDate, overlapOffsets[itemIndex % overlapOffsets.length] + randomInt(-1, 1));
    const created = shiftDate(updated, -randomInt(15, 180));
    const id = project.prefix + "-" + (100 + itemIndex * 10 + randomInt(1, 9));
    const variant = randomInt(1, 9999);
    const context = { project, id, variant, variation, seedText };
    const templateAttributes = template.item.data.attributes;
    const requiredFields = fieldsByType[type] || ["fld_component", "fld_additionalDetails", "fld_helpURL"];
    const optionalFields = Object.keys(templateAttributes)
      .filter(name => name.startsWith("fld_") && !requiredFields.includes(name))
      .filter(() => chance(Math.round(variation / 5)));
    const selectedFields = [...new Set([...requiredFields, ...optionalFields])];
    const attributes = {
      id,
      type,
      title: choose(["Validate control state", "Publish status frame", "Read sensor sample", "Check runtime boundary"]) + " · " + id,
      description: { type: "text/html", value: `<p>${deformText(seedText, variation)}</p>` },
      hyperlinks: [{ role: "ref_src", uri: `https://git.example/${project.name}/${id}` }],
      severity: choose(["normal", "major", "critical"]),
      priority: choose(["30.0", "50.0", "70.0", "90.0"]),
      status: choose(["draft", "in_review", "reviewed", "approved"]),
      created,
      updated
    };
    selectedFields.forEach(name => {
      if(Object.hasOwn(templateAttributes, name)) attributes[name] = valueFor(name, templateAttributes[name], context);
    });
    return {
      item: {
        links: { self: `https://polarion.example/${project.name}/${id}` },
        data: {
          type: "workitems",
          id: project.name + "/" + id,
          attributes,
          relationships: {
            project: { data: { type: "projects", id: project.name } },
            author: { data: { type: "users", id: "generator" } },
            assignee: { data: [{ type: "users", id: project.prefix.toLocaleLowerCase() + "_owner" }] },
            fld_category: { data: { type: "categories", id: project.name + "/generated" } },
            fld_verifier: { data: { type: "users", id: project.prefix.toLocaleLowerCase() + "_verifier" } }
          },
          links: {
            self: `https://polarion.example/${project.name}/${id}`,
            portal: `https://polarion.example/#/project/${project.name}/workitem?id=${id}`
          }
        }
      }
    };
  };

  const generate = ({ template, projects, types, itemsPerProject, variation, seedText }) =>
    projects.flatMap((project, projectIndex) => Array.from({ length: itemsPerProject }, (_, itemIndex) => ({
      projectIndex,
      document: makeItem(template, project, types[itemIndex % types.length], itemIndex, variation, seedText)
    })));

  return { generate };
})();
