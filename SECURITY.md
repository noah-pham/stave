# Security

Please report security problems privately: on GitHub, open the **Security** tab and choose **Report a vulnerability**. Don't open a public issue.

People sign in with GitHub. Stave keeps their public profile (account number, user name, display name and picture link) and when they joined and last signed in. It never sees a password, asks for no email address, and doesn't keep GitHub's access token. To limit how many agents one network can connect in a day, it keeps a scrambled code made from the network address. The code is cleared when the next day's first connection comes in. Microphone sound is processed on the device and never sent anywhere.
