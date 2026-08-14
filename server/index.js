import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import ogs from 'open-graph-scraper';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 20000);
const GEMINI_RETRIES = Number(process.env.GEMINI_RETRIES || 2);

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ error: 'Invalid token' });

  req.userId = user.id;
  next();
}

const app = express();

// CORS: allow configured origins + Chrome extensions + local dev
const envOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : [];
const allowedOrigins = Array.from(new Set([...envOrigins, 'http://localhost:5173', 'http://localhost:5174']));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (Chrome extensions, curl, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`Not allowed by CORS: ${origin}`));
  },
}));
app.use(express.json());

function truncateToWords(text, maxWords = 3000) {
  const words = (text || '').split(/\s+/).filter(Boolean);
  return words.slice(0, maxWords).join(' ');
}

function estimateReadTimeFromText(text) {
  return Math.max(1, Math.round((text || '').split(/\s+/).filter(Boolean).length / 200));
}

function withTimeout(promise, timeoutMs, message = 'AI request timed out') {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), timeoutMs)),
  ]);
}

async function generateJsonWithRetry({ prompt, schema, fallback, taskName }) {
  if (!ai) {
    console.error(`[${taskName}] GEMINI_API_KEY is not set`);
    return fallback;
  }

  let lastErr;
  for (let attempt = 1; attempt <= GEMINI_RETRIES + 1; attempt += 1) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseJsonSchema: schema,
          },
        }),
        GEMINI_TIMEOUT_MS,
      );
      return JSON.parse(response.text);
    } catch (err) {
      lastErr = err;
      console.error(`[${taskName}] attempt ${attempt} failed:`, err.message);
    }
  }

  console.error(`[${taskName}] returning fallback after retries:`, lastErr?.message || 'unknown error');
  return fallback;
}

// ============ PLATFORM DETECTION ============
const PLATFORMS = [
  { domains: ['twitter.com', 'x.com'], name: 'X', color: '#000000', icon: 'twitter' },
  { domains: ['instagram.com'], name: 'Instagram', color: '#E1306C', icon: 'instagram' },
  { domains: ['reddit.com'], name: 'Reddit', color: '#FF4500', icon: 'reddit' },
  { domains: ['youtube.com', 'youtu.be'], name: 'YouTube', color: '#FF0000', icon: 'youtube' },
  { domains: ['linkedin.com'], name: 'LinkedIn', color: '#0A66C2', icon: 'linkedin' },
  { domains: ['substack.com'], name: 'Substack', color: '#FF6719', icon: 'substack' },
  { domains: ['pinterest.com'], name: 'Pinterest', color: '#E60023', icon: 'pinterest' },
  { domains: ['github.com'], name: 'GitHub', color: '#333333', icon: 'github' },
  { domains: ['medium.com'], name: 'Medium', color: '#000000', icon: 'medium' },
];

function detectPlatform(url) {
  try {
    const hostname = new URL(url).hostname.replace('www.', '');
    for (const p of PLATFORMS) {
      if (p.domains.some(d => hostname === d || hostname.endsWith('.' + d))) {
        return { name: p.name, color: p.color, icon: p.icon };
      }
    }
  } catch { }
  return { name: 'Web', color: '#6B7280', icon: 'globe' };
}

function parseTwitterUrl(url) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length >= 1) {
      return { username: parts[0], tweetId: parts[2] || null };
    }
  } catch { }
  return { username: null, tweetId: null };
}

