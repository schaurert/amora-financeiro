from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Response, status

from app.models.finance import GoalRecord
from app.repositories.finance import goals
from app.schemas.finance import GoalCreate, GoalUpdate

router = APIRouter(prefix="/api/goals", tags=["Metas"])


@router.get("", response_model=list[GoalRecord])
def list_goals(include_archived: bool = False) -> list[GoalRecord]:
    return [
        item for item in goals.list()
        if include_archived or item.archived_at is None
    ]


@router.post("", response_model=GoalRecord, status_code=status.HTTP_201_CREATED)
def create_goal(payload: GoalCreate) -> GoalRecord:
    now = datetime.now(UTC)
    return goals.create(
        GoalRecord(
            id=str(uuid4()),
            name=payload.name.strip(),
            target_amount=payload.target_amount,
            current_amount=payload.current_amount,
            target_date=payload.target_date,
            created_at=now,
            updated_at=now,
        )
    )


@router.patch("/{goal_id}", response_model=GoalRecord)
def update_goal(goal_id: str, payload: GoalUpdate) -> GoalRecord:
    current = goals.get(goal_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Informe ao menos um campo para atualizar.")
    if "name" in changes:
        changes["name"] = changes["name"].strip()
    changes["updated_at"] = datetime.now(UTC)
    updated = goals.update(
        goal_id,
        lambda item: GoalRecord.model_validate(
            item.model_dump(mode="json") | changes
        ),
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    return updated


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_goal(goal_id: str) -> Response:
    current = goals.get(goal_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    goals.update(
        goal_id,
        lambda item: item.model_copy(update={"archived_at": datetime.now(UTC)}),
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{goal_id}/restore", response_model=GoalRecord)
def restore_goal(goal_id: str) -> GoalRecord:
    current = goals.get(goal_id)
    if current is None:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    if current.archived_at is None:
        return current
    restored = goals.update(
        goal_id,
        lambda item: item.model_copy(update={"archived_at": None, "updated_at": datetime.now(UTC)}),
    )
    if restored is None:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    return restored
