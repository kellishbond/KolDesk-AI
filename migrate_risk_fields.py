
from sqlalchemy import inspect

from app.database import engine


existing_columns = {
    column["name"]
    for column in inspect(engine).get_columns("support_tickets")
}


migrations = {
    "risk_level": (
        "ALTER TABLE support_tickets "
        "ADD COLUMN risk_level VARCHAR(20) NOT NULL DEFAULT 'low'"
    ),
    "requires_human_review": (
        "ALTER TABLE support_tickets "
        "ADD COLUMN requires_human_review BOOLEAN NOT NULL DEFAULT 0"
    ),
    "review_reason": (
        "ALTER TABLE support_tickets "
        "ADD COLUMN review_reason TEXT"
    ),
}


with engine.begin() as connection:
    for column_name, sql in migrations.items():
        if column_name not in existing_columns:
            connection.exec_driver_sql(sql)
            print(f"Added column: {column_name}")
        else:
            print(f"Already exists: {column_name}")


print("Database migration completed.")
