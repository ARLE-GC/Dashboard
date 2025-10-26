from fastapi import FastAPI, HTTPException, Depends, status, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import sqlite3
import re
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext
import logging
import os

from pydantic import EmailStr
import uuid
import smtplib
from email.mime.text import MIMEText

from passlib.hash import bcrypt




from dotenv import load_dotenv

app = FastAPI()


load_dotenv()  # charge les variables depuis .env

EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_PASS = os.getenv("EMAIL_PASS")
EMAIL_FROM = os.getenv("EMAIL_FROM")



# Configuration du logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

# Configuration
SECRET_KEY = "votre_cle_secrete_super_securisee_changez_cela_en_production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
DATABASE_URL = "deepseek_auth.db"

# Fonction de validation d'email simple
def validate_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

# Modèles Pydantic
class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str = "user"
    created_at: str

class Token(BaseModel):
    access_token: str
    token_type: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

# Configuration de sécurité - ARGON2 (meilleur que bcrypt)
try:
    pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
    logger.info("✅ Argon2 configuré avec succès")
except Exception as e:
    logger.warning(f"⚠️ Argon2 non disponible, fallback sur bcrypt: {e}")
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")



# CORS - AUTORISEZ TOUTES LES ORIGINES
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Autorise tout pour debug
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialisation de la base de données SQLite
def init_db():
    try:
        conn = sqlite3.connect(DATABASE_URL)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')

         # ✅ Nouvelle table pour les tokens de réinitialisation de mot de passe
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token TEXT NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        ''')

        conn.commit()
        conn.close()
        logger.info("✅ Base de données SQLite initialisée avec password_reset_tokens !")
    except Exception as e:
        logger.error(f"❌ Erreur initialisation DB: {e}")

def create_default_admin():
    """Crée un utilisateur administrateur par défaut"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Vérifier si un admin existe déjà
        cursor.execute("SELECT id FROM users WHERE role = 'admin'")
        admin_exists = cursor.fetchone()
        
        if not admin_exists:
            # Créer l'admin par défaut
            admin_email = "ahouorobouadiaureliegc@gmail.com"
            admin_password = get_password_hash("Abagc200459671665")
            
            cursor.execute(
                "INSERT INTO users (username, email, password, full_name, role) VALUES (?, ?, ?, ?, ?)",
                ("admin", admin_email, admin_password, "Administrateur", "admin")
            )
            conn.commit()
            logger.info("✅ Administrateur par défaut créé")
        else:
            logger.info("✅ Administrateur existe déjà")
            
        conn.close()
    except Exception as e:
        logger.error(f"❌ Erreur création admin: {e}")

# Configuration base de données SQLite
def get_db_connection():
    conn = sqlite3.connect(DATABASE_URL)
    conn.row_factory = sqlite3.Row
    return conn

# Fonctions utilitaires - VERSION ARGON2
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Vérifie le mot de passe"""
    try:
        if not plain_password or not hashed_password:
            return False
        return pwd_context.verify(plain_password, hashed_password)
    except Exception as e:
        logger.error(f"❌ Erreur vérification mot de passe: {e}")
        return False

def get_password_hash(password: str) -> str:
    """Hash le mot de passe"""
    try:
        if not password:
            raise ValueError("Mot de passe vide")
        return pwd_context.hash(password)
    except Exception as e:
        logger.error(f"❌ Erreur hashage mot de passe: {e}")
        # Essayons avec une méthode de secours
        try:
            # Fallback simple
            import hashlib
            fallback_hash = hashlib.sha256(password.encode()).hexdigest()
            logger.warning("⚠️ Utilisation du fallback SHA256")
            return f"sha256${fallback_hash}"
        except Exception as fallback_error:
            logger.error(f"❌ Erreur fallback: {fallback_error}")
            raise HTTPException(
                status_code=500, 
                detail="Système de sécurité temporairement indisponible"
            )

# Fonctions de vérification des permissions
def is_admin(current_user: dict) -> bool:
    """Vérifie si l'utilisateur est administrateur"""
    return current_user.get("role") == "admin"

async def get_admin_user(authorization: str = Header(...)):
    """Dépendance pour vérifier que l'utilisateur est admin"""
    current_user = await get_current_user(authorization)
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès refusé. Droits administrateur requis."
        )
    return current_user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(authorization: str = Header(...)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token invalide",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        if not authorization.startswith("Bearer "):
            raise credentials_exception
        
        token = authorization.split(" ")[1]
        
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except (JWTError, IndexError) as e:
        logger.error(f"❌ Erreur token: {e}")
        raise credentials_exception
    
    conn = get_db_connection()
    cursor = conn.cursor()
    # AJOUTEZ 'role' DANS LA REQUÊTE
    cursor.execute("SELECT id, username, email, full_name, role, created_at FROM users WHERE email = ?", (email,))
    user = cursor.fetchone()
    conn.close()
    
    if user is None:
        raise credentials_exception
    
    user_dict = dict(user)
    # Assurez-vous que le rôle est défini
    if 'role' not in user_dict:
        user_dict['role'] = 'user'
    
    return user_dict

# Routes principales
@app.post("/register", response_model=UserResponse)
async def register(user: UserCreate):
    logger.debug(f"📝 Tentative d'inscription: {user.dict()}")
    
    # Validation manuelle de l'email
    if not validate_email(user.email):
        logger.warning(f"❌ Email invalide: {user.email}")
        raise HTTPException(status_code=400, detail="Format d'email invalide")
    
    # Validation du mot de passe
    if len(user.password) < 6:
        logger.warning("❌ Mot de passe trop court")
        raise HTTPException(status_code=400, detail="Le mot de passe doit contenir au moins 6 caractères")
    
    # NOUVELLE VALIDATION : Avertissement pour mot de passe très long
    if len(user.password) > 72:
        logger.warning(f"⚠️ Mot de passe long: {len(user.password)} caractères (limité à 72 pour la sécurité)")
    
    # Validation du nom d'utilisateur
    if len(user.username) < 3:
        logger.warning("❌ Nom d'utilisateur trop court")
        raise HTTPException(status_code=400, detail="Le nom d'utilisateur doit contenir au moins 3 caractères")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Vérifier si l'email existe déjà
        logger.debug(f"🔍 Vérification email: {user.email}")
        cursor.execute("SELECT id FROM users WHERE email = ?", (user.email,))
        existing_email = cursor.fetchone()
        if existing_email:
            logger.warning(f"❌ Email déjà utilisé: {user.email}")
            raise HTTPException(status_code=400, detail="Email déjà utilisé")
        
        # Vérifier si le username existe déjà
        logger.debug(f"🔍 Vérification username: {user.username}")
        cursor.execute("SELECT id FROM users WHERE username = ?", (user.username,))
        existing_username = cursor.fetchone()
        if existing_username:
            logger.warning(f"❌ Username déjà utilisé: {user.username}")
            raise HTTPException(status_code=400, detail="Nom d'utilisateur déjà utilisé")
        
        # Créer l'utilisateur
        logger.debug("🔐 Hashage du mot de passe...")
        hashed_password = get_password_hash(user.password)
        
        logger.debug("💾 Insertion dans la base de données...")
        cursor.execute(
            "INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)",
            (user.username, user.email, hashed_password, user.full_name)
        )
        conn.commit()
        logger.info("✅ Utilisateur créé avec succès")
        
        # Récupérer l'utilisateur créé
        cursor.execute("SELECT id, username, email, full_name, role, created_at FROM users WHERE email = ?", (user.email,))
        new_user = cursor.fetchone()
        
        if new_user:
            user_dict = dict(new_user)
            logger.debug(f"✅ Utilisateur récupéré: {user_dict}")
            return user_dict
        else:
            logger.error("❌ Impossible de récupérer l'utilisateur créé")
            raise HTTPException(status_code=500, detail="Erreur lors de la création de l'utilisateur")
            
    except HTTPException:
        logger.error("❌ Erreur HTTP lors de l'inscription")
        raise
    except Exception as e:
        logger.error(f"❌ Erreur serveur: {str(e)}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")
    finally:
        conn.close()

@app.post("/login", response_model=Token)
async def login(user: UserLogin):
    logger.debug(f"🔐 Tentative de connexion: {user.email}")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (user.email,))
    db_user = cursor.fetchone()
    conn.close()
    
    if not db_user:
        logger.warning(f"❌ Email non trouvé: {user.email}")
        raise HTTPException(status_code=400, detail="Email ou mot de passe incorrect")
    
    db_user_dict = dict(db_user)
    logger.debug(f"🔍 Utilisateur trouvé: {db_user_dict['email']}")
    
    if not verify_password(user.password, db_user_dict["password"]):
        logger.warning("❌ Mot de passe incorrect")
        raise HTTPException(status_code=400, detail="Email ou mot de passe incorrect")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": db_user_dict["email"]}, expires_delta=access_token_expires
    )
    
    logger.info(f"✅ Connexion réussie pour: {user.email}")
    return {"access_token": access_token, "token_type": "bearer"}

# NOUVELLE ROUTE : Modifier l'utilisateur
@app.put("/users/me", response_model=UserResponse)
async def update_user(user_update: UserUpdate, current_user: dict = Depends(get_current_user)):
    logger.debug(f"📝 Modification de l'utilisateur: {user_update.dict()}")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Vérifier si au moins un champ est fourni
        if not any([user_update.username, user_update.email, user_update.full_name]):
            raise HTTPException(status_code=400, detail="Aucune donnée à modifier")
        
        # Construire la requête dynamiquement
        update_fields = []
        update_values = []
        
        if user_update.username is not None:
            # Vérifier si le nouveau username n'est pas déjà utilisé par un autre utilisateur
            if user_update.username != current_user["username"]:
                cursor.execute("SELECT id FROM users WHERE username = ? AND id != ?", 
                             (user_update.username, current_user["id"]))
                if cursor.fetchone():
                    raise HTTPException(status_code=400, detail="Nom d'utilisateur déjà utilisé")
            update_fields.append("username = ?")
            update_values.append(user_update.username)
        
        if user_update.email is not None:
            # Vérifier si le nouvel email n'est pas déjà utilisé par un autre utilisateur
            if user_update.email != current_user["email"]:
                if not validate_email(user_update.email):
                    raise HTTPException(status_code=400, detail="Format d'email invalide")
                cursor.execute("SELECT id FROM users WHERE email = ? AND id != ?", 
                             (user_update.email, current_user["id"]))
                if cursor.fetchone():
                    raise HTTPException(status_code=400, detail="Email déjà utilisé")
            update_fields.append("email = ?")
            update_values.append(user_update.email)
        
        if user_update.full_name is not None:
            update_fields.append("full_name = ?")
            update_values.append(user_update.full_name)
        
        # Ajouter l'ID à la fin pour la clause WHERE
        update_values.append(current_user["id"])
        
        # Exécuter la mise à jour
        query = f"UPDATE users SET {', '.join(update_fields)} WHERE id = ?"
        cursor.execute(query, update_values)
        conn.commit()
        
        # Récupérer l'utilisateur mis à jour
        cursor.execute("SELECT id, username, email, full_name, role, created_at FROM users WHERE id = ?", 
                      (current_user["id"],))
        updated_user = cursor.fetchone()
        
        if updated_user:
            user_dict = dict(updated_user)
            logger.info(f"✅ Utilisateur {current_user['id']} modifié avec succès")
            return user_dict
        else:
            raise HTTPException(status_code=500, detail="Erreur lors de la mise à jour")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Erreur modification utilisateur: {str(e)}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")
    finally:
        conn.close()

# NOUVELLE ROUTE : Supprimer l'utilisateur
@app.delete("/users/me")
async def delete_user(current_user: dict = Depends(get_current_user)):
    logger.debug(f"🗑️ Suppression de l'utilisateur: {current_user['id']}")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Supprimer l'utilisateur
        cursor.execute("DELETE FROM users WHERE id = ?", (current_user["id"],))
        conn.commit()
        
        if cursor.rowcount > 0:
            logger.info(f"✅ Utilisateur {current_user['id']} supprimé avec succès")
            return {"message": "Utilisateur supprimé avec succès"}
        else:
            raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
            
    except Exception as e:
        logger.error(f"❌ Erreur suppression utilisateur: {str(e)}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")
    finally:
        conn.close()

# NOUVELLE ROUTE : Changer le mot de passe
@app.put("/users/me/password")
async def change_password(password_data: PasswordChange, current_user: dict = Depends(get_current_user)):
    logger.debug("🔐 Changement de mot de passe demandé")
    
    # Validation du nouveau mot de passe
    if len(password_data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit contenir au moins 6 caractères")
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Récupérer le mot de passe actuel hashé
        cursor.execute("SELECT password FROM users WHERE id = ?", (current_user["id"],))
        db_user = cursor.fetchone()
        
        if not db_user:
            raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
        
        # Vérifier l'ancien mot de passe
        if not verify_password(password_data.current_password, db_user["password"]):
            raise HTTPException(status_code=400, detail="Mot de passe actuel incorrect")
        
        # Hasher le nouveau mot de passe
        new_hashed_password = get_password_hash(password_data.new_password)
        
        # Mettre à jour le mot de passe
        cursor.execute("UPDATE users SET password = ? WHERE id = ?", 
                      (new_hashed_password, current_user["id"]))
        conn.commit()
        
        logger.info(f"✅ Mot de passe de l'utilisateur {current_user['id']} changé avec succès")
        return {"message": "Mot de passe changé avec succès"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Erreur changement mot de passe: {str(e)}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")
    finally:
        conn.close()

# NOUVELLE ROUTE : Afficher tous les utilisateurs (ADMIN SEULEMENT)
@app.get("/admin/users")
async def get_all_users(current_user: dict = Depends(get_admin_user)):
    """Route pour afficher tous les utilisateurs (ADMIN SEULEMENT)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Récupérer tous les utilisateurs (sans les mots de passe)
        cursor.execute("SELECT id, username, email, full_name, role, created_at FROM users ORDER BY created_at DESC")
        users = cursor.fetchall()
        conn.close()
        
        users_list = [dict(user) for user in users]
        
        logger.info(f"📊 Admin {current_user['email']} a consulté la liste des utilisateurs")
        return {
            "status": "success",
            "count": len(users_list),
            "users": users_list
        }
        
    except Exception as e:
        logger.error(f"❌ Erreur récupération utilisateurs: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")
    
    from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import sqlite3

class UpdateUser(BaseModel):
    username: str | None = None
    email: str | None = None
    role: str | None = None

# 🔹 Modifier un utilisateur
@app.put("/admin/users/{user_id}")
def update_user(user_id: int, data: UpdateUser):
    conn = sqlite3.connect("deepseek_auth.db")
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")

    if data.username:
        cursor.execute("UPDATE users SET username = ? WHERE id = ?", (data.username, user_id))
    if data.email:
        cursor.execute("UPDATE users SET email = ? WHERE id = ?", (data.email, user_id))
    if data.role:
        cursor.execute("UPDATE users SET role = ? WHERE id = ?", (data.role, user_id))

    conn.commit()
    conn.close()
    return {"status": "success", "message": "Utilisateur modifié avec succès"}

# 🔹 Supprimer un utilisateur
@app.delete("/admin/users/{user_id}")
def delete_user(user_id: int):
    conn = sqlite3.connect("deepseek_auth.db")
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")

    cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return {"status": "success", "message": "Utilisateur supprimé avec succès"}


# Route pour récupérer les informations utilisateur
@app.get("/users/me", response_model=UserResponse)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    logger.debug("🔍 Récupération des informations utilisateur")
    # S'assurer que le rôle est inclus
    if 'role' not in current_user:
        current_user['role'] = 'user'
    return current_user

@app.get("/debug/reset-db")
async def debug_reset_db():
    """Route pour réinitialiser la base de données"""
    try:
        if os.path.exists(DATABASE_URL):
            os.remove(DATABASE_URL)
            logger.info("🗑️ Base de données supprimée")
        
        init_db()
        create_default_admin()
        return {"status": "success", "message": "Base de données réinitialisée"}
    except Exception as e:
        return {"status": "error", "error": str(e)}
# Routes de debug
@app.get("/debug/db")
async def debug_db():
    """Route pour déboguer la base de données"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Vérifier si la table existe
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        table_exists = cursor.fetchone()
        
        # Compter les utilisateurs
        cursor.execute("SELECT COUNT(*) as count FROM users")
        user_count = cursor.fetchone()[0]
        
        conn.close()
        
        return {
            "status": "success",
            "table_exists": bool(table_exists),
            "user_count": user_count,
            "database_file": DATABASE_URL
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "database_file": DATABASE_URL
        }

@app.get("/debug/status")
async def debug_status():
    """Route pour vérifier le statut général de l'API"""
    return {
        "status": "online",
        "timestamp": datetime.now().isoformat(),
        "database_file": DATABASE_URL,
        "database_exists": os.path.exists(DATABASE_URL)
    }

# Route pour tester sans authentification
@app.get("/test")
async def test():
    return {"message": "API fonctionne!", "status": "success"}

@app.get("/")
async def root():
    return {"message": "API DeepSeek Auth - Démarrage réussi! 🚀"}

# Initialiser la base de données au démarrage
@app.on_event("startup")
async def startup_event():
    init_db()
    create_default_admin()




# -----------------------------
# 🧠 Modèles Pydantic
# -----------------------------
class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    new_password: str

  


# -----------------------------
# 📧 Fonction pour envoyer un email
# -----------------------------
# Envoi e-mail avec variables d'environnement
from email.mime.text import MIMEText
from email.header import Header

def send_reset_email(to_email: str, token: str):
    reset_link = f"http://localhost:5173/pass/{token}"


    # Encode en UTF-8
    msg = MIMEText(f"""
Bonjour,  
Tu as demandé à réinitialiser ton mot de passe.  
Clique ici pour le faire : {reset_link}

⚠️ Ce lien expire dans 15 minutes.
Si tu n'es pas à l'origine de cette demande, ignore simplement ce message.
""", "plain", "utf-8")  # <-- UTF-8

    msg["Subject"] = Header("🔒 Réinitialisation de ton mot de passe", "utf-8")
    msg["From"] = EMAIL_FROM
    msg["To"] = to_email

    try:
        # SMTP réel
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
            smtp.login(EMAIL_USER, EMAIL_PASS)
            smtp.send_message(msg)
        logger.info(f"📧 Email envoyé à {to_email}")
    except Exception as e:
        logger.error(f"❌ Erreur envoi email: {e}")
        raise HTTPException(status_code=500, detail="Impossible d'envoyer l'email")


# Demande de mot de passe oublié
@app.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM users WHERE email = ?", (request.email,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Aucun utilisateur avec cet e-mail")

    user_id = user["id"]
    token = str(uuid.uuid4())
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()

    # Supprimer anciens tokens
    cursor.execute("DELETE FROM password_reset_tokens WHERE user_id = ?", (user_id,))

    cursor.execute(
        "INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)",
        (user_id, token, expires_at)
    )
    conn.commit()
    conn.close()

    send_reset_email(request.email, token)
    return {"message": "📩 Un e-mail de réinitialisation a été envoyé."}

# Réinitialisation du mot de passe
@app.post("/pass/{token}")
def reset_password(token: str, request: ResetPasswordRequest):
    conn = sqlite3.connect(DATABASE_URL)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # Vérifie si le token existe
    cursor.execute("SELECT user_id, expires_at FROM password_reset_tokens WHERE token = ?", (token,))
    token_data = cursor.fetchone()

    if not token_data:
        raise HTTPException(status_code=400, detail="Token invalide ou expiré")

    user_id = token_data["user_id"]
    expires_at = token_data["expires_at"]

    # Vérifie si le token est expiré
    try:
        expires_at_dt = datetime.fromisoformat(expires_at)
    except Exception:
        raise HTTPException(status_code=400, detail="Format d'expiration invalide")

    if datetime.now(timezone.utc) > datetime.fromisoformat(expires_at):
        raise HTTPException(status_code=400, detail="Lien expiré, refais une demande de réinitialisation")

    # Hash du nouveau mot de passe
    new_hashed_password = get_password_hash(request.new_password)

    # Mise à jour du mot de passe
    cursor.execute("UPDATE users SET password = ? WHERE id = ?", (new_hashed_password, user_id))
    conn.commit()

    # Suppression du token après utilisation
    cursor.execute("DELETE FROM password_reset_tokens WHERE token = ?", (token,))
    conn.commit()
    conn.close()

    return {"message": "Mot de passe réinitialisé avec succès 🎉"}







if __name__ == "__main__":
    import uvicorn
    print("=" * 50)
    print("🚀 DÉMARRAGE BACKEND AUTHENTIFICATION")
    print("📍 URL: http://localhost:8000")
    print("📍 Test: http://localhost:8000/test")
    print("📍 Status: http://localhost:8000/debug/status")
    print("=" * 50)
    
    # Solution 1: Sans reload (plus stable)
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)