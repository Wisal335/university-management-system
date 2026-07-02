from app.database import Base, engine

from app.models.department import Department
from app.models.academic_session import AcademicSession

Base.metadata.create_all(bind=engine)

print("New tables created successfully")