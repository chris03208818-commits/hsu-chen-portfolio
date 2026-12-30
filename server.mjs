import { createReadStream } from 'node:fs';
import { promises as fs } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('.', import.meta.url)));

async function loadEnvFile() {
  try {
    const contents = await fs.readFile(join(rootDir, '.env'), 'utf8');
    for (const rawLine of contents.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const separator = line.indexOf('=');
      if (separator < 1) continue;
      const key = line.slice(0, separator).trim();
      const value = line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (key && process.env[key] === undefined) process.env[key] = value;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Unable to read .env:', error.message);
  }
}

await loadEnvFile();

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';
const contactTo = process.env.CONTACT_TO || 'chrid03208818@gmail.com';
const resendFrom = process.env.RESEND_FROM || 'Portfolio Contact <onboarding@resend.dev>';
const maxBodyBytes = 64 * 1024;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
};

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function readRequestBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBodyBytes) {
        rejectBody(new Error('REQUEST_TOO_LARGE'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')));
    request.on('error', rejectBody);
  });
}

function validateContact(data) {
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const projectType = typeof data.projectType === 'string' ? data.projectType.trim() : 'other';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const website = typeof data.website === 'string' ? data.website.trim() : '';
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!name || name.length > 120) return { error: '請填寫有效的姓名或單位。' };
  if (!emailOk || email.length > 200) return { error: '請輸入有效的電子郵件格式。' };
  if (message.length < 8 || message.length > 8000) return { error: '請提供 8–8000 字的專案簡述。' };
  return { name, email, projectType, message, website };
}

async function sendWithResend(contact) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const error = new Error('目前尚未完成寄信服務設定，請先設定 RESEND_API_KEY。');
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }

  const projectTypes = {
    graphic: '平面設計與視覺識別',
    photography: '建築／藝術／紀實攝影',
    editorial: '書籍與刊物編排',
    experimental: '實驗視覺與展覽合作',
    other: '其他合作或交流',
  };
  const typeLabel = projectTypes[contact.projectType] || projectTypes.other;
  const subject = `[作品集聯絡] ${contact.name}｜${typeLabel}`;
  const text = [
    `姓名／單位：${contact.name}`,
    `Email：${contact.email}`,
    `合作類型：${typeLabel}`,
    '',
    contact.message,
  ].join('\n');
  const html = `
    <h2>作品集網站新聯絡訊息</h2>
    <p><strong>姓名／單位：</strong>${escapeHtml(contact.name)}</p>
    <p><strong>Email：</strong>${escapeHtml(contact.email)}</p>
    <p><strong>合作類型：</strong>${escapeHtml(typeLabel)}</p>
    <hr>
    <p style="white-space:pre-wrap">${escapeHtml(contact.message)}</p>
  `;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: resendFrom,
      to: [contactTo],
      reply_to: contact.email,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Resend rejected email:', response.status, detail.slice(0, 500));
    const error = new Error('寄信服務暫時拒絕了這封訊息，請稍後再試或直接使用 Email。');
    error.code = 'EMAIL_PROVIDER_ERROR';
    throw error;
  }
}

async function serveStatic(request, response, pathname) {
  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = normalize(requestedPath).replace(/^([/\\])+/, '');
  const filePath = resolve(join(rootDir, safePath));
  if (filePath !== rootDir && !filePath.startsWith(rootDir + sep)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) throw new Error('NOT_FILE');
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not Found');
  }
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || '/', `http://${request.headers.host || host}`);
  const pathname = decodeURIComponent(requestUrl.pathname);

  if (request.method === 'GET' && pathname === '/api/health') {
    sendJson(response, 200, {
      ok: true,
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
      contactTo,
    });
    return;
  }

  if (request.method === 'POST' && pathname === '/api/contact') {
    try {
      const data = JSON.parse(await readRequestBody(request));
      const contact = validateContact(data);
      if (contact.error) {
        sendJson(response, 400, { ok: false, message: contact.error });
        return;
      }
      // Honeypot 命中時安靜回應，避免讓機器人知道自己被攔截。
      if (contact.website) {
        sendJson(response, 200, { ok: true });
        return;
      }
      await sendWithResend(contact);
      sendJson(response, 200, { ok: true });
    } catch (error) {
      if (error?.message === 'REQUEST_TOO_LARGE') {
        sendJson(response, 413, { ok: false, message: '訊息內容太大，請縮短後再試。' });
        return;
      }
      if (error instanceof SyntaxError) {
        sendJson(response, 400, { ok: false, message: '表單資料格式不正確。' });
        return;
      }
      if (error?.code === 'EMAIL_NOT_CONFIGURED') {
        sendJson(response, 503, { ok: false, message: error.message });
        return;
      }
      console.error('Contact request failed:', error);
      sendJson(response, 500, { ok: false, message: '目前無法寄出訊息，請改用 Email 直接聯絡。' });
    }
    return;
  }

  if (request.method === 'GET') {
    await serveStatic(request, response, pathname);
    return;
  }

  response.writeHead(405, { Allow: 'GET, POST' });
  response.end('Method Not Allowed');
});

server.on('clientError', (error, socket) => {
  console.error('HTTP client error:', error.message);
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

server.listen(port, host, () => {
  console.log(`Portfolio server running at http://${host}:${port}`);
  console.log(`Contact email configured: ${Boolean(process.env.RESEND_API_KEY)}`);
});
