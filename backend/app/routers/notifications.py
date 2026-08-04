"""R-11 Notification and Alert System (retrieval side; dispatch happens
inline within the routers that trigger the underlying events)."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("/me", response_model=List[schemas.NotificationOut])
def my_notifications(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return (
        db.query(models.Notification)
        .filter(models.Notification.recipient_id == current_user.id)
        .order_by(models.Notification.sent_at.desc())
        .all()
    )


@router.patch("/{notification_id}/read", response_model=schemas.NotificationOut)
def mark_read(notification_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    note = db.query(models.Notification).filter(models.Notification.id == notification_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Notification not found.")
    if note.recipient_id != current_user.id:
        raise HTTPException(status_code=403, detail="You may only manage your own notifications.")
    note.is_read = True
    db.commit()
    db.refresh(note)
    return note
