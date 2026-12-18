    function calculateMatch(v1, v2, v3, seasonId = null) {
      const vacas = [v1, v2, v3].filter(v => String(v || "").trim() !== "");
      let vacasA = 0, vacasB = 0, gamesA = 0, gamesB = 0;
      for (const v of vacas) {
        const parsed = parseVaca(v, seasonId);
        if (!parsed.valid) return { valid: false, complete: false, error: parsed.error, vacasA: 0, vacasB: 0, gamesA: 0, gamesB: 0, winnerSide: "" };
        gamesA += parsed.a;
        gamesB += parsed.b;
        if (parsed.winner === "A") vacasA++;
        if (parsed.winner === "B") vacasB++;
      }
      const complete = vacasA === 2 || vacasB === 2;
      return {
        valid: true,
        complete,
        vacasA,
        vacasB,
        gamesA,
        gamesB,
        winnerSide: vacasA === 2 ? "A" : vacasB === 2 ? "B" : ""
      };
    }

    function isLegacySeason(seasonId) {
      return Number(seasonId) === 1;
    }

    function parseVaca(value, seasonId = null) {
      let s = String(value ?? "").trim().replace("-", "").replace(" ", "");

      // Google Sheets puede convertir 03/02 en número 3/2.
      if (/^\d$/.test(s)) s = "0" + s;

      if (!/^\d{2}$/.test(s)) return { valid: false, error: "Formato inválido" };

      const a = Number(s[0]);
      const b = Number(s[1]);

      if (isLegacySeason(seasonId)) {
        const validLegacyScores = (a === 2 && [0,1].includes(b)) || (b === 2 && [0,1].includes(a)) || (a === 0 && b === 0);
        if (!validLegacyScores) return { valid: false, error: "En 2024-2025 una vaca debe ser 20/21 o 02/12" };
        return { valid: true, a, b, winner: a === 2 ? "A" : b === 2 ? "B" : "", normalized: s };
      }

      const validScores = (a === 3 && [0,1,2].includes(b)) || (b === 3 && [0,1,2].includes(a));
      if (!validScores) return { valid: false, error: "Una vaca debe ser 30/31/32 o 03/13/23" };

      return { valid: true, a, b, winner: a === 3 ? "A" : "B", normalized: s };
    }

    function previewMatchResult() {
      const calc = calculateMatch(
        document.getElementById("vaca1").value,
        document.getElementById("vaca2").value,
        document.getElementById("vaca3").value,
        state.editingSeasonId ?? state.activeSeasonId
      );
      const preview = document.getElementById("matchPreview");
      const validation = document.getElementById("matchValidation");
      const teamA = [document.getElementById("teamA1").value, document.getElementById("teamA2").value].filter(Boolean).join(" / ") || "Pareja A";
      const teamB = [document.getElementById("teamB1").value, document.getElementById("teamB2").value].filter(Boolean).join(" / ") || "Pareja B";

      if (validation) {
        const playerValidation = validateSelectedPlayers(false);
        validation.innerHTML = playerValidation.ok
          ? '<span class="text-emerald-400">Jugadores correctos.</span>'
          : `<span class="text-amber-400">${escapeHtml(playerValidation.message)}</span>`;
      }

      if (!calc.valid) {
        preview.innerHTML = '<span class="text-red-400 font-bold">Resultado inválido.</span> Usa 30, 31, 32, 03, 13 o 23.';
        return;
      }

      const winner = calc.winnerSide === "A" ? teamA : calc.winnerSide === "B" ? teamB : "Sin ganador todavía";
      const completion = calc.complete
        ? '<span class="text-emerald-400 font-bold">Partida completa</span>'
        : '<span class="text-amber-400 font-bold">Partida incompleta: debe acabar 2-0 o 2-1 en vacas</span>';

      preview.innerHTML = `Vacas: <b>${calc.vacasA}-${calc.vacasB}</b> · Juegos: <b>${calc.gamesA}-${calc.gamesB}</b> · Ganador: <span class="text-emerald-400 font-bold">${escapeHtml(winner)}</span><br>${completion}`;
    }

    function renderResultButtons() {
      const values = ["30", "31", "32", "03", "13", "23"];
      document.querySelectorAll(".resultButtons").forEach(container => {
        const target = container.dataset.target;
        container.innerHTML = values.map(v => `
          <button type="button" onclick="setVacaValue('${target}','${v}')" class="bg-slate-800 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 rounded-lg py-1.5 text-xs font-black transition-all">${v}</button>
        `).join("");
      });
    }

    function setVacaValue(target, value) {
      document.getElementById(target).value = value;
      previewMatchResult();
    }

    function validateMatchPlayers(players, seasonId) {
      const names = players.map(normalizeName);
      const fail = message => ({ ok: false, message });
      if (names.length !== 4 || names.some(x => !x)) return fail("Selecciona los 4 jugadores.");
      const official = names.filter(n => !isGuestName(n));
      if (new Set(official).size !== official.length) return fail("No puede repetirse ningún jugador oficial en la misma partida.");
      if (official.length !== 4) {
        if (getSeasonById(seasonId)?.type !== "avatar") return fail("Artista Invitado solo puede jugar en la liga de avatares.");
        if (names.slice(0, 2).every(isGuestName) || names.slice(2).every(isGuestName)) {
          return fail("Cada pareja debe incluir al menos un jugador oficial.");
        }
      }
      const members = getSeasonMemberNames(seasonId);
      if (members && official.some(name => !members.has(name))) return fail("Hay jugadores no asignados a esta temporada.");
      return { ok: true, message: "OK" };
    }

    function isMatchRosterValid(m) {
      const seasonId = matchSeasonId(m);
      const players = [
        m.teamA_player1 || m.teamA1 || "", m.teamA_player2 || m.teamA2 || "",
        m.teamB_player1 || m.teamB1 || "", m.teamB_player2 || m.teamB2 || ""
      ].map(normalizeName);
      const members = getSeasonMemberNames(seasonId);
      // No reinterpretar las partidas legacy sin roster.
      if (!members && !players.some(isGuestName) && getSeasonById(seasonId)?.type !== "avatar") return true;
      if (!validateMatchPlayers(players, seasonId).ok) return false;
      const official = new Set(players.filter(n => n && !isGuestName(n)));
      return [...getWinnerPlayersFromMatch(m).filter(n => !isGuestName(n)),
        ...getAvatarPlayersFromMatch(m), ...getFaultPlayersFromMatch(m)].every(n => official.has(n));
    }

    function validateSelectedPlayers(showAlert = true) {
      const players = ["teamA1", "teamA2", "teamB1", "teamB2"].map(id => document.getElementById(id).value);
      const result = validateMatchPlayers(players, state.editingSeasonId ?? state.activeSeasonId);
      if (!result.ok && showAlert) alert(result.message);
      return result;
    }
