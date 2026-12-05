from sqlite3 import Connection as SQLiteConnection

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool


class Base(DeclarativeBase):
    pass


class Database:
    def __init__(self, url: str) -> None:
        if url.startswith("sqlite"):
            self.engine: Engine = create_engine(
                url,
                connect_args={"check_same_thread": False, "timeout": 10},
                hide_parameters=True,
                **(
                    {"poolclass": StaticPool}
                    if url in {"sqlite://", "sqlite:///:memory:"}
                    else {}
                ),
            )

            @event.listens_for(self.engine, "connect")
            def configure_sqlite(connection: SQLiteConnection, _record: object) -> None:
                # WAL lets staff/health reads proceed while report writes commit.
                # In-memory SQLite retains its native journal mode.
                cursor = connection.cursor()
                cursor.execute("PRAGMA journal_mode=WAL")
                cursor.execute("PRAGMA busy_timeout=10000")
                cursor.close()

        else:
            self.engine = create_engine(
                url,
                pool_pre_ping=True,
                hide_parameters=True,
                connect_args={"connect_timeout": 3},
                pool_timeout=3,
            )
        self.sessions = sessionmaker(
            self.engine, class_=Session, expire_on_commit=False
        )
