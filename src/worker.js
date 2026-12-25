
function getDevice(ua) {
  if (/iPad|Tablet/i.test(ua)) return "Tablet";
  if (/iPhone|iPod/i.test(ua)) return "iPhone";
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? "Android phone" : "Android tablet";
  if (/Windows NT/i.test(ua)) return "Windows desktop";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac";
  if (/Linux/i.test(ua)) return "Linux desktop";
  return "Unknown";
}

function getBrowser(ua) {
  if (/Edg\//i.test(ua)) return "Edge";
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/Firefox|FxiOS/i.test(ua)) return "Firefox";
  if (/CriOS/i.test(ua)) return "Chrome on iOS";
  if (/Chrome/i.test(ua)) return "Chrome";
  if (/Safari/i.test(ua)) return "Safari";
  return "Other";
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

const PREFIX = "/hilal-forecaster";
const COOKIE_NAME = "hilal_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

function allowedOrigin(request) {
  return [
    "https://alihani.me",
    "https://www.alihani.me",
    "https://hilal-forecaster.speedlearn500.workers.dev"
  ].includes(request.headers.get("Origin"));
}

function toBase64Url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value) {
  const normal = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normal + "=".repeat((4 - normal.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

async function getSigningKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function createSession(secret) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const key = await getSigningKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(String(expires))
  );
  return `${expires}.${toBase64Url(signature)}`;
}

async function verifySession(request, secret) {
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader.split(";")
    .map(part => part.trim())
    .find(part => part.startsWith(COOKIE_NAME + "="));

  if (!cookie) return false;

  try {
    const token = cookie.substring(COOKIE_NAME.length + 1);
    const [expires, signature] = token.split(".");
    const expiry = Number(expires);

    if (!Number.isFinite(expiry) || expiry < Date.now() / 1000) return false;

    return await crypto.subtle.verify(
      "HMAC",
      await getSigningKey(secret),
      fromBase64Url(signature),
      new TextEncoder().encode(expires)
    );
  } catch {
    return false;
  }
}

async function passwordMatches(input, expected) {
  const encoder = new TextEncoder();
  const a = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(input)));
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(expected)));

  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

