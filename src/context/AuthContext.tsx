import { createContext, useContext, useEffect, useState } from "react"
import { auth } from "../lib/firebase"
import {
  type User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth"

// 🔥 Firestore
import { db } from "../lib/firebase"
import { doc, getDoc, setDoc } from "firebase/firestore"
import {
  isStagePrepDataValid,
  normalizeStagePrepData,
  type StagePrepData,
} from "../lib/stagePrepValidation"

const AuthContext = createContext<any>(null)

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }: any) => {
  const [user, setUser] = useState<User | null>(auth.currentUser)
  const [userName, setUserName] = useState("Athlete")
  const [hasStagePrepData, setHasStagePrepData] = useState(false)
  const [stagePrepData, setStagePrepData] = useState<StagePrepData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    const safetyTimeout = window.setTimeout(() => {
      if (!isMounted) return
      setLoading(false)
    }, 3500)

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!isMounted) return

      setUser(nextUser)

      if (!nextUser) {
        setUserName("Athlete")
        setHasStagePrepData(false)
        setStagePrepData(null)
        setLoading(false)
        return
      }

      try {
        const profileSnapshot = await getDoc(doc(db, "users", nextUser.uid))
        const profile = profileSnapshot.data() ?? {}
        const profileName = profile.name
        const displayName = nextUser.displayName?.trim()

        if (displayName) {
          setUserName(displayName)
        } else if (typeof profileName === "string" && profileName.trim()) {
          setUserName(profileName.trim())
        } else {
          const emailPrefix = nextUser.email?.split("@")[0]?.trim()
          setUserName(emailPrefix || "Athlete")
        }

        const normalizedStagePrep = normalizeStagePrepData(profile.stagePrepData)
        const hasValidStagePrep = isStagePrepDataValid(normalizedStagePrep)

        setHasStagePrepData(hasValidStagePrep)
        setStagePrepData(hasValidStagePrep ? normalizedStagePrep : null)
      } catch {
        const emailPrefix = nextUser.email?.split("@")[0]?.trim()
        setUserName(emailPrefix || "Athlete")
        setHasStagePrepData(false)
        setStagePrepData(null)
      } finally {
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      window.clearTimeout(safetyTimeout)
      unsubscribe()
    }
  }, [])

  // Email/password login used by Login page
  const signIn = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    return userCredential.user
  }

  const logout = async () => {
    await signOut(auth)
  }

  // ✅ SIGN UP FUNCTION (FIXED)
  const signUp = async (name: string, email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)

    const user = userCredential.user

    console.log("User created:", user)

    // 🔥 SAVE TO FIRESTORE
    await setDoc(doc(db, "users", user.uid), {
      name,
      email: user.email,
      uid: user.uid,
      createdAt: new Date(),
      hasStagePrepData: false,
      stagePrepData: null,
    }, { merge: true })

    return user
  }

  // ✅ GOOGLE LOGIN
  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider()
    const result = await signInWithPopup(auth, provider)

    const user = result.user

    await setDoc(doc(db, "users", user.uid), {
      name: user.displayName,
      email: user.email,
      uid: user.uid,
      createdAt: new Date(),
      hasStagePrepData: false,
    }, { merge: true })

    return user
  }

  const updateStagePrepData = async (payload: {
    weight: number
    goal: "Bulking" | "Cutting" | "Maintenance"
    calories: number
    protein: number
    carbs: number
    fats: number
  }) => {
    if (!auth.currentUser) return

    const profile: StagePrepData = {
      ...payload,
      updatedAt: new Date(),
    }

    if (!isStagePrepDataValid(profile)) {
      await setDoc(
        doc(db, "users", auth.currentUser.uid),
        {
          hasStagePrepData: false,
          stagePrepData: null,
        },
        { merge: true },
      )

      setHasStagePrepData(false)
      setStagePrepData(null)
      return
    }

    await setDoc(
      doc(db, "users", auth.currentUser.uid),
      {
        hasStagePrepData: true,
        stagePrepData: profile,
      },
      { merge: true },
    )

    setHasStagePrepData(true)
    setStagePrepData(profile)
  }

  const clearStagePrepData = async () => {
    if (!auth.currentUser) return

    await setDoc(
      doc(db, "users", auth.currentUser.uid),
      {
        hasStagePrepData: false,
        stagePrepData: null,
      },
      { merge: true },
    )

    setHasStagePrepData(false)
    setStagePrepData(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        userName,
        loading,
        hasStagePrepData,
        stagePrepData,
        signIn,
        signUp,
        signInWithGoogle,
        logout,
        updateStagePrepData,
        clearStagePrepData,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}