import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig= {
  apiKey: "AIzaSyBBr_9gPT9Mxp5EhoEjGNdoovMfViXsIfI",
  authDomain: "jana-academy-web-2f5ae.firebaseapp.com",
  projectId: "jana-academy-web-2f5ae",
  storageBucket: "jana-academy-web-2f5ae.firebasestorage.app",
  messagingSenderId: "998765757495",
  appId: "1:998765757495:web:1bf991a53b12b7e143abb2",
  measurementId: "G-YPBX4HPLYZ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