// ============ REUSABLE: UNFURL ============
async function unfurlLink(url) {
  const platform = detectPlatform(url);

  // Twitter/X — oEmbed API
  if (platform.name === 'X') {
    const { username, tweetId } = parseTwitterUrl(url);
    if (tweetId) {
      try {
        const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&maxwidth=550&omit_script=true`;
        const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
        if (resp.ok) {
          const data = await resp.json();
          const html = data.html || '';
          const pMatch = html.match(/<p[^>]>([\s\S]*?)<\/p>/i);
          const tweetText = pMatch
            ? pMatch[1]
              .replace(/<br\s*\/?>/gi, '\n')
              .replace(/<[^>]+>/g, '')
              .replace(/&amp;/g, '&')
              .replace(/&quot;/g, '"')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .trim()
            : '';
          return {
            title: `@${data.author_name || username}`,
            description: tweetText,
            image: null,
            siteName: 'X',
            platform: 'X',
            platformColor: platform.color,
            platformIcon: platform.icon,
            url,
            favicon: null,
            twitterUsername: data.author_name || username,
          };
        }
      } catch (err) {
        console.log('Twitter oEmbed failed:', err.message);
      }
    }
    return {
      title: username ? `@${username}` : 'Post on X',
      description: tweetId ? `Tweet by @${username}` : '',
      image: null, siteName: 'X', platform: 'X',
      platformColor: platform.color, platformIcon: platform.icon,
      url, favicon: null, twitterUsername: username,
    };
  }

  // Standard OG scraping
  try {
    const { result } = await ogs({
      url,
      timeout: 10000,
      fetchOptions: {
        headers: {
          'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        },
      },
    });
    const image = result.ogImage?.[0]?.url || result.twitterImage?.[0]?.url || null;
    return {
      title: result.ogTitle || result.twitterTitle || result.dcTitle || url,
      description: result.ogDescription || result.twitterDescription || result.dcDescription || '',
      image, siteName: result.ogSiteName || platform.name,
      platform: platform.name, platformColor: platform.color, platformIcon: platform.icon,
      url, favicon: result.favicon || null,
    };
  } catch (err) {
    console.error('Unfurl error:', err?.message || err?.error || err);
    return {
      title: url, description: '', image: null,
      siteName: platform.name, platform: platform.name,
      platformColor: platform.color, platformIcon: platform.icon,
      url, favicon: null,
    };
  }
}

// ============ REUSABLE: AI TAG ============
async function autoTag({ title, description, url }) {
  const fallback = { tags: ['untagged'], summary: title || 'No summary available' };
  const prompt = `Analyze this web content and return a JSON object with exactly these fields:
- "tags": an array of 2-3 short topic tags (lowercase, single words or short phrases)
- "summary": a single concise sentence summarizing the content

Content:
Title: ${title}
Description: ${description}
URL: ${url}

Respond ONLY with valid JSON, no markdown fences.`;
  const parsed = await generateJsonWithRetry({
    prompt,
    taskName: 'autoTag',
    fallback,
    schema: {
      type: 'object',
      properties: {
        tags: { type: 'array', items: { type: 'string' } },
        summary: { type: 'string' },
      },
      required: ['tags', 'summary'],
    },
  });

  return {
    tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags.slice(0, 3) : fallback.tags,
    summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary : fallback.summary,
  };
}

async function fetchJinaMarkdown(url) {
  const jinaApiKey = process.env.JINA_API_KEY;
  const headers = {
    'Accept': 'application/json',
    'X-Return-Format': 'markdown',
  };
  if (jinaApiKey) {
    headers.Authorization = `Bearer ${jinaApiKey}`;
  }

  const response = await fetch(`https://r.jina.ai/${url}`, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(`Jina request failed with status ${response.status}`);
  }

  return response.text();
}

async function generateDeepSummary(markdownText) {
  const truncated = truncateToWords(markdownText, 3000);
  const fallback = {
    summary: 'No summary available right now.',
    keyPoints: [],
    deepTags: [],
    readTime: estimateReadTimeFromText(truncated),
  };

  const prompt = `You are a research assistant. Given the content of a webpage, return a JSON object with:
- summary: a 3-4 sentence summary of the main idea
- keyPoints: array of 3-5 bullet point strings, each max 15 words
- deepTags: array of 4-6 specific topic tags (more specific than the auto-tags, e.g. 'loss-aversion' not just 'psychology')
- readTime: estimated read time in minutes (integer)
Return only valid JSON, no markdown backticks.

Webpage content:
${truncated}`;

  const parsed = await generateJsonWithRetry({
    prompt,
    taskName: 'generateDeepSummary',
    fallback,
    schema: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        keyPoints: { type: 'array', items: { type: 'string' } },
        deepTags: { type: 'array', items: { type: 'string' } },
        readTime: { type: 'integer' },
      },
      required: ['summary', 'keyPoints', 'deepTags', 'readTime'],
    },
  });

  return {
    summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary : fallback.summary,
    keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.slice(0, 5) : fallback.keyPoints,
    deepTags: Array.isArray(parsed.deepTags) ? parsed.deepTags.slice(0, 6) : fallback.deepTags,
    readTime: Number.isInteger(parsed.readTime) ? parsed.readTime : fallback.readTime,
  };
}

