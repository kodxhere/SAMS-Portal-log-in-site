if (typeof firebaseConfig === 'undefined') {
  console.error('Please add firebase-config.js (rename from firebase-config.example.js) with your config.');
}

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* UI elements */
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const showSignup = document.getElementById('show-signup');
const showLogin = document.getElementById('show-login');
const statusEl = document.getElementById('status');
const signedInUI = document.getElementById('signed-in-ui');
const welcomeMsg = document.getElementById('welcome-msg');
const signOutBtn = document.getElementById('sign-out');
const forgotLink = document.getElementById('forgot-password');

/* toggle */
showSignup.addEventListener('click', e => { e.preventDefault(); loginForm.classList.add('hidden'); signupForm.classList.remove('hidden'); });
showLogin.addEventListener('click', e => { e.preventDefault(); signupForm.classList.add('hidden'); loginForm.classList.remove('hidden'); });

/* signup */
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass = document.getElementById('signup-password').value;
  status('Creating account...');
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    // Save profile to Firestore
    await setDoc(doc(db, 'users', cred.user.uid), {
      name,
      email,
      createdAt: serverTimestamp()
    });
    // Send verification email
    await sendEmailVerification(cred.user);
    status(`Account created. A verification email was sent to ${email}. Please verify your email before logging in.`, false);
    signupForm.reset();
    signupForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
  } catch (err) {
    console.error(err);
    status(err.message || 'Signup failed.', true);
  }
});

/* login */
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  status('Signing in...');
  try {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    if (!cred.user.emailVerified) {
      status('Email not verified. Check your inbox or click "Resend verification".', true);
      // offer resend
      showResendOption(cred.user);
      await signOut(auth);
      return;
    }
    status('Signed in successfully.', false);
    // onAuthStateChanged handles UI update
    loginForm.reset();
  } catch (err) {
    console.error(err);
    status(err.message || 'Login failed.', true);
  }
});

/* forgot password */
forgotLink.addEventListener('click', async (e) => {
  e.preventDefault();
  const email = prompt('Enter your email for password reset:');
  if (!email) return;
  try {
    await sendPasswordResetEmail(auth, email);
    alert('Password reset email sent — check your inbox.');
  } catch (err) {
    alert(err.message || 'Could not send reset email.');
  }
});

/* sign out */
signOutBtn.addEventListener('click', async () => {
  await signOut(auth);
});

/* auth state change */
onAuthStateChanged(auth, user => {
  if (user && user.emailVerified) {
    signedInUI.classList.remove('hidden');
    document.getElementById('auth-forms').classList.add('hidden');
    welcomeMsg.textContent = `Welcome, ${user.email.split('@')[0]}!`;
    statusEl.classList.add('hidden');
  } else {
    signedInUI.classList.add('hidden');
    document.getElementById('auth-forms').classList.remove('hidden');
  }
});

/* helper functions */
function status(message, isError = false) {
  statusEl.classList.remove('hidden');
  statusEl.textContent = message;
  statusEl.style.background = isError ? '#fdecea' : '';
  statusEl.style.color = isError ? '#8b1b0c' : '';
}
function showResendOption(user) {
  statusEl.innerHTML = `
    Email not verified. <a href="#" id="resend-verify">Resend verification</a>
  `;
  document.getElementById('resend-verify').addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await sendEmailVerification(user);
      status('Verification email resent. Check your inbox.');
    } catch (err) {
      status(err.message || 'Could not resend verification.', true);
    }
  });
}