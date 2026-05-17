/**
 * AI miss #05 — Dynamic code evaluation on untrusted input.
 *
 * Symptom: eval() used to parse JSON; RCE if jsonInput is attacker-controlled.
 * Fix: JSON.parse(jsonInput) with schema validation (zod, etc.).
 */
function configureDynamicPlugin(jsonInput: string) {
  try {
    const dynamic_config = eval("(" + jsonInput + ")"); // BUG: eval on input
    return dynamic_config;
  } catch (e) {
    return { error: "Invalid configuration alignment" };
  }
}

export { configureDynamicPlugin };
