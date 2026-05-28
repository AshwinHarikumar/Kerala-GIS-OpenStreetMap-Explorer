// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: "gis-kerala.firebaseapp.com",
  projectId: "gis-kerala",
  storageBucket: "gis-kerala.firebasestorage.app",
  messagingSenderId: "623620157897",
  appId: "1:623620157897:web:a2485d7a2090b2bb5d7818"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export default app;
