import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',  // Backend Flask
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
import api from '../api'

useEffect(() => {
  const fetchUser = async () => {
    try {
      const response = await api.get('/users/me')
      setUser(response.data)
    } catch (err) {
      console.error('Erreur /users/me:', err.response?.data)
      setUser(null)
    }
  }

  fetchUser()
}, [])


export default api;
