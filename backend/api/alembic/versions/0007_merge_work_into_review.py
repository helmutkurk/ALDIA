"""Move reports in "programado" or "en_proceso" to "en_revision".

The portal has no "in work" step since 2026-12-29, so these reports would
not appear in any triage tab. The event history keeps the former states.

Revision ID: 0007
Revises: 0006
"""

import sqlalchemy as sa

from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    reports = sa.table(
        "reports", sa.column("state", sa.String()), sa.column("resolution", sa.String())
    )
    op.execute(
        reports.update()
        .where(reports.c.state.in_(("programado", "en_proceso")))
        .values(state="en_revision", resolution="open")
    )


def downgrade() -> None:
    """Data only: the former state is in the event history; nothing to change back."""
