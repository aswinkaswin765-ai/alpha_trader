import axios from 'axios'

/** Local FastAPI gateway (see api_layer.main_api) */
export const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 15_000,
})
