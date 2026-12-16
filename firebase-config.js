/* NIDMEGENT ESPORTS - FIREBASE CONFIG */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyC5OREs7CA5g-uIlphubwziaFObdvlGb0A",
  authDomain: "nidmegent-esports.firebaseapp.com",
  projectId: "nidmegent-esports",
  storageBucket: "nidmegent-esports.firebasestorage.app",
  messagingSenderId: "190812384011",
  appId: "1:190812384011:web:a52cc0e1bb256d1423500e"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
