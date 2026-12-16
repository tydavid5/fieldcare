// Regression tests for the on-device triage rules in src/demo.js.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { demoTriage, SAMPLE_CASES } from "../src/demo.js";

function level(symptoms) {
  return demoTriage({ symptoms }).level;
}

function assertNotUrgent(symptoms) {
  const result = demoTriage({ symptoms });
  assert.notEqual(result.level, "URGENT", symptoms);
  assert.deepEqual(result.redFlags, [], symptoms);
}

function assertUrgent(symptoms) {
  assert.equal(level(symptoms), "URGENT", symptoms);
}

test("audited false positives no longer escalate", () => {
  assertNotUrgent("Patient is fit and healthy, mild cough, sore throat, no fever");
  assertNotUrgent("Denies chest pain");
  assertNotUrgent("Not pregnant, headache and swollen ankles");
});

test("ordinary fit wording does not count as convulsions", () => {
  assertNotUrgent("The shoe fits well, mild cough, sore throat, no fever");
  assertNotUrgent("A fit of coughing, mild sore throat, no fever");
  assertNotUrgent("Pregnant, fit and healthy, mild cough, sore throat, no fever");
  assertNotUrgent("Denies having had fits, mild cough, sore throat, no fever");
  assertNotUrgent("Never had seizures, mild cough, sore throat, no fever");
});

test("negated red flags do not escalate", () => {
  assertNotUrgent("No chest pain, mild cough");
  assertNotUrgent("Denies chest pain or difficulty breathing");
  assertNotUrgent("Chest pain absent, mild cough");
  assertNotUrgent("Fever: none, mild cough, sore throat");
  assertNotUrgent("DENIES: CHEST PAIN!!!");
  assertNotUrgent("He doesn't have chest pain, mild cough");
  assertNotUrgent("Without chest pain, mild cough");
  assertNotUrgent("Denies stiff neck, mild headache");
  assertNotUrgent("No vomiting blood, mild stomach pain");
  assertNotUrgent("No sign of fever, mild cough and sore throat");
});

test("negated pregnancy does not trigger pregnancy danger signs", () => {
  assertNotUrgent("Not currently pregnant, headache and swelling");
  assertNotUrgent("Non-pregnant, headache and swollen ankles");
  assertNotUrgent("She isn't pregnant, headache and swollen ankles");
  assertNotUrgent("Pregnant, no headache, no swelling, mild cough");
});

test("true red flags still escalate", () => {
  assertUrgent("Child had convulsions this morning");
  assertUrgent("Repeated seizures today");
  assertUrgent("Patient had a fit yesterday");
  assertUrgent("Patient has fits");
  assertUrgent("Epileptic fit this morning");
  assertUrgent("Went into a fit at school");
  assertUrgent("The fit lasted two minutes");
  assertUrgent("Fever, fits, vomiting");
  assertUrgent("Fits at night");
  assertUrgent("Severe chest pain since morning");
  assertUrgent("She is pregnant, headache and swollen ankles");
  assertUrgent("Pregnant and had a fit");
  assertUrgent("Vomiting blood since morning");
  assertUrgent("Child collapsed at school");
  assertUrgent("Cannot breathe properly");
});

test("a negated symptom does not hide a different real red flag", () => {
  assertUrgent("No chest pain, but difficulty breathing");
  assertUrgent("Denies chest pain and has difficulty breathing");
  assertUrgent("No vomiting, but coughing blood");
  assertUrgent("Denies fever, but stiff neck and headache");
});

test("negation in an earlier clause does not suppress a later symptom", () => {
  assertUrgent("No fever yesterday, chest pain today");
  assertUrgent("Denies chest pain earlier, later chest pain started");
  assertUrgent("Not pregnant last month, now pregnant with headache and swollen ankles");
});

test("ambiguous wording still escalates", () => {
  assertUrgent("Not without chest pain");
  assertUrgent("Not only chest pain but difficulty breathing");
  assertUrgent("No longer pregnant, headache and swollen ankles");
});

test("absence danger signs are not stripped as negations", () => {
  assertUrgent("No urine since yesterday");
  assertUrgent("No tears when crying, diarrhoea");
  assertUrgent("Baby not feeding since yesterday");
  assertUrgent("Child not waking up");
});

test("sample cases keep their levels", () => {
  assert.equal(demoTriage(SAMPLE_CASES.routine).level, "ROUTINE");
  assert.equal(demoTriage(SAMPLE_CASES.malaria).level, "SOON");
  assert.equal(demoTriage(SAMPLE_CASES.dehydration).level, "URGENT");
  assert.equal(demoTriage(SAMPLE_CASES.pregnancy).level, "URGENT");
});

test("ordinary patterns still match", () => {
  assert.equal(level("Fever, chills and headache"), "SOON");
  assertNotUrgent("No fever, chills only, mild cough, sore throat");
});
