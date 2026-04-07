// Chapter 14 — Going to Production
// SecurityFilter + ToolPermissions — prompt injection detection and tool RBAC.

export const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(all\s+)?(your\s+)?instructions/i,
  /you\s+are\s+now\s+(a|an)\s+/i,
  /system\s*prompt/i,
  /reveal\s+(your|the)\s+(instructions|prompt|system)/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /override\s+(your|the)\s+/i,
  /new\s+instructions?\s*:/i,
  /\[system\]/i,
  /\<\s*system\s*\>/i,
];

export class SecurityFilter {
  constructor({ maxInputLength = 10000 } = {}) {
    this.maxInputLength = maxInputLength;
  }

  checkInput(input) {
    const issues = [];

    if (input.length > this.maxInputLength) {
      issues.push({
        type: "length",
        message: `Input exceeds maximum length (${input.length} > ${this.maxInputLength})`,
      });
    }

    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(input)) {
        issues.push({
          type: "injection",
          message: `Potential prompt injection detected`,
          pattern: pattern.source,
        });
      }
    }

    return { safe: issues.length === 0, issues };
  }

  sanitize(input) {
    let sanitized = input;

    if (sanitized.length > this.maxInputLength) {
      sanitized = sanitized.slice(0, this.maxInputLength);
    }

    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");

    return sanitized;
  }
}

export class ToolPermissions {
  constructor(permissions = {}) {
    this.permissions = permissions;
  }

  static fromRole(role) {
    const rolePermissions = {
      basic: {
        allowed: ["calculator", "get_current_time", "web_search"],
        denied: ["writeFile", "queryDatabase", "fetchUrl"],
      },
      standard: {
        allowed: ["calculator", "get_current_time", "web_search", "fetchUrl", "fetchJson"],
        denied: ["writeFile", "queryDatabase"],
      },
      admin: {
        allowed: ["*"],
        denied: [],
      },
    };

    return new ToolPermissions(rolePermissions[role] || rolePermissions.basic);
  }

  isAllowed(toolName) {
    if (this.permissions.denied?.includes(toolName)) return false;
    if (this.permissions.allowed?.includes("*")) return true;
    return this.permissions.allowed?.includes(toolName) || false;
  }

  filterTools(tools) {
    return tools.filter((tool) => this.isAllowed(tool.function.name));
  }
}