async function synthesiseIdeasFromCards(sourceCards) {
  const context = sourceCards.map((card, index) => ({
    idx: index + 1,
    id: card.id,
    title: card.title || '',
    summary: typeof card.summary === 'string' ? card.summary : card.summary?.summary || '',
    deepTags: Array.isArray(card.summary?.deepTags) ? card.summary.deepTags : [],
    keyPoints: Array.isArray(card.summary?.keyPoints) ? card.summary.keyPoints : [],
    tags: Array.isArray(card.tags) ? card.tags : [],
    url: card.url || '',
  }));

  const fallback = [
    {
      title: 'The Psychology Behind Your Best Hooks',
      format: 'Reel',
      angle: 'Break down why certain ideas keep attention. Connect cognitive bias with practical examples.',
      outline: ['Open with a common hook mistake', 'Reveal 2 psychology triggers', 'Show before-after hook examples'],
    },
    {
      title: 'Turning Saved Insights Into Content Systems',
      format: 'Carousel',
      angle: 'Show how scattered saved links become a repeatable publishing system. Focus on clarity and process.',
      outline: ['Map themes across saved cards', 'Group into content pillars', 'Create a weekly remix workflow'],
    },
    {
      title: 'From Reading to Revenue Content Angles',
      format: 'Thread',
      angle: 'Translate research notes into positioning ideas that attract clients. Combine insight with execution.',
      outline: ['Lead with one surprising finding', 'Tie insight to audience pain', 'Close with a concrete call to action'],
    },
  ];

  const prompt = `You are a creative content strategist for a personal brand focused on marketing psychology.
Given a set of saved ideas and articles, generate 3 specific content ideas that creatively combine themes across these sources.
For each idea return:
- title: a punchy content title (max 10 words)
- format: one of Reel, Carousel, Substack, Thread
- angle: 2 sentences on the unique creative angle
- outline: 3-4 bullet points for the structure
Return a JSON array of 3 objects. No markdown backticks.

Source cards:
${JSON.stringify(context)}`;

  const parsed = await generateJsonWithRetry({
    prompt,
    taskName: 'synthesiseIdeas',
    fallback,
    schema: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          format: { type: 'string', enum: ['Reel', 'Carousel', 'Substack', 'Thread'] },
          angle: { type: 'string' },
          outline: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'format', 'angle', 'outline'],
      },
    },
  });

  if (!Array.isArray(parsed) || parsed.length === 0) return fallback;
  return parsed.slice(0, 3).map((idea, idx) => ({
    title: idea?.title || fallback[idx % fallback.length].title,
    format: idea?.format || fallback[idx % fallback.length].format,
    angle: idea?.angle || fallback[idx % fallback.length].angle,
    outline: Array.isArray(idea?.outline) ? idea.outline.slice(0, 4) : fallback[idx % fallback.length].outline,
  }));
}

function sanitizeForSupabase(card, { includeDefaults = true } = {}) {
  const sanitized = {
    id: card.id,
    url: card.url ?? null,
    title: card.title ?? null,
    description: card.description ?? null,
    image: card.image ?? null,
    favicon: card.favicon ?? null,
    site_name: card.siteName ?? card.site_name ?? null,
    platform: card.platform ?? null,
    platform_color: card.platformColor ?? card.platform_color ?? null,
    platform_icon: card.platformIcon ?? card.platform_icon ?? null,
    tags: Array.isArray(card.tags)
      ? card.tags.filter(t => t !== 'untagged')
      : [],
    summary: card.summary && typeof card.summary === 'object'
      ? card.summary
      : null,
    type: card.type ?? 'saved',
    format: card.format ?? null,
    angle: card.angle ?? null,
    outline: Array.isArray(card.outline) ? card.outline : null,
    source: card.source ?? null,
    collection_id: card.collection_id ?? null,
    position: card.position || {
      x: card.x ?? 200,
      y: card.y ?? 200,
    },
    created_at: card.createdAt
      ? new Date(card.createdAt).toISOString()
      : new Date().toISOString(),
  };

  if (!includeDefaults) {
    if (card.url === undefined) delete sanitized.url;
    if (card.title === undefined) delete sanitized.title;
    if (card.description === undefined) delete sanitized.description;
    if (card.image === undefined) delete sanitized.image;
    if (card.favicon === undefined) delete sanitized.favicon;
    if (card.siteName === undefined && card.site_name === undefined) delete sanitized.site_name;
    if (card.platform === undefined) delete sanitized.platform;
    if (card.platformColor === undefined && card.platform_color === undefined) delete sanitized.platform_color;
    if (card.platformIcon === undefined && card.platform_icon === undefined) delete sanitized.platform_icon;
    if (card.tags === undefined) delete sanitized.tags;
    if (card.summary === undefined) delete sanitized.summary;
    if (card.type === undefined) delete sanitized.type;
    if (card.format === undefined) delete sanitized.format;
    if (card.angle === undefined) delete sanitized.angle;
    if (card.outline === undefined) delete sanitized.outline;
    if (card.source === undefined) delete sanitized.source;
    if (card.collection_id === undefined) delete sanitized.collection_id;
    if (card.position === undefined && card.x === undefined && card.y === undefined) delete sanitized.position;
    if (card.createdAt === undefined) delete sanitized.created_at;
    if (card.id === undefined) delete sanitized.id;
  }

  return sanitized;
}

