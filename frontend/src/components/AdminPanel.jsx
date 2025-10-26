import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'
import { GrUserNew } from "react-icons/gr";
import Details from '../components/Details'



const API_BASE = 'http://localhost:8000'

const AdminPanel = () => {
  const { user, checkAdminAccess } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [isEditingId, setIsEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ email: '', role: '' })
  const [showDeleteConfirmId, setShowDeleteConfirmId] = useState(null)
  const [search, setSearch] = useState('')
  const [showDetails, setShowDetails] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)

  


  useEffect(() => {
    const verifyAdminAccess = async () => {
      const result = await checkAdminAccess()
      if (result.success) {
        setIsAdmin(result.isAdmin)
        if (result.isAdmin) fetchUsers()
        else setLoading(false)
      } else {
        setError('Erreur de vérification des permissions')
        setLoading(false)
      }
    }
    verifyAdminAccess()
  }, [checkAdminAccess])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await axios.get(`${API_BASE}/admin/users`)
      setUsers(response.data.users)
    } catch (error) {
      console.error('Erreur récupération utilisateurs:', error)
      if (error.response?.status === 403) {
        setError('Accès refusé. Droits administrateur requis.')
        setIsAdmin(false)
      } else setError('Impossible de charger les utilisateurs.')
    } finally {
      setLoading(false)
    }
  }

  const handleEditClick = (u) => {
    setIsEditingId(u.id)
    setEditForm({ email: u.email, role: u.role })
  }

  const handleCancelEdit = () => {
    setIsEditingId(null)
    setEditForm({ email: '', role: '' })
  }

  const handleSaveEdit = async (userId) => {
    try {
      setLoading(true)
      await axios.put(`${API_BASE}/admin/users/${userId}`, editForm)
      fetchUsers()
      alert('✅ Utilisateur modifié avec succès !')
    } catch (error) {
      console.error('Erreur modification :', error)
      alert('❌ Erreur lors de la modification')
    } finally {
      setIsEditingId(null)
      setLoading(false)
    }
  }

  const handleDelete = async (userId) => {
    try {
      setLoading(true)
      await axios.delete(`${API_BASE}/admin/users/${userId}`)
      setShowDeleteConfirmId(null)
      fetchUsers()
      alert('🗑️ Utilisateur supprimé avec succès !')
    } catch (error) {
      console.error('Erreur suppression :', error)
      alert('❌ Erreur lors de la suppression')
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = users.filter(u => 
  u.email.toLowerCase().includes(search.toLowerCase()) || 
  (u.role && u.role.toLowerCase().includes(search.toLowerCase()))
)


  if (!isAdmin && !loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <div className="max-w-md mx-auto">
          <div className="text-yellow-500 text-6xl mb-4">🚫</div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Accès refusé</h3>
          <p className="text-gray-600 mb-4">
            Seuls les administrateurs peuvent consulter la base de données.
          </p>
          <div className="bg-gray-100 rounded-lg p-4 text-sm text-gray-700">
            <p className="font-semibold">Utilisateur connecté:</p>
            <p>{user?.email} (Rôle: {user?.role || 'user'})</p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) return (
    <div className="flex justify-center items-center py-8">
      <div className="loading-spinner"></div>
      <span className="ml-2 text-gray-600">Vérification des permissions...</span>
    </div>
  )

  if (error && isAdmin) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
        <p className="font-semibold">Erreur</p>
        <p>{error}</p>
        <button
          onClick={fetchUsers}
          className="mt-2 bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
        >
          🔄 Réessayer
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold text-gray-900">📊 Base de données</h3>
          <p className="text-sm text-gray-600 mt-1">Connecté en tant qu'administrateur</p>
        </div>

        <input type="text" placeholder="🔍 Rechercher par email ou rôle" value={search} onChange={e => setSearch(e.target.value)}
        className="border w-100 px-2 py-1 rounded text-sm"/>

         


        <div className="flex items-center space-x-4">
          <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">{users.length} utilisateur(s)</span>
          <button
            onClick={fetchUsers}
            className="bg-black text-white px-2 py-2 rounded hover:bg-green-600 transition flex items-center"
          >
            🔄 Actualiser
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rôle</th>
              <th className="py-3 px-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredUsers.map(u => (
              <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                <td className="py-3 px-4 text-sm font-mono text-gray-600">{u.id}</td>
                <td className="py-3 px-4 text-sm text-gray-600">
                  {isEditingId === u.id ? (
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={e => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                      className="border px-2 py-1 rounded text-sm"
                    />
                  ) : (
                    u.email
                  )}
                </td>
                <td className="py-3 px-4">
                  {isEditingId === u.id ? (
                    <select
                      value={editForm.role}
                      onChange={e => setEditForm(prev => ({ ...prev, role: e.target.value }))}
                      className="border px-2 py-1 rounded text-sm"
                    >
                      <option value="user">👤 Utilisateur</option>
                      <option value="admin">👑 Administrateur</option>
                    </select>
                  ) : (
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {u.role === 'admin' ? '👑 Administrateur' : '👤 Utilisateur'}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-center space-x-2">
                  {isEditingId === u.id ? (
                    <>
                      <button
                        onClick={() => handleSaveEdit(u.id)}
                        className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700 transition"
                      >
                        💾 Sauvegarder
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="bg-gray-600 text-white px-3 py-1 rounded text-xs hover:bg-gray-700 transition"
                      >
                        ❌ Annuler
                      </button>
                    </>
                  ) : (
                    <>
                     <button 
                     onClick={() =>  { 
                      setSelectedUser(u) 
                      setShowDetails(true)

                     }}
                     className='bg-black text-white px-3 py-1 rounded text-xs'>
                        Details
                      </button>

                      <button
                        onClick={() => handleEditClick(u)}
                        className="bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600 transition"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirmId(u.id)}
                        className="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600 transition"
                      >
                        🗑️ Supprimer
                      </button>
                     
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p className="mt-2">Aucun utilisateur trouvé dans la base de données</p>
          </div>
        )}
      </div>

      {showDeleteConfirmId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Confirmer la suppression</h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.
            </p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowDeleteConfirmId(null)}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
              >
                ❌ Annuler
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirmId)}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition"
              >
                🗑️ Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showDetails && selectedUser && (
  <Details 
    user={selectedUser} 
    onClose={() => {
      setShowDetails(false)
      setSelectedUser(null)
    }} 
  />
)}


    </div>
  )
}

export default AdminPanel
