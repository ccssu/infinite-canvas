# BizyAir → OpenAI 兼容转换网关

把 BizyAir 自部署模型（Model-API task 族）转成 OpenAI Images 协议，供无限画布以任意 OpenAI 兼容渠道接入；也适用于其他 OpenAI 协议客户端。

零第三方依赖，Python 3.10+ 标准库。

## 端点

| 端点 | 说明 |
| --- | --- |
| `GET /v1/models` | BizyAir 自部署目录（`/v1/modelzoo/schemas` 实时解析，仅暴露 `text-to-image` / `image-to-image` 尾段；拉取失败时回退内置清单） |
| `POST /v1/images/generations` | 文生图：create task → 3s 轮询（上限 540s）→ 成功后按 `response_format` 返回 `b64_json` 或 `url` |
| `POST /v1/images/edits` | 图生图：multipart 参考图 → BizyAir 官方三步上传（token → OSS AWS4 → meta commit）→ i2i → 轮询 → `b64_json` |

鉴权：Bearer 透传。请求方的 `Authorization: Bearer <key>` 原样作为 BizyAir API Key，网关不持有密钥。

## 启动

```bash
python3 bizyair2openai.py [port]   # 默认 18443，监听 127.0.0.1
```

## 画布接入

设置 → 渠道 → 新增渠道：服务地址 `http://127.0.0.1:18443`，列表格式 `/v1/models`（openai），API Key 填 BizyAir key，拉取模型列表后自动入库（调用方式落 `openai-image`）。

curl 冒烟：

```bash
curl -s http://127.0.0.1:18443/v1/models -H "Authorization: Bearer $BIZYAIR_KEY"
curl -s -X POST http://127.0.0.1:18443/v1/images/generations \
  -H "Content-Type: application/json" -H "Authorization: Bearer $BIZYAIR_KEY" \
  -d '{"model":"bizyair/z-image-turbo/text-to-image","prompt":"a cat","n":1,"size":"1024x1024"}'
```

## 实现注意

- 上游出站经 **curl 子进程**（约 20 行适配层）：部分代理工具的 TUN 模式会劫持「监听端口且入站带 payload 的进程」的同进程出站，返回伪造的 404；子进程出站不受影响。排障证据链见 ccssu/infinite-canvas#27。
- Model-API 任务的产物 URL 在轮询响应的 `outputs` 字段（数组或 `{images:[...]}` 双形态），`/outputs` 子端点仅 WebApp 族适用。
