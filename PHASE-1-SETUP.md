# Waves — temporary Email/Password mode (SMS can be added later)

This update lets you continue development without Twilio or SMS verification. It uses one Supabase Auth account per registered email address. The mobile number field is optional and is stored only as unverified contact information until phone verification is configured.

## Important account rule for this temporary phase

- Email/password is the current sign-in identity.
- Supabase Auth enforces unique email identities.
- A mobile number entered now is unverified contact information. It is **not** used to sign in and is **not** guaranteed unique yet.
- When SMS is ready, the member will verify and attach a phone number to this same Supabase user. We must not create a second account during that step.
- Email uniqueness does not prove one human has only one account. Stronger identity checks can be considered later.

## 1. Supabase Auth settings

In Supabase Dashboard, choose your Waves project, then open **Authentication → Sign In / Providers** (the exact menu label can vary slightly).

1. Open **Phone** and switch **Enable Phone provider** OFF for now. You do not need to fill the Twilio Account SID, Auth Token, or Messaging Service SID while Phone is disabled.
2. Open **Email** and make sure email/password sign-in is enabled.
3. Make sure **Allow new users to sign up** is enabled in the Auth settings.
4. For local prototype testing only, you may temporarily switch **Confirm email** OFF. This allows a new email/password account to sign in immediately without sending a confirmation message. It does not prove that the user owns that email address. Turn Confirm email back ON before public launch.
5. If you leave Confirm email ON, configure custom SMTP before testing with arbitrary email addresses. Supabase's built-in email sender has restrictive testing limits and is not intended for production delivery.

Set the Auth **Site URL** to `http://localhost:5173` and add `http://localhost:5173/**` to the allowed Redirect URLs if that setting is available in your dashboard.

## 2. Environment file

In the same folder as `package.json`, create `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the Project URL and browser-safe Publishable key (or legacy anon key). Never put a `service_role` or secret key in frontend code.

## 3. Run the SQL update

In Supabase Dashboard → SQL Editor → New query, open and run:

`supabase/001_profiles_and_account_details.sql`

This script can be run after the previous phone-first SQL. It:

- keeps one shared `profiles` row for each Supabase Auth user;
- makes `phone_e164` nullable until a number has been verified by Supabase Auth;
- adds `contact_phone` for a user-entered but unverified number;
- creates a private `account_details` row for email registrations too;
- preserves RLS and the private/public separation;
- sets up the `avatars` storage bucket.

If you already created test accounts with the earlier phone-first code, do not delete them. This update preserves the user rows and makes the private phone field nullable.

## 4. Copy the updated code into your current project

Copy these files from this update into your existing `waves-frontend` project, replacing the older ones:

- `src/App.jsx`
- `src/components/AuthScreen.jsx`
- `src/lib/supabase.js`
- `supabase/001_profiles_and_account_details.sql`
- `PHASE-1-SETUP.md`

Keep your existing `src/styles.css`, `src/main.jsx`, `index.html`, and `.env.local`. This update does not require a new design or a new color change.

## 5. Install and run

Open Command Prompt in the `waves-frontend` folder. Stop any old server with Ctrl+C, then run:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## 6. Test this temporary flow

1. Create an account with first name, last name, date of birth, email and password.
2. The mobile number is optional. If entered, use international format such as `+231770000000`; it will be saved as unverified contact information only.
3. Accept the Waves terms and create the account.
4. If Confirm email is OFF, the user should proceed directly to profile setup. If Confirm email is ON, open the confirmation link first.
5. Add a profile picture or skip, then skip contact discovery if preferred.
6. Sign out and sign back in with the same email and password.
7. Test Forgot password. Supabase sends a password-reset link to the email; open the link to return to Waves and set a new password.

### Email delivery note

If Confirm email is ON, signup confirmation requires email delivery. Password reset also requires email delivery. Supabase's built-in sender is limited for testing; configure custom SMTP to send to general users and for production. Turning Confirm email OFF is only a local-development shortcut and should not be used for a public launch.

## 7. Later: add phone verification without creating another account

When you are ready to configure Twilio or another supported SMS provider:

1. Configure the provider credentials in Supabase Phone settings.
2. Enable Phone provider and phone confirmation.
3. Add a signed-in account setting that asks the current user to add a phone number and verify the OTP.
4. Attach the verified phone to the existing Supabase Auth user. Do not call `signUp()` again.
5. The database trigger stores the confirmed Auth phone in the unique `phone_e164` field. This will make the verified number unique across Waves accounts.

## Current scope

This is a temporary email-based Auth mode. The same Supabase user account is shared by Feed, Connect and Chats. The Feed, Connect, Chats and social data are not yet fully database-backed; we are completing the frontend section by section before wiring each feature to Supabase.
