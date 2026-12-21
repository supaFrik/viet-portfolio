const ALLOWED_TOPICS = new Set(['Custom portfolio', 'AI workflow', 'General']);

function clean(value, maxLen) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function GET() {
  const telegramConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID
  );
  const webhookConfigured = Boolean(process.env.N8N_WEBHOOK_URL);
  return Response.json({
    ok: true,
    channels: {
      telegram: telegramConfigured,
      webhook: webhookConfigured
    }
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch (err) {
    console.error('[inquire] Invalid JSON payload:', err);
    return Response.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  // Honeypot trap for bots
  if (clean(body.website, 120)) {
    return Response.json({ ok: true });
  }

  const name = clean(body.name, 100);
  const contact = clean(body.contact, 160);
  const message = clean(body.message, 2000);
  const rawTopic = clean(body.topic, 60);
  const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'General';
  const page = clean(body.page, 200);

  if (!name || !contact || !message) {
    return Response.json(
      { ok: false, error: 'Please fill in your name, contact and a short note.' },
      { status: 400 }
    );
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!botToken && !webhookUrl) {
    return Response.json(
      {
        ok: false,
        notConfigured: true,
        error: 'Direct inbox is not configured yet. Please use the email link below.'
      },
      { status: 503 }
    );
  }

  const deliveries = [];

  if (botToken && chatId) {
    const lines = [
      `<b>New inquiry · ${escapeHtml(topic)}</b>`,
      '',
      `<b>Name:</b> ${escapeHtml(name)}`,
      `<b>Contact:</b> ${escapeHtml(contact)}`,
      page ? `<b>Page:</b> ${escapeHtml(page)}` : '',
      '',
      escapeHtml(message)
    ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

    deliveries.push(
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          parse_mode: 'HTML',
          disable_web_page_preview: true
        })
      }).then(async (res) => {
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Telegram API ${res.status}: ${errText}`);
        }
        return 'telegram';
      })
    );
  }

  if (webhookUrl) {
    deliveries.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'viet-portfolio',
          topic,
          name,
          contact,
          message,
          page,
          submittedAt: new Date().toISOString()
        })
      }).then(async (res) => {
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Webhook ${res.status}: ${errText}`);
        }
        return 'webhook';
      })
    );
  }

  const results = await Promise.allSettled(deliveries);
  const succeeded = results.filter((r) => r.status === 'fulfilled');
  const failed = results.filter((r) => r.status === 'rejected');

  if (failed.length) {
    failed.forEach((f) => console.error('[inquire] Delivery error:', f.reason));
  }

  if (!succeeded.length) {
    return Response.json(
      { ok: false, error: 'Could not deliver message right now. Please email directly.' },
      { status: 502 }
    );
  }

  return Response.json({ ok: true });
}
