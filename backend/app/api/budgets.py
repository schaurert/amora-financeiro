from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.models.finance import BudgetRecord, EntryType
from app.repositories.finance import budgets, categories, expenses
from app.schemas.finance import BudgetCreate, BudgetSummary, BudgetUpdate, MonthValue
from app.services.finance import budget_summaries

router = APIRouter(prefix="/api/budgets", tags=["Orçamentos"])


def _validate_expense_category(category_id: str) -> None:
    category = categories.get(category_id)
    if (
        category is None
        or category.archived_at is not None
        or category.type != EntryType.EXPENSE
    ):
        raise HTTPException(status_code=422, detail="Selecione uma categoria de despesa ativa.")


@router.get("", response_model=list[BudgetSummary])
def list_budgets(
    month: MonthValue = Query(...),
    include_archived: bool = False,
) -> list[BudgetSummary]:
    return budget_summaries(
        month,
        budgets.list(),
        categories.list(),
        expenses.list(),
        include_archived=include_archived,
    )


@router.post("", response_model=BudgetRecord, status_code=status.HTTP_201_CREATED)
def create_budget(payload: BudgetCreate) -> BudgetRecord:
    _validate_expense_category(payload.category_id)
    if any(
        item.archived_at is None
        and item.category_id == payload.category_id
        and item.month == payload.month
        for item in budgets.list()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um orçamento para essa categoria e mês.",
        )
    now = datetime.now(UTC)
    return budgets.create(
        BudgetRecord(
            id=str(uuid4()),
            category_id=payload.category_id,
            month=payload.month,
            amount=payload.amount,
            created_at=now,
            updated_at=now,
        )
    )


@router.patch("/{budget_id}", response_model=BudgetRecord)
def update_budget(budget_id: str, payload: BudgetUpdate) -> BudgetRecord:
    current = budgets.get(budget_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado.")
    updated = budgets.update(
        budget_id,
        lambda item: item.model_copy(
            update={
                "amount": payload.amount,
                "updated_at": datetime.now(UTC),
            }
        ),
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado.")
    return updated


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_budget(budget_id: str) -> Response:
    current = budgets.get(budget_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado.")
    budgets.update(
        budget_id,
        lambda item: item.model_copy(update={"archived_at": datetime.now(UTC)}),
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{budget_id}/restore", response_model=BudgetRecord)
def restore_budget(budget_id: str) -> BudgetRecord:
    current = budgets.get(budget_id)
    if current is None:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado.")
    if current.archived_at is None:
        return current
    if any(
        item.archived_at is None
        and item.id != budget_id
        and item.category_id == current.category_id
        and item.month == current.month
        for item in budgets.list()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um orçamento ativo para essa categoria e mês.",
        )
    restored = budgets.update(
        budget_id,
        lambda item: item.model_copy(update={"archived_at": None, "updated_at": datetime.now(UTC)}),
    )
    if restored is None:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado.")
    return restored
