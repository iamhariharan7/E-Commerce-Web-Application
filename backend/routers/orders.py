from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from datetime import datetime

from .. import models, database, auth

router = APIRouter(
    prefix="/orders",
    tags=["orders"],
)

class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int

class OrderCreate(BaseModel):
    items: List[OrderItemCreate]

class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    price_at_purchase: float
    
    class Config:
        orm_mode = True

class OrderResponse(BaseModel):
    id: int
    total_price: float
    status: str
    created_at: datetime
    items: List[OrderItemResponse]
    
    class Config:
        orm_mode = True

@router.post("/", response_model=OrderResponse)
def create_order(order: OrderCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    total_price = 0
    order_items = []
    
    for item in order.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        if product.stock < item.quantity:
            raise HTTPException(status_code=400, detail=f"Not enough stock for {product.name}")
        
        product.stock -= item.quantity
        total_price += product.price * item.quantity
        order_items.append({
            "product_id": product.id,
            "quantity": item.quantity,
            "price_at_purchase": product.price
        })
        
    db_order = models.Order(owner_id=current_user.id, total_price=total_price)
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    
    for item in order_items:
        db_item = models.OrderItem(order_id=db_order.id, **item)
        db.add(db_item)
        
    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/", response_model=List[OrderResponse])
def get_orders(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Order).filter(models.Order.owner_id == current_user.id).all()

@router.get("/all", response_model=List[OrderResponse])
def get_all_orders(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    return db.query(models.Order).all()

@router.put("/{order_id}/status")
def update_order_status(order_id: int, status: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = status
    db.commit()
    db.refresh(order)
    return order
