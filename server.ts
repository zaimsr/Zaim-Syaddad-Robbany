import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(express.json());

// --- INTERNAL STATE ---
const state = {
  relays: [
    { id: '1', name: 'Relay 1', isOn: false },
    { id: '2', name: 'Relay 2', isOn: false },
    { id: '3', name: 'Relay 3', isOn: false },
    { id: '4', name: 'Relay 4', isOn: false },
  ],
  sensors: {
    temperature: 0,
    humidity: 0,
    lastUpdate: null as string | null,
  },
  variations: {
    v1: false,
    v2: false,
  }
};

// --- TELEGRAM BOT ---
const token = '8749143834:AAHqG6xpA7N8ztI2dBH92s9_QW3YembMsEA';
const bot = new TelegramBot(token, { polling: true });

const notifyStatus = (chatId: number, msg: string) => {
  bot.sendMessage(chatId, msg);
};

bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text?.toLowerCase() || '';

  if (text === '/start') {
    bot.sendMessage(chatId, 'Welcome to IoT Home Controller!\nCommands:\n/status - Get current state\n/on [1-4]\n/off [1-4]\n/v1 [on/off]\n/v2 [on/off]');
    return;
  }

  // Indonesian Voice Commands matching
  if (text.includes('nyalakan lampu')) {
    state.relays.forEach(r => r.isOn = true);
    bot.sendMessage(chatId, 'Semua lampu telah dinyalakan.');
  } else if (text.includes('matikan lampu')) {
    state.relays.forEach(r => r.isOn = false);
    bot.sendMessage(chatId, 'Semua lampu telah dimatikan.');
  } else if (text.includes('berapa temperatur') || text.includes('suhu')) {
    bot.sendMessage(chatId, `Suhu saat ini: ${state.sensors.temperature}°C`);
  } else if (text.includes('berapa kelembapan')) {
    bot.sendMessage(chatId, `Kelembapan saat ini: ${state.sensors.humidity}%`);
  } else if (text.includes('variasi 1')) {
    state.variations.v1 = !state.variations.v1;
    bot.sendMessage(chatId, `Variasi 1 ${state.variations.v1 ? 'Aktif' : 'Nonaktif'}.`);
  } else if (text.includes('variasi 2')) {
    state.variations.v2 = !state.variations.v2;
    bot.sendMessage(chatId, `Variasi 2 ${state.variations.v2 ? 'Aktif' : 'Nonaktif'}.`);
  }

  // Exact Match Commands
  if (text === '/status' || text === '/state') {
    let response = `=== STATUS PERANGKAT ===\n`;
    state.relays.forEach(r => response += `${r.name}: ${r.isOn ? 'ON' : 'OFF'}\n`);
    response += `Suhu: ${state.sensors.temperature}°C\n`;
    response += `Kelembapan: ${state.sensors.humidity}%\n`;
    bot.sendMessage(chatId, response);
  }
});

// --- API ROUTES ---

// Get full state
app.get('/api/state', (req, res) => {
  res.json(state);
});

// Toggle relay
app.post('/api/relay/:id/toggle', (req, res) => {
  const { id } = req.params;
  const relay = state.relays.find(r => r.id === id);
  if (relay) {
    relay.isOn = !relay.isOn;
    // Broadcast notification to Telegram (assuming a set CHAT_ID or last known)
    const CHAT_ID = '8611103848'; // From user request
    bot.sendMessage(CHAT_ID, `[DASHBOARD] ${relay.name} turned ${relay.isOn ? 'ON' : 'OFF'}`);
    res.json({ success: true, state: relay });
  } else {
    res.status(404).json({ error: 'Relay not found' });
  }
});

// Toggle variation
app.post('/api/variation/:type', (req, res) => {
  const { type } = req.params;
  if (type === 'v1' || type === 'v2') {
    state.variations[type] = !state.variations[type];
    res.json({ success: true, state: state.variations });
  } else {
    res.status(400).json({ error: 'Invalid variation type' });
  }
});

// Hardware Sync (ESP32 Calls this)
app.post('/api/hardware/sync', (req, res) => {
  const { temperature, humidity, relayStates } = req.body;

  if (temperature !== undefined) state.sensors.temperature = temperature;
  if (humidity !== undefined) state.sensors.humidity = humidity;
  state.sensors.lastUpdate = new Date().toISOString();

  // Return desired states to device
  res.json({
    relays: state.relays,
    variations: state.variations
  });
});

// Serve frontend
const distPath = path.join(__dirname, 'dist');
if (process.env.NODE_ENV === 'production' || !process.env.VITE_DEV_SERVER) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${port}`);
});

