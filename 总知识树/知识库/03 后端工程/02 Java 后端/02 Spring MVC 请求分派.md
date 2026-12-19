# Spring MVC 请求分派
领域: backend.java
关联: backend-bean backend-schema backend-problem backend-springtx
原文: 

在基于 Servlet 的 Spring MVC 应用中，DispatcherServlet 统一接收进入 MVC 的请求，再通过专门的组件寻找处理方法、解析参数和生成响应。

## 选择处理方法 [补充 mvc mvcflow]
请求经容器和过滤器链进入 DispatcherServlet。HandlerMapping 根据路径、HTTP 方法和其他映射条件找到处理器与相关拦截器。HandlerAdapter 按处理器类型安排调用。排查接口未命中时，先核对实际路径、请求方法与内容类型。

## 绑定输入与返回结果 [补充 mvcflow]
控制器方法的参数解析器从请求中取得输入。消息转换器可以按内容类型读取请求体并写出返回数据。控制器负责协议层的输入和输出，应用服务协调操作。若处理结果交给视图渲染，还需要完成视图解析。

## 处理异常的边界 [补充 mvcerr]
MVC 处理阶段的异常可交给 HandlerExceptionResolver 链。控制器内的异常处理方法及集中定义的处理策略可以将错误映射成约定响应。进入分派器之前发生的过滤器错误要由对应层处理，响应已经提交后还需考虑客户端实际收到了哪些内容。
