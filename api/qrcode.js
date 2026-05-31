/**
 * 二维码生成 API
 *
 * GET /api/qrcode?text=hello&size=300&color=000000&bg=FFFFFF
 *
 * 参数:
 *   text  - 二维码内容（必填，支持中文和 URL）
 *   size  - 图片尺寸，默认 300（100-1000）
 *   color - 前景色（十六进制，不含 #），默认 000000
 *   bg    - 背景色（十六进制，不含 #），默认 FFFFFF
 *   margin - 边距（格数），默认 4（0-10）
 *
 * 返回: image/png（二维码图片）
 */

const QRCode = require('qrcode');

// 简单的频率限制（内存计数器）
const rateLimitMap = new Map();
const RATE_LIMIT = 60; // 每分钟最多 60 次
const RATE_WINDOW = 60 * 1000; // 1 分钟窗口

function getRateLimitInfo(ip) {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record || now - record.windowStart > RATE_WINDOW) {
    const newRecord = { count: 1, windowStart: now };
    rateLimitMap.set(ip, newRecord);
    return { allowed: true, remaining: RATE_LIMIT - 1 };
  }
  record.count++;
  return { allowed: record.count <= RATE_LIMIT, remaining: Math.max(0, RATE_LIMIT - record.count) };
}

// 定时清理过期 IP 记录（防止内存泄漏）
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap) {
    if (now - record.windowStart > RATE_WINDOW * 2) {
      rateLimitMap.delete(ip);
    }
  }
}, 60 * 1000);

module.exports = async (req, res) => {
  // 只允许 GET 请求
  if (req.method !== 'GET') {
    return res.status(405).json({ error: '仅支持 GET 请求' });
  }

  // 限流检查
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const rateInfo = getRateLimitInfo(clientIp);

  res.setHeader('X-RateLimit-Limit', RATE_LIMIT);
  res.setHeader('X-RateLimit-Remaining', rateInfo.remaining);

  if (!rateInfo.allowed) {
    return res.status(429).json({
      error: '请求过于频繁，请稍后重试',
      message: '免费额度：60 次/分钟。如需更高额度，请联系购买 Pro。'
    });
  }

  // 解析参数
  const { text, size, color, bg, margin } = req.query;

  // 必填参数校验
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: '缺少必填参数: text（二维码内容）' });
  }

  if (text.length > 2048) {
    return res.status(400).json({ error: 'text 长度不能超过 2048 个字符' });
  }

  // 可选参数处理
  const imgSize = Math.min(Math.max(parseInt(size) || 300, 100), 1000);
  const fgColor = color ? `#${color.replace('#', '')}` : '#000000';
  const bgColor = bg ? `#${bg.replace('#', '')}` : '#FFFFFF';
  const imgMargin = Math.min(Math.max(parseInt(margin) || 4, 0), 10);

  // 校验颜色格式
  if (!/^#[0-9A-Fa-f]{6}$/.test(fgColor)) {
    return res.status(400).json({ error: 'color 格式错误，应为 6 位十六进制（如 000000）' });
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(bgColor)) {
    return res.status(400).json({ error: 'bg 格式错误，应为 6 位十六进制（如 FFFFFF）' });
  }

  try {
    // 生成二维码 Buffer
    const qrBuffer = await QRCode.toBuffer(text, {
      type: 'png',
      width: imgSize,
      margin: imgMargin,
      color: {
        dark: fgColor,
        light: bgColor,
      },
    });

    // 设置响应头
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Length', qrBuffer.length);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Generated-By', 'qr-code-api');

    // 返回图片
    res.status(200).send(qrBuffer);
  } catch (err) {
    console.error('QR 生成失败:', err);
    res.status(500).json({ error: '二维码生成失败，请检查 text 参数' });
  }
};
