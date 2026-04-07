// shared/prompt-template.js
// Reusable PromptTemplate class introduced in Chapter 4.

export class PromptTemplate {
  /**
   * Create a prompt template with {{variable}} placeholders.
   * @param {string} template - Template string with {{variable}} placeholders
   * @param {object} options - Optional defaults and validation
   */
  constructor(template, options = {}) {
    this.template = template;
    this.defaults = options.defaults || {};
    this.validators = options.validators || {};

    // Extract variable names from template
    this.variables = [...new Set(
      [...template.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1])
    )];
  }

  /**
   * Render the template with the given variables.
   */
  render(vars = {}) {
    const merged = { ...this.defaults, ...vars };

    const missing = this.variables.filter(
      (v) => merged[v] === undefined || merged[v] === null
    );
    if (missing.length > 0) {
      throw new Error(`Missing template variables: ${missing.join(", ")}`);
    }

    for (const [key, validator] of Object.entries(this.validators)) {
      if (merged[key] !== undefined) {
        const error = validator(merged[key]);
        if (error) {
          throw new Error(`Validation failed for '${key}': ${error}`);
        }
      }
    }

    let result = this.template;
    for (const [key, value] of Object.entries(merged)) {
      const placeholder = `{{${key}}}`;
      result = result.split(placeholder).join(String(value));
    }

    return result;
  }

  listVariables() {
    return [...this.variables];
  }

  partial(vars) {
    const rendered = this.render({
      ...Object.fromEntries(
        this.variables
          .filter((v) => vars[v] === undefined)
          .map((v) => [v, `{{${v}}}`])
      ),
      ...vars,
    });
    return new PromptTemplate(rendered, {
      defaults: this.defaults,
      validators: this.validators,
    });
  }
}

/**
 * Create a system + user message pair from templates.
 */
export function createMessages(systemTemplate, userTemplate, vars = {}) {
  const messages = [];

  if (systemTemplate) {
    const systemContent =
      systemTemplate instanceof PromptTemplate
        ? systemTemplate.render(vars)
        : systemTemplate;
    messages.push({ role: "system", content: systemContent });
  }

  const userContent =
    userTemplate instanceof PromptTemplate
      ? userTemplate.render(vars)
      : userTemplate;
  messages.push({ role: "user", content: userContent });

  return messages;
}
