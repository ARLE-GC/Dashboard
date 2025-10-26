import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOff, Loader2 } from "lucide-react"; // icônes

const Pass = () => {
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState("");

  const navigate = useNavigate();
  const { token } = useParams();

  // ✅ Validation du mot de passe (force basique)
  const checkPasswordStrength = (password) => {
    if (password.length < 6) return "Faible";
    if (password.match(/[A-Z]/) && password.match(/[0-9]/) && password.length >= 8)
      return "Fort";
    return "Moyen";
  };

  // ✅ Validation du formulaire
  const validateForm = () => {
    const newErrors = {};
    if (!formData.password) newErrors.password = "Le mot de passe est requis";
    else if (formData.password.length < 6)
      newErrors.password = "Le mot de passe doit contenir au moins 6 caractères";

    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ✅ Gestion des changements
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "password") setPasswordStrength(checkPasswordStrength(value));

    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // ✅ Envoi du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});
    setSuccessMessage("");

    try {
      const response = await axios.post(
        `http://localhost:8000/pass/${token}`,
        { new_password: formData.password }
      );
      setSuccessMessage(response.data.message);
      setFormData({ password: "", confirmPassword: "" });

      // Redirection après 3s
      setTimeout(() => navigate("/login"), 3000);
    } catch (error) {
      setErrors({
        submit: error.response?.data?.detail || "Erreur lors de la réinitialisation",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center  bg-deepseek-light bg-gradient-to-br from-green-500 to-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
        {errors.submit && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {errors.submit}
          </div>
        )}

        {successMessage && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            {successMessage}
          </div>
        )}

        <div className="bg-white max-w-md w-full shadow-2xl rounded-2xl px-10 py-6">
          <h2 className="text-2xl font-bold text-center border-b pb-4">
            🔒 Réinitialiser le mot de passe
          </h2>

          <p className="text-gray-600 text-sm text-center mt-3 mb-6">
            Entrez et confirmez votre nouveau mot de passe.
          </p>

          
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Nouveau mot de passe"
              value={formData.password}
              onChange={handleChange}
              className={`mt-1 block w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-black sm:text-sm ${
                errors.password ? "border-red-500" : "border-gray-300"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-500"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
            {formData.password && (
              <p
                className={`mt-1 text-sm ${
                  passwordStrength === "Fort"
                    ? "text-green-600"
                    : passwordStrength === "Moyen"
                    ? "text-yellow-600"
                    : "text-red-600"
                }`}
              >
                Force du mot de passe : {passwordStrength}
              </p>
            )}
          </div>

          {/* Confirmation */}
          <div className="relative mt-4">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              placeholder="Confirmer le mot de passe"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`mt-1 block w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-black sm:text-sm ${
                errors.confirmPassword ? "border-red-500" : "border-gray-300"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-3 text-gray-500"
            >
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
            )}
          </div>

          {/* Bouton */}
          <div className="py-5">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 px-4 flex items-center justify-center text-white bg-black hover:bg-green-600 rounded-md disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={18} /> Envoi...
                </>
              ) : (
                "Réinitialiser"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Pass;
