import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

const ChangePasswordModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const { changePassword } = useAuth() // 🔹 Assure-toi que cette fonction existe dans ton AuthContext

  if (!isOpen) return null // 👈 n'affiche rien si le modal est fermé

  const validateForm = () => {
    const newErrors = {}

    if (!formData.oldPassword)
      newErrors.oldPassword = 'Veuillez entrer votre ancien mot de passe'

    if (!formData.newPassword)
      newErrors.newPassword = 'Veuillez entrer un nouveau mot de passe'
    else if (formData.newPassword.length < 6)
      newErrors.newPassword = 'Le nouveau mot de passe doit contenir au moins 6 caractères'

    if (!formData.confirmPassword)
      newErrors.confirmPassword = 'Veuillez confirmer le nouveau mot de passe'
    else if (formData.newPassword !== formData.confirmPassword)
      newErrors.confirmPassword = 'Les nouveaux mots de passe ne correspondent pas'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsLoading(true)
    try {
      // 🔹 Appel à ton backend pour changer le mot de passe
     const result = await changePassword({
      currentPassword: formData.oldPassword,
      newPassword: formData.newPassword
    });


      if (result.success) {
        
        setFormData({
          oldPassword: '',
          newPassword: '',
          confirmPassword: '',
        })
        
        onClose()
      } else {
        setErrors({ submit: result.error || 'Erreur lors du changement de mot de passe' })
      }
    } catch (error) {
      setErrors({ submit: 'Erreur de connexion au serveur' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 backdrop-blur bg-opacity-60 flex items-center justify-center z-50">
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md px-8 py-6">
        {/* Bouton fermer */}
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-500 hover:text-red-600 text-2xl"
        >
          ✖
        </button>

        <h2 className="text-2xl font-bold text-center text-gray-900 mb-4">
          Modifier le mot de passe
        </h2>

        {errors.submit && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-3">
            {errors.submit}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Ancien mot de passe</label>
            <input
              type="password"
              name="oldPassword"
              value={formData.oldPassword}
              onChange={handleChange}
              className={`mt-1 w-full px-3 py-2 border rounded-md ${
                errors.oldPassword ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Entrez votre ancien mot de passe"
            />
            {errors.oldPassword && <p className="text-red-600 text-sm">{errors.oldPassword}</p>}
          </div>

          
          <div>
            <label className="block text-sm font-medium text-gray-700">Nouveau mot de passe</label>
            <input
              type="password"
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              className={`mt-1 w-full px-3 py-2 border rounded-md ${
                errors.newPassword ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Entrez un nouveau mot de passe"
            />
            {errors.newPassword && <p className="text-red-600 text-sm">{errors.newPassword}</p>}
          </div>

          
          <div>
            <label className="block text-sm font-medium text-gray-700">Confirmer le mot de passe</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`mt-1 w-full px-3 py-2 border rounded-md ${
                errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Confirmez le nouveau mot de passe"
            />
            {errors.confirmPassword && (
              <p className="text-red-600 text-sm">{errors.confirmPassword}</p>
            )}
          </div>

          
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-black text-white py-2 rounded-md hover:bg-green-600 transition disabled:opacity-50"
          >
            {isLoading ? 'Modification...' : 'Modifier le mot de passe'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ChangePasswordModal
