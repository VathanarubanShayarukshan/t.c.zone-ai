import express from "express";
import bodyParser from "body-parser";

const app = express();
app.use(bodyParser.json());
app.use(express.static("public"));

const OPENAI_API_KEY = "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"; // உங்கள் OpenAI API key

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 🧠 Local knowledge
const knowledgeBase = {
  "who is your owner": { text: "TamilCyberZone's Owner Vathanaruban Shayarukshan" },
  "who are you": { text: "I'm Stairo yourlloswerswer i can answer to your all of the question" },
  "hi": { text: "hi, how can i help you?" },
  "hello": { text: "hello how can i help you?" },
};

// 🔹 Dynamic import for node-fetch
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// 🔹 Wikipedia
async function fetchWikipedia(q) {
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`);
    if (!r.ok) return null;
    const j = await r.json();
    return j.extract ? { text: j.extract, link: j.content_urls?.desktop?.page || null } : null;
  } catch {
    return null;
  }
}

// 🔹 DuckDuckGo
async function fetchDuckDuckGo(q) {
  try {
    const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_redirect=1&skip_disambig=1`);
    if (!r.ok) return null;
    const j = await r.json();
    if (j.AbstractText) return { text: j.AbstractText, link: j.AbstractURL || null };
    return null;
  } catch {
    return null;
  }
}

// 🔹 OpenAI GPT
async function fetchChatGPT(query) {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are a multilingual helpful AI assistant." },
          { role: "user", content: query },
        ],
      }),
    });

    const data = await res.json();
    if (data.error) return null;
    return { text: data.choices[0].message.content };
  } catch {
    return null;
  }
}

// 🔹 Local match
function getLocalResponse(input) {
  const key = input.toLowerCase();
  for (const k in knowledgeBase) {
    if (key.includes(k)) {
      const data = knowledgeBase[k];
      if (data.link)
        return { text: data.text, link: data.link };
      return { text: data.text };
    }
  }
  return null;
}

const cache = new Map();

// 🔹 Chat endpoint
app.post("/api/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Message required" });

  if (cache.has(message)) return res.json({ reply: cache.get(message) });

  try {
    let results = [];

    const local = getLocalResponse(message);
    if (local) results.push(local);

    const wiki = await fetchWikipedia(message);
    if (wiki) results.push(wiki);

    const duck = await fetchDuckDuckGo(message);
    if (duck) results.push(duck);

    if (results.length === 0) {
      const ai = await fetchChatGPT(message);
      if (ai) results.push(ai);
    }

    // 🧩 Combine replies (no source names)
    let reply = "";
    for (const r of results) {
      reply += `${r.text}<br>`;
      if (r.link) reply += `<a class="link" href="${r.link}" target="_blank">மேலும் படிக்க</a><br><br>`;
    }

    if (!reply) reply = "மன்னிக்கவும், தகவல் கிடைக்கவில்லை.";

    cache.set(message, reply);
    res.json({ reply });
  } catch (err) {
    console.error("Server Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`✅ Tamil Cyber Zone AI running → http://localhost:${PORT}`));








