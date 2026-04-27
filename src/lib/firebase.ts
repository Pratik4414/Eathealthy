import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyD-M73ayIhBrgfew6MfecvaCzc1w44334A",
  authDomain: "eathealthy-49196.firebaseapp.com",
  projectId: "eathealthy-49196",
  storageBucket: "eathealthy-49196.appspot.com",
  messagingSenderId: "925047788283",
  appId: "1:925047788283:web:7079c94fe57fa77222165e"
}

const app = initializeApp(firebaseConfig)

// ✅ IMPORTANT EXPORTS
export const auth = getAuth(app)
export const db = getFirestore(app)