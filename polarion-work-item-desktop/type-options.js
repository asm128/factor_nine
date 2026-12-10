"use strict";

globalThis.polarionTypeOptions = [
  { "value": "wi_API", "family": "API", "classifiers": ["api"], "markers": ["_API_"] },
  { "value": "wi_testCase", "family": "testCase", "classifiers": ["hltc", "lltc"], "markers": ["_HLTC_", "_LLTC_"] },
  { "value": "wi_testProcedure", "family": "testProcedure", "classifiers": ["hltp", "lltp"], "markers": ["_HLTP_", "_LLTP_"] },
  { "value": "wi_testResult", "family": "testResult", "classifiers": ["tr"], "markers": ["_TR_"] },
  { "value": "wi_lowLevelReq", "family": "lowLevelReq", "classifiers": ["llr"], "markers": ["_LLR_"] },
  { "value": "wi_highLevelReq", "family": "highLevelReq", "classifiers": ["hlr"], "markers": ["_HLR_"] },
  { "value": "wi_sourceCode", "family": "sourceCode", "classifiers": ["sc"], "markers": [".c"] },
  { "value": "wi_testcase_checklist", "family": "testcase_checklist", "classifiers": ["cl"], "markers": ["Checklist"] },
  { "value": "wi_problemReport", "family": "problemReport", "classifiers": ["pr"], "markers": ["Report"] },
  { "value": "wi_hazard", "family": "hazard", "classifiers": ["hz"], "markers": ["Hazard"] }
];
