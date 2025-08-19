
      /* ===================
    
       =================== */
      const $ = (s) => document.querySelector(s);
      const $$ = (s) => [...document.querySelectorAll(s)];
      const screens = {
        welcome: $("#screen-welcome"),
        memory: $("#screen-memory"),
        balloons: $("#screen-balloons"),
        ghost: $("#screen-ghost"),
        final: $("#screen-final"),
      };
      let progressState = { 1: false, 2: false, 3: false };

      function setScreen(id) {
        Object.values(screens).forEach((el) => el.classList.remove("active"));
        screens[id].classList.add("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      function updateProgress() {
        $$("#progress .step").forEach((s) => {
          const id = +s.dataset.id;
          s.dataset.done = progressState[id] ? "true" : "false";
        });
      }

      // Confetti
      const confetti = (() => {
        const canvas = document.getElementById("confetti");
        const ctx = canvas.getContext("2d");
        let parts = [];
        function resize() {
          canvas.width = innerWidth;
          canvas.height = innerHeight;
        }
        addEventListener("resize", resize);
        resize();
        function spawn(n = 200) {
          parts = [];
          for (let i = 0; i < n; i++) {
            parts.push({
              x: Math.random() * canvas.width,
              y: -20 - Math.random() * canvas.height * 0.4,
              r: 4 + Math.random() * 4,
              vx: -1 + Math.random() * 2,
              vy: 2 + Math.random() * 3,
              ay: 0.03 + Math.random() * 0.05,
              rot: Math.random() * Math.PI * 2,
              vrot: -0.1 + Math.random() * 0.2,
              c: ["#48c78e", "#8a63d2", "#b182ff", "#9fe7c4", "#cbb0ff"][
                Math.floor(Math.random() * 5)
              ],
            });
          }
          draw();
        }
        function draw() {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          parts.forEach((p) => {
            p.vy += p.ay;
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vrot;
            if (p.x < -10) p.x = canvas.width + 10;
            if (p.x > canvas.width + 10) p.x = -10;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.c;
            ctx.globalAlpha = 0.9;
            ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
            ctx.restore();
          });
          parts = parts.filter((p) => p.y < canvas.height + 20);
          if (parts.length) requestAnimationFrame(draw);
        }
        return { go: spawn };
      })();

      

      // Start
      document.getElementById("startBtn").onclick = () => {
        setScreen("memory");
        startMemory();
      };

      /* ===================
       Game 1: Memory Match
       =================== */
      const EMOJIS = ["🎂", "🎁", "💜", "💚", "🎉", "✨", "🌿", "🪄"]; // 8 pairs → 16 cards
      const memoryGrid = $("#memoryGrid");
      const memBar = $("#memBar");
      const memTime = $("#memTime");
      const memNext = $("#memNext");
      const memReset = $("#memReset");

      let memFirst = null,
        memSecond = null,
        memLock = false,
        memPairs = 0,
        memT = null,
        memLeft = 60;

      function startMemory() {
        memFirst = memSecond = null;
        memLock = false;
        memPairs = 0;
        memLeft = 60;
        memBar.style.width = "0%";
        memTime.textContent = "01:00";
        memNext.classList.add("hidden");
        const deck = shuffle([...EMOJIS, ...EMOJIS]);
        memoryGrid.innerHTML = "";
        deck.forEach((sym) => {
          const card = document.createElement("div");
          card.className = "card-tile";
          card.dataset.symbol = sym;
          card.innerHTML = `<div class="face back">${sym}</div><div class="face front">🎀</div>`;
          card.addEventListener("click", () => flipCard(card));
          memoryGrid.appendChild(card);
        });
        clearInterval(memT);
        memT = setInterval(() => {
          memLeft--;
          const mm = String(Math.floor(memLeft / 60)).padStart(2, "0");
          const ss = String(memLeft % 60).padStart(2, "0");
          memTime.textContent = `${mm}:${ss}`;
          memBar.style.width = `${((60 - memLeft) / 60) * 100}%`;
          if (memLeft <= 0) {
            clearInterval(memT);
            alert("Time's up! Try again ✨");
            startMemory();
          }
        }, 1000);
      }
      function flipCard(card) {
        if (
          memLock ||
          card.classList.contains("flipped") ||
          card.classList.contains("matched")
        )
          return;
        card.classList.add("flipped");
        if (!memFirst) {
          memFirst = card;
          return;
        }
        memSecond = card;
        memLock = true;
        const match = memFirst.dataset.symbol === memSecond.dataset.symbol;
        setTimeout(() => {
          if (match) {
            memFirst.classList.add("matched");
            memSecond.classList.add("matched");
            memPairs++;
            if (memPairs === EMOJIS.length) {
              winMemory();
            }
          } else {
            memFirst.classList.remove("flipped");
            memSecond.classList.remove("flipped");
          }
          memFirst = memSecond = null;
          memLock = false;
        }, 520);
      }
      function winMemory() {
        clearInterval(memT);
        memBar.style.width = "100%";
        memNext.classList.remove("hidden");
        progressState[1] = true;
        updateProgress();
        confetti.go(220);
      }
      memReset.onclick = startMemory;
      memNext.onclick = () => {
        setScreen("balloons");
        setupBalloon();
      };

      function shuffle(a) {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      }

      /* ===================
       Game 2: Popping Playtime
       =================== */
      const playArea = $("#playArea");
      const popCountEl = $("#popCount");
      const balBar = $("#balBar");
      const balTime = $("#balTime");
      const balStart = $("#balStart");
      const balReset = $("#balReset");
      const balNext = $("#balNext");

      let popCount = 0,
        balLeft = 15,
        balTimer = null,
        spawner = null,
        running = false,
        activeBalloons = 0;
      const MAX_ACTIVE = 4; // fewer = harder

      function setupBalloon() {
        resetBalloon();
      }
      function resetBalloon() {
        playArea.innerHTML = "";
        popCount = 0;
        popCountEl.textContent = "0";
        balLeft = 15;
        balTime.textContent = "00:15";
        balBar.style.width = "0%";
        balNext.classList.add("hidden");
        running = false;
        activeBalloons = 0;
        clearInterval(balTimer);
        clearInterval(spawner);
      }

      function startBalloon() {
        if (running) return;
        running = true;
        clearInterval(balTimer);
        balTimer = setInterval(() => {
          balLeft--;
          const ss = String(balLeft).padStart(2, "0");
          balTime.textContent = `00:${ss}`;
          balBar.style.width = `${((15 - balLeft) / 15) * 100}%`;
          if (balLeft <= 0) {
            clearInterval(balTimer);
            clearInterval(spawner);
            if (popCount < 10) {
              alert("Need 10 pops — try again! 🎈");
              running = false;
            }
          }
        }, 1000);
        clearInterval(spawner);
        spawner = setInterval(() => {
          if (activeBalloons < MAX_ACTIVE) spawnBalloon();
        }, 900);
      }

      function spawnBalloon() {
        const b = document.createElement("div");
        b.className = "balloon";
        activeBalloons++;
        const colors = ["#8a63d2", "#48c78e", "#b182ff", "#6fdaa9"];
        b.style.setProperty(
          "--c",
          colors[Math.floor(Math.random() * colors.length)]
        );
        const startX = Math.random() * (playArea.clientWidth - 50);
        b.style.left = `${startX}px`;
        const dur = 2000 + Math.random() * 1000;
        const drift = -30 + Math.random() * 60;
        const anim = b.animate(
          [
            { transform: "translate(0,0)" },
            { transform: `translate(${drift}px, -520px)` },
          ],
          { duration: dur, easing: "linear", fill: "forwards" }
        );
        anim.onfinish = () => {
          b.remove();
          activeBalloons--;
        };
        b.addEventListener(
          "click",
          (e) => {
            popCount++;
            popCountEl.textContent = popCount;
            const ring = document.createElement("div");
            ring.className = "pop";
            ring.style.left =
              e.clientX - playArea.getBoundingClientRect().left - 33 + "px";
            ring.style.top =
              e.clientY - playArea.getBoundingClientRect().top - 33 + "px";
            playArea.appendChild(ring);
            setTimeout(() => ring.remove(), 340);
            b.remove();
            activeBalloons--;
            if (popCount >= 10) {
              clearInterval(balTimer);
              clearInterval(spawner);
              balBar.style.width = "100%";
              balNext.classList.remove("hidden");
              progressState[2] = true;
              updateProgress();
              confetti.go(220);
            }
          },
          { once: true }
        );
        playArea.appendChild(b);
        setTimeout(() => {
          if (b.isConnected) {
            b.remove();
            activeBalloons--;
          }
        }, dur + 250);
      }

      balStart.onclick = startBalloon;
      balReset.onclick = resetBalloon;
      balNext.onclick = () => {
        setScreen("ghost");
        startGhost();
      };

      /* ===================
       Game 3: Specter
       =================== */
      const EVIDENCE = [
        "Candle",
        "Freezing Temp",
        "Spirit Box",
        "Ghost Writing",
        "EMF 5",
      ];
      const GHOSTS = [
        {
          name: "Spirit",
          emoji: "💘",
          evidence: ["Candle", "Spirit Box", "Ghost Writing"],
          clues: {
            candle: "Candle goes weeeeee.",
            thermo: "Cozy 18°C.",
            spirit: '"Ako nalang kaseee...."',
            writing: "“Miss you.”",
            emf: "EMF 2 constantly.",
          },
        },
        {
          name: "Trickster Ghost",
          emoji: "🎭",
          evidence: ["Candle", "EMF 5", "Spirit Box"],
          clues: {
            candle: "Blows out then relights.",
            thermo: "Warm 22°C.",
            spirit: "“Sagutin mo na kasee.. dejok”",
            writing: "none.",
            emf: "EMF 5 (tumakbo kana).",
          },
        },
        {
          name: "Phantom",
          emoji: "🙈",
          evidence: ["Freezing Temp", "Writing"],
          clues: {
            candle: "Candle Normal",
            thermo: "0–3°C.",
            spirit: "None.",
            writing: "happy birthday heehee.",
            emf: "EMF 4 (aw di umabot :< )",
          },
        },
        {
          name: "Poltergeist",
          emoji: "🎉",
          evidence: ["Candle", "Ghost Writing", "EMF 5"],
          clues: {
            candle: "pagkasindi mo namatay agad :o.",
            thermo: "normal.",
            spirit: "none”",
            writing: "brt brt patapim tralalelo tralala.",
            emf: "EMF 5 sabay takbo sa truck",
          },
        },
      
        {
          name: "Shade",
          emoji: "🌑",
          evidence: ["Freezing Temp", "Ghost Writing", "Spirit Box"],
          clues: {
            candle: "Burns low, barely gives light.",
            thermo: "-5°C.",
            spirit: "“tara gala”",
            writing: "di ako pinayagan gumala :< .",
            emf: "EMF 1.",
          },
        },
        {
          name: "Banshee",
          emoji: "🦉",
          evidence: ["Freezing Temp", "EMF 5", "Spirit Box"],
          clues: {
            candle: "Candle Normal",
            thermo: "-6°C.",
            spirit: "“may sumigaw na WALANG PASOK”",
            writing: "none .",
            emf: "EMF 5. 55A%&*&**&%^$%!!!!",
          },
        },
        {
          name: "Yurei",
          emoji: "🌀",
          evidence: ["Freezing Temp", "Ghost Writing", "Candle"],
          clues: {
            candle: "pati lighter mo di gumana eh.",
            thermo: "-100°C.",
            spirit: "“none”",
            writing: "nurse ang pangarap ko dati. pero sabi ng grades ko wag na.",
            emf: "EMF 2",
          },
        },
      ];

      const toolRow = $("#toolRow");
      const ghostLog = $("#ghostLog");
      const ghostChoices = $("#ghostChoices");
      const ghostResult = $("#ghostResult");
      const ghostReset = $("#ghostReset");
      const ghostNext = $("#ghostNext");
      const clueBadge = $("#clueBadge");
      const evidenceList = $("#evidenceList");
      const possibleList = $("#possibleList");

      let secretGhost = null,
        usedTools = new Set(),
        clues = 0,
        MAX_CLUES = 3;

      function startGhost() {
        toolRow
          .querySelectorAll(".tool")
          .forEach((b) => (b.dataset.used = "false"));
        ghostLog.innerHTML = `<p class="muted">New case: a gentle presence… Use any 3 tools for clues, then mark evidence below.</p>`;
        ghostChoices.innerHTML = "";
        ghostResult.className = "banner";
        ghostResult.textContent = "";
        ghostNext.classList.add("hidden");
        usedTools.clear();
        clues = 0;
        clueBadge.textContent = "0/3 clues";
        secretGhost = GHOSTS[Math.floor(Math.random() * GHOSTS.length)];

        // Build choices
        GHOSTS.forEach((g) => {
          const btn = document.createElement("button");
          btn.className = "btn ghost";
          btn.textContent = `${g.emoji} ${g.name}`;
          btn.onclick = () => guessGhost(g.name);
          ghostChoices.appendChild(btn);
        });

        // Tools
        toolRow.querySelectorAll(".tool").forEach((b) => {
          b.onclick = () => useTool(b.dataset.tool, b);
        });

        // checklist
        evidenceList.innerHTML = "";
        EVIDENCE.forEach((ev) => {
          const id = "ev-" + ev.replace(/\s+/g, "-");
          const label = document.createElement("label");
          label.innerHTML = `<input type="checkbox" id="${id}"> ${ev}`;
          evidenceList.appendChild(label);
          label
            .querySelector("input")
            .addEventListener("change", updatePossibleGhosts);
        });
        updatePossibleGhosts();
      }

      function addLog(html) {
        const p = document.createElement("p");
        p.innerHTML = html;
        ghostLog.appendChild(p);
        ghostLog.scrollTop = ghostLog.scrollHeight;
      }

      function useTool(key, btn) {
        if (usedTools.has(key)) return;
        if (clues >= MAX_CLUES) {
          addLog("<b>You have enough clues!</b> Make your guess.");
          return;
        }
        usedTools.add(key);
        btn.dataset.used = "true";
        const toolName =
          {
            candle: "Candle",
            thermo: "Thermometer",
            spirit: "Spirit Box",
            writing: "Ghost Writing",
            emf: "EMF",
          }[key] || key;
        const clue = secretGhost.clues[key] || "…silence.";
        addLog(`🔎 <b>${toolName}:</b> ${clue}`);
        clues++;
        clueBadge.textContent = `${clues}/3 clues`;
        if (clues === MAX_CLUES) {
          addLog("<b>Ready!</b> Pick your ghost and submit.");
        }
      }

      function updatePossibleGhosts() {
        const selected = EVIDENCE.filter(
          (ev) =>
            document.getElementById("ev-" + ev.replace(/\s+/g, "-")).checked
        );
        const list = GHOSTS.filter((g) =>
          selected.every((ev) => g.evidence.includes(ev))
        );
        possibleList.innerHTML = list.length
          ? ""
          : '<div class="muted">No exact match — try toggling evidence.</div>';
        list.forEach((g) => {
          const d = document.createElement("div");
          d.className = "ghost-item";
          d.innerHTML = `<div style="font-weight:800">${g.emoji} ${
            g.name
          }</div><small>Evidence: ${g.evidence.join(" • ")}</small>`;
          possibleList.appendChild(d);
        });
      }

      function guessGhost(name) {
        if (clues < 1) {
          addLog("You can guess now, but clues + journal help 😉");
        }
        if (name === secretGhost.name) {
          ghostResult.className = "banner ok";
          ghostResult.textContent = `🎉 Correct! It was the ${secretGhost.name}.`;
          ghostNext.classList.remove("hidden");
          progressState[3] = true;
          updateProgress();
          confetti.go(220);
        } else {
          ghostResult.className = "banner no";
          ghostResult.textContent =
            "Not quite — check your journal and try again.";
          if (navigator.vibrate) navigator.vibrate(120);
        }
      }

      ghostReset.onclick = startGhost;
      ghostNext.onclick = () => setScreen("final");

      /* ===================
       Finale — Envelope
       =================== */
      const envelope = document.getElementById("envelope");
      const letterText = document.getElementById("letterText");
      envelope.addEventListener("click", () => {
        if (!(progressState[1] && progressState[2] && progressState[3])) {
          alert("Finish all 3 games to unlock the letter 💌");
          return;
        }
        envelope.classList.toggle("open");
        if (envelope.classList.contains("open")) {
          setTimeout(() => {
            letterText.classList.remove("hidden");
            confetti.go(260);
          }, 620);
        } else {
          letterText.classList.add("hidden");
        }
      });

      /* ===================
       Boot
       =================== */
      function jiggle(el) {
        el.animate(
          [
            { transform: "translateX(0)" },
            { transform: "translateX(-3px)" },
            { transform: "translateX(3px)" },
            { transform: "translateX(0)" },
          ],
          { duration: 160 }
        );
      }

      // Accessibility for envelope
      envelope.setAttribute("tabindex", "0");
      envelope.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") envelope.click();
      });

      function number(n) {
        return n < 10 ? "0" + n : "" + n;
      }

