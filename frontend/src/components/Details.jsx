import React from 'react'

const Details = ({ user, onClose }) => {

   
  return (
    <div className="fixed inset-0 backdrop-blur bg-opacity-50 flex items-center justify-center z-50">
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md p-6 animate-fadeIn">

        {/* Bouton de fermeture */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-600 hover:text-black text-xl"
        >
          ✖
        </button>

        {/* Contenu */}
        <h2 className="text-2xl font-bold mb-4 text-center">Détails de l’utilisateur</h2>

        <div className="space-y-3">
          <div className="flex justify-between border-b py-2">
            <span className="font-medium text-gray-600">Nom complet :</span>
            <span className="text-gray-900">{user.full_name}</span>
          </div>

          <div className="flex justify-between border-b py-2">
            <span className="font-medium text-gray-600">Nom d’utilisateur :</span>
            <span className="text-gray-900">@{user.username}</span>
          </div>

          <div className="flex justify-between border-b py-2">
            <span className="font-medium text-gray-600">Email :</span>
            <span className="text-gray-900">{user.email}</span>
          </div>

          <div className="flex justify-between border-b py-2">
            <span className="font-medium text-gray-600">ID :</span>
            <span className="text-gray-900 font-mono">{user.id}</span>
          </div>

          <div className="flex justify-between border-b py-2">
            <span className="font-medium text-gray-600">Membre depuis :</span>
            <span className="text-gray-900">
              {new Date(user.created_at).toLocaleDateString('fr-FR')}
            </span>
          </div>
        </div>

      </div>
    </div>
  )
}

export default Details
