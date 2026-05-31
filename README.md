# QR Code API — 二维码生成服务

一行代码生成二维码。支持中文、自定义颜色/尺寸/边距。

## 快速开始

### 安装依赖

```bash
npm install
```

### 本地开发

```bash
npm run dev
```

### 部署到 Vercel

1. 安装 Vercel CLI：`npm i -g vercel`
2. 登录：`vercel login`
3. 部署：`npm run deploy`

或直接连接 GitHub 仓库自动部署。

## API 文档

```
GET /api/qrcode?text=内容&size=300&color=000000&bg=FFFFFF&margin=4
```

返回: `image/png`

## 免费额度

- 50 次/天
- 60 次/分钟限速

## 技术栈

- Node.js + Vercel Serverless
- `qrcode` npm 包
