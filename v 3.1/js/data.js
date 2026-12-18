    async function loadData(skipBusyGuard = false) {
      if (!skipBusyGuard && isBusyGuard()) return;
      if (!skipBusyGuard) setBusy(true, "Actualizando datos...");
      setStatus("Cargando datos...");
      try {
        const data = await api("getData");
        if (!data.ok) throw new Error(data.error || "Error desconocido");
        applyDataPayload(data);

        // Fuente autoritativa del bonus: se consulta SIEMPRE seasonbonus por separado.
        // Así evitamos depender de que getData y el despliegue del backend estén
        // perfectamente sincronizados. Si esta llamada falla, conservamos el
        // seasonBonus recibido en getData como fallback.
        try {
          const bonusData = await apiGet("getSeasonBonus");
          if (!bonusData || !bonusData.ok) throw new Error(bonusData?.error || "getSeasonBonus no disponible");
          const normalizedBonus = normalizeSeasonBonus(bonusData.seasonBonus || bonusData.seasonbonus || []);
          state.seasonBonus = normalizedBonus;
          state.seasonBonusAuthoritative = true;
          // Si el backend desplegado es el correcto, esta fila debe llegar aquí.
          // Se deja una traza clara en consola para futuras incidencias.
          console.info("seasonbonus cargado", { version: bonusData.version || "sin-version", count: normalizedBonus.length });
        } catch (bonusErr) {
          console.warn("No se pudo refrescar seasonbonus por separado; se usa el recibido en getData", bonusErr);
        }
        if (!state.seasonConfigError) await persistExpiredAutoConfirmations();
        renderAll();
        setStatus("Datos actualizados");
      } catch (err) {
        console.error(err);
        setStatus("Error cargando datos: " + err.message);
      } finally {
        if (!skipBusyGuard) setBusy(false);
      }
    }



    function applyDataPayload(data) {
      data = data || {};
      state.players = normalizePlayers(data.players || []);
      restoreLogin();
      state.matches = data.matches || [];
      state.logs = data.logs || [];
      state.history = normalizeHistory(data.history || []);
      state.venues = normalizeVenues(data.venues || []);
      state.seasons = normalizeSeasons(data.seasons || []);
      state.seasonBonus = normalizeSeasonBonus(data.seasonBonus || data.seasonbonus || []);
      state.seasonBonusAuthoritative = Array.isArray(data.seasonBonus) || Array.isArray(data.seasonbonus);
      state.seasonPlayers = normalizeSeasonPlayers(data.seasonplayers || data.seasonPlayers || []);
      configureActiveSeasons();
      state.activeSeason = getActiveSeasonLabel();
    }

    function normalizeSeasonBonus(rows) {
      return (rows || []).map(r => {
        const rawSeasonId = r.seasonId ?? r.SeasonId ?? r.SEASONID ?? "";
        const player = normalizeName(r.player ?? r.Player ?? "");
        const points = Number(r.points ?? r.Points ?? 0);
        const reason = String(r.reason ?? r.Reason ?? "").trim();
        const seasonId = Number(rawSeasonId);

        return {
          seasonId: Number.isFinite(seasonId) ? seasonId : null,
          player,
          points: Number.isFinite(points) ? points : 0,
          reason
        };
      }).filter(r => r.seasonId !== null && r.player);
    }

    function normalizeHistory(history) {
      return (history || []).filter(h => h.season || h.category || h.winners).map(h => ({
        season: h.season || "",
        category: h.category || "",
        winners: h.winners || "",
        notes: h.notes || ""
      }));
    }

    function normalizeVenues(venues) {
      return (venues || []).filter(v => v.name).map(v => ({
        name: v.name || "",
        type: v.type || "",
        address: v.address || "",
        mapsUrl: v.mapsUrl || "",
        description: v.description || "",
        image: v.image || ""
      }));
    }

    function normalizeSeasons(seasons) {
      return (seasons || []).map(s => {
        const rawId = s.seasonId ?? s.SeasonId ?? s.SEASONID ?? s.id ?? s.ID ?? "";
        const season = s.season ?? s.Season ?? s.SEASON ?? s.temporada ?? s.Temporada ?? "";
        const active = s.active ?? s.Active ?? s.ACTIVE ?? s.activa ?? s.Activa ?? s.ACTIVA ?? "";
        const label = s.label ?? s.Label ?? s.LABEL ?? s.nombre ?? s.Nombre ?? season;
        const seasonId = Number(rawId);

        return {
          seasonId: String(rawId).trim() && Number.isFinite(seasonId) ? seasonId : null,
          season: String(season || "").trim(),
          active: String(active || "").trim(),
          label: String(label || season || "").trim(),
          type: String(s.type ?? s.Type ?? "").trim().toLowerCase()
        };
      }).filter(s => s.seasonId !== null || isSeasonActive(s));
    }

    function normalizeSeasonPlayers(rows) {
      return (rows || []).map(r => ({
        seasonId: String(r.seasonId ?? r.SeasonId ?? "").trim(),
        playerId: String(r.playerId ?? r.PlayerId ?? "").trim()
      })).filter(r => r.seasonId || r.playerId);
    }

    function isSeasonActive(season) {
      return ["si", "sí", "yes", "true", "1"].includes(String(season.active || "").trim().toLowerCase());
    }

    function isGuestPlayer(p) {
      return !!p && (String(p.role || "").trim().toLowerCase() === "guest" ||
        normalizeName(p.name).toLowerCase() === "artista invitado");
    }

    function isGuestName(name) {
      const clean = normalizeName(name);
      return clean.toLowerCase() === "artista invitado" ||
        state.players.some(p => normalizeName(p.name) === clean && isGuestPlayer(p));
    }

    function officialPlayers() {
      return state.players.filter(p => !isGuestPlayer(p));
    }

    function configureActiveSeasons() {
      const active = state.seasons.filter(isSeasonActive);
      state.activeSeasonIds = [];
      state.activeSeasonId = null;
      state.avatarSeasonId = null;
      state.seasonConfigError = "";
      state.seasonIssues = [];
      const fail = msg => { state.seasonConfigError = msg; };
      if (!active.length) return;
      if (active.length > 2 || active.some(s => s.seasonId == null || !Number.isInteger(s.seasonId) || s.seasonId <= 0 || state.seasons.filter(t => t.seasonId === s.seasonId).length !== 1)) {
        return fail("Configuración inválida: ID de temporada activa inválido, duplicado o más de dos temporadas activas.");
      }
      const main = active.length === 1 ? active[0] : active.find(s => s.type === "main");
      const avatar = active.length === 2 ? active.find(s => s.type === "avatar") : null;
      if (!main || (active.length === 2 && !avatar)) {
        return fail("Dos temporadas activas requieren exactamente una main y una avatar.");
      }
      const seen = new Set();
      const assigned = new Set();
      const assignedNames = new Set();
      const activeIds = new Set(active.map(s => s.seasonId));
      for (const row of state.seasonPlayers) {
        const sid = Number(row.seasonId);
        const matchingPlayers = state.players.filter(p => String(p.id) === row.playerId);
        const player = matchingPlayers.length === 1 ? matchingPlayers[0] : null;
        const key = JSON.stringify([sid, row.playerId]);
        if (!row.seasonId || !row.playerId || !getSeasonById(sid) || !player || isGuestPlayer(player) || seen.has(key)) {
          return fail("seasonplayers contiene una asignación duplicada, incompleta, invitada o con referencia inválida.");
        }
        seen.add(key);
        if (!activeIds.has(sid)) continue;
        if (assigned.has(row.playerId) || assignedNames.has(player.name)) {
          return fail("Un jugador oficial está asignado a las dos ligas activas o tiene un nombre duplicado.");
        }
        assigned.add(row.playerId);
        assignedNames.add(player.name);
      }
      if (avatar && active.some(s => !state.seasonPlayers.some(r => Number(r.seasonId) === s.seasonId))) {
        return fail("Las dos ligas activas necesitan miembros en seasonplayers.");
      }
      state.activeSeasonId = main.seasonId;
      state.avatarSeasonId = avatar?.seasonId ?? null;
      state.activeSeasonIds = avatar ? [main.seasonId, avatar.seasonId] : [main.seasonId];
    }

    function getActiveSeasonIds() {
      return state.activeSeasonIds ?? (state.activeSeasonId == null ? [] : [state.activeSeasonId]);
    }

    function getActiveSeasonId() {
      return state.activeSeasonId;
    }

    function isDualSeason() {
      return state.avatarSeasonId != null && !state.seasonConfigError;
    }

    function getSeasonById(seasonId) {
      if (seasonId == null || String(seasonId).trim() === "") return null;
      const id = Number(seasonId);
      return (state.seasons || []).find(s => s.seasonId === id) || null;
    }

    function getSeasonLabel(seasonId) {
      const season = getSeasonById(seasonId);
      return season?.label || season?.season || "";
    }

    function getActiveSeasonLabel() {
      if (state.seasonConfigError) return "Configuración inválida";
      return getActiveSeasonIds().map(getSeasonLabel).filter(Boolean).join(" · ") || "Sin temporada activa";
    }

    // null conserva el modo histórico sin asignaciones explícitas.
    function getSeasonMemberNames(seasonId) {
      const rows = state.seasonPlayers.filter(r => Number(r.seasonId) === Number(seasonId));
      if (!rows.length) return null;
      const ids = new Set(rows.map(r => r.playerId));
      return new Set(officialPlayers().filter(p => ids.has(String(p.id))).map(p => p.name));
    }

    function getSeasonIssues() {
      if (state.seasonConfigError) return [state.seasonConfigError];
      const issues = [];
      state.matches.filter(m => isActiveSeasonMatch(m) && m.id && !isMatchRosterValid(m)).forEach(m =>
        issues.push("Partida " + matchSeasonId(m) + "/" + m.id + ": participantes o asignaciones inválidas."));
      state.seasonBonus.filter(b => getActiveSeasonIds().includes(Number(b.seasonId))).forEach(b => {
        const members = getSeasonMemberNames(b.seasonId);
        if (isGuestName(b.player) || (members && !members.has(b.player))) {
          issues.push("Bonus de temporada " + b.seasonId + " con jugador no asignado.");
        }
      });
      return issues;
    }

    function renderSeasonIssues() {
      state.seasonIssues = getSeasonIssues();
      const el = document.getElementById("seasonConfigWarning");
      if (!el) return;
      el.classList.toggle("hidden", !state.seasonIssues.length);
      el.textContent = state.seasonIssues.join(" ");
    }

    function normalizePlayers(players) {
      return players.filter(p => p.id !== "" && p.name).map(p => {
        const rawAvatar = p.avatar || "";
        const rawPhoto = p.photoUrl || p.photo || p.image || "";
        const avatarLooksNumeric = rawAvatar !== "" && !isNaN(Number(rawAvatar));
        return {
          ...p,
          id: String(p.id).trim(),
          name: normalizeName(p.name),
          role: p.role || "player",
          penal: Number(p.penal || 0),
          seasonBonusPoints: Number(p.seasonBonusPoints || 0),
          avatarCount: avatarLooksNumeric ? Number(rawAvatar || 0) : Number(p.avatarCount || p.avatar_used || p.flagav || 0),
          avatar: avatarLooksNumeric ? rawPhoto : rawAvatar,
          description: p.description || p.descripcion || p.bio || "",
          flagav: Number(p.flagav || 0),
          flagpen: Number(p.flagpen || 0),
          flagpa: Number(p.flagpa || 0),
          flagwin: Number(p.flagwin || 0),
          flagfinal: Number(p.flagfinal || 0),
          flagcm: Number(p.flagcm || 0),
          flagsf: Number(p.flagsf || 0)
        };
      });
    }

    function renderAll() {
      renderSeasonIssues();
      renderLoginPlayers();
      renderPlayerSelects();
      state.calculatedStandings = calculateStandings();
      state.calculatedAvatarStandings = isDualSeason() ? calculateStandings(state.avatarSeasonId) : [];
      renderStandings();
      renderRoundDashboard();
      renderStats();
      renderPendingPanel();
      renderMatches();
      renderPlayers();
      renderVenues();
      renderHistory();
      renderLogs();
      renderActiveUser();
      renderActiveSeasonLabels();
      renderAdminControls();
    }

    function renderLoginPlayers() {
      const options = '<option value="">Selecciona jugador</option>' + officialPlayers().map(p =>
        `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}${p.role === "admin" ? " 👑" : ""}</option>`
      ).join("");

      const oldSelect = document.getElementById("loginPlayer");
      if (oldSelect) {
        const current = oldSelect.value;
        oldSelect.innerHTML = options;
        oldSelect.value = current;
      }

      const screenSelect = document.getElementById("loginScreenPlayer");
      if (screenSelect) {
        const current = screenSelect.value;
        screenSelect.innerHTML = options;
        screenSelect.value = current;
      }
    }

    function renderPlayerSelects() {
      const options = '<option value="">Jugador</option>' + officialPlayers().map(p => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join("");
      document.querySelectorAll(".playerSelect").forEach(sel => {
        const current = sel.value;
        sel.innerHTML = options;
        if (state.isEditing && isGuestName(current)) ensureSelectOption(sel.id, current);
        else sel.value = current;
      });
    }

