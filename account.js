import config from './firebase-config.js';
const message = document.querySelector('.account-message');
const form = document.querySelector('.auth-form');
const googleButton = document.querySelector('.google-signin');
const signedInPanel = document.querySelector('.account-logged-in');
const setMessage = (text, error = false) => { message.textContent = text; message.classList.toggle('is-error', error); };
const errorText = error => ({
  'auth/email-already-in-use': 'This email already has an account. Switch to Sign In.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'Use a password with at least 8 characters.',
  'auth/invalid-credential': 'That email and password combination did not work.',
  'auth/unauthorized-domain': 'This website domain is not authorized in your Firebase Authentication settings.',
  'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.'
}[error?.code] || 'Could not complete sign-in. Check your Firebase settings and try again.');

document.querySelectorAll('.account-tab').forEach(tab => tab.addEventListener('click', () => {
  const signup = tab.dataset.mode === 'signup';
  document.querySelectorAll('.account-tab').forEach(item => item.classList.toggle('active', item === tab));
  const name = document.querySelector('.signup-name-field');
  name.hidden = !signup;
  name.querySelector('input').required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.querySelector('.account-submit').textContent = signup ? 'CREATE ACCOUNT' : 'SIGN IN';
  setMessage('');
}));

async function start() {
  if (!config || Object.values(config).some(value => !value || String(value).includes('YOUR_'))) {
    setMessage('Account sign-in needs your Firebase project settings. Add apiKey, authDomain, projectId, and appId to firebase-config.js, then enable Email/Password and Google in Firebase Authentication.', true);
    return;
  }
  try {
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      const signup = document.querySelector('.account-tab.active').dataset.mode === 'signup';
      form.querySelectorAll('button').forEach(button => button.disabled = true);
      setMessage(signup ? 'Creating your account…' : 'Signing you in…');
      try {
        if (signup) {
          const credential = await authSdk.createUserWithEmailAndPassword(auth, String(data.get('email')).trim(), String(data.get('password')));
          const fullName = String(data.get('displayName')).trim();
          await authSdk.updateProfile(credential.user, { displayName: fullName });
          await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', credential.user.uid), { fullName, phone: '', address1: '', address2: '', city: '', region: '', postalCode: '', country: '', updatedAt: firestoreSdk.serverTimestamp() }, { merge: true });
        } else await authSdk.signInWithEmailAndPassword(auth, String(data.get('email')).trim(), String(data.get('password')));
      } catch (error) { setMessage(errorText(error), true); }
      finally { form.querySelectorAll('button').forEach(button => button.disabled = false); }
    });
    googleButton.addEventListener('click', async () => {
      googleButton.disabled = true; setMessage('Opening Google sign-in…');
      try { await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider()); }
      catch (error) { setMessage(errorText(error), true); }
      finally { googleButton.disabled = false; }
    });
    document.querySelector('.signout-button').addEventListener('click', async () => {
      try { await authSdk.signOut(auth); signedInPanel.hidden = true; form.hidden = false; googleButton.hidden = false; setMessage('You’re signed out.'); }
      catch (error) { setMessage(errorText(error), true); }
    });
    authSdk.onAuthStateChanged(auth, user => {
      if (!user) return;
      document.querySelector('.signed-in-label').textContent = `Welcome, ${user.displayName || user.email}.`;
      signedInPanel.hidden = false; form.hidden = true; googleButton.hidden = true;
      setMessage('');
    });
  } catch (error) {
    setMessage(`Could not load Firebase. This page needs to be served over HTTPS (or localhost) with access to Google's Firebase SDK. ${error.message || ''}`.trim(), true);
  }
}
start();
