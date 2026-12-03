
from sqlalchemy import inspect

from app.database import engine


existing_columns = {
    column["name"]
    for column in inspect(engine).get_columns("support_tickets")
}

if "review_status" not in existing_columns:
    with engine.begin() as connection:
        connection.exec_driver_sql(
            """
            ALTER TABLE support_tickets
            ADD COLUMN review_status VARCHAR(20)
            NOT NULL DEFAULT 'pending'
            """
        )

    print("Added column: review_status")

else:
    print("Column review_status already exists")

print("Review status migration completed.")
