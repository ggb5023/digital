# 线程池与 Future：停止等待不等于停止运行
领域: cs.concurrency agent.multi
关联: ma-schedule budget dist-dag dist-retry
原文:

线程池安排工作线程，Future 让提交者观察一次调用。调用方的等待期限、线程中函数的生命周期和结果的采纳时机可以各不相同。
## 提交和收集 [补充 maFuture]
ThreadPoolExecutor.submit 返回 Future，它代表一次调用，不代表调用已经成功。用 Future 到任务标识的映射还原归属。wait 配合 FIRST_COMPLETED 返回已结束集合与未结束集合；一次可能收到多个完成项，也可能仅因等待超时而返回空的已结束集合。
调用 result() 时，成功则取得返回值，失败则重新抛出任务异常，已取消则抛出 CancelledError。等待超时不改变任务状态。避免工作线程等待同一饱和池里仍在排队的任务，否则可能互相等待。
## 共享状态 [补充 maLock]
把检查余额和扣减放在同一个临界区，避免多个线程同时拿到最后一个名额。普通 Lock 保护互斥操作；RLock 允许同一线程嵌套获取，仍应配对释放。尽量把慢请求放在临界区外。进程内锁不能替代数据库的跨进程并发控制。
## 取消与迟到 [补充 maFuture maLock]
cancel() 无法取消已经运行的调用。shutdown(wait=False, cancel_futures=True) 可以取消尚未开始的工作并让发起者先返回，不能强行中断正在执行的函数。
通过共享停止信号让任务在安全点检查，给阻塞调用设置自身时限，并在接收结果时再核对是否仍可提交。
