import sys
import os

# Add the parent directory to the path so we can import the backend package
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import SessionLocal, engine
from backend import models, auth

def seed():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # Create admin user if not exists
    admin_email = "admin@store.com"
    if not db.query(models.User).filter(models.User.email == admin_email).first():
        hashed_password = auth.get_password_hash("admin123")
        admin_user = models.User(email=admin_email, hashed_password=hashed_password, is_admin=True)
        db.add(admin_user)
        db.commit()
        print(f"Created admin user: {admin_email} / admin123")
        
    # Create standard user if not exists
    user_email = "user@store.com"
    if not db.query(models.User).filter(models.User.email == user_email).first():
        hashed_password = auth.get_password_hash("user123")
        user = models.User(email=user_email, hashed_password=hashed_password, is_admin=False)
        db.add(user)
        db.commit()
        print(f"Created user: {user_email} / user123")

    # Add sample products
    products = [
        {"name": "Wireless Headphones", "description": "High quality noise-canceling headphones.", "price": 199.99, "stock": 50, "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80"},
        {"name": "Smart Watch", "description": "Track your fitness and notifications on the go.", "price": 299.99, "stock": 30, "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80"},
        {"name": "Laptop Backpack", "description": "Durable and spacious backpack for daily commute.", "price": 49.99, "stock": 100, "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80"}
    ]
    
    for prod in products:
        if not db.query(models.Product).filter(models.Product.name == prod["name"]).first():
            db.add(models.Product(**prod))
            print(f"Added product: {prod['name']}")
            
    db.commit()
    db.close()
    print("Database seeding completed.")

if __name__ == "__main__":
    seed()
