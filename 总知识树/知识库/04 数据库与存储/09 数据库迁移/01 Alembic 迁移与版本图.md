# Alembic 迁移与版本图
领域: db.migrate backend.tx
关联: backend-sql backend-diff backend-backfill db-restore
原文: 

数据库迁移把表结构的变化记录为可以按依赖顺序执行的修订。理解 Alembic 时，先区分代码定义的目标结构、脚本记录的版本历史和数据库实际执行到的位置。

## 修订怎样构成路径 [补充 alembic]
每份脚本用 revision 标识自身，用 down_revision 指向前置修订。upgrade 描述前进时要执行的操作，downgrade 描述可行的逆向变更。环境脚本 env.py 负责连接目标库、配置迁移上下文和加载元数据。执行前先确认连接目标和受管理的模式范围。

## 核对代码与数据库的位置 [补充 alembic alembicbranch]
alembic current 查看目标库记录的当前修订，alembic heads 查看脚本图的末端，alembic history 查看修订关系。默认的 alembic_version 表记录迁移位置。若有人绕过迁移手动调整过表结构，还需要比对实际表、列、约束和索引。

## 两条开发分支同时新增修订 [补充 alembicbranch]
同一前置修订派生出多个后继时，脚本图可能出现多个 head。先核对两条路径修改的对象是否互相冲突。合并修订可以把多个前置版本汇合到同一后继。若两边改动存在语义冲突，要在迁移逻辑中明确解决，并分别从不同起点验证升级。
