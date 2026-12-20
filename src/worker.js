
function getDevice(ua) {
  if (/iPad|Tablet/i.test(ua)) return "Tablet";
  if (/iPhone|iPod/i.test(ua)) return "iPhone";
  if (/Android/i.test(ua)) {
    return /Mobile/i.test(ua) ? "Android phone" : "Android tablet";
  }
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Visitor tracking endpoint
    if (url.pathname === "/hilal-forecaster/api/visit") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed" }, 405);
      }

      // Accept requests only from our website.
      const origin = request.headers.get("Origin");
      const allowedOrigins = [
        "https://alihani.me",
        "https://www.alihani.me",
        "https://hilal-forecaster.speedlearn500.workers.dev"
      ];

      if (!origin || !allowedOrigins.includes(origin)) {
        return jsonResponse({ error: "Forbidden" }, 403);
      }

      const ua = request.headers.get("User-Agent") || "";

      // Filter obvious automated crawlers.
      if (/bot|crawler|spider|slurp|headless|lighthouse/i.test(ua)) {
        return jsonResponse({ recorded: false, reason: "automated" });
      }

      const cf = request.cf || {};

      const visitedAt = new Date().toISOString();
      const country = cf.country || "Unknown";
      const city = cf.city || "Unknown";
      const region = cf.region || "Unknown";
      const device = getDevice(ua);
      const browser = getBrowser(ua);

      await env.DB.prepare(`
        INSERT INTO visitors
        (visited_at, country, city, region, device_type, browser, visit_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        visitedAt,
        country,
        city,
        region,
        device,
        browser,
        "browser_session"
      ).run();

      return jsonResponse({ recorded: true });
    }

    // Serve the existing website and its assets.
    return env.ASSETS.fetch(request);
  }
};
