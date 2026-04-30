import axios from 'axios'

// base url for all api calls - change this when deploying
const api = axios.create({
  baseURL: 'http://localhost:5000/api'
})

// attach token to every request automatically if one exists
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
