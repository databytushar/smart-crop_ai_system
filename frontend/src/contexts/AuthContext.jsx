import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db, googleProvider, isFirebaseConfigured } from '../firebase/config'
import { api, getStoredToken, setStoredToken } from '../services/api'

const AuthContext = createContext(null)
const DEMO_USER_KEY = 'smartcrop_demo_user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const authMode = isFirebaseConfigured ? 'firebase' : 'local_demo'

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          let farmLocation = ''
          try {
            if (db) {
              const snap = await getDoc(doc(db, 'users', fbUser.uid))
              if (snap.exists()) farmLocation = snap.data().farm_location || ''
            }
          } catch {
            // Firestore rules or offline
          }
          const idToken = await fbUser.getIdToken()
          setUser({
            uid: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Grower',
            email: fbUser.email || '',
            farm_location: farmLocation,
            auth_mode: 'firebase',
            token: idToken,
          })
        } else {
          setUser(null)
        }
        setLoading(false)
      })
      return () => unsub()
    }

    // Local Demo Auth session restore backed by FastAPI SQLite
    async function restoreDemoSession() {
      const token = getStoredToken()
      if (!token) {
        setLoading(false)
        return
      }
      try {
        const cachedRaw = localStorage.getItem(DEMO_USER_KEY)
        const cached = cachedRaw ? JSON.parse(cachedRaw) : null
        const res = await api.demoMe(token)
        setUser({
          ...res.user,
          farm_location: cached?.farm_location || res.user.farm_location || '',
          auth_mode: 'local_demo',
          token,
        })
      } catch {
        setStoredToken('')
        localStorage.removeItem(DEMO_USER_KEY)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    restoreDemoSession()
  }, [])

  const register = useCallback(async ({ name, email, password, farmLocation = '' }) => {
    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(cred.user, { displayName: name })
      if (db) {
        await setDoc(doc(db, 'users', cred.user.uid), {
          name,
          email,
          farm_location: farmLocation,
          created_at: new Date().toISOString(),
        })
      }
      const token = await cred.user.getIdToken()
      const userObj = {
        uid: cred.user.uid,
        name,
        email: cred.user.email,
        farm_location: farmLocation,
        auth_mode: 'firebase',
        token,
      }
      setUser(userObj)
      return userObj
    }

    const res = await api.demoRegister({
      name,
      email,
      password,
      farm_location: farmLocation,
    })
    setStoredToken(res.token)
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(res.user))
    const userObj = { ...res.user, token: res.token, auth_mode: 'local_demo' }
    setUser(userObj)
    return userObj
  }, [])

  const login = useCallback(async ({ email, password }) => {
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      const token = await cred.user.getIdToken()
      const userObj = {
        uid: cred.user.uid,
        name: cred.user.displayName || email.split('@')[0],
        email: cred.user.email,
        farm_location: '',
        auth_mode: 'firebase',
        token,
      }
      setUser(userObj)
      return userObj
    }

    const res = await api.demoLogin({ email, password })
    setStoredToken(res.token)
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(res.user))
    const userObj = { ...res.user, token: res.token, auth_mode: 'local_demo' }
    setUser(userObj)
    return userObj
  }, [])

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Google Sign-In requires Firebase credentials in frontend/.env. Use email & password for Local Demo Mode.'
      )
    }
    const cred = await signInWithPopup(auth, googleProvider)
    const token = await cred.user.getIdToken()
    const userObj = {
      uid: cred.user.uid,
      name: cred.user.displayName || cred.user.email?.split('@')[0] || 'Grower',
      email: cred.user.email,
      farm_location: '',
      auth_mode: 'firebase',
      token,
    }
    setUser(userObj)
    return userObj
  }, [])

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth)
    }
    setStoredToken('')
    localStorage.removeItem(DEMO_USER_KEY)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authMode,
        isFirebaseConfigured,
        register,
        login,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
