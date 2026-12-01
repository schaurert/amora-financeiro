from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.models.finance import CategoryRecord, EntryType
from app.repositories.finance import categories
from app.schemas.finance import CategoryCreate, CategoryUpdate

router = APIRouter(prefix="/api/categories", tags=["Categorias"])


def _ensure_unique_name(name: str, entry_type: EntryType, exclude_id: str | None = None) -> None:
    normalized = name.strip().casefold()
    if any(
        item.archived_at is None
        and item.id != exclude_id
        and item.type == entry_type
        and item.name.casefold() == normalized
        for item in categories.list()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma categoria ativa com esse nome para esse tipo.",
        )


@router.get("", response_model=list[CategoryRecord])
def list_categories(
    type: EntryType | None = Query(default=None),
    include_archived: bool = False,
) -> list[CategoryRecord]:
    return [
        item for item in categories.list()
        if (include_archived or item.archived_at is None)
        and (type is None or item.type == type)
    ]


@router.post("", response_model=CategoryRecord, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate) -> CategoryRecord:
    name = payload.name.strip()
    _ensure_unique_name(name, payload.type)
    category = CategoryRecord(
        id=str(uuid4()),
        name=name,
        type=payload.type,
        color=payload.color.upper(),
        created_at=datetime.now(UTC),
    )
    return categories.create(category)


@router.patch("/{category_id}", response_model=CategoryRecord)
def update_category(category_id: str, payload: CategoryUpdate) -> CategoryRecord:
    current = categories.get(category_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Informe ao menos um campo para atualizar.")
    if "name" in changes:
        changes["name"] = changes["name"].strip()
        _ensure_unique_name(changes["name"], current.type, category_id)
    if "color" in changes:
        changes["color"] = changes["color"].upper()
    updated = categories.update(
        category_id,
        lambda item: item.model_copy(update=changes),
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    return updated


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_category(category_id: str) -> Response:
    current = categories.get(category_id)
    if current is None or current.archived_at is not None:
        raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    categories.update(
        category_id,
        lambda item: item.model_copy(update={"archived_at": datetime.now(UTC)}),
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{category_id}/restore", response_model=CategoryRecord)
def restore_category(category_id: str) -> CategoryRecord:
    current = categories.get(category_id)
    if current is None:
        raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    if current.archived_at is None:
        return current
    _ensure_unique_name(current.name, current.type, category_id)
    restored = categories.update(
        category_id,
        lambda item: item.model_copy(update={"archived_at": None}),
    )
    if restored is None:
        raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    return restored
