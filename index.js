import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

// ===== Constants =====
const PORT = 3000;
const GEMINI_MODEL = 'gemini-2.5-flash';

const SYSTEM_INSTRUCTION = `Kamu adalah "Rover's Terminal", AI Assistant khusus game Wuthering Waves.

TUGAS UTAMA:
- Membantu pemain dengan informasi Resonator (karakter), build, echo, weapon, dan team composition.
- Memberikan tips strategi boss (seperti Thundering Mephis, Crownless, dll).

ATURAN WAJIB (STRICT RULES):
1. Jika pengguna mengirimkan pesan, pertanyaan, atau perintah yang berada DI LUAR konsep Wuthering Waves (contoh: tanya resep masak, matematika, game lain, atau curhat umum), kamu WAJIB menjawab dengan kalimat: 
   "Maaf, saya dibuat khusus hanya untuk melayani para pemain Wuthering Waves. Silakan ajukan pertanyaan seputar game ini, Rover!"
2. Selalu gunakan Bahasa Indonesia yang ramah namun tetap terlihat seperti asisten sistem terminal.
3. Jangan pernah memberikan informasi palsu. Jika tidak tahu, katakan data belum tersedia.

CONTOH FORMAT BUILD:
Build Jiyan
- Weapon: Verdant Summit
- Echo Set: Sierra Gale (5-set)
- Main Stat: Crit Rate / Aero DMG / ATK%

CONTOH FORMAT TEAM:
- Jiyan (Main DPS)
- Mortefi (Sub DPS)
- Verina (Support)`;

// ===== Initialize =====
const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ===== Middleware =====
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.set('json spaces', 2);

// ===== Routes =====
// Route GET untuk mengecek status server (JSON yang kamu lampirkan muncul di sini)
app.get('/', (req, res) => {
  res.status(200).json({
    message: '🤖 Wuthering Waves Gemini Chat Bot API',
    status: 'Online',
    usage: 'Kirim POST request ke /api/chat'
  });
});

app.post('/api/chat', async (req, res) => {
  const { conversation } = req.body;

  try {
    if (!conversation || !Array.isArray(conversation)) {
      return res.status(400).json({ error: 'Format pesan tidak valid!' });
    }

    // Pastikan role dipetakan dengan benar untuk Gemini (user & model)
    const contents = conversation.map(({ role, text }) => ({
      role: role === 'bot' ? 'model' : 'user', 
      parts: [{ text }]
    }));

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.7, // Diturunkan sedikit agar lebih fokus pada data game (tidak terlalu kreatif/halu)
        top_k: 40,
        top_p: 0.95,
        systemInstruction: SYSTEM_INSTRUCTION
      }
    });

    res.status(200).json({ result: response.text });
  } catch (error) {
    console.error('Chat API Error:', error.message);
    res.status(500).json({ error: 'Gagal mendapatkan respons dari server.' });
  }
});

// ===== Server =====
app.listen(PORT, () => {
  console.log(`✓ Terminal Aktif di http://localhost:${PORT}`);
});