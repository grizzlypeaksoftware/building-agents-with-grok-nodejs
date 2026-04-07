// Chapter 5 — Function Calling
// Listing: Tool schemas — calculator, get_current_time, get_weather
// These are the schemas used throughout the chapter.
// Run: node chapters/05-function-calling/01-tool-schemas.js (just prints them)

export const calculatorTool = {
  type: "function",
  function: {
    name: "calculate",
    description:
      "Evaluate a mathematical expression. Supports +, -, *, /, ** (power), parentheses.",
    parameters: {
      type: "object",
      properties: {
        expression: {
          type: "string",
          description: "The math expression to evaluate, e.g. '(5 + 3) * 2'",
        },
      },
      required: ["expression"],
    },
  },
};

export const getCurrentTimeTool = {
  type: "function",
  function: {
    name: "get_current_time",
    description:
      "Get the current date and time in a specified timezone. Returns ISO 8601 format.",
    parameters: {
      type: "object",
      properties: {
        timezone: {
          type: "string",
          description:
            "IANA timezone string, e.g. 'America/New_York', 'Europe/London', 'Asia/Tokyo'. Defaults to UTC.",
          default: "UTC",
        },
      },
      required: [],
    },
  },
};

export const getWeatherTool = {
  type: "function",
  function: {
    name: "get_weather",
    description:
      "Get the current weather for a city. Returns temperature (Fahrenheit), conditions, and humidity.",
    parameters: {
      type: "object",
      properties: {
        city: {
          type: "string",
          description: "City name, e.g. 'San Francisco', 'London', 'Tokyo'",
        },
        units: {
          type: "string",
          enum: ["fahrenheit", "celsius"],
          description: "Temperature units. Defaults to fahrenheit.",
          default: "fahrenheit",
        },
      },
      required: ["city"],
    },
  },
};

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify([calculatorTool, getCurrentTimeTool, getWeatherTool], null, 2));
}
