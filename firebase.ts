import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/database';

const firebaseConfig = {
  apiKey: "AIzaSyBpa-aVl9NzB-nwPs19cu4v4lr8TQygOR8",
  authDomain: "ibfuta-productions.firebaseapp.com",
  databaseURL: "https://ibfuta-productions-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ibfuta-productions",
  storageBucket: "ibfuta-productions.firebasestorage.app",
  messagingSenderId: "486489866903",
  appId: "1:486489866903:web:301b16d504e85a58d8dfd2"
};

// Initialize Firebase only once
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

export const auth = firebase.auth();
export const db = firebase.database();
export default firebase;