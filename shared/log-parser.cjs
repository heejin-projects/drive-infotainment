/* One parser shared by the browser preview and the application. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LogParser = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const numeric = {Speed:"speed", Accel:"acceleration", Dist:"distance", EngTemp:"engineTemperature", FuelEff:"fuelEfficiency", GForce:"gForce"};
  function parse(log) {
    const raw = String(log ?? "");
    const parts = raw.trim().replace(/^\[/, "").replace(/\]$/, "").split("|");
    const issues = [];
    const time = (parts[0] || "").trim();
    const validShape = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(time);
    const ms = validShape ? Date.parse(time.replace(" ", "T") + "+09:00") : NaN;
    const validTime = Number.isFinite(ms) && new Date(ms + 9*3600000).toISOString().slice(0,19).replace("T"," ") === time;
    if (!validTime) issues.push("timestamp");
    const user = parts.length >= 4 ? parts[1].trim() || null : null;
    if (!user) issues.push("user");
    let level = parts.length >= 4 ? parts[2].trim().toUpperCase() : "UNKNOWN";
    if (level === "WARN") level = "WARNING";
    if (!["INFO","WARNING","ERROR","CRITICAL","DEBUG"].includes(level)) {level = "UNKNOWN"; issues.push("level");}
    const message = parts.length >= 4 ? parts.slice(3).join("|").trim() : raw;
    if (parts.length < 4) issues.push("format");
    const metrics = {}, fields = {};
    const pairs = [...message.matchAll(/([A-Za-z][A-Za-z0-9_]*)\s*=([\s\S]*?)(?=\s+[A-Za-z][A-Za-z0-9_]*\s*=|$)/g)];
    for (const [, key, text] of pairs) {
      const value = text.trim();
      fields[key] = value;
      if (numeric[key]) {
        const match = value.match(/^(-?\d+(?:\.\d+)?)(?=\s|G|$)/);
        metrics[numeric[key]] = match ? Number(match[1]) : null;
        if (!match) issues.push(key);
      } else if (key === "Location") {
        const match = value.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
        const lat = match ? Number(match[1]) : NaN, lng = match ? Number(match[2]) : NaN;
        metrics.location = Math.abs(lat)<=90 && Math.abs(lng)<=180 ? {lat,lng} : null;
        if (!metrics.location) issues.push(key);
      } else {
        const names = {Brake:"brake", Event:"event", Impact:"impact"};
        if (names[key]) metrics[names[key]] = value || null;
        if (!value) issues.push(key);
      }
    }
    return {timestamp:validTime ? ms : null, time:validTime ? time : null, user, level, message, metrics, fields, issues, raw};
  }
  function lines(text) {
    return String(text).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).map((log,i)=>({log,lineNumber:i+1})).filter(x=>x.log.trim());
  }
  return {parse, lines};
});
