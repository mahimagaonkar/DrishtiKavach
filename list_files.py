from pathlib import Path

frontend_dir = Path(__file__).parent / "frontend"

for file in frontend_dir.rglob("*"):
    if file.is_file():
        print(file.relative_to(frontend_dir))
