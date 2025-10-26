from fastapi import FastAPI
import uvicorn

app = FastAPI()

@app.get("/")
def home():
    return {"message": "🚀 BACKEND FONCTIONNE!"}

@app.get("/test")
def test():
    return {"status": "success"}

@app.post("/register")
def register():
    return {"message": "✅ Inscription test réussie"}

if __name__ == "__main__":
    print("=" * 50)
    print("🎯 TEST BACKEND - Port 8001")
    print("📍 Testez dans votre navigateur:")
    print("   http://localhost:8001/")
    print("   http://localhost:8001/test")
    print("=" * 50)
    uvicorn.run(app, host="0.0.0.0", port=8001, access_log=True)