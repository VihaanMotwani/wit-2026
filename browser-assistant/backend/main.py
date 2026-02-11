"""
Wit API — Memory-Augmented Browser Agent

Start the server:
    python main.py              # development (auto-reload)
    uvicorn app:app --host 0.0.0.0 --port 8000   # production
"""

import uvicorn
from dotenv import load_dotenv

load_dotenv()

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
