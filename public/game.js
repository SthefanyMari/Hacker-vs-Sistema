let ws = null;
let myRole = 'hacker';
let myId = null;
let roomId = 'sala1';
let lastState = null;

const NODE_ICONS = { server: '🖥️', database: '🗄️', firewall: '🔥', router: '📡' };


function selectRole(role) {
  myRole = role;
  document.getElementById('role-hacker').classList.toggle('selected', role === 'hacker');
  document.getElementById('role-admin').classList.toggle('selected', role === 'admin');
}

function joinGame() {
  const name = document.getElementById('name-input').value.trim() || 'Player';
  roomId = document.getElementById('room-input').value.trim() || 'sala1';
  const host = document.getElementById('host-input').value.trim() || location.hostname;
  const wsUrl = location.protocol === 'https:'
    ? `wss://${host}`
    : `ws://${host}:3000`;

  const btn = document.getElementById('join-btn');
  btn.textContent = '[ CONECTANDO... ]';
  btn.disabled = true;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'join', name, role: myRole, roomId }));
  };

  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'joined') {
      myId = msg.playerId;
      showGame(msg.state);
    } else if (msg.type === 'state') {
      updateGame(msg.state);
    } else if (msg.type === 'task_result') {
      handleTaskResult(msg);
    }
  };

  ws.onerror = () => {
    showLobbyError('Não foi possível conectar. Verifique o IP e se o servidor está rodando.');
    btn.textContent = '[ CONECTAR ]';
    btn.disabled = false;
  };

  ws.onclose = () => {
    if (!myId) {
      btn.textContent = '[ CONECTAR ]';
      btn.disabled = false;
    }
  };
}

function showLobbyError(msg) {
  const el = document.getElementById('lobby-error');
  el.textContent = msg;
  el.style.display = 'block';
}


function showGame(state) {
  document.getElementById('lobby').style.display = 'none';
  document.getElementById('game').style.display = 'block';
  document.getElementById('room-label').textContent = roomId.toUpperCase();

  const me = state.players.find(p => p.id === myId);
  if (me) {
    const badge = document.getElementById('my-badge');
    badge.className = `player-badge ${me.role}`;
    badge.textContent = `${me.role === 'hacker' ? '💀' : '🛡️'} ${me.name}`;
    myRole = me.role;
  }
  updateGame(state);
}

function startGame() {
  ws.send(JSON.stringify({ type: 'start' }));
}

function restartGame() {
  document.getElementById('win-overlay').classList.remove('visible');
  ws.send(JSON.stringify({ type: 'restart' }));
}


let activeTaskNodeId = null;

function openTaskModal(nodeId) {
  if (!lastState || lastState.phase !== 'playing') return;
  const node = lastState.network[nodeId];
  if (!node) return;

  const isHacker = myRole === 'hacker';
  const canAct = isHacker
    ? node.status === 'secure'
    : (node.status === 'hacked' || node.status === 'hacking');

  if (!canAct) return;

  activeTaskNodeId = nodeId;

  const modal = document.getElementById('task-modal');
  const title = document.getElementById('task-modal-title');
  const instruction = document.getElementById('task-instruction');
  const hint = document.getElementById('task-hint');
  const input = document.getElementById('task-input');
  const feedback = document.getElementById('task-feedback');

  if (isHacker) {
    title.textContent = `💀 Invadir ${node.label}`;
    title.style.color = 'var(--red)';
    instruction.textContent = node.hackerTaskInstruction;
    hint.textContent = node.adminTaskHint; 
    hint.style.color = 'var(--amber)';
  } else {
    title.textContent = `🛡️ Defender ${node.label}`;
    title.style.color = 'var(--green)';
    instruction.textContent = node.adminTaskInstruction;
    hint.textContent = node.adminTaskHint2;
    hint.style.color = 'var(--blue)';
  }

  input.value = '';
  feedback.textContent = '';
  feedback.style.color = '';
  modal.classList.add('visible');
  input.focus();
}

function closeTaskModal() {
  document.getElementById('task-modal').classList.remove('visible');
  activeTaskNodeId = null;
}

function submitTask() {
  if (activeTaskNodeId === null) return;
  const answer = document.getElementById('task-input').value;
  const type = myRole === 'hacker' ? 'hack' : 'repair';
  ws.send(JSON.stringify({ type, nodeId: activeTaskNodeId, answer }));
}

