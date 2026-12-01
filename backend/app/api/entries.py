from datetime import UTC, date, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.models.finance import CategoryRecord, EntryRecord, EntryType
from app.repositories.finance import categories, expenses, incomes
from app.schemas.finance import EntryCreate, EntryUpdate, MonthValue

router = APIRouter(prefix="/api/entries", tags=["Lançamentos"])


def _repository(entry_type: EntryType):
    return incomes if entry_type == EntryType.INCOME else expenses


def _validate_category(category_id: str, entry_type: EntryType) -> CategoryRecord:
    category = categories.get(category_id)
    if category is None or category.archived_at is not None:
        raise HTTPException(status_code=422, detail="Selecione uma categoria ativa.")
    if category.type != entry_type:
        raise HTTPException(
            status_code=422,
            detail="A categoria selecionada não corresponde ao tipo do lançamento.",
        )
    return category


def _find_entry(entry_id: str) -> tuple[EntryRecord, EntryType] | None:
    for entry_type in (EntryType.INCOME, EntryType.EXPENSE):
        record = _repository(entry_type).get(entry_id)
        if record is not None:
            return record, entry_type
    return None


@router.get("", response_model=list[EntryRecord])
def list_entries(
    type: EntryType | None = Query(default=None),
    month: MonthValue | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    include_archived: bool = False,
) -> list[EntryRecord]:
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=422, detail="A data inicial deve preceder a data final.")
    if month and (start_date or end_date):
        raise HTTPException(
            status_code=422,
            detail="Use mês ou intervalo de datas, não ambos.",
        )
    types = (
        [type]
        if type is not None
        else [EntryType.INCOME, EntryType.EXPENSE]
    )
    records = [
        item
        for entry_type in types
        for item in _repository(entry_type).list()
        if include_archived or item.archived_at is None
    ]
    if month:
        records = [item for item in records if item.date.strftime("%Y-%m") == month]
    if start_date:
        records = [item for item in records if item.date >= start_date]
    if end_date:
        records = [item for item in records if item.date <= end_date]
    return sorted(records, key=lambda item: (item.date, item.created_at), reverse=True)


@router.post("", response_model=EntryRecord, status_code=status.HTTP_201_CREATED)
def create_entry(payload: EntryCreate) -> EntryRecord:
    _validate_category(payload.category_id, payload.type)
    now = datetime.now(UTC)
    entry = EntryRecord(
        id=str(uuid4()),
        type=payload.type,
        description=payload.description.strip(),
        amount=payload.amount,
        category_id=payload.category_id,
        date=payload.date,
        status=payload.status,
        created_at=now,
        updated_at=now,
    )
    return _repository(payload.type).create(entry)


@router.patch("/{entry_id}", response_model=EntryRecord)
def update_entry(entry_id: str, payload: EntryUpdate) -> EntryRecord:
    found = _find_entry(entry_id)
    if found is None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    current, entry_type = found
    if current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Informe ao menos um campo para atualizar.")
    changes["updated_at"] = datetime.now(UTC)
    if "description" in changes:
        changes["description"] = changes["description"].strip()
    if "category_id" in changes:
        _validate_category(changes["category_id"], entry_type)
    repository = _repository(entry_type)
    updated = repository.update(
        entry_id,
        lambda item: EntryRecord.model_validate(
            item.model_dump(mode="json") | changes
        ),
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    return updated


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_entry(entry_id: str) -> Response:
    found = _find_entry(entry_id)
    if found is None or found[0].archived_at is not None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    entry, entry_type = found
    _repository(entry_type).update(
        entry_id,
        lambda item: item.model_copy(
            update={
                "archived_at": datetime.now(UTC),
                "updated_at": datetime.now(UTC),
            }
        ),
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{entry_id}/restore", response_model=EntryRecord)
def restore_entry(entry_id: str) -> EntryRecord:
    found = _find_entry(entry_id)
    if found is None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    entry, entry_type = found
    if entry.archived_at is None:
        return entry
    restored = _repository(entry_type).update(
        entry_id,
        lambda item: item.model_copy(
            update={
                "archived_at": None,
                "updated_at": datetime.now(UTC),
            }
        ),
    )
    if restored is None:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado.")
    return restored
