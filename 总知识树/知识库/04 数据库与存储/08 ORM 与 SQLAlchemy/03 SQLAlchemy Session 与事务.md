# SQLAlchemy Session 与事务
领域: db.orm backend.py backend.tx
关联: backend-deps backend-pool backend-load backend-transaction db-iso
原文: 

Session 维护一组对象与当前事务的关系。判断一项修改是否已经持久化，要分清对象被修改、SQL 已经执行和数据库成功提交三个时点。

## 一次工作单元 [补充 sqlsession]
同一 Session 内，身份映射按映射类型和主键等身份信息复用已加载实例。普通条件查询仍可能发出 SQL。对象属性修改会被跟踪，Session 根据需要取得连接，在事务内同步变化。

## flush、commit 与 rollback [补充 sqlsession sqltxn]
flush 将待处理变更发送给数据库，约束错误可能在这一步暴露。部分查询也会触发自动刷新。commit 会先刷新，再提交当前事务。使用 Session.begin() 管理事务块时，正常退出提交，异常退出回滚。手动管理时若刷新失败，需要先回滚或关闭会话，再安排后续工作。

## 谁持有会话 [补充 sqlsession]
每个并发执行单元需要独立的可变事务状态。常用边界为一个线程一个 Session，一个并发异步任务一个 AsyncSession。提交后对象属性默认可能过期，关闭会话后再读取未加载数据可能失败。返回响应前明确取出必需字段。
