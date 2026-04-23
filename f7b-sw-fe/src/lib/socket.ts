import { io } from 'socket.io-client'

// Connects to the same origin — Vite proxy forwards /socket.io → backend
export const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] })
