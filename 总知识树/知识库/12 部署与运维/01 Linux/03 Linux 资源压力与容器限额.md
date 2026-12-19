# Linux 资源压力与容器限额
领域: ops.linux
关联: ops-linux ops-capacity sandbox
原文:

排查容器里的性能下降，要同时看进程实际消耗、所在控制组的资源限制和宿主机剩余能力。宿主机空闲时，单个服务仍可能受限。

## CPU 使用量与节流 [补充 cgroup limits]
在 cgroup v2 中，cpu.max 可规定一个周期内可用的 CPU 时间。配额用尽时，任务可能等待下一个周期。比较两次采样间 cpu.stat 中 nr_throttled 与 throttled_usec 的增量，再对照同一时段的延迟和排队变化。

## 内存回收与上限 [补充 cgroup]
memory.current 反映当前控制组及其后代的内存用量。超过 memory.high 会触发回收压力和节流。memory.max 限制更严格，无法回收足够内存时可能触发组内 OOM。结合 memory.events 中 high、max、oom 和 oom_kill 的变化判断实际发生的事件。

## 把资源事件放回时间线 [补充 cgroup]
先确定进程所属控制组与上级限制，再采集相同窗口内的请求量、队列长度、资源事件增量和进程重启记录。单个退出码只能缩小排查范围。验证调整时保持负载接近，逐次改变一个限制并复测。
