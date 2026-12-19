# FastAPI 路由与请求校验
领域: backend.py backend.api
关联: backend-deps backend-schema backend-sql backend-problem
原文: shared-Mult-agent:4d3912271dbc32f934c2bb49e4f58889 shared-Mult-agent:2f4d43522535052d30ab85262ed745b1 shared-Mult-agent:6ad9dad83acc36acf0931f309b1c727a

读 FastAPI 接口时，可以按路由、输入声明、依赖、处理函数、响应模型的顺序核对。每一层都能改变调用方最终看到的结果。

## 参数来自哪里 [补充 fastreq]
路径模板中的同名参数通常从路径读取。没有额外声明时，简单标量常从查询字符串取得，Pydantic 模型通常用于描述请求体。需要区分多个来源时，可以用 Path、Query、Header 和 Body 明确声明。类型标注、约束和默认值共同决定哪些输入有效。

## 校验发生在哪里 [笔记 补充 fasterr]
框架解析参数并求解依赖。请求数据校验失败时可以通过 RequestValidationError 的处理器统一返回字段位置与错误说明。别假定所有依赖都会等到全部字段校验成功才执行。将有副作用的修改放在必要校验和授权完成之后。

## 响应怎样成为接口契约 [补充 fastres]
正常返回数据时，response_model 可以约束、转换和过滤输出字段，也会参与接口文档生成。输出不符合声明通常意味着服务端实现与约定有偏差。若直接返回自定义 Response，应单独核对内容、状态码和文档是否一致。
