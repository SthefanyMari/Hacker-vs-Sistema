# ⚡ Hacker vs Sistema

Jogo multiplayer em tempo real com WebSocket.

## Como jogar

### 1. Instalar dependências
```bash
npm install
```

### 2. Iniciar o servidor
```bash
npm start
```

O servidor roda em `http://localhost:3000`

### 3. Conectar jogadores

- Abra o link `http://localhost:3000` no navegador
- Para jogar em rede local: outros jogadores usam o IP da sua máquina, ex: `http://192.168.1.10:3000`
- Cada jogador escolhe um nome, um lado (Hacker ou Admin) e o nome da sala
- Jogadores na mesma sala competem entre si

---

## Mecânica

| Time | Ação | Pontos |
|------|------|--------|
| 💀 Hacker | Invadir um nó com sucesso | +10 pts |
| 🛡️ Admin | Reparar ou bloquear um nó | +8 pts |

**Hackers vencem** se invadirem 8 de 12 nós antes do tempo acabar.  
**Admins vencem** se protegerem a rede pelos 2 minutos.

### Como funciona

- Clique em um **nó seguro** para iniciar invasão (hacker)
- Clique em um **nó comprometido ou sendo invadido** para reparar (admin)
- Clique no nó em que você está atuando para **cancelar**
- Cada jogador pode atuar em apenas 1 nó por vez

---

## Arquitetura

```
server.js         ← Servidor HTTP + WebSocket (Node.js puro + ws)
public/
  index.html      ← Cliente (HTML/CSS/JS sem frameworks)
```

### Mensagens WebSocket (cliente → servidor)

| Tipo | Payload | Descrição |
|------|---------|-----------|
| `join` | `{ name, role, roomId }` | Entrar na sala |
| `start` | — | Iniciar o jogo |
| `hack` | `{ nodeId }` | Invadir nó |
| `repair` | `{ nodeId }` | Reparar nó |
| `cancel` | `{ nodeId }` | Cancelar ação |
| `restart` | — | Resetar sala |

### Mensagens WebSocket (servidor → cliente)

| Tipo | Payload | Descrição |
|------|---------|-----------|
| `joined` | `{ playerId, state }` | Confirmação de entrada |
| `state` | `{ state }` | Estado completo do jogo |

---

## Parâmetros ajustáveis (server.js)

```js
const GAME_DURATION = 120;  // duração da partida em segundos
const NODE_COUNT = 12;      // total de nós na rede
const HACK_TIME = 4000;     // ms para invadir um nó
const REPAIR_TIME = 3000;   // ms para reparar um nó
const WIN_THRESHOLD = 8;    // nós invadidos para hackers vencerem
```
