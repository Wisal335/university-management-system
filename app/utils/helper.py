def calculate_grade(total: float):
    if total >= 85:
        return "A"
    elif total >= 80:
        return "A-"
    elif total >= 75:
        return "B+"
    elif total >= 70:
        return "B"
    elif total >= 65:
        return "B-"
    elif total >= 60:
        return "C+"
    elif total >= 55:
        return "C"
    elif total >= 50:
        return "D"

    return "F"


def grade_to_point(grade: str):
    grade_points = {
        "A": 4.00,
        "A-": 3.70,
        "B+": 3.30,
        "B": 3.00,
        "B-": 2.70,
        "C+": 2.30,
        "C": 2.00,
        "D": 1.00,
        "F": 0.00
    }

    return grade_points.get(grade, 0.00)