// ============ EMBEDDING PIPELINE ============

async function generateEmbedding(text) {
  try {
    if (!ai) return null;
    const response = await ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: { parts: [{ text }] },
      config: { outputDimensionality: 768 }
    });
    console.log("Embedding response:", response);

    // ✅ Safe extraction (handles different formats)
    const embedding =
      response?.embedding?.values ||
      response?.embeddings?.[0]?.values;

    if (!embedding) {
      console.error("No embedding found in response");
      return null;
    }

    return embedding;

  } catch (err) {
    console.error('[generateEmbedding] Error:', err);
    return null;
  }
}

function buildCardText(card) {
  const parts = [
    card.title || '',
    card.description || '',
    Array.isArray(card.tags) ? card.tags.join(' ') : '',
    typeof card.summary === 'object' && card.summary?.summary ? card.summary.summary : (typeof card.summary === 'string' ? card.summary : ''),
  ];
  const combined = parts.filter(Boolean).join(' ');
  const words = combined.split(/\s+/).filter(Boolean);
  return words.slice(0, 500).join(' ');
}

async function findAndStoreConnections(cardId, userId) {
  try {
    // Fetch the embedding
    const { data: card } = await supabase
      .from('cards')
      .select('embedding')
      .eq('id', cardId)
      .single();
    if (!card?.embedding) return;

    // Query similar cards
    const { data: matches } = await supabase.rpc('match_cards', {
      query_embedding: card.embedding,
      user_id_input: userId,
      exclude_card_id: cardId,
      match_threshold: 0.65,
      match_count: 3,
    });

    if (!Array.isArray(matches)) return;

    // Upsert connections
    const connections = matches.map(match => ({
      id: `${cardId}_${match.id}`,
      user_id: userId,
      source_card_id: cardId,
      target_card_id: match.id,
      similarity: match.similarity,
    }));

    await supabase
      .from('auto_connections')
      .upsert(connections, { onConflict: 'id' });
  } catch (err) {
    console.error('[findAndStoreConnections] Error:', err.message);
  }
}

async function embedCard(cardId, userId) {
  try {
    // Fetch card
    const { data: card } = await supabase
      .from('cards')
      .select('*')
      .eq('id', cardId)
      .single();
    if (!card) return;

    // Build text
    const text = buildCardText(card);

    // Generate embedding
    const embedding = await generateEmbedding(text);
    if (!embedding) return;

    // Update card
    await supabase
      .from('cards')
      .update({ embedding })
      .eq('id', cardId);

    // Find and store connections
    await findAndStoreConnections(cardId, userId);
  } catch (err) {
    console.error('[embedCard] Error:', err.message);
  }
}

// ============ ENDPOINTS ============

// Unfurl endpoint (used by frontend)
app.post('/api/unfurl', requireAuth, async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });
  const metadata = await unfurlLink(url);
  res.json(metadata);
});

// AI tagging endpoint (used by frontend)
app.post('/api/tag', requireAuth, async (req, res) => {
  const { title, description, url } = req.body;
  const tagData = await autoTag({ title, description, url });
  res.json(tagData);
});