function adminPage() {
  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hilal Forecaster | Admin</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0d1427;color:#edf1fa;font-family:system-ui,sans-serif}
main{max-width:1100px;margin:50px auto;padding:20px}
h1{margin-bottom:6px}
.muted{color:#9ba9c5}
.panel{background:#17223b;border:1px solid #2b3958;border-radius:14px;padding:22px;margin:18px 0}
input,button{font:inherit;border-radius:8px;padding:12px}
input{background:#0d1427;border:1px solid #435271;color:white;width:100%;margin:10px 0}
button{background:#d9bb70;color:#17223b;border:0;font-weight:700;cursor:pointer}
button.secondary{background:#293957;color:white}
#login{max-width:420px;margin:90px auto}
#error{color:#ff9a9a;min-height:24px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
.card{background:#202e4b;padding:20px;border-radius:12px}
.number{font-size:30px;font-weight:750;margin-top:8px}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;padding:12px;border-bottom:1px solid #34415d}
th{color:#b8c7e2}
.scroll{overflow-x:auto}
.columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.item{padding:7px 0;border-bottom:1px solid #34415d;display:flex;justify-content:space-between;gap:10px}
#dashboard{display:none}
@media(max-width:600px){main{margin:15px auto;padding:12px}}
</style>
</head>
<body>
<main>
<section id="login" class="panel">
<h1>Hilal Forecaster</h1>
<p class="muted">Private analytics dashboard</p>
<form id="loginForm">
<label for="password">Admin password</label>
<input id="password" type="password" required autocomplete="current-password">
<button type="submit">Log in</button>
</form>
<p id="error"></p>
</section>

<section id="dashboard">
<div style="display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap">
<div><h1>Analytics dashboard</h1><p class="muted">Hilal Forecaster visitor statistics. Each browser is counted once, on its first visit; bots are skipped.</p></div>
<button class="secondary" id="logout">Log out</button>
</div>
<div class="cards">
<div class="card"><div class="muted">All-time visitors</div><div class="number" id="total">...</div></div>
<div class="card"><div class="muted">New visitors today (UTC)</div><div class="number" id="today">...</div></div>
<div class="card"><div class="muted">Countries recorded</div><div class="number" id="countries">...</div></div>
</div>
<div class="panel"><h2>Visitor breakdown</h2><div class="columns">
<div><h3>Top 10 countries</h3><div id="countryList"></div></div>
<div><h3>Devices</h3><div id="deviceList"></div></div>
<div><h3>Browsers</h3><div id="browserList"></div></div>
</div></div>
<div class="panel"><h2>New visitors per day (last 30 days)</h2><div id="dailyList"></div></div>
<div class="panel">
<h2>Latest visitors</h2>
<button class="secondary" id="exportCSV">Download All Visitor Logs (CSV)</button>
<p class="muted">The latest 25 are shown below. Download the CSV for all records.</p>
<div class="scroll">
<table><thead><tr><th>Time (UTC)</th><th>City</th><th>Country</th><th>Device</th><th>Browser</th></tr></thead>
<tbody id="recent"></tbody></table>
</div></div>
<p class="muted" id="updated"></p>
</section>
</main>
<script>
const $ = id => document.getElementById(id);

function showLogin(message = "") {
  $("login").style.display = "block";
  $("dashboard").style.display = "none";
  $("error").textContent = message;
}

function showDashboard() {
  $("login").style.display = "none";
  $("dashboard").style.display = "block";
}

function addRows(target, items) {
  const el = $(target);
  el.replaceChildren();
  if (!items.length) {
    el.textContent = "No data yet.";
    return;
  }
  items.forEach(item => {
    const row = document.createElement("div");
    row.className = "item";
    const name = document.createElement("span");
    name.textContent = item.name || "Unknown";
    const count = document.createElement("strong");
    count.textContent = item.count;
    row.append(name, count);
    el.append(row);
  });
}

async function loadDashboard() {
  const response = await fetch("/hilal-forecaster/api/admin/stats");
  if (response.status === 401) {
    showLogin("Please log in.");
    return;
  }
  if (!response.ok) throw new Error("Could not load analytics.");
  const data = await response.json();

  $("total").textContent = data.total;
  $("today").textContent = data.today;
  $("countries").textContent = data.countryCount;
  addRows("countryList", data.countries);
  addRows("deviceList", data.devices);
  addRows("browserList", data.browsers);
  addRows("dailyList", data.daily);

  const tbody = $("recent");
  tbody.replaceChildren();
  data.recent.forEach(visit => {
    const tr = document.createElement("tr");
    [new Date(visit.visited_at).toLocaleString(undefined, { timeZone: "UTC" }), visit.city, visit.country,
     visit.device_type, visit.browser].forEach(value => {
      const td = document.createElement("td");
      td.textContent = value || "Unknown";
      tr.append(td);
    });
    tbody.append(tr);
  });
  $("updated").textContent = "Last updated: " + new Date().toLocaleString();
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  $("error").textContent = "Checking password...";
  try {
    const response = await fetch("/hilal-forecaster/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: $("password").value })
    });
    const data = await response.json();
    if (!response.ok) {
      showLogin(data.error || "Login failed.");
      return;
    }
    $("password").value = "";
    showDashboard();
    await loadDashboard();
  } catch {
    showLogin("Could not connect. Please try again.");
  }
});

$("exportCSV").addEventListener("click", () => {
  window.location.href = "/hilal-forecaster/api/admin/export";
});

$("logout").addEventListener("click", async () => {
  await fetch("/hilal-forecaster/api/admin/logout", { method: "POST" });
  showLogin("You have logged out.");
});

(async () => {
  try { await loadDashboard(); }
  catch { showLogin("Please log in to continue."); }
})();
</script>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === PREFIX + "/admin" || path === PREFIX + "/admin/") {
      return adminPage();
    }

    if (path === PREFIX + "/api/admin/login") {
      if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
      if (!allowedOrigin(request)) return jsonResponse({ error: "Forbidden" }, 403);
      if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
        return jsonResponse({ error: "Admin secrets are not configured." }, 500);
      }

      try {
        const body = await request.json();
        if (!await passwordMatches(String(body.password || ""), env.ADMIN_PASSWORD)) {
          return jsonResponse({ error: "Incorrect password." }, 401);
        }

        const token = await createSession(env.ADMIN_SESSION_SECRET);
        return new Response(JSON.stringify({ success: true }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
            "Set-Cookie": COOKIE_NAME + "=" + token +
              "; HttpOnly; Secure; SameSite=Strict; Path=" + PREFIX +
              "; Max-Age=" + SESSION_SECONDS
          }
        });
      } catch {
        return jsonResponse({ error: "Login failed." }, 400);
      }
    }

    if (path === PREFIX + "/api/admin/logout") {
      if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
      if (!allowedOrigin(request)) return jsonResponse({ error: "Forbidden" }, 403);
      return new Response(JSON.stringify({ success: true }), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": COOKIE_NAME + "=; HttpOnly; Secure; SameSite=Strict; Path=" +
            PREFIX + "; Max-Age=0"
        }
      });
    }

    if (path.startsWith(PREFIX + "/api/admin/")) {
      if (!env.ADMIN_SESSION_SECRET ||
          !await verifySession(request, env.ADMIN_SESSION_SECRET)) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }
      if (request.method !== "GET") return jsonResponse({ error: "Method not allowed" }, 405);

      if (path === PREFIX + "/api/admin/export") {
          const result = await env.DB.prepare(`
            SELECT id, visited_at, country, city, region,
                   device_type, browser, visit_type
            FROM visitors
            ORDER BY id DESC
          `).all();
        
          function csvCell(value) {
            let text = String(value ?? "");
        
            // Prevent spreadsheet formula injection.
            if (/^[=+\-@\t\r]/.test(text)) {
              text = "'" + text;
            }
        
            return '"' + text.replace(/"/g, '""') + '"';
          }
        
          const headers = [
            "ID",
            "Visited At",
            "Country",
            "City",
            "Region",
            "Device",
            "Browser",
            "Visit Type"
          ];
        
          const rows = result.results.map(visit => [
            visit.id,
            visit.visited_at,
            visit.country,
            visit.city,
            visit.region,
            visit.device_type,
            visit.browser,
            visit.visit_type
          ]);
        
          const csv = [
            headers,
            ...rows
          ].map(row => row.map(csvCell).join(",")).join("\r\n");
        
          return new Response("\uFEFF" + csv, {
            headers: {
              "Content-Type": "text/csv; charset=utf-8",
              "Content-Disposition": 'attachment; filename="hilal-forecaster-visitors.csv"',
              "Cache-Control": "no-store"
            }
          });
        }

      if (path === PREFIX + "/api/admin/stats") {
        const today = new Date().toISOString().slice(0, 10);
        const [total, todayResult, countryTotal, countries, devices, browsers, daily, recent] =
          await Promise.all([
            env.DB.prepare("SELECT COUNT(*) AS count FROM visitors").first(),
            env.DB.prepare("SELECT COUNT(*) AS count FROM visitors WHERE substr(visited_at, 1, 10) = ?").bind(today).first(),
            // Counted separately: the list below is only the top 10, so its length capped this number at 10.
            env.DB.prepare("SELECT COUNT(DISTINCT country) AS count FROM visitors WHERE country IS NOT NULL AND country <> 'Unknown'").first(),
            env.DB.prepare("SELECT country AS name, COUNT(*) AS count FROM visitors GROUP BY country ORDER BY count DESC LIMIT 10").all(),
            env.DB.prepare("SELECT device_type AS name, COUNT(*) AS count FROM visitors GROUP BY device_type ORDER BY count DESC").all(),
            env.DB.prepare("SELECT browser AS name, COUNT(*) AS count FROM visitors GROUP BY browser ORDER BY count DESC").all(),
            env.DB.prepare("SELECT substr(visited_at, 1, 10) AS name, COUNT(*) AS count FROM visitors WHERE visited_at >= datetime('now', '-30 days') GROUP BY substr(visited_at, 1, 10) ORDER BY name DESC").all(),
            env.DB.prepare("SELECT visited_at, city, country, device_type, browser FROM visitors ORDER BY id DESC LIMIT 25").all()
          ]);

        return jsonResponse({
          total: total.count,
          today: todayResult.count,
          countryCount: countryTotal.count,
          countries: countries.results,
          devices: devices.results,
          browsers: browsers.results,
          daily: daily.results,
          recent: recent.results
        });
      }
      return jsonResponse({ error: "Not found" }, 404);
    }

    if (path === PREFIX + "/api/visit") {
      if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
      if (!allowedOrigin(request)) return jsonResponse({ error: "Forbidden" }, 403);

      const ua = request.headers.get("User-Agent") || "";
      if (/bot|crawler|spider|slurp|headless|lighthouse/i.test(ua)) {
        return jsonResponse({ recorded: false, reason: "automated" });
      }

      const cf = request.cf || {};
      await env.DB.prepare(`
        INSERT INTO visitors
        (visited_at, country, city, region, device_type, browser, visit_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        new Date().toISOString(),
        cf.country || "Unknown",
        cf.city || "Unknown",
        cf.region || "Unknown",
        getDevice(ua),
        getBrowser(ua),
        "browser_session"
      ).run();

      return jsonResponse({ recorded: true });
    }

    return env.ASSETS.fetch(request);
  }
};
