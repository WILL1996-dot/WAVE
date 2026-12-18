import React, { useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const WAVES_COUNTRIES = [
  { code: "AF", name: "Afghanistan" },
  { code: "AL", name: "Albania" },
  { code: "DZ", name: "Algeria" },
  { code: "AS", name: "American Samoa" },
  { code: "AD", name: "Andorra" },
  { code: "AO", name: "Angola" },
  { code: "AI", name: "Anguilla" },
  { code: "AQ", name: "Antarctica" },
  { code: "AG", name: "Antigua and Barbuda" },
  { code: "AR", name: "Argentina" },
  { code: "AM", name: "Armenia" },
  { code: "AW", name: "Aruba" },
  { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" },
  { code: "AZ", name: "Azerbaijan" },
  { code: "BS", name: "Bahamas" },
  { code: "BH", name: "Bahrain" },
  { code: "BD", name: "Bangladesh" },
  { code: "BB", name: "Barbados" },
  { code: "BY", name: "Belarus" },
  { code: "BE", name: "Belgium" },
  { code: "BZ", name: "Belize" },
  { code: "BJ", name: "Benin" },
  { code: "BM", name: "Bermuda" },
  { code: "BT", name: "Bhutan" },
  { code: "BO", name: "Bolivia, Plurinational State of" },
  { code: "BQ", name: "Bonaire, Sint Eustatius and Saba" },
  { code: "BA", name: "Bosnia and Herzegovina" },
  { code: "BW", name: "Botswana" },
  { code: "BV", name: "Bouvet Island" },
  { code: "BR", name: "Brazil" },
  { code: "IO", name: "British Indian Ocean Territory" },
  { code: "BN", name: "Brunei Darussalam" },
  { code: "BG", name: "Bulgaria" },
  { code: "BF", name: "Burkina Faso" },
  { code: "BI", name: "Burundi" },
  { code: "CV", name: "Cabo Verde" },
  { code: "KH", name: "Cambodia" },
  { code: "CM", name: "Cameroon" },
  { code: "CA", name: "Canada" },
  { code: "KY", name: "Cayman Islands" },
  { code: "CF", name: "Central African Republic" },
  { code: "TD", name: "Chad" },
  { code: "CL", name: "Chile" },
  { code: "CN", name: "China" },
  { code: "CX", name: "Christmas Island" },
  { code: "CC", name: "Cocos (Keeling) Islands" },
  { code: "CO", name: "Colombia" },
  { code: "KM", name: "Comoros" },
  { code: "CG", name: "Congo" },
  { code: "CD", name: "Congo, The Democratic Republic of the" },
  { code: "CK", name: "Cook Islands" },
  { code: "CR", name: "Costa Rica" },
  { code: "HR", name: "Croatia" },
  { code: "CU", name: "Cuba" },
  { code: "CW", name: "Cura\u00e7ao" },
  { code: "CY", name: "Cyprus" },
  { code: "CZ", name: "Czechia" },
  { code: "CI", name: "C\u00f4te d'Ivoire" },
  { code: "DK", name: "Denmark" },
  { code: "DJ", name: "Djibouti" },
  { code: "DM", name: "Dominica" },
  { code: "DO", name: "Dominican Republic" },
  { code: "EC", name: "Ecuador" },
  { code: "EG", name: "Egypt" },
  { code: "SV", name: "El Salvador" },
  { code: "GQ", name: "Equatorial Guinea" },
  { code: "ER", name: "Eritrea" },
  { code: "EE", name: "Estonia" },
  { code: "SZ", name: "Eswatini" },
  { code: "ET", name: "Ethiopia" },
  { code: "FK", name: "Falkland Islands (Malvinas)" },
  { code: "FO", name: "Faroe Islands" },
  { code: "FJ", name: "Fiji" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "GF", name: "French Guiana" },
  { code: "PF", name: "French Polynesia" },
  { code: "TF", name: "French Southern Territories" },
  { code: "GA", name: "Gabon" },
  { code: "GM", name: "Gambia" },
  { code: "GE", name: "Georgia" },
  { code: "DE", name: "Germany" },
  { code: "GH", name: "Ghana" },
  { code: "GI", name: "Gibraltar" },
  { code: "GR", name: "Greece" },
  { code: "GL", name: "Greenland" },
  { code: "GD", name: "Grenada" },
  { code: "GP", name: "Guadeloupe" },
  { code: "GU", name: "Guam" },
  { code: "GT", name: "Guatemala" },
  { code: "GG", name: "Guernsey" },
  { code: "GN", name: "Guinea" },
  { code: "GW", name: "Guinea-Bissau" },
  { code: "GY", name: "Guyana" },
  { code: "HT", name: "Haiti" },
  { code: "HM", name: "Heard Island and McDonald Islands" },
  { code: "VA", name: "Holy See (Vatican City State)" },
  { code: "HN", name: "Honduras" },
  { code: "HK", name: "Hong Kong" },
  { code: "HU", name: "Hungary" },
  { code: "IS", name: "Iceland" },
  { code: "IN", name: "India" },
  { code: "ID", name: "Indonesia" },
  { code: "IR", name: "Iran, Islamic Republic of" },
  { code: "IQ", name: "Iraq" },
  { code: "IE", name: "Ireland" },
  { code: "IM", name: "Isle of Man" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" },
  { code: "JM", name: "Jamaica" },
  { code: "JP", name: "Japan" },
  { code: "JE", name: "Jersey" },
  { code: "JO", name: "Jordan" },
  { code: "KZ", name: "Kazakhstan" },
  { code: "KE", name: "Kenya" },
  { code: "KI", name: "Kiribati" },
  { code: "KP", name: "Korea, Democratic People's Republic of" },
  { code: "KR", name: "Korea, Republic of" },
  { code: "KW", name: "Kuwait" },
  { code: "KG", name: "Kyrgyzstan" },
  { code: "LA", name: "Lao People's Democratic Republic" },
  { code: "LV", name: "Latvia" },
  { code: "LB", name: "Lebanon" },
  { code: "LS", name: "Lesotho" },
  { code: "LR", name: "Liberia" },
  { code: "LY", name: "Libya" },
  { code: "LI", name: "Liechtenstein" },
  { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" },
  { code: "MO", name: "Macao" },
  { code: "MG", name: "Madagascar" },
  { code: "MW", name: "Malawi" },
  { code: "MY", name: "Malaysia" },
  { code: "MV", name: "Maldives" },
  { code: "ML", name: "Mali" },
  { code: "MT", name: "Malta" },
  { code: "MH", name: "Marshall Islands" },
  { code: "MQ", name: "Martinique" },
  { code: "MR", name: "Mauritania" },
  { code: "MU", name: "Mauritius" },
  { code: "YT", name: "Mayotte" },
  { code: "MX", name: "Mexico" },
  { code: "FM", name: "Micronesia, Federated States of" },
  { code: "MD", name: "Moldova, Republic of" },
  { code: "MC", name: "Monaco" },
  { code: "MN", name: "Mongolia" },
  { code: "ME", name: "Montenegro" },
  { code: "MS", name: "Montserrat" },
  { code: "MA", name: "Morocco" },
  { code: "MZ", name: "Mozambique" },
  { code: "MM", name: "Myanmar" },
  { code: "NA", name: "Namibia" },
  { code: "NR", name: "Nauru" },
  { code: "NP", name: "Nepal" },
  { code: "NL", name: "Netherlands" },
  { code: "NC", name: "New Caledonia" },
  { code: "NZ", name: "New Zealand" },
  { code: "NI", name: "Nicaragua" },
  { code: "NE", name: "Niger" },
  { code: "NG", name: "Nigeria" },
  { code: "NU", name: "Niue" },
  { code: "NF", name: "Norfolk Island" },
  { code: "MK", name: "North Macedonia" },
  { code: "MP", name: "Northern Mariana Islands" },
  { code: "NO", name: "Norway" },
  { code: "OM", name: "Oman" },
  { code: "PK", name: "Pakistan" },
  { code: "PW", name: "Palau" },
  { code: "PS", name: "Palestine, State of" },
  { code: "PA", name: "Panama" },
  { code: "PG", name: "Papua New Guinea" },
  { code: "PY", name: "Paraguay" },
  { code: "PE", name: "Peru" },
  { code: "PH", name: "Philippines" },
  { code: "PN", name: "Pitcairn" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "PR", name: "Puerto Rico" },
  { code: "QA", name: "Qatar" },
  { code: "RO", name: "Romania" },
  { code: "RU", name: "Russian Federation" },
  { code: "RW", name: "Rwanda" },
  { code: "RE", name: "R\u00e9union" },
  { code: "BL", name: "Saint Barth\u00e9lemy" },
  { code: "SH", name: "Saint Helena, Ascension and Tristan da Cunha" },
  { code: "KN", name: "Saint Kitts and Nevis" },
  { code: "LC", name: "Saint Lucia" },
  { code: "MF", name: "Saint Martin (French part)" },
  { code: "PM", name: "Saint Pierre and Miquelon" },
  { code: "VC", name: "Saint Vincent and the Grenadines" },
  { code: "WS", name: "Samoa" },
  { code: "SM", name: "San Marino" },
  { code: "ST", name: "Sao Tome and Principe" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "SN", name: "Senegal" },
  { code: "RS", name: "Serbia" },
  { code: "SC", name: "Seychelles" },
  { code: "SL", name: "Sierra Leone" },
  { code: "SG", name: "Singapore" },
  { code: "SX", name: "Sint Maarten (Dutch part)" },
  { code: "SK", name: "Slovakia" },
  { code: "SI", name: "Slovenia" },
  { code: "SB", name: "Solomon Islands" },
  { code: "SO", name: "Somalia" },
  { code: "ZA", name: "South Africa" },
  { code: "GS", name: "South Georgia and the South Sandwich Islands" },
  { code: "SS", name: "South Sudan" },
  { code: "ES", name: "Spain" },
  { code: "LK", name: "Sri Lanka" },
  { code: "SD", name: "Sudan" },
  { code: "SR", name: "Suriname" },
  { code: "SJ", name: "Svalbard and Jan Mayen" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "SY", name: "Syrian Arab Republic" },
  { code: "TW", name: "Taiwan, Province of China" },
  { code: "TJ", name: "Tajikistan" },
  { code: "TZ", name: "Tanzania, United Republic of" },
  { code: "TH", name: "Thailand" },
  { code: "TL", name: "Timor-Leste" },
  { code: "TG", name: "Togo" },
  { code: "TK", name: "Tokelau" },
  { code: "TO", name: "Tonga" },
  { code: "TT", name: "Trinidad and Tobago" },
  { code: "TN", name: "Tunisia" },
  { code: "TM", name: "Turkmenistan" },
  { code: "TC", name: "Turks and Caicos Islands" },
  { code: "TV", name: "Tuvalu" },
  { code: "TR", name: "T\u00fcrkiye" },
  { code: "UG", name: "Uganda" },
  { code: "UA", name: "Ukraine" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "UM", name: "United States Minor Outlying Islands" },
  { code: "UY", name: "Uruguay" },
  { code: "UZ", name: "Uzbekistan" },
  { code: "VU", name: "Vanuatu" },
  { code: "VE", name: "Venezuela, Bolivarian Republic of" },
  { code: "VN", name: "Viet Nam" },
  { code: "VG", name: "Virgin Islands, British" },
  { code: "VI", name: "Virgin Islands, U.S." },
  { code: "WF", name: "Wallis and Futuna" },
  { code: "EH", name: "Western Sahara" },
  { code: "YE", name: "Yemen" },
  { code: "ZM", name: "Zambia" },
  { code: "ZW", name: "Zimbabwe" },
  { code: "AX", name: "\u00c5land Islands" },
];

// Kept local to this screen so AuthScreen does not depend on a named export
// from supabase.js. This avoids the module-export mismatch reported in Vite.
function normalizeOptionalPhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const phone = raw.replace(/[\s().-]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error('Enter your mobile number in international format, e.g. +231770000000. This number will remain unverified until SMS verification is configured.');
  }
  return phone;
}


function WavesLogo({ light = false }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="wave-mark" aria-hidden="true">
        <svg viewBox="0 0 36 28" fill="none">
          <path d="M2 14c4.1 0 4.1-8 8.2-8s4.1 16 8.2 16S22.5 6 26.6 6 30.7 14 34 14" />
          <path d="M2 21c4.1 0 4.1-5 8.2-5s4.1 10 8.2 10 4.1-10 8.2-10 4.1 5 7.4 5" opacity=".62" />
        </svg>
      </span>
      <span>Waves</span>
    </div>
  );
}

const DUPLICATE_EMAIL_MESSAGE = 'This email address is already associated with a Waves account. You cannot create another account with this email. Please sign in or use Forgot password if you already have an account.';

function isDuplicateEmailError(error) {
  // Supabase Auth can report an email collision using a stable error code,
  // an error name, or the legacy text message depending on project settings.
  const code = String(error?.code || '').toLowerCase();
  const name = String(error?.name || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  const duplicateCodes = new Set([
    'email_exists',
    'user_already_exists',
    'user_already_registered',
  ]);

  return duplicateCodes.has(code)
    || duplicateCodes.has(name)
    || message.includes('user already registered')
    || message.includes('email already exists')
    || message.includes('email address is already in use');
}

function friendlyAuthError(error, fallback) {
  const message = String(error?.message || '').toLowerCase();
  if (isDuplicateEmailError(error)) {
    return DUPLICATE_EMAIL_MESSAGE;
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return 'Too many attempts. Please wait a little before trying again.';
  }
  if (message.includes('invalid') && (message.includes('otp') || message.includes('token'))) {
    return 'That verification link or code is not valid or has expired. Request a new one and try again.';
  }
  if (message.includes('password')) return error?.message || 'Please check your password and try again.';
  return error?.message || fallback;
}

export default function AuthScreen({ onAuthenticated, initialStep = 'login' }) {
  const [step, setStep] = useState(initialStep);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');

  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [countryName, setCountryName] = useState('');
  const [countryDetecting, setCountryDetecting] = useState(false);
  const countryDetectionStarted = useRef(false);
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');

  const showMessage = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
  };
  const beginBusy = () => { setBusy(true); setMessage(''); };
  const endBusy = () => setBusy(false);

  const setDetectedCountry = (code, name) => {
    const normalizedCode = String(code || '').toUpperCase();
    if (!WAVES_COUNTRIES.some(country => country.code === normalizedCode)) return false;
    const matched = WAVES_COUNTRIES.find(country => country.code === normalizedCode);
    setCountryCode(normalizedCode);
    setCountryName(name || matched?.name || '');
    return true;
  };

  const detectCountry = () => {
    if (!navigator.geolocation) {
      showMessage('This browser does not provide location detection. Please select your country manually.', 'info');
      return;
    }
    setCountryDetecting(true);
    countryDetectionStarted.current = true;
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const { latitude, longitude } = position.coords;
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&zoom=3&addressdetails=1`;
        const response = await fetch(url, { headers: { 'Accept-Language': 'en' } });
        if (!response.ok) throw new Error('Country lookup service is unavailable.');
        const result = await response.json();
        const address = result.address || {};
        if (!setDetectedCountry(address.country_code, address.country)) {
          showMessage('We could not identify your country automatically. Please select it manually.', 'info');
        } else {
          showMessage(`Country detected: ${address.country}. You can change it before creating your account.`, 'success');
        }
      } catch (error) {
        showMessage('Automatic country detection failed. Please select your country manually.', 'info');
      } finally { setCountryDetecting(false); }
    }, () => {
      setCountryDetecting(false);
      showMessage('Location permission was not granted. Please select your country manually.', 'info');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 24 * 60 * 60 * 1000 });
  };

  useEffect(() => {
    if (step === 'signup' && !countryCode && !countryDetectionStarted.current) detectCountry();
  }, [step]);

  const handleLogin = async (event) => {
    event.preventDefault();
    if (!supabase) {
      showMessage('Supabase is not connected yet. Add your project URL and publishable key to .env.local, then restart Vite.', 'error');
      return;
    }
    const email = identifier.trim().toLowerCase();
    if (!email || !email.includes('@') || !loginPassword) {
      showMessage('Enter the email address used for your Waves account and your password.', 'error');
      return;
    }
    beginBusy();
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: loginPassword });
      if (error) throw error;
      if (!data.user) throw new Error('We could not confirm your Waves account. Please try again.');
      onAuthenticated(data.user);
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not sign you in. Check your email and password.'), 'error');
    } finally { endBusy(); }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    if (!supabase) {
      showMessage('Supabase is not connected yet. Add your project URL and publishable key to .env.local, then restart Vite.', 'error');
      return;
    }
    const email = signupEmail.trim().toLowerCase();
    if (!firstName.trim() || !lastName.trim() || !dateOfBirth || !email || !countryCode) {
      showMessage('Complete your first name, last name, date of birth, country and email address.', 'error');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      showMessage('Enter a valid email address.', 'error');
      return;
    }
    if (dateOfBirth > new Date().toISOString().slice(0, 10)) {
      showMessage('Your date of birth cannot be in the future.', 'error');
      return;
    }
    if (signupPassword.length < 8) {
      showMessage('Create a password with at least 8 characters.', 'error');
      return;
    }
    if (signupPassword !== confirmPassword) {
      showMessage('Your passwords do not match.', 'error');
      return;
    }
    if (!termsAccepted) {
      showMessage('Please accept the Waves Terms and Privacy Notice to continue.', 'error');
      return;
    }

    beginBusy();
    try {
      const contactPhone = normalizeOptionalPhone(phoneInput);
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password: signupPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            full_name: fullName,
            date_of_birth: dateOfBirth,
            gender: gender || null,
            contact_phone: contactPhone,
            country_code: countryCode,
            country_name: countryName || WAVES_COUNTRIES.find(country => country.code === countryCode)?.name || '',
            terms_accepted_at: new Date().toISOString(),
          },
        },
      });
      if (error) throw error;
      // When email confirmation is enabled, Supabase deliberately obfuscates
      // duplicate-account responses. An empty identities array means no new
      // identity/account was created for this signup attempt.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        const duplicateEmailError = new Error(DUPLICATE_EMAIL_MESSAGE);
        duplicateEmailError.code = 'email_exists';
        throw duplicateEmailError;
      }
      setIdentifier(email);
      if (data.session && data.user) {
        setStep('profile');
        showMessage('Your Waves account has been created. Add a profile picture or skip this step.', 'success');
      } else {
        setStep('check-signup-email');
        showMessage('Your account details were submitted. Open the confirmation email to activate your Waves account.', 'success');
      }
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not create your account. Check your details and try again.'), 'error');
    } finally { endBusy(); }
  };

  const resendSignupEmail = async () => {
    if (!supabase || !signupEmail) return;
    beginBusy();
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: signupEmail.trim().toLowerCase(), options: { emailRedirectTo: `${window.location.origin}/` } });
      if (error) throw error;
      showMessage('A new confirmation email has been requested. Check your inbox and spam folder.', 'success');
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not resend the confirmation email.'), 'error');
    } finally { endBusy(); }
  };

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { showMessage('Choose an image file for your profile picture.', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showMessage('Please choose an image smaller than 5 MB.', 'error'); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const saveOptionalProfile = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    beginBusy();
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const user = authData.user;
      if (!user) throw new Error('Your sign-in session has expired. Please sign in again.');
      if (avatarFile) {
        const extension = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const filePath = `${user.id}/profile-${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, avatarFile, { upsert: true, contentType: avatarFile.type });
        if (uploadError) throw uploadError;
        const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
        const { error: profileError } = await supabase.from('profiles').update({ avatar_url: publicUrlData.publicUrl, updated_at: new Date().toISOString() }).eq('id', user.id);
        if (profileError) throw profileError;
      }
      setStep('contacts');
      showMessage('Your profile is saved. Friend discovery is optional.', 'success');
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not save those profile details.'), 'error');
    } finally { endBusy(); }
  };

  const finishOnboarding = async () => {
    if (!supabase) return;
    beginBusy();
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!data.user) throw new Error('Your session has expired. Please sign in again.');
      onAuthenticated(data.user);
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not open your Waves account.'), 'error');
    } finally { endBusy(); }
  };

  const sendResetEmail = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    const email = resetEmail.trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      showMessage('Enter the email address registered to your Waves account.', 'error');
      return;
    }
    beginBusy();
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/` });
      if (error) throw error;
      setStep('check-reset-email');
      showMessage('If this email belongs to a Waves account, a password-reset link has been sent. Check your inbox and spam folder.', 'success');
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not request a password-reset email. Try again later.'), 'error');
    } finally { endBusy(); }
  };

  const resendResetEmail = async () => {
    if (!supabase || !resetEmail) return;
    beginBusy();
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim().toLowerCase(), { redirectTo: `${window.location.origin}/` });
      if (error) throw error;
      showMessage('A new password-reset email has been requested.', 'success');
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not resend the reset email.'), 'error');
    } finally { endBusy(); }
  };

  const saveNewPassword = async (event) => {
    event.preventDefault();
    if (newPassword.length < 8) { showMessage('Your new password must contain at least 8 characters.', 'error'); return; }
    if (newPassword !== confirmNewPassword) { showMessage('The new passwords do not match.', 'error'); return; }
    beginBusy();
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await supabase.auth.signOut();
      setLoginPassword('');
      setIdentifier(resetEmail);
      setNewPassword('');
      setConfirmNewPassword('');
      setStep('login');
      showMessage('Your password has been changed. Sign in with your email and new password.', 'success');
    } catch (error) {
      showMessage(friendlyAuthError(error, 'We could not update your password. Open the latest reset email and try again.'), 'error');
    } finally { endBusy(); }
  };

  const isSignupStep = ['signup', 'check-signup-email', 'profile', 'contacts'].includes(step);
  const isRecoveryStep = ['reset', 'check-reset-email', 'new-password'].includes(step);
  const pageHeading = {
    login: 'Welcome back.',
    signup: 'Create your account.',
    'check-signup-email': 'Check your email.',
    profile: 'Make it yours.',
    contacts: 'Find your people.',
    reset: 'Reset your password.',
    'check-reset-email': 'Check your inbox.',
    'new-password': 'Create a new password.',
  }[step];
  const pageSubtitle = {
    login: 'Sign in once to access your Feed, Connect and Chats.',
    signup: 'Create one account for your entire Waves experience.',
    'check-signup-email': `We sent an account confirmation link to ${signupEmail}. Open it to activate your account, then return to Waves.`,
    profile: 'Add a profile picture now, or skip and do it later.',
    contacts: 'Friend discovery is optional. You can connect with people later.',
    reset: 'Enter the email address connected to your Waves account.',
    'check-reset-email': `Use the secure password-reset link sent to ${resetEmail}. It will bring you back to Waves to choose a new password.`,
    'new-password': 'Choose a new password for your Waves account.',
  }[step];

  return (
    <div className="auth-shell">
      <section className="auth-visual">
        <div className="auth-visual-top"><WavesLogo light /><span className="auth-top-note">ONE ACCOUNT. EVERY CONNECTION.</span></div>
        <div className="auth-visual-center">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="auth-logo-mark"><span className="wave-mark"><svg viewBox="0 0 36 28" fill="none"><path d="M2 14c4.1 0 4.1-8 8.2-8s4.1 16 8.2 16S22.5 6 26.6 6 30.7 14 34 14"/><path d="M2 21c4.1 0 4.1-5 8.2-5s4.1 10 8.2 10 4.1-10 8.2-10 4.1 5 7.4 5"/></svg></span></div>
          <h1>Let life<br /><em>flow.</em></h1>
          <p>Your people. Your moments. Your conversations.<br />All connected in one place.</p>
        </div>
        <div className="auth-visual-bottom"><span>Meet new people</span><i /><span>Share your world</span><i /><span>Stay connected</span></div>
        <div className="auth-glow auth-glow-a" /><div className="auth-glow auth-glow-b" />
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-eyebrow"><span className="eyebrow-line" /> {isSignupStep ? 'JOIN THE WAVES COMMUNITY' : isRecoveryStep ? 'ACCOUNT RECOVERY' : 'WELCOME TO WAVES'}</div>
          <h2>{pageHeading}</h2>
          <p className="auth-subtitle">{pageSubtitle}</p>

          {!isSupabaseConfigured && <div className="auth-message auth-message-error">Supabase is not configured yet. Add your project URL and publishable key to <code>.env.local</code>, then restart Vite.</div>}
          {message && <div className={`auth-message ${messageType === 'error' ? 'auth-message-error' : messageType === 'success' ? 'auth-message-success' : ''}`} role="status">{message}</div>}

          {step === 'login' && (
            <form onSubmit={handleLogin} className="auth-form">
              <label>Email address<input type="email" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="you@example.com" autoComplete="username" required /></label>
              <label>Password<div className="password-field"><input value={loginPassword} onChange={e => setLoginPassword(e.target.value)} type={showPassword ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password" required /><button type="button" className="text-button" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
              <div className="auth-inline"><span className="auth-small-note">One sign-in for all Waves areas</span><button type="button" className="text-button accent-text" onClick={() => { setResetEmail(identifier); setStep('reset'); showMessage(''); }}>Forgot password?</button></div>
              <button className="primary-button auth-submit" disabled={busy || !isSupabaseConfigured} type="submit">{busy ? 'Signing in…' : 'Sign in'} <span aria-hidden="true">→</span></button>
            </form>
          )}

          {step === 'signup' && (
            <form onSubmit={handleSignup} className="auth-form">
              <div className="auth-grid-two">
                <label>First name<input value={firstName} onChange={e => setFirstName(e.target.value)} autoComplete="given-name" placeholder="First name" required /></label>
                <label>Last name<input value={lastName} onChange={e => setLastName(e.target.value)} autoComplete="family-name" placeholder="Last name" required /></label>
              </div>
              <label>Date of birth<input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} autoComplete="bday" required /></label>
              <label>Gender (optional)<select value={gender} onChange={e => setGender(e.target.value)}><option value="">Prefer not to say</option><option value="woman">Woman</option><option value="man">Man</option><option value="non_binary">Non-binary</option><option value="self_described">I describe myself another way</option></select></label>
              <label>Country <small>{countryDetecting ? 'Detecting your country…' : countryName ? `Detected: ${countryName}. You can change this.` : 'Allow location access to select your country automatically, or choose it below.'}</small><div className="waves-country-row"><select value={countryCode} onChange={event => { const value = event.target.value; setCountryCode(value); setCountryName(WAVES_COUNTRIES.find(country => country.code === value)?.name || ''); }} required><option value="">Select your country</option>{WAVES_COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}</select><button type="button" className="text-button accent-text" disabled={countryDetecting} onClick={detectCountry}>{countryDetecting ? 'Locating…' : 'Detect'}</button></div><small className="waves-location-attribution">Country lookup uses your permission-based device location. Map data © OpenStreetMap contributors.</small></label>
              <label>Email address<input type="email" value={signupEmail} onChange={e => setSignupEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
              <label>Mobile number (optional)<small>Not verified yet. SMS verification will be added after provider setup.</small><input type="tel" value={phoneInput} onChange={e => setPhoneInput(e.target.value)} placeholder="+231 77 000 0000" autoComplete="tel" /></label>
              <label>Create password<div className="password-field"><input value={signupPassword} onChange={e => setSignupPassword(e.target.value)} type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" autoComplete="new-password" required /><button type="button" className="text-button" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
              <label>Confirm password<input value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} type="password" placeholder="Enter password again" autoComplete="new-password" required /></label>
              <label className="auth-check-row"><input type="checkbox" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} /> <span>I agree to the Waves Terms and Privacy Notice.</span></label>
              <button className="primary-button auth-submit" disabled={busy || !isSupabaseConfigured} type="submit">{busy ? 'Creating account…' : 'Create account'} <span aria-hidden="true">→</span></button>
            </form>
          )}

          {step === 'check-signup-email' && (
            <div className="auth-form">
              <div className="contacts-intro"><div className="contacts-icon">✉</div><strong>Confirm your email</strong><p>Open the confirmation link in your email. After confirmation, return to this tab and sign in with the same email and password.</p></div>
              <button className="primary-button auth-submit" disabled={busy} onClick={resendSignupEmail} type="button">{busy ? 'Sending…' : 'Resend confirmation email'}</button>
              <button className="auth-secondary-button" type="button" onClick={() => { setStep('login'); showMessage(''); }}>Back to sign in</button>
            </div>
          )}

          {step === 'profile' && (
            <form onSubmit={saveOptionalProfile} className="auth-form">
              <div className="profile-upload-control">
                {avatarPreview ? <img src={avatarPreview} alt="Profile preview" /> : <div className="profile-upload-placeholder">{firstName.slice(0, 1).toUpperCase() || 'W'}</div>}
                <label className="auth-file-button">{avatarFile ? 'Change photo' : 'Add profile picture'}<input type="file" accept="image/*" onChange={handleAvatarChange} /></label>
                <small>You can skip this and add a picture later. Maximum 5 MB.</small>
              </div>
              <small className="auth-small-note">Your email is your temporary sign-in identity. A mobile number added above is stored only as unverified contact information until SMS verification is configured.</small>
              <button className="primary-button auth-submit" disabled={busy} type="submit">{busy ? 'Saving profile…' : 'Continue'} <span aria-hidden="true">→</span></button>
              <button className="auth-secondary-button" type="button" disabled={busy} onClick={() => setStep('contacts')}>Skip for now</button>
            </form>
          )}

          {step === 'contacts' && (
            <div className="auth-form">
              <div className="contacts-intro"><div className="contacts-icon">◎</div><strong>Find people you know</strong><p>Contact matching will be enabled in the friend-discovery phase. You can skip this step and use Waves now.</p></div>
              <button className="primary-button auth-submit" disabled={busy} onClick={finishOnboarding} type="button">Continue to Feed <span aria-hidden="true">→</span></button>
              <button className="auth-secondary-button" disabled={busy} onClick={finishOnboarding} type="button">Skip</button>
            </div>
          )}

          {step === 'reset' && (
            <form onSubmit={sendResetEmail} className="auth-form">
              <label>Registered email address<input type="email" value={resetEmail} onChange={e => setResetEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
              <button className="primary-button auth-submit" disabled={busy || !isSupabaseConfigured} type="submit">{busy ? 'Sending email…' : 'Send reset link'} <span aria-hidden="true">→</span></button>
            </form>
          )}

          {step === 'check-reset-email' && (
            <div className="auth-form">
              <div className="contacts-intro"><div className="contacts-icon">✉</div><strong>Reset link sent</strong><p>Open the latest password-reset email. The secure link will return you to Waves, where you can set a new password.</p></div>
              <button className="primary-button auth-submit" disabled={busy} onClick={resendResetEmail} type="button">{busy ? 'Sending…' : 'Resend reset email'}</button>
            </div>
          )}

          {step === 'new-password' && (
            <form onSubmit={saveNewPassword} className="auth-form">
              <label>New password<input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" required /></label>
              <label>Confirm new password<input type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} autoComplete="new-password" placeholder="Enter it again" required /></label>
              <button className="primary-button auth-submit" disabled={busy} type="submit">{busy ? 'Updating password…' : 'Save new password'} <span aria-hidden="true">→</span></button>
            </form>
          )}

          {step === 'login' && <div className="auth-switch">New to Waves? <button className="text-button accent-text" type="button" onClick={() => { setStep('signup'); showMessage(''); }}>Create account</button></div>}
          {!['login', 'contacts', 'profile', 'new-password'].includes(step) && <div className="auth-switch"><button className="text-button accent-text" type="button" onClick={() => { setStep('login'); showMessage(''); }}>← Back to sign in</button></div>}
          {step === 'contacts' && <div className="auth-switch"><button className="text-button accent-text" type="button" onClick={() => setStep('profile')}>← Back to profile setup</button></div>}
          <p className="auth-terms">By continuing, you agree to the Waves Terms and Privacy Notice.</p>
        </div>
      </section>
    </div>
  );
}