function handleTaskResult(msg) {
  if (msg.success) {
    closeTaskModal();
  } else {
    const feedback = document.getElementById('task-feedback');
    feedback.textContent = msg.message;
    feedback.style.color = 'var(--red)';
    document.getElementById('task-input').value = '';
    document.getElementById('task-input').focus();
  }
}


function translateStatus(s) {
  return { secure: 'SEGURO', hacking: 'INVADINDO', hacked: 'COMPROMETIDO', repairing: 'REPARANDO' }[s] || s;
}

function updateGame(state) {
  lastState = state;

  const t = state.timer;
  const min = Math.floor(t / 60);
  const sec = String(t % 60).padStart(2, '0');
  const timerEl = document.getElementById('timer');
  timerEl.textContent = `${min}:${sec}`;
  timerEl.className = 'timer' + (t <= 30 ? ' critical' : '');

  const hacked = state.hackedCount || state.network.filter(n => n.status === 'hacked').length;
  document.getElementById('hack-count').textContent = hacked;
  document.getElementById('hack-progress-bar').style.width = `${(hacked / 12) * 100}%`;

  const me = state.players.find(p => p.id === myId);
  if (me) document.getElementById('my-score').textContent = me.score;

  const startBar = document.getElementById('start-bar');
  if (state.phase === 'lobby') {
    startBar.style.display = 'flex';
    document.getElementById('start-info').textContent =
      `${state.players.length} jogador(es) na sala — qualquer um pode iniciar`;
  } else {
    startBar.style.display = 'none';
  }

  document.getElementById('player-list').innerHTML = state.players.map(p => `
    <div class="player-row">
      <span>
        <span class="player-role-dot ${p.role}-dot"></span>
        ${p.name}${p.id === myId ? ' <span style="color:var(--cyan);font-size:0.6rem">(você)</span>' : ''}
      </span>
      <span class="score">${p.score}pts</span>
    </div>
  `).join('');

  document.getElementById('network-grid').innerHTML = state.network.map(node => {
    const isActionable = state.phase === 'playing' && (
      (myRole === 'hacker' && node.status === 'secure') ||
      (myRole === 'admin' && (node.status === 'hacked' || node.status === 'hacking'))
    );
    const hint = myRole === 'hacker' ? '[ INVADIR ]' : '[ DEFENDER ]';

    return `
      <div class="node-card ${node.status}${isActionable ? ' actionable' : ''}"
           onclick="openTaskModal(${node.id})">
        <div class="node-icon">${NODE_ICONS[node.type] || '💻'}</div>
        <div class="node-label">${node.label}</div>
        <div class="node-type">${node.type}</div>
        <span class="node-status ${node.status}">${translateStatus(node.status)}</span>
        <div class="node-action-hint">${isActionable ? hint : ''}</div>
      </div>`;
  }).join('');

  document.getElementById('log-area').innerHTML = [...state.log].reverse().map(l =>
    `<div class="log-entry ${l.type}">${l.text}</div>`
  ).join('');

  if (state.phase === 'ended' && state.winner) {
    const title = document.getElementById('win-title');
    const subtitle = document.getElementById('win-subtitle');

    title.className = `win-title ${state.winner}`;
    title.textContent = state.winner === 'hackers' ? '💀 HACKERS VENCERAM' : '🛡️ ADMINS VENCERAM';
    subtitle.textContent = state.winner === 'hackers'
      ? `Rede comprometida — ${hacked} de 12 nós invadidos`
      : `Rede protegida — apenas ${hacked} nós comprometidos`;

    document.getElementById('win-score-grid').innerHTML = state.players
      .sort((a, b) => b.score - a.score)
      .map(p => `
        <div class="win-score-card">
          <div class="win-score-name">${p.role === 'hacker' ? '💀' : '🛡️'} ${p.name}</div>
          <div class="win-score-pts">${p.score}</div>
        </div>
      `).join('');

    document.getElementById('win-overlay').classList.add('visible');
  }
}

document.getElementById('host-input').placeholder = location.hostname;

document.getElementById('task-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitTask();
  if (e.key === 'Escape') closeTaskModal();
});