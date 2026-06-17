const http = require("http");
const WebSocket = require("ws");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  let filePath = path.join(__dirname, "public", req.url === "/" ? "index.html" : req.url);
  const ext = path.extname(filePath);
  const contentTypes = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
  };
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": contentTypes[ext] || "text/plain" });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server });

const GAME_DURATION = 300;
const NODE_COUNT = 12;
const WIN_THRESHOLD = 8;


const HACKER_TASKS = [
  {
    type: "password",
    instruction: "Digite a senha para invadir",
    hint: "A senha é o nome do protocolo da internet invertido (pti)",
    answer: "itp",
  },
  {
    type: "password",
    instruction: "Digite o código de acesso",
    hint: "Dica para os admins: é a soma de 7+8 escrita por extenso",
    answer: "quinze",
  },
  {
    type: "password",
    instruction: "Digite a chave de bypass",
    hint: "Dica para os admins: cor do céu em português",
    answer: "azul",
  },
  {
    type: "password",
    instruction: "Digite o token de invasão",
    hint: "Dica para os admins: oposto de guerra",
    answer: "paz",
  },
  {
    type: "password",
    instruction: "Digite a senha do firewall",
    hint: "Dica para os admins: quantos lados tem um triângulo (por extenso)",
    answer: "três",
  },
  {
    type: "password",
    instruction: "Digite o código da matrix",
    hint: "Dica para os admins: primeiro mês do ano em minúsculo",
    answer: "janeiro",
  },
  {
    type: "password",
    instruction: "Digite a senha mestra",
    hint: "Dica para os admins: animal que late (em minúsculo)",
    answer: "cachorro",
  },
  {
    type: "password",
    instruction: "Digite o código de exploit",
    hint: "Dica para os admins: número de horas num dia (por extenso)",
    answer: "vinte e quatro",
  },
  {
    type: "password",
    instruction: "Digite a chave de acesso root",
    hint: "Dica para os admins: elemento químico do ouro (símbolo em minúsculo)",
    answer: "au",
  },
  {
    type: "password",
    instruction: "Digite o token secreto",
    hint: "Dica para os admins: mês do natal em minúsculo",
    answer: "dezembro",
  },
  {
    type: "password",
    instruction: "Digite a senha de administrador",
    hint: "Dica para os admins: fruta amarela curva em minúsculo",
    answer: "banana",
  },
  {
    type: "password",
    instruction: "Digite o código de intrusão",
    hint: "Dica para os admins: maior planeta do sistema solar em minúsculo",
    answer: "jupiter",
  },
];

const ADMIN_TASKS = [
  {
    type: "password",
    instruction: "Digite o código de defesa",
    hint: "Para bloquear este nó: protocolo de segurança SSL (em minúsculo)",
    answer: "ssl",
  },
  {
    type: "password",
    instruction: "Digite a chave de restauração",
    hint: "Para restaurar: número de bits num byte (por extenso)",
    answer: "oito",
  },
  {
    type: "password",
    instruction: "Digite o código de patch",
    hint: "Para aplicar patch: cor do sangue em minúsculo",
    answer: "vermelho",
  },
  {
    type: "password",
    instruction: "Digite a senha de recuperação",
    hint: "Para recuperar: estação mais quente do ano em minúsculo",
    answer: "verão",
  },
  {
    type: "password",
    instruction: "Digite o token de reparo",
    hint: "Para reparar: oposto de noite em minúsculo",
    answer: "dia",
  },
  {
    type: "password",
    instruction: "Digite o código de firewall",
    hint: "Para ativar firewall: número de continentes (por extenso)",
    answer: "sete",
  },
  {
    type: "password",
    instruction: "Digite a chave de backup",
    hint: "Para restaurar backup: planeta mais próximo do sol em minúsculo",
    answer: "mercurio",
  },
  {
    type: "password",
    instruction: "Digite o código antivírus",
    hint: "Para ativar antivírus: animal mais rápido do mundo em minúsculo",
    answer: "guepardo",
  },
  {
    type: "password",
    instruction: "Digite a senha de bloqueio",
    hint: "Para bloquear: número de jogadores num time de futebol (por extenso)",
    answer: "onze",
  },
  {
    type: "password",
    instruction: "Digite o token de segurança",
    hint: "Para proteger: líquido que cobre 70% da terra em minúsculo",
    answer: "água",
  },
  {
    type: "password",
    instruction: "Digite o código de proteção",
    hint: "Para proteger: metal precioso branco em minúsculo",
    answer: "prata",
  },
  {
    type: "password",
    instruction: "Digite a chave de defesa final",
    hint: "Para defender: oposto de frio em minúsculo",
    answer: "quente",
  },
];


function createNetwork() {
  const nodes = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      id: i,
      status: "secure",
      type: ["server", "database", "firewall", "router"][i % 4],
      label: `Node-${String(i + 1).padStart(2, "0")}`,
      hackerTask: HACKER_TASKS[i],
      adminTask: ADMIN_TASKS[i],
      hackerId: null,
      adminId: null,
    });
  }
  return nodes;
}

const rooms = new Map();
const clients = new Map();

function createRoom(roomId) {
  return {
    id: roomId,
    phase: "lobby",
    network: createNetwork(),
    players: {},
    timer: GAME_DURATION,
    timerInterval: null,
    winner: null,
    hackedCount: 0,
    log: [],
  };
}

function getRoomSummary(room) {
  return {
    id: room.id,
    phase: room.phase,
    network: room.network.map(n => ({
      id: n.id,
      status: n.status,
      type: n.type,
      label: n.label,
      hackerId: n.hackerId,
      adminId: n.adminId,
      hackerTaskInstruction: n.hackerTask.instruction,
      adminTaskHint: n.hackerTask.hint,
      adminTaskInstruction: n.adminTask.instruction,
      adminTaskHint2: n.adminTask.hint,
    })),
    players: Object.values(room.players).map(p => ({
      id: p.id,
      name: p.name,
      role: p.role,
      score: p.score,
    })),
    timer: room.timer,
    winner: room.winner,
    hackedCount: room.hackedCount,
    log: room.log.slice(-8),
  };
}

function broadcast(room, msg) {
  const data = JSON.stringify(msg);
  Object.values(room.players).forEach(p => {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(data);
    }
  });
}

function addLog(room, text, type = "info") {
  room.log.push({ text, type, t: Date.now() });
  if (room.log.length > 30) room.log.shift();
}

function checkWinCondition(room) {
  const hackedNodes = room.network.filter(n => n.status === "hacked").length;
  room.hackedCount = hackedNodes;
  if (hackedNodes >= WIN_THRESHOLD) {
    endGame(room, "hackers");
    return true;
  }
  if (room.timer <= 0) {
    endGame(room, hackedNodes >= WIN_THRESHOLD / 2 ? "hackers" : "admins");
    return true;
  }
  return false;
}

function endGame(room, winner) {
  room.phase = "ended";
  room.winner = winner;
  clearInterval(room.timerInterval);
  room.network.forEach(n => {
    n.status = n.status === "hacking" ? "secure" : n.status === "repairing" ? "hacked" : n.status;
    n.hackerId = null;
    n.adminId = null;
  });
  const hackedFinal = room.network.filter(n => n.status === "hacked").length;
  room.hackedCount = hackedFinal;
  addLog(room, winner === "hackers" ? "⚠ Rede comprometida! Hackers venceram!" : "✓ Rede protegida! Admins venceram!", "system");
  broadcast(room, { type: "state", state: getRoomSummary(room) });
}

function startGame(room) {
  room.phase = "playing";
  room.timer = GAME_DURATION;
  room.network = createNetwork();
  room.winner = null;
  room.hackedCount = 0;
  room.log = [];
  addLog(room, "Jogo iniciado! Rede ativada.", "system");

  room.timerInterval = setInterval(() => {
    if (room.phase !== "playing") {
      clearInterval(room.timerInterval);
      return;
    }
    room.timer = Math.max(0, room.timer - 1);
    broadcast(room, { type: "state", state: getRoomSummary(room) });
    checkWinCondition(room);
  }, 1000);
}


