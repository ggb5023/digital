# Redis 数据类型与键设计
领域: db.redis
关联: db-pipeline db-cache db-redis-recovery
原文: shared-Mult-agent:c272c4017673399d3ca982a54648bed5 shared-Mult-agent:a0a0ce09aa7b341d3b69167e8baef55c shared-Mult-agent:234e485c62d94e15c160d439ac6cf224 shared-Mult-agent:c0e132ee2608ff1a671aab2b88e93563 shared-Mult-agent:92e48d866efe8ce308d077577d89267a shared-RAG1:759b3d7e536d3e3a4c5357dc7eb2c49d shared-RAG1:9995898ee7d050c98cc329da6688d28a

选择 Redis 数据结构时，先写出最频繁的读写操作、单次要读取的范围，以及每个键可接受的最大规模。相同内容放进不同结构，更新方式和过期粒度也会改变。

## 根据访问动作选类型 [笔记 补充 redisdata]
String 适合整体获取、替换或计数。Hash 支持按字段读写。List 适合按顺序在两端追加和移除。Set 表达无重复成员，Sorted Set 额外按分值排序。Stream 适合追加带标识的记录并按位置读取。选择时估计元素数量和单次返回量。

## 划分键的边界 [笔记 补充]
将作用范围、对象身份、用途和必要的版本信息纳入键名。经常一起读取且生命周期相同的内容可以放在同一个键下。分别存放元数据和有序内容时，要说明两者是否允许部分缺失，以及怎样重新构建。

## 管理生命周期 [补充 redisexp]
明确固定到期时间还是每次访问后延期。修改容器内容的命令通常保留键的现有过期时间，直接覆盖键值则要核对命令的保留选项。需要滑动过期时显式刷新期限。对不断增长的容器另设长度或时间边界，避免活跃键一直无法回收。
