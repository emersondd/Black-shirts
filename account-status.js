import config from './firebase-config.js';
const button = document.querySelector('.account-trigger');
const signout = document.querySelector('.header-signout');
if (button && signout) {
  try {
    if (!config || Object.values(config).some(value => !value || String(value).includes('YOUR_'))) throw new Error('Firebase project settings are not configured.');
    const [appSdk, authSdk, firestoreSdk] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = firestoreSdk.getFirestore(app);
    authSdk.onAuthStateChanged(auth, async user => {
      signout.hidden = !user;
      if (!user) { button.textContent = 'LOG IN / SIGN UP'; return; }
      let name = user.displayName || user.email?.split('@')[0] || 'CUSTOMER';
      try {
        const profile = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'users', user.uid));
        if (profile.exists() && profile.data().fullName) name = profile.data().fullName;
      } catch { /* Continue with the Auth profile name when Firestore is unavailable. */ }
      button.textContent = `WELCOME, ${name}`;
      button.href = 'profile.html';
      signout.addEventListener('click', async () => {
        try { await authSdk.signOut(auth); window.location.href = 'index.html'; }
        catch { window.alert('Could not sign out. Please try again.'); }
      }, { once: true });
    });
  } catch (error) {
    // The account link still navigates to account.html where setup requirements are explained.
    button.title = `${error.message} Open account setup for details.`;
  }
}