app.post('/api/summarise', requireAuth, async (req, res) => {
  const { url, cardId } = req.body || {};
  if (!cardId) {
    return res.status(400).json({ error: 'cardId is required' });
  }

  try {
    const { data: card, error } = await supabase
      .from('cards').select('*')
      .eq('id', cardId).single();
    if (error) return res.status(500).json({ error: error.message });
    if (!card) return res.status(404).json({ error: 'Card not found' });

    const cached = card.summary;
    if (cached && typeof cached === 'object' && Array.isArray(cached.keyPoints) && Array.isArray(cached.deepTags)) {
      return res.json(cached);
    }

    // Handle note cards — use text directly (skip Jina)
    if (card.type === 'note') {
      const noteText = card.description || card.title || '';
      const wordCount = noteText.split(/\s+/).filter(Boolean).length;

      if (wordCount < 200) {
        // Short note — no deep summary needed
        return res.json({ summary: noteText, keyPoints: [], deepTags: [], readTime: 1 });
      }

      // Long note — generate deep summary from text directly
      const summary = await generateDeepSummary(noteText);
      await supabase.from('cards').update({ summary }).eq('id', cardId);
      return res.json(summary);
    }

    // Standard link cards — fetch via Jina + summarise
    if (!url) {
      return res.status(400).json({ error: 'url is required for link cards' });
    }

    const markdown = await fetchJinaMarkdown(url);
    const summary = await generateDeepSummary(markdown);

    await supabase.from('cards')
      .update({ summary })
      .eq('id', cardId);

    return res.json(summary);
  } catch (err) {
    console.error('[summarise] Error:', err.message);
    return res.status(500).json({ error: 'Failed to summarise content' });
  }
});

app.post('/api/synthesise', requireAuth, async (req, res) => {
  const { cardIds } = req.body || {};
  if (!Array.isArray(cardIds) || cardIds.length === 0) {
    return res.status(400).json({ error: 'cardIds array is required' });
  }

  try {
    const { data: cards, error } = await supabase
      .from('cards')
      .select('*')
      .in('id', cardIds)
      .eq('user_id', req.userId);
    if (error) return res.status(500).json({ error: error.message });
    if (cards.length === 0) {
      return res.status(404).json({ error: 'No matching cards found' });
    }

    const ideas = await synthesiseIdeasFromCards(cards);
    // Insert each idea as a new card
    for (const idea of ideas) {
      const cleanIdea = sanitizeForSupabase({
        ...idea,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        type: 'idea',
        source: 'ai-generated',
        position: {
          x: 100 + Math.random() * 600,
          y: 100 + Math.random() * 600,
        },
      });
      await supabase.from('cards').insert({ ...cleanIdea, user_id: req.userId });
    }
    return res.json({ ideas });
  } catch (err) {
    console.error('[synthesise] Error:', err.message);
    return res.status(500).json({ error: 'Failed to synthesise ideas' });
  }
});

// Save link — called by Telegram automation (or any external source)
app.post('/api/save-link', requireAuth, async (req, res) => {
  const { url, source } = req.body;
  if (!url) return res.status(400).json({ error: 'No URL provided' });

  console.log(`[save-link] Received: ${url} (source: ${source || 'unknown'})`);

  try {
    // 1. Unfurl
    const metadata = await unfurlLink(url);

    // 2. AI tag
    const tagData = await autoTag({ title: metadata.title, description: metadata.description, url });

    // 3. Build card
    let card = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      ...metadata,
      tags: tagData.tags,
      summary: tagData.summary,
      isTagging: false,
      source: source || 'api',
      position: {
        x: 100 + Math.random() * 600,
        y: 100 + Math.random() * 600,
      },
      created_at: Date.now(),
      user_id: req.userId,
    };

    const cleanCard = sanitizeForSupabase({
      ...card,
      id: card.id,
    });

    // 4. Save to Supabase
    const { data, error } = await supabase
      .from('cards')
      .insert({ ...cleanCard, user_id: req.userId })
      .select()
      .single();
    if (error) throw error;

    console.log(`[save-link] Saved: "${data.title}" with tags: [${data.tags.join(', ')}]`);
    res.json({ success: true, card: data });

    // Background embedding
    embedCard(data.id, req.userId).catch(err =>
      console.error('[embed] background error:', err.message)
    );
  } catch (err) {
    console.error('[save-link] Error:', err.message);
    res.status(500).json({ error: 'Failed to process link' });
  }
});

