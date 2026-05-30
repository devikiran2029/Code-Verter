// ── CodeVerter Backend – Groq (Free) ─────────────────────
// Run: node server.js
// Requires: npm install express cors node-fetch dotenv

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // serves index.html, style.css, app.js

// ── /convert endpoint ─────────────────────────────────────
app.post('/convert', async function(req, res) {
  const prompt = req.body.prompt;

  if (!prompt || prompt.trim() === '') {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
      },
      body: JSON.stringify({
        model:      'llama-3.3-70b-versatile',   // free model on Groq
        max_tokens: 2048,
        messages: [
          {
            role: 'system',
            content: 'You are an expert code converter. When given code to convert, return ONLY the converted code. No explanations, no markdown fences, no backticks. Just raw code.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const e = await response.json().catch(function() { return {}; });
      throw new Error(e.error ? e.error.message : 'Groq API error ' + response.status);
    }

    const data = await response.json();
    var result = data.choices[0].message.content.trim();

    // Strip any accidental markdown code fences
    result = result.replace(/^```[\w]*\n?/gm, '').replace(/^```$/gm, '').trim();

    return res.json({ result: result });

  } catch (err) {
    console.error('Groq error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, function() {
  console.log('');
  console.log('  ⚡ CodeVerter is running!');
  console.log('  👉 Open http://localhost:' + PORT + ' in your browser');
  console.log('');
});