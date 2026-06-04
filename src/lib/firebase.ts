import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyA35QovyKMsUGDMh19jYPBhh02yPI-6Yn4",
  authDomain: "mentalnews-ef449.firebaseapp.com",
  projectId: "mentalnews-ef449",
  storageBucket: "mentalnews-ef449.firebasestorage.app",
  messagingSenderId: "524089387901",
  appId: "1:524089387901:web:520e7333be0c2fc50c3a14",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

export default app;
