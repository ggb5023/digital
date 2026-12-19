# SQLAlchemy 映射与元数据
领域: db.orm backend.py
关联: backend-session backend-load backend-alembic db-schema db-constraints
原文: 

SQLAlchemy 的 Core 提供表、列、表达式和执行接口，ORM 进一步把 Python 类映射到关系数据。理解映射时要同时查看类定义、元数据和目标数据库的实际结构。

## 从声明式模型到表定义 [补充 sqlmap]
DeclarativeBase 为一组映射提供共同入口。Mapped 描述属性的 Python 类型，mapped_column 可以声明数据库类型、主键、可空性和外键。表对象汇集到 MetaData 中。明确指定的列配置可能改变从类型注解推断出的结果。

## 对象关系与数据库约束 [补充 sqlmap sqlquery]
relationship 描述对象之间怎样关联和加载。外键、唯一性和检查约束由数据库在写入时执行。设计关系时分别验证映射方向、数据库中的引用约束以及删除时双方承担的职责。接口输入模型还需独立约束客户端允许提交的字段。

## 模型改变以后 [补充 sqlcreate alembicauto]
MetaData.create_all 可以为缺少的表生成建表操作。已经存在的表后续如何增加字段、调整约束、保留历史值，需要明确的结构变更步骤。Alembic 可以比较目标元数据和实际库结构，生成供审阅的候选迁移。
