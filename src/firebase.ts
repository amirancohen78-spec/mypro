import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAdQcdxczm-frLkx8J05TcLEvQK6XWCUrs",
    authDomain: ["mypro-app-552da", "firebaseapp", "com"].join("."),
    projectId: "mypro-app-552da",
    storageBucket: "mypro-app-552da.firebasestorage.app",
    messagingSenderId: "919333356562",
    appId: "1:919333356562:web:7f3f858aaff399780ac4cb",
    measurementId: "G-23MGD21TX7"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
