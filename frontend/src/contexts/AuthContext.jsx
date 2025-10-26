import React, { createContext, useState, useContext, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState(localStorage.getItem('token') || null)
  


  // Configurer Axios pour envoyer le token automatiquement
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  const login = async (email, password) => {
    try {
      const response = await axios.post('http://localhost:8000/login', { email, password })
      const { access_token } = response.data
      localStorage.setItem('token', access_token)
      setToken(access_token)

      // Récupérer les infos utilisateur après connexion
      await fetchUser()
      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Erreur de connexion' }
    }
  }

  const register = async (userData) => {
    try {
      const response = await axios.post('http://localhost:8000/register', userData, {
        headers: { 'Content-Type': 'application/json' }
      })
      return { success: true, data: response.data }
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || error.message || 'Erreur inscription' }
    }
  }

  const updateUser = async (userData) => {
    try {
      const response = await axios.put('http://localhost:8000/users/me', userData, {
        headers: { 'Content-Type': 'application/json' }
      })
      setUser(response.data)
      return { success: true, data: response.data }
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || error.message || 'Erreur modification' }
    }
  }

  const deleteUser = async () => {
    try {
      const response = await axios.delete('http://localhost:8000/users/me')
      logout()
      return { success: true, data: response.data }
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || error.message || 'Erreur suppression' }
    }
  }

 const changePassword = async ({ currentPassword, newPassword }) => {
  try {
    const response = await axios.put(
      'http://localhost:8000/users/me/password',
      { current_password: currentPassword, new_password: newPassword },
      { headers: { 'Content-Type': 'application/json' } } // le token est déjà inclus via axios.defaults
    );
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.detail || error.message || 'Erreur changement mot de passe' 
    };
  }
};


  const checkAdminAccess = async () => {
    try {
      await axios.get('http://localhost:8000/admin/users')
      return { success: true, isAdmin: true }
    } catch (error) {
      if (error.response?.status === 403) return { success: true, isAdmin: false }
      return { success: false, isAdmin: false, error: error.message }
    }
  }

  

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  const fetchUser = async () => {
    if (!token) {
      setLoading(false)
      return
    }

    try {
      const response = await axios.get('http://localhost:8000/users/me')
      setUser(response.data)
    } catch (error) {
      console.error('Erreur récupération utilisateur:', error)
      localStorage.removeItem('token')
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUser()
  }, [token])

  const value = {
    user,
    login,
    register,
    updateUser,
    deleteUser,
    changePassword,
    checkAdminAccess,
    logout,
    loading,
    isAuthenticated: !!user
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
