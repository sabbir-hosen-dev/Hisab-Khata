import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID,
}
// Names of required settings that are empty (a setup screen is shown instead of crashing).
export const missingConfig = ['apiKey', 'authDomain', 'projectId', 'appId'].filter((k) => !config[k])
let app = null
let auth = null
if (missingConfig.length === 0) { app = initializeApp(config); auth = getAuth(app) }
export { app, auth }
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
