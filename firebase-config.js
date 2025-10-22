const firebaseConfig = {
  apiKey: "AIzaSyCyCBWXewV4RNXTWslaCaUx9T1htq1b4fQ",
  authDomain: "zona-informatica-test.firebaseapp.com",
  projectId: "zona-informatica-test",
  storageBucket: "zona-informatica-test.firebasestorage.app",
  messagingSenderId: "58646625663",
  appId: "1:58646625663:web:1f6b1e66bc42a595266e4a",
  measurementId: "G-E1NXZ8F398"
};

// Inicializa Firebase
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();