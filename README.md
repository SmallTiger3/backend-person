# backend-person

一个使用 Koa.js、TypeScript、Vite 和 pnpm 搭建的小型后端服务项目。

## 开发

```bash
pnpm install
pnpm dev
```

默认服务地址：

- `GET /` 服务信息
- `GET /health` 健康检查
- `POST /livekit/token` 获取 LiveKit 入房 token

## 构建与运行

```bash
pnpm build
pnpm start
```

环境变量可参考 `.env.example`。

## LiveKit Token

先配置环境变量：

```bash
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret
```

请求示例：

```bash
curl -X POST http://127.0.0.1:3000/livekit/token \
  -H "Content-Type: application/json" \
  -d '{"roomName":"demo-room","identity":"user-001","name":"Alice"}'
```

## Docker

构建镜像：

```bash
docker build -t backend-person:latest .
```

使用 `.env` 启动容器：

```bash
docker run -d --name backend-person \
  --env-file .env \
  -p 3000:3000 \
  backend-person:latest
```

云服务器上也可以直接注入环境变量：

```bash
docker run -d --name backend-person \
  -e LIVEKIT_API_KEY=your_livekit_api_key \
  -e LIVEKIT_API_SECRET=your_livekit_api_secret \
  -p 3000:3000 \
  backend-person:latest
```
