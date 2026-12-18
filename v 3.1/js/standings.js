    function calculateStandings(seasonId = state.activeSeasonId) {
      if (seasonId == null || state.seasonConfigError) return [];
      const table = new Map();
      const members = getSeasonMemberNames(seasonId);
      const accepted = name => !!name && !isGuestName(name) && (!members || members.has(name));
      const useEmbeddedBonus = !state.seasonBonusAuthoritative && !isDualSeason() && Number(seasonId) === Number(state.activeSeasonId);

      officialPlayers().filter(p => accepted(p.name)).forEach(p => {
        table.set(p.name, {
          player: p.name, pj: 0, points: useEmbeddedBonus ? Number(p.seasonBonusPoints || 0) : 0, vacasWon: 0, vacasLost: 0,
          jg: 0, jp: 0,
          penal: Number(p.penal || 0),
          avatar: Number(p.avatarCount || 0)
        });
      });

      // Bonus/puntos iniciales configurados en la hoja seasonbonus.
      // Se aplican aunque el jugador todavía no haya disputado ninguna partida.
      (state.seasonBonus || [])
        .filter(b => Number(b.seasonId) === Number(seasonId))
        .forEach(b => {
          const name = normalizeName(b.player);
          if (!accepted(name)) return;
          if (!table.has(name)) {
            table.set(name, { player: name, pj: 0, points: 0, vacasWon: 0, vacasLost: 0, jg: 0, jp: 0, penal: 0, avatar: 0 });
          }
          const playerRow = (state.players || []).find(p => normalizeName(p.name) === name);
          // El backend V3.2.7 ya integra seasonBonusPoints en players.
          // Las filas por temporada son autoritativas; el valor integrado solo es fallback legacy.
          if (!useEmbeddedBonus || !playerRow || Number(playerRow.seasonBonusPoints || 0) === 0) {
            table.get(name).points += Number(b.points || 0);
          }
        });

      state.matches.filter(m =>
        effectiveStatus(m) === "confirmed" &&
        matchSeasonId(m) === Number(seasonId) && isMatchRosterValid(m)
      ).forEach(m => {
        const calc = calculateMatch(m.vaca1, m.vaca2, m.vaca3, matchSeasonId(m));
        const outcome = getMatchOutcome(m);
        if (!outcome.isResolved) return;

        const aPlayers = [normalizeName(m.teamA_player1 || m.teamA1), normalizeName(m.teamA_player2 || m.teamA2)].filter(accepted);
        const bPlayers = [normalizeName(m.teamB_player1 || m.teamB1), normalizeName(m.teamB_player2 || m.teamB2)].filter(accepted);

        [...aPlayers, ...bPlayers].forEach(name => {
          if (!table.has(name)) {
            table.set(name, { player: name, pj: 0, points: 0, vacasWon: 0, vacasLost: 0, jg: 0, jp: 0, penal: 0, avatar: 0 });
          }
        });

        aPlayers.forEach(name => {
          const r = table.get(name);
          r.pj += 1;
          r.vacasWon += calc.vacasA;
          r.vacasLost += calc.vacasB;
          r.jg += calc.gamesA;
          r.jp += calc.gamesB;
          if (outcome.winners.includes(name)) r.points += 3;
        });

        bPlayers.forEach(name => {
          const r = table.get(name);
          r.pj += 1;
          r.vacasWon += calc.vacasB;
          r.vacasLost += calc.vacasA;
          r.jg += calc.gamesB;
          r.jp += calc.gamesA;
          if (outcome.winners.includes(name)) r.points += 3;
        });

        // Avatares usados en la partida.
        // Desde seasonId 4, cada jugador que usa avatar pierde 0,1 puntos en esa partida.
        // En temporadas 1-3 el avatar solo cuenta como estadística de uso.
        getAvatarPlayersFromMatch(m).forEach(name => {
          const clean = normalizeName(name);
          if (!accepted(clean)) return;

          if (!table.has(clean)) {
            table.set(clean, { player: clean, pj: 0, points: 0, vacasWon: 0, vacasLost: 0, jg: 0, jp: 0, penal: 0, avatar: 0 });
          }

          const row = table.get(clean);
          row.avatar += 1;
          if (Number(matchSeasonId(m)) >= 4) row.points -= 0.1;
        });

        // Penalización por falta/no presentación:
        // - al jugador marcado se le suma 1 penalización, que se resta al final;
        // - al resto de jugadores de la partida se les suma 1 punto.
        const faultPlayers = getFaultPlayersFromMatch(m).filter(accepted);
        const faultSet = new Set(faultPlayers);

        faultPlayers.forEach(name => {
          const clean = normalizeName(name);
          if (!accepted(clean)) return;

          if (!table.has(clean)) {
            table.set(clean, { player: clean, pj: 0, points: 0, vacasWon: 0, vacasLost: 0, jg: 0, jp: 0, penal: 0, avatar: 0 });
          }

          table.get(clean).penal += 1;
        });

        [...aPlayers, ...bPlayers]
          .filter(name => name && !faultSet.has(name))
          .forEach(name => {
            const r = table.get(name);
            if (r) r.points += faultPlayers.length;
          });
      });

      return [...table.values()].map(r => ({
        ...r,
        points: Math.round((Number(r.points) - Number(r.penal || 0)) * 10) / 10
      })).sort((a,b) =>
        b.points - a.points ||
        ((b.jg - b.jp) - (a.jg - a.jp)) ||
        b.jg - a.jg ||
        a.jp - b.jp ||
        a.penal - b.penal ||
        a.avatar - b.avatar ||
        a.player.localeCompare(b.player)
      );
    }

    function calculateAllTimeRanking() {
      const table = new Map();

      officialPlayers().forEach(p => {
        table.set(p.name, {
          player: p.name,
          pj: 0,
          wins: 0,
          losses: 0,
          winRate: 0,
          penal: Number(p.penal || 0),
          avatar: Number(p.avatarCount || 0)
        });
      });

      state.matches.forEach(m => {
        if (effectiveStatus(m) !== "confirmed" || !isMatchRosterValid(m)) return;

        const outcome = getMatchOutcome(m);
        if (!outcome.isResolved) return;

        outcome.participants.forEach(name => {
          if (!table.has(name)) {
            table.set(name, { player: name, pj: 0, wins: 0, losses: 0, winRate: 0, penal: 0, avatar: 0 });
          }
          table.get(name).pj += 1;
        });

        outcome.winners.forEach(name => {
          if (!table.has(name)) {
            table.set(name, { player: name, pj: 0, wins: 0, losses: 0, winRate: 0, penal: 0, avatar: 0 });
          }
          table.get(name).wins += 1;
        });

        outcome.losers.forEach(name => {
          if (!table.has(name)) {
            table.set(name, { player: name, pj: 0, wins: 0, losses: 0, winRate: 0, penal: 0, avatar: 0 });
          }
          table.get(name).losses += 1;
        });

        getAvatarPlayersFromMatch(m).forEach(name => {
          const clean = normalizeName(name);
          if (!clean) return;
          if (!table.has(clean)) {
            table.set(clean, { player: clean, pj: 0, wins: 0, losses: 0, winRate: 0, penal: 0, avatar: 0 });
          }
          table.get(clean).avatar += 1;
        });

        getFaultPlayersFromMatch(m).forEach(name => {
          const clean = normalizeName(name);
          if (!clean) return;
          if (!table.has(clean)) {
            table.set(clean, { player: clean, pj: 0, wins: 0, losses: 0, winRate: 0, penal: 0, avatar: 0 });
          }
          table.get(clean).penal += 1;
        });
      });

      return [...table.values()].map(r => ({
        ...r,
        winRate: (r.wins + r.losses) ? Math.round((r.wins / (r.wins + r.losses)) * 100) : 0
      })).sort((a,b) =>
        b.wins - a.wins ||
        b.winRate - a.winRate ||
        a.penal - b.penal ||
        b.avatar - a.avatar ||
        a.player.localeCompare(b.player)
      );
    }

    function renderStandings() {
      const allRows = state.calculatedStandings;
      const dual = isDualSeason();
      const rows = dual ? allRows : allRows.slice(0, 8);
      const preferredRows = dual ? state.calculatedAvatarStandings : allRows.slice(8);
      const mainText = document.getElementById("mainRankDescription");
      if (mainText) mainText.textContent = (dual ? "Liga principal. " : "Liguilla principal: 8 primeros. ") +
        "Orden: Puntos → DIF → JG → menor JP → menor Penal → menos Avatar";
      const avatarText = document.getElementById("avatarRankDescription");
      if (avatarText) avatarText.textContent = dual
        ? "Liga independiente · " + getSeasonLabel(state.avatarSeasonId)
        : "Jugadores fuera de la liguilla principal de 8. Prioridad para cubrir ausencias.";

      document.getElementById("standingsBody").innerHTML = rows.map((r, i) => `
        <tr class="border-b border-slate-800 hover:bg-slate-800/40 ${
            i < 4
              ? 'bg-emerald-950/40'
              : i === (dual ? rows.length - 1 : 7)
                ? 'bg-red-950/40'
                : ''
          }">
          <td class="p-2 font-bold ${
            i < 4
              ? 'text-emerald-300'
              : i === (dual ? rows.length - 1 : 7)
                ? 'text-red-300'
                : ''
          }">${i+1}</td>
          <td class="p-2 font-bold">${renderPlayerMini(r.player)}</td>
          <td class="p-2 text-center">${r.pj}</td>
          <td class="p-2 text-center text-amber-400 font-black">${r.points}</td>
          <td class="p-2 text-center">${r.vacasWon}</td>
          <td class="p-2 text-center">${r.vacasLost}</td>
          <td class="p-2 text-center font-bold">${r.jg - r.jp > 0 ? "+" : ""}${r.jg - r.jp}</td>
          <td class="p-2 text-center text-emerald-400">${r.jg}</td>
          <td class="p-2 text-center text-red-400">${r.jp}</td>
          <td class="p-2 text-center">${r.penal}</td>
          <td class="p-2 text-center">${r.avatar}</td>
        </tr>
      `).join("") || `<tr><td colspan="11" class="p-4 text-slate-400">No hay clasificación calculada.</td></tr>`;

      const preferredBody = document.getElementById("preferredAvatarsBody");
      if (preferredBody) {
        preferredBody.innerHTML = preferredRows.map((r, idx) => `
          <tr class="border-b border-slate-800 hover:bg-slate-800/40 ${dual ? (idx === preferredRows.length - 1 ? "bg-red-950/40" : idx < 2 ? "bg-sky-950/60" : "") : ""}">
            <td class="p-2 font-bold ${dual ? (idx === preferredRows.length - 1 ? "text-red-300" : idx < 2 ? "text-sky-300" : "") : ""}">${idx + (dual ? 1 : 9)}</td>
            <td class="p-2 font-bold">${renderPlayerMini(r.player)}</td>
            <td class="p-2 text-center">${r.pj}</td>
            <td class="p-2 text-center text-amber-400 font-black">${r.points}</td>
            <td class="p-2 text-center">${r.vacasWon}</td>
            <td class="p-2 text-center">${r.vacasLost}</td>
            <td class="p-2 text-center font-bold">${r.jg - r.jp > 0 ? "+" : ""}${r.jg - r.jp}</td>
            <td class="p-2 text-center text-emerald-400">${r.jg}</td>
            <td class="p-2 text-center text-red-400">${r.jp}</td>
            <td class="p-2 text-center">${r.penal}</td>
            <td class="p-2 text-center">${r.avatar}</td>
          </tr>
        `).join("") || `<tr><td colspan="11" class="p-4 text-slate-400">No hay avatares preferentes.</td></tr>`;
      }

      const allTimeRows = calculateAllTimeRanking();
      const allTimeBody = document.getElementById("allTimeRankingBody");
      if (allTimeBody) {
        allTimeBody.innerHTML = allTimeRows.map((r, i) => `
          <tr class="border-b border-slate-800 hover:bg-slate-800/40">
            <td class="p-2 font-bold">${i+1}</td>
            <td class="p-2 font-bold">${renderPlayerMini(r.player)}</td>
            <td class="p-2 text-center">${r.pj}</td>
            <td class="p-2 text-center text-emerald-400 font-black">${r.wins}</td>
            <td class="p-2 text-center text-red-400">${r.losses}</td>
            <td class="p-2 text-center text-cyan-400 font-black">${r.winRate}%</td>
            <td class="p-2 text-center">${r.penal}</td>
            <td class="p-2 text-center">${r.avatar}</td>
          </tr>
        `).join("") || `<tr><td colspan="8" class="p-4 text-slate-400">No hay histórico calculado.</td></tr>`;
      }
    }



    function isAdmin() {
      return state.currentUser && (state.currentUser.role || "").toLowerCase() === "admin";
    }


    function renderAdminControls() {
      const show = isAdmin();

      const backupBtn = document.getElementById("backupBtn");
      if (backupBtn) backupBtn.classList.toggle("hidden", !show);

      const logsTabBtn = document.getElementById("logsTabBtn");
      if (logsTabBtn) logsTabBtn.classList.toggle("hidden", !show);

      if (!show) {
        const logsPanel = document.getElementById("tab-logs");
        if (logsPanel && !logsPanel.classList.contains("hidden")) {
          const firstTab = document.querySelector(".tabBtn:not(.hidden)");
          if (firstTab) showTab({ target: firstTab }, "standings");
        }
      }
    }