function handleHack(room, player, nodeId, answer) {
  const node = room.network[nodeId];
  if (!node || node.status !== "secure" || player.role !== "hacker") return;

  const correct = answer.trim().toLowerCase() === node.hackerTask.answer.toLowerCase();
  if (!correct) {
    player.ws.send(JSON.stringify({ type: "task_result", nodeId, success: false, message: "Senha incorreta! Tente novamente." }));
    return;
  }

  node.status = "hacked";
  node.hackerId = null;
  player.score += 10;
  room.hackedCount = room.network.filter(n => n.status === "hacked").length;
  addLog(room, `${player.name} invadiu ${node.label}!`, "hack");
  player.ws.send(JSON.stringify({ type: "task_result", nodeId, success: true }));
  checkWinCondition(room);
  broadcast(room, { type: "state", state: getRoomSummary(room) });
}

function handleRepair(room, player, nodeId, answer) {
  const node = room.network[nodeId];
  if (!node || player.role !== "admin") return;
  if (node.status !== "hacked" && node.status !== "hacking") return;

  const correct = answer.trim().toLowerCase() === node.adminTask.answer.toLowerCase();
  if (!correct) {
    player.ws.send(JSON.stringify({ type: "task_result", nodeId, success: false, message: "Código incorreto! Tente novamente." }));
    return;
  }

  if (node.status === "hacking") {
    addLog(room, `${player.name} bloqueou invasão em ${node.label}!`, "repair");
  } else {
    addLog(room, `${player.name} restaurou ${node.label}!`, "repair");
  }

  node.status = "secure";
  node.hackerId = null;
  node.adminId = null;
  player.score += 8;
  player.ws.send(JSON.stringify({ type: "task_result", nodeId, success: true }));
  broadcast(room, { type: "state", state: getRoomSummary(room) });
}


let nextPlayerId = 1;

wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    const client = clients.get(ws);

    if (msg.type === "join") {
      const roomId = msg.roomId || "sala1";
      if (!rooms.has(roomId)) rooms.set(roomId, createRoom(roomId));
      const room = rooms.get(roomId);

      const playerId = `p${nextPlayerId++}`;
      const player = {
        id: playerId,
        name: msg.name || `Player${playerId}`,
        role: msg.role || "hacker",
        score: 0,
        ws,
      };

      room.players[playerId] = player;
      clients.set(ws, { roomId, playerId });

      addLog(room, `${player.name} entrou como ${player.role === "hacker" ? "Hacker" : "Admin"}`, "system");
      ws.send(JSON.stringify({ type: "joined", playerId, state: getRoomSummary(room) }));
      broadcast(room, { type: "state", state: getRoomSummary(room) });
      return;
    }

    if (!client) return;
    const room = rooms.get(client.roomId);
    if (!room) return;
    const player = room.players[client.playerId];
    if (!player) return;

    if (msg.type === "start" && room.phase === "lobby") {
      startGame(room);
      broadcast(room, { type: "state", state: getRoomSummary(room) });
      return;
    }

    if (msg.type === "restart" && room.phase === "ended") {
      clearInterval(room.timerInterval);
      room.phase = "lobby";
      room.network = createNetwork();
      room.winner = null;
      room.hackedCount = 0;
      room.log = [];
      Object.values(room.players).forEach(p => p.score = 0);
      addLog(room, "Sala resetada. Prontos para novo jogo.", "system");
      broadcast(room, { type: "state", state: getRoomSummary(room) });
      return;
    }

    if (room.phase !== "playing") return;

    if (msg.type === "hack") handleHack(room, player, msg.nodeId, msg.answer || "");
    if (msg.type === "repair") handleRepair(room, player, msg.nodeId, msg.answer || "");
  });

  ws.on("close", () => {
    const client = clients.get(ws);
    if (client) {
      const room = rooms.get(client.roomId);
      if (room) {
        const player = room.players[client.playerId];
        if (player) {
          addLog(room, `${player.name} saiu da sala`, "system");
          delete room.players[client.playerId];
          broadcast(room, { type: "state", state: getRoomSummary(room) });
        }
      }
      clients.delete(ws);
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n🟢 Servidor rodando em http://localhost:${PORT}\n`);
});