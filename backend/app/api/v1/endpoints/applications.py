from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, Body
from app.core.security import get_current_user
from app.services.application_service import application_service
from app.schemas.application import ApplicationResponse, ApplicationCreate

router = APIRouter()


@router.get("", response_model=List[ApplicationResponse])
def get_user_applications(
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """현재 사용자가 신청/접수 완료로 표시한 공모전 목록 조회"""
    user_id = current_user.get("id", "demo_user")
    return application_service.get_applications(user_id=user_id)


@router.post("/{contest_id}")
def add_application(
    contest_id: str,
    payload: Optional[ApplicationCreate] = Body(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """공모전 신청/접수 완료 추가"""
    user_id = current_user.get("id", "demo_user")
    memo = payload.memo if payload and payload.memo else ""
    result = application_service.add_application(user_id=user_id, contest_id=contest_id, memo=memo)
    return {"message": "접수 완료 내역에 저장되었습니다.", "application": result}


@router.patch("/{contest_id}")
def update_application_memo(
    contest_id: str,
    payload: ApplicationCreate,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """공모전 접수 완료 메모 수정"""
    user_id = current_user.get("id", "demo_user")
    result = application_service.update_memo(user_id=user_id, contest_id=contest_id, memo=payload.memo or "")
    return {"message": "메모가 저장되었습니다.", "application": result}


@router.delete("/{contest_id}")
def remove_application(
    contest_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """공모전 신청/접수 완료 해제"""
    user_id = current_user.get("id", "demo_user")
    success = application_service.remove_application(user_id=user_id, contest_id=contest_id)
    return {"message": "접수 완료 표시가 해제되었습니다.", "removed": success}
