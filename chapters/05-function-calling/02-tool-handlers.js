// Chapter 5 — Function Calling
// Listing: Tool handler implementations + handler map
// Run: node chapters/05-function-calling/02-tool-handlers.js (runs a quick smoke test)

export function executeCalculate({ expression }) {
  // Safety: only allow numbers, operators, parentheses, and whitespace
  if (!/^[\d\s+\-*/().]+$/.test(expression)) {
    return { error: "Invalid expression. Only numbers and +, -, *, /, (), . are allowed." };
  }
  try {
    const result = new Function(`return (${expression})`)();
    if (!Number.isFinite(result)) {
      return { error: "Expression resulted in Infinity or NaN" };
    }
    return { result: Number.isInteger(result) ? result : parseFloat(result.toFixed(10)) };
  } catch (err) {
    return { error: `Evaluation failed: ${err.message}` };
  }
}

export function executeGetCurrentTime({ timezone = "UTC" }) {
  try {
    const now = new Date();
    const formatted = now.toLocaleString("en-US", {
      timeZone: timezone,
      dateStyle: "full",
      timeStyle: "long",
    });
    return { timezone, datetime: now.toISOString(), formatted };
  } catch (err) {
    return { error: `Invalid timezone: ${timezone}` };
  }
}

export function executeGetWeather({ city, units = "fahrenheit" }) {
  // Mock implementation — in production, call a real weather API
  const mockData = {
    "san francisco": { temp_f: 62, temp_c: 17, conditions: "Foggy", humidity: 78 },
    "new york": { temp_f: 75, temp_c: 24, conditions: "Partly cloudy", humidity: 55 },
    "london": { temp_f: 59, temp_c: 15, conditions: "Overcast", humidity: 82 },
    "tokyo": { temp_f: 80, temp_c: 27, conditions: "Clear", humidity: 60 },
  };

  const data = mockData[city.toLowerCase()];
  if (!data) {
    return { error: `No weather data available for "${city}"` };
  }

  const temp = units === "celsius" ? `${data.temp_c}°C` : `${data.temp_f}°F`;
  return { city, temperature: temp, conditions: data.conditions, humidity: `${data.humidity}%` };
}

export const toolHandlers = {
  calculate: executeCalculate,
  get_current_time: executeGetCurrentTime,
  get_weather: executeGetWeather,
};

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(executeCalculate({ expression: "47 * 89 + 12" }));
  console.log(executeGetCurrentTime({ timezone: "Asia/Tokyo" }));
  console.log(executeGetWeather({ city: "London", units: "celsius" }));
}
