# 预填充、解码与 KV Cache
领域: llm.train llm.tokens infra.cache
关联: llm-attention llm-window llm-reason budget infra-vllm infra-sglang
原文: shared-Mult-agent:f41e14711ef5f8651cf5e8008e3357e8 shared-Mult-agent:10eb26b63a637ace25b9b1c3585a5727 shared-Mult-agent:23e800c6c02f4410b47a2193fd160bb0 shared-Mult-agent:5cbd40fb5e852ec78708311239e7d5de shared-Mult-agent:c5d0d33a5dce932e4da6cd31f2bb1de5 shared-Mult-agent:b01bbb05a6eaee40fb465986711564c1 shared-Mult-agent:e450cb16503e9c12dedf4303b50ddd6f pdf:harness.cost

生成一段文本时，模型先处理已经给出的前缀，再逐步生成后续 Token。这两个阶段的并行性和资源需求不同，可以分别观察首个 Token 等待时间与后续生成速度。

## Prefill 与 Decode [补充 cache]
预填充阶段可以并行处理给定前缀的多个位置，最后一个有效位置的输出可用于选择首个新 Token。进入逐步解码后，标准自回归生成要等当前 Token 确定，才能把它作为下一次计算的输入。

## 为什么可以缓存键和值 [补充 cache kv]
因果注意力使旧位置的表示不受新追加内容影响。在模型、位置和前缀保持一致时，可保留各层先前位置的键和值。处理新位置时算出新的查询、键和值，把新增键值与缓存一起用于注意力计算。这样省去了旧位置的重复计算，仍需读取可见的历史键值。
全长缓存的存储量可粗估为 2 × 层数 × 缓存位置总数 × 每层键值头数 × 每头维度 × 每元素字节数。这里假设各层形状相同，尚未计入内存分配开销和共享前缀带来的节省。

## 分开看延迟和费用 [修正 补充]
原笔记将延迟主要归到输出长度、费用归到输入长度。实际请求还包含排队、输入处理和传输时间。服务成本取决于具体计费项或部署资源。分别记录首个 Token 延迟、后续 Token 间隔、输入输出量与缓存命中，才能定位瓶颈。

## 前缀复用与工具缓存的区别 [笔记 补充]
模型前缀缓存复用一段输入的计算，后续仍要生成。工具结果缓存复用的是先前观察，需要同时核对参数、权限、数据版本和有效期。分别记录命中量、避免的实际计算与过期代价。
