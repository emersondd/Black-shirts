# Firebase setup: customer accounts and saved details

This static storefront uses Firebase Authentication for email/password and Google sign-in, and Cloud Firestore to save each customer's name, phone number, and delivery address. Profile data is stored at `users/{Firebase Auth UID}` and the included Firestore rules restrict access to that signed-in user.

## 1. Create/configure a Firebase project

1. Create a project in the [Firebase Console](https://console.firebase.google.com/) and register a **Web app**.
2. Copy the web app configuration values into `firebase-config.js` (`apiKey`, `authDomain`, `projectId`, and `appId`). These client configuration values are not service-account credentials. **Never put a service account/private key in this website.**
3. In **Authentication → Sign-in method**, enable **Email/Password** and **Google**.
4. In **Authentication → Settings → Authorized domains**, add the hostname serving this site (for example, your GitHub Pages hostname and any custom domain). Use HTTPS in production.
5. Create a **Cloud Firestore** database.
6. Publish the contents of `firestore.rules` from the Firebase Console’s Firestore **Rules** tab, or deploy it using the Firebase CLI.

## 2. Serve the website

Run the site through a local or hosted web server, rather than opening `index.html` as a `file://` URL. The page loads the Firebase SDK from Google's CDN and imports `firebase-config.js` as an ES module. For local testing, any static server works, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Add `localhost` to Firebase Authentication's authorized domains if needed.

## Customer data and security

- A customer must sign in before accessing or saving their profile.
- Firestore rules allow each account to access only its own `users/{uid}` document and validate field types/lengths. Deploy the rules before enabling profile storage.
- The profile includes name, phone, street address, city, region, postal code, and country. Treat this as personal information; configure your privacy notice, retention/deletion process, and applicable legal requirements before launching.
- This project is a front-end demo. Checkout remains a placeholder; do not treat saved addresses as shipping orders or payment data.
