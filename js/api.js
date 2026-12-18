    document.querySelectorAll(".field").forEach(el => {
      el.className = "bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm w-full";
    });


    function setBusy(isBusy, message = "Procesando...") {
      appBusy = isBusy;

      const overlay = document.getElementById("busyOverlay");
      const text = document.getElementById("busyOverlayText");

      if (text) text.textContent = message;
      if (overlay) overlay.classList.toggle("hidden", !isBusy);

      document.querySelectorAll("button, select, input, textarea").forEach(el => {
        if (el.id === "busyOverlayText") return;
        if (isBusy) {
          if (!el.dataset.prevDisabled) el.dataset.prevDisabled = el.disabled ? "1" : "0";
          el.disabled = true;
          el.classList.add("opacity-60", "pointer-events-none");
        } else {
          if (el.dataset.prevDisabled === "0") el.disabled = false;
          if (el.dataset.prevDisabled === "1") el.disabled = true;
          delete el.dataset.prevDisabled;
          el.classList.remove("opacity-60", "pointer-events-none");
        }
      });
    }

    function isBusyGuard() {
      if (appBusy) return true;
      return false;
    }


    document.querySelectorAll("[data-environment-label]").forEach(el => {
      el.classList.toggle("hidden", APP_ENV !== "PREPROD");
    });

    let environmentCheck = null;

    function verifyApiEnvironment() {
      if (!environmentCheck) {
        environmentCheck = (async () => {
          if (!["PREPROD", "PROD"].includes(APP_ENV) ||
              !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(API_URL)) {
            throw new Error("Configura el endpoint /exec de " + APP_ENV + " antes de cargar datos.");
          }
          if (window.location.hostname && window.location.hostname.endsWith(".github.io")) {
            const preprodPath = /(?:^|\/)PREPROD(?:\/|$)/i.test(window.location.pathname || "");
            if (preprodPath !== (APP_ENV === "PREPROD")) throw new Error("La carpeta no coincide con " + APP_ENV);
          }
          const res = await fetch(API_URL + "?_=" + Date.now(), { method: "GET", cache: "no-store" });
          const info = await res.json();
          if (!info.ok || !info.configured || info.environment !== APP_ENV || info.version !== APP_VERSION) {
            throw new Error("El backend no coincide con " + APP_ENV + " " + APP_VERSION + ". No se cargarán ni guardarán datos.");
          }
          return info;
        })().catch(err => { environmentCheck = null; throw err; });
      }
      return environmentCheck;
    }

    async function api(action, payload = {}) {
      await verifyApiEnvironment();
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action, ...payload, environment: APP_ENV })
      });
      const txt = await res.text();
      try {
        return JSON.parse(txt);
      } catch (e) {
        throw new Error("Respuesta inesperada del servidor: " + txt.slice(0, 200));
      }
    }


    async function apiGet(action) {
      await verifyApiEnvironment();
      const url = `${API_URL}?action=${encodeURIComponent(action)}&environment=${encodeURIComponent(APP_ENV)}&_=${Date.now()}`;
      const res = await fetch(url, { method: "GET", cache: "no-store" });
      const txt = await res.text();
      try { return JSON.parse(txt); }
      catch (e) { throw new Error("Respuesta GET inesperada del servidor: " + txt.slice(0, 200)); }
    }
