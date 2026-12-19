# Kubernetes 从 Pod 到 Service
领域: ops.k8s
关联: ops-network ops-probes ops-rollout ops-hpa
原文:

Kubernetes 中承载程序的 Pod 可以被替换。理解一次访问，需要分别知道谁管理副本、谁维护后端集合，以及调用方使用什么稳定地址。

## 谁让副本数接近期望值 [补充 kdeploy kpod]
Pod 是一起调度的一组容器的运行单位。Deployment 定义 Pod 模板与期望副本数，通过 ReplicaSet 管理副本。原 Pod 消失后，新建的 Pod 拥有自己的身份和生命周期。核对故障记录时，需要区分同一 Pod 内容器重启与创建了新 Pod。

## 如何得到可用后端 [补充 kservice kprobe]
带选择器的 Service 根据标签匹配 Pod，控制器通过 EndpointSlice 记录后端地址、端口和就绪条件。常见的 ClusterIP Service 提供集群内的稳定访问入口。客户端访问 Service 的 port，流量按配置送往对应后端的 targetPort。

## 有入口但没有可用响应时 [补充 kservice kprobe]
先确认调用方能定位正确的 Service，再比对选择器与 Pod 标签。若后端集合为空，检查匹配范围。若有地址却未就绪，检查就绪探针和初始化进度。若端点可用，继续核对目标端口与应用的实际监听设置。
