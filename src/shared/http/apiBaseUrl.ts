const defaultUrl = 'https://alarmeon-backend-962ded164ecf.herokuapp.com/api/v1'

export const apiBaseUrl = (import.meta.env.VITE_API_URL || defaultUrl).replace(/\/$/, '')