// Save a pre-built card (from UI — already unfurled)
app.post('/api/cards', requireAuth, async (req, res) => {
  try {
    const card = req.body;
    if (!card || !card.id) return res.status(400).json({ error: 'Invalid card' });

    const cleanCard = sanitizeForSupabase(card);
    const { data, error } = await supabase
      .from('cards')
      .insert({ ...cleanCard, user_id: req.userId })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);

    // Background embedding
    embedCard(data.id, req.userId).catch(err =>
      console.error('[embed] background error:', err.message)
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all server-side cards (for frontend sync)
app.get('/api/cards', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a card by ID
app.delete('/api/cards/:id', requireAuth, async (req, res) => {
  try {
    const { error } = await supabase
      .from('cards')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.userId);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update card position/tags
app.patch('/api/cards/:id', requireAuth, async (req, res) => {
  try {
    const cleanUpdate = sanitizeForSupabase(req.body, { includeDefaults: false });
    const { data, error } = await supabase
      .from('cards')
      .update(cleanUpdate)
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get auto connections for user
app.get('/api/connections', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('auto_connections')
      .select('*')
      .eq('user_id', req.userId);
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ COLLECTIONS ============

// Get all collections for user
app.get('/api/collections', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .eq('user_id', req.userId)
      .order('sort_order', { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a collection
app.post('/api/collections', requireAuth, async (req, res) => {
  try {
    const { id, name, color, sort_order } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const { data, error } = await supabase
      .from('collections')
      .insert({
        id: id || undefined,
        user_id: req.userId,
        name,
        color: color || null,
        sort_order: sort_order ?? 0,
      })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a collection (rename, reorder, change color)
app.patch('/api/collections/:id', requireAuth, async (req, res) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.color !== undefined) updates.color = req.body.color;
    if (req.body.sort_order !== undefined) updates.sort_order = req.body.sort_order;

    const { data, error } = await supabase
      .from('collections')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a collection (cards become uncategorized)
app.delete('/api/collections/:id', requireAuth, async (req, res) => {
  try {
    // Set collection_id to null for all cards in this collection
    await supabase
      .from('cards')
      .update({ collection_id: null })
      .eq('collection_id', req.params.id)
      .eq('user_id', req.userId);

    const { error } = await supabase
      .from('collections')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.userId);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// One-time migration endpoint
app.post('/api/migrate', async (req, res) => {
  try {
    const fs = await import('fs');
    const cardsPath = join(__dirname, 'cards.json');
    const cards = JSON.parse(fs.readFileSync(cardsPath, 'utf-8'));
    const cleanedCards = cards.map(sanitizeForSupabase);
    const { data, error } = await supabase
      .from('cards')
      .upsert(cleanedCards, { onConflict: 'id' });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ migrated: data.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Backfill embeddings for existing cards
// app.post('/api/embed/backfill', requireAuth, async (req, res) => {
//   try {
//     const { data: cards, error } = await supabase
//       .from('cards')
//       .select('id')
//       .eq('user_id', req.userId)
//       .is('embedding', null);
//     if (error) return res.status(500).json({ error: error.message });

//     let processed = 0;
//     for (const card of cards) {
//       await embedCard(card.id, req.userId);
//       processed++;
//     }

//     res.json({ processed });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });
app.post('/api/embed/backfill', requireAuth, async (req, res) => {
  try {
    const userId = req.userId;

    const { data: cards, error } = await supabase
      .from('cards')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    let processed = 0;

    for (const card of cards) {
      // If no embedding, generate it
      if (!card.embedding) {
        const text = buildCardText(card);
        const embedding = await generateEmbedding(text);
        if (embedding) {
          await supabase
            .from('cards')
            .update({ embedding })
            .eq('id', card.id);
        }
      }

      // Always find and store connections
      await findAndStoreConnections(card.id, userId);
      processed++;
    }

    res.json({ processed });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============ PRODUCTION: SERVE FRONTEND ============
const distPath = join(__dirname, '..', 'dist');
import('fs').then(fs => {
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('{*path}', (req, res) => {
      res.sendFile(join(distPath, 'index.html'));
    });
    console.log('Serving frontend from dist/');
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
