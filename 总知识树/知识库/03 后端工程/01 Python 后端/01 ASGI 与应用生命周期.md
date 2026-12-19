# ASGI 与应用生命周期
领域: backend.py
关联: backend-fastapi backend-async backend-pool stream
原文: shared-Mult-agent:3ca228b30d0340e420ddd4918a0cca8b shared-Mult-agent:6ad9dad83acc36acf0931f309b1c727a shared-Mult-agent:33b1d6218393d5857ece5ea931772640

一次 HTTP 请求、一次数据库会话和一个服务进程的存活时间可以相差很远。先确定资源归谁管理，才能安排初始化、使用和清理。

## 请求如何交给 Python 应用 [补充 asgi]
ASGI 服务器处理网络协议，向应用提供 scope、receive 和 send。HTTP 的 scope 描述这一条请求的方法、路径和请求头等信息。应用通过 receive 接收请求体事件，通过 send 发送响应起始事件和后续内容。即使同一连接承载多个请求，每个 HTTP 请求也有自己的作用域。

## 哪些资源可以跨请求复用 [补充 asgilife]
服务器支持并启用 lifespan 时，应用可在启动阶段建立连接池和客户端，在关闭阶段释放它们。异步资源应由使用它们的事件循环管理。若启动多个工作进程，各进程通常各自初始化资源，估算连接数时应把进程数量计入。

## 何时将工作交给后台 [笔记 补充]
短请求可以在响应发出前完成。需要跨进程恢复的任务，应先持久化任务及后续执行条件，再向调用方返回可查询的标识。客户端断开连接只能说明通信状态发生变化，已经提交的操作仍需回查结果。
