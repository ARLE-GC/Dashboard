import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

import AdminPanel from './AdminPanel' 
import { IoInvertMode, IoInvertModeOutline } from "react-icons/io5";

import RegisterModal from '../components/RegisterModal'
import ChangePasswordModal from './ChangePasswordModal';


const Dashboard = () => {
  const { user, logout, updateUser, deleteUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    full_name: user?.full_name || '',
    username: user?.username || '',
    email: user?.email || ''
  })
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('profile') 
  const [darkMode, setDarkMode] = useState(false)
   const [showRegister, setShowRegister] = useState(false)
   const [showChange, setShowChange] = useState(false)
   


   const toggleDarkMode = () => setDarkMode(!darkMode)


  const handleLogout = () => {
    logout()
  }

  const handleEdit = () => {
    setIsEditing(true)
    setEditForm({
      full_name: user?.full_name || '',
      username: user?.username || '',
      email: user?.email || ''
    })
    setMessage({ type: '', text: '' })
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditForm({
      full_name: user?.full_name || '',
      username: user?.username || '',
      email: user?.email || ''
    })
    setMessage({ type: '', text: '' })
  }

  const handleSaveEdit = async () => {
    try {
      setLoading(true)
      setMessage({ type: '', text: '' })
      
      const result = await updateUser(editForm)
      
      if (result.success) {
        setIsEditing(false)
        setMessage({ 
          type: 'success', 
          text: 'Vos informations ont été mises à jour avec succès !' 
        })
      } else {
        setMessage({ 
          type: 'error', 
          text: result.error || 'Erreur lors de la modification' 
        })
      }
    } catch (error) {
      console.error('Erreur lors de la modification:', error)
      setMessage({ 
        type: 'error', 
        text: 'Une erreur est survenue lors de la modification' 
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    try {
      setLoading(true)
      const result = await deleteUser()
      
      if (result.success) {
        setShowDeleteConfirm(false)
        setMessage({ 
          type: 'success', 
          text: 'Votre compte a été supprimé avec succès' 
        })
      } else {
        setMessage({ 
          type: 'error', 
          text: result.error || 'Erreur lors de la suppression' 
        })
        setShowDeleteConfirm(false)
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error)
      setMessage({ 
        type: 'error', 
        text: 'Une erreur est survenue lors de la suppression' 
      })
      setShowDeleteConfirm(false)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  return (
    
    <div className={`min-h-screen transition-colors duration-500 ${
        darkMode ? 'bg-black text-white' : 'bg-white text-black'
      }`}>
      
      
      <nav className= {`shadow-sm border-b transition-colors duration-500 ${
          darkMode ? 'bg-gray-900 text-white border-gray-700' : 'bg-white text-black border-gray-200'
        }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold ">BD Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span >Bonjour, {user?.full_name}</span>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
              >
                Déconnexion
              </button>

              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-full  transition"
                title="Changer le mode"
              >
                {darkMode ? (
                  <IoInvertMode className="text-3xl " />
                ) : (
                  <IoInvertModeOutline className="text-3xl " />
                )}
              </button>

            </div>
          </div>
        </div>
      </nav>

     
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          
         
          <div className="mb-6 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('profile')}
                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'profile'
                    ? 'border-deepseek-primary text-deepseek-primary'
                    : 'border-transparent text-emerald-500 hover:text-emerald-500 hover:border-emerald-500'
                }`}
              >
                👤 Mon Profil
              </button>
              <button
                onClick={() => setActiveTab('admin')}
                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'admin'
                    ? 'border-deepseek-primary text-deepseek-primary'
                    : 'border-transparent text-emerald-500 hover:text-emerald-500 hover:border-emerald-500'
                }`}
              >
                📊 Base de données
              </button>
             
            </nav>
          </div>

         
          {message.text && (
            <div className={`max-w-4xl mx-auto mb-6 p-4 rounded-md ${
              message.type === 'success' 
                ? 'bg-green-100 text-green-800 border border-green-300' 
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}>
              {message.text}
            </div>
          )}

          
          {activeTab === 'profile' && (
            <div className="border-4 border-dashed border-gray-200 rounded-lg p-8">
              
              <div className="text-center">
                <h2 className="text-3xl font-bold  mb-4 ">
                  Bienvenue sur votre tableau de bord
                </h2>
                <p className="text-lg  mb-8">
                  Voici vos informations personnelles
                </p>
              </div>
              <div className='text-center py-5'>
                 <button
                    onClick={() => setShowChange(true)}
                    className="rounded-md bg-emerald-500 text-white px-5 py-2 hover:bg-emerald-600 transition"
                  >
                    ➕ Modifier mot de passe
                 </button>
                 <ChangePasswordModal isOpen={showChange} onClose={() => setShowChange(false)} />
              </div>

              <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="font-medium text-gray-700">Nom complet:</span>
                    {isEditing ? (
                      <input
                        type="text"
                        name="full_name"
                        value={editForm.full_name}
                        onChange={handleInputChange}
                        className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-deepseek-primary"
                        disabled={loading}
                      />
                    ) : (
                      <span className="text-gray-900">{user?.full_name}</span>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="font-medium text-gray-700">Nom d'utilisateur:</span>
                    {isEditing ? (
                      <input
                        type="text"
                        name="username"
                        value={editForm.username}
                        onChange={handleInputChange}
                        className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-deepseek-primary"
                        disabled={loading}
                      />
                    ) : (
                      <span className="text-gray-900">@{user?.username}</span>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="font-medium text-gray-700">Email:</span>
                    {isEditing ? (
                      <input
                        type="email"
                        name="email"
                        value={editForm.email}
                        onChange={handleInputChange}
                        className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-deepseek-primary"
                        disabled={loading}
                      />
                    ) : (
                      <span className="text-gray-900">{user?.email}</span>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="font-medium text-gray-700">Membre depuis:</span>
                    <span className="text-gray-900">
                      {new Date(user?.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-b">
                    <span className="font-medium text-gray-700">ID utilisateur:</span>
                    <span className="text-gray-900 font-mono">{user?.id}</span>
                  </div>
                </div>

                
                <div className="mt-8 flex justify-between">
                  <div className="space-x-4">
                    {!isEditing ? (
                      <button
                        onClick={handleEdit}
                        className="bg-black text-white px-6 py-2 rounded-md hover:bg-green-600 transition-colors disabled:opacity-50"
                        disabled={loading}
                      >
                        Modifier mes informations
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleSaveEdit}
                          className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
                          disabled={loading}
                        >
                          {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="bg-black text-white px-6 py-2 rounded-md hover:bg-gray-600 transition-colors disabled:opacity-50"
                          disabled={loading}
                        >
                          Annuler
                        </button>
                      </>
                    )}
                  </div>
                  
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
                    disabled={loading}
                  >
                    Supprimer mon compte
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin' && (
            <div className="border-4 border-dashed border-gray-200 rounded-lg p-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold  mb-4">
                  Administration - Base de données
                </h2>
                <p className="text-lg ">
                  Gestion des utilisateurs et visualisation des données
                </p>
              </div>
              <div className="text-center py-5">
                <button
                    onClick={() => setShowRegister(true)}
                    className="rounded-md bg-emerald-500 text-white px-5 py-2 hover:bg-emerald-600 transition"
                  >
                    ➕ Nouveau utilisateur
                 </button>
                    <RegisterModal isOpen={showRegister} onClose={() => setShowRegister(false)} />
                   </div>
              
              <AdminPanel />
            </div>
          )}
        </div>
      </main>

      
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible et toutes vos données seront perdues.
            </p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors disabled:opacity-50"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteAccount}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                disabled={loading}
              >
                {loading ? 'Suppression...' : 'Confirmer la suppression'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    
  )
}

export default Dashboard