import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  onSnapshot,
} from "firebase/firestore";

// ───────────────────────────────────────────────────────────────────────────
// PASTE YOUR FIREBASE CONFIG HERE
// Get this from: Firebase Console → Project Settings → General → Your apps → SDK setup
// ───────────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyBhifaO-Oah0yQzpe5tI-E0wH5DdCMJzIo",
  authDomain: "gym-sync-b5abc.firebaseapp.com",
  projectId: "gym-sync-b5abc",
  storageBucket: "gym-sync-b5abc.firebasestorage.app",
  messagingSenderId: "819514032541",
  appId: "1:819514032541:web:9cc9e3d3bfca5ad99e2f74",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// ── Auth helpers ─────────────────────────────────────────────────────────
export async function signUp(email, password, profile) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: profile.name });
  await setDoc(doc(db, "users", cred.user.uid), {
    name: profile.name,
    weight: profile.weight,
    goal: profile.goal,
    pic: profile.pic || "",
    gymDays: {},
    meals: {},
    createdAt: Date.now(),
  });
  return cred.user;
}

export function logIn(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function logOut() {
  return signOut(auth);
}

export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

// ── Firestore helpers ────────────────────────────────────────────────────
export async function getUserDoc(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export function updateUserDoc(uid, data) {
  return updateDoc(doc(db, "users", uid), data);
}

export async function getAllUsers() {
  const snap = await getDocs(collection(db, "users"));
  const out = {};
  snap.forEach((d) => { out[d.id] = d.data(); });
  return out;
}

// Realtime listener for all users (so friend activity updates live)
export function watchAllUsers(callback) {
  return onSnapshot(collection(db, "users"), (snap) => {
    const out = {};
    snap.forEach((d) => { out[d.id] = d.data(); });
    callback(out);
  });
}
