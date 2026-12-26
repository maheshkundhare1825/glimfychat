export type Locale = 'en' | 'hi' | 'mr';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  hi: 'हिं',
  mr: 'मरा',
};

export interface TranslationSet {
  tagline: string;
  nav: {
    home: string;
    explore: string;
    create: string;
    rooms: string;
    profile: string;
  };
  common: {
    stage1Badge: string;
    stage2Badge: string;
    signIn: string;
    signUp: string;
    signOut: string;
    signingOut: string;
    cancel: string;
    supabasePending: string;
    supabaseReady: string;
    backHome: string;
    retry: string;
    loading: string;
  };
  home: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  explore: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
  };
  create: {
    title: string;
    subtitle: string;
    notice: string;
  };
  rooms: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  profile: {
    title: string;
    guestTitle: string;
    guestBody: string;
    editProfile: string;
    bioLabel: string;
    bioPlaceholder: string;
    noBioYet: string;
    languageLabel: string;
    accountEmailLabel: string;
    saveChanges: string;
    saving: string;
    savedSuccess: string;
    loadingProfile: string;
    profileUnavailable: string;
    displayNameError: string;
    bioTooLongError: string;
    duplicateUsernameError: string;
    saveFailedError: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    signupTitle: string;
    signupSubtitle: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    usernameHelper: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    newPasswordPlaceholder: string;
    signingIn: string;
    creatingAccount: string;
    loginEmptyError: string;
    loginSupabaseMissing: string;
    signupValidationError: string;
    usernameFormatError: string;
    signupSupabaseMissing: string;
    confirmEmailTitle: string;
    confirmEmailBody: string;
    goToLogin: string;
    newToApp: string;
    createAccountLink: string;
    alreadyHaveAccount: string;
    loginLink: string;
  };
  notFound: {
    title: string;
    message: string;
  };
}

export const translations: Record<Locale, TranslationSet> = {
  en: {
    tagline: 'Your People. Your Place.',
    nav: {
      home: 'Home',
      explore: 'Explore',
      create: 'Create',
      rooms: 'Rooms',
      profile: 'Profile',
    },
    common: {
      stage1Badge: 'Stage 1 Foundation',
      stage2Badge: 'Planned for Stage 2',
      signIn: 'Log in',
      signUp: 'Sign up',
      signOut: 'Log out',
      signingOut: 'Logging out...',
      cancel: 'Cancel',
      supabasePending: 'Supabase not configured yet (.env.local)',
      supabaseReady: 'Supabase client configured',
      backHome: 'Back to Home',
      retry: 'Try again',
      loading: 'Loading GlimfyChat...',
    },
    home: {
      title: 'Community Feed',
      subtitle: 'Posts, updates, and moments from your circles will appear here.',
      emptyTitle: 'Your feed is ready for Stage 3',
      emptyBody: 'Community posts, creator updates, and multilingual feeds will be connected here next.',
    },
    explore: {
      title: 'Explore Communities',
      subtitle: 'Discover creators, local groups, and trending topics across languages.',
      searchPlaceholder: 'Search communities & creators (Coming soon)...',
      emptyTitle: 'Discovery directory coming soon',
      emptyBody: 'Topic feeds, regional communities, and creator search will be wired in the next stage.',
    },
    create: {
      title: 'Creator Studio',
      subtitle: 'Share posts, short videos, or open a live audio room with your people.',
      notice: 'Publishing flows are intentionally disabled until the Social Feed stage. No fake uploads or demo actions.',
    },
    rooms: {
      title: 'Live Audio Rooms',
      subtitle: 'Real-time voice spaces with Hosts, Co-hosts, Speakers, and Listeners.',
      emptyTitle: 'No live rooms active yet',
      emptyBody: 'Live audio room creation, role management, and real-time voice will be built in a dedicated stage.',
    },
    profile: {
      title: 'Your Profile',
      guestTitle: 'Welcome to GlimfyChat',
      guestBody: 'Log in or create an account to customize your profile and join communities.',
      editProfile: 'Edit profile',
      bioLabel: 'Bio',
      bioPlaceholder: 'Tell your people a little about yourself...',
      noBioYet: 'No bio added yet. Tap Edit profile to introduce yourself.',
      languageLabel: 'Preferred language',
      accountEmailLabel: 'Account email',
      saveChanges: 'Save changes',
      saving: 'Saving...',
      savedSuccess: 'Profile updated successfully.',
      loadingProfile: 'Loading your profile...',
      profileUnavailable: 'Could not load your profile yet. Please try again.',
      displayNameError: 'Display name must be between 1 and 50 characters.',
      bioTooLongError: 'Bio must be 160 characters or fewer.',
      duplicateUsernameError: 'That username is already taken. Please choose another one.',
      saveFailedError: 'Could not save your profile right now. Please try again.',
    },
    auth: {
      loginTitle: 'Log in to GlimfyChat',
      loginSubtitle: 'Welcome back. Sign in to connect with your communities.',
      signupTitle: 'Create your account',
      signupSubtitle: 'Join GlimfyChat — built for creators and communities worldwide.',
      displayNameLabel: 'Display name',
      displayNamePlaceholder: 'Your name',
      usernameLabel: 'Username',
      usernamePlaceholder: 'yourhandle',
      usernameHelper: '3–24 lowercase letters, numbers, or underscores.',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      newPasswordPlaceholder: 'Minimum 8 characters',
      signingIn: 'Logging in...',
      creatingAccount: 'Creating account...',
      loginEmptyError: 'Please enter both your email address and password.',
      loginSupabaseMissing:
        'Supabase environment variables are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      signupValidationError:
        'Complete all fields and use a password of at least 8 characters.',
      usernameFormatError:
        'Username must be 3–24 characters using only lowercase letters, numbers, and underscores.',
      signupSupabaseMissing:
        'Supabase is not configured yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable signup.',
      confirmEmailTitle: 'Check your email',
      confirmEmailBody:
        'We sent a confirmation link to your email address. Verify your email, then log in to access your GlimfyChat profile.',
      goToLogin: 'Go to Log in',
      newToApp: 'New to GlimfyChat?',
      createAccountLink: 'Create an account',
      alreadyHaveAccount: 'Already have an account?',
      loginLink: 'Log in',
    },
    notFound: {
      title: 'Page not found',
      message: 'The GlimfyChat page you requested does not exist.',
    },
  },
  hi: {
    tagline: 'आपके लोग। आपकी जगह।',
    nav: {
      home: 'होम',
      explore: 'एक्सप्लोर',
      create: 'क्रिएट',
      rooms: 'रूम्स',
      profile: 'प्रोफ़ाइल',
    },
    common: {
      stage1Badge: 'स्टेज 1 फाउंडेशन',
      stage2Badge: 'स्टेज 2 में आएगा',
      signIn: 'लॉग इन',
      signUp: 'साइन अप',
      signOut: 'लॉग आउट',
      signingOut: 'लॉग आउट हो रहा है...',
      cancel: 'रद्द करें',
      supabasePending: 'Supabase अभी कनेक्ट नहीं है (.env.local)',
      supabaseReady: 'Supabase क्लाइंट तैयार है',
      backHome: 'होम पर जाएं',
      retry: 'फिर से कोशिश करें',
      loading: 'GlimfyChat लोड हो रहा है...',
    },
    home: {
      title: 'कम्युनिटी फ़ीड',
      subtitle: 'आपके लोगों की पोस्ट और अपडेट यहाँ दिखाई देंगे।',
      emptyTitle: 'आपकी फ़ीड अगले स्टेज के लिए तैयार है',
      emptyBody: 'कम्युनिटी पोस्ट, क्रिएटर अपडेट और बहुभाषी फ़ीड अगले स्टेज में जोड़े जाएंगे।',
    },
    explore: {
      title: 'कम्युनिटी खोजें',
      subtitle: 'अपनी भाषा में क्रिएटर्स और ग्रुप्स खोजें।',
      searchPlaceholder: 'कम्युनिटी और क्रिएटर्स खोजें (जल्द आएगा)...',
      emptyTitle: 'डिस्कवरी जल्द आएगा',
      emptyBody: 'टॉपिक फ़ीड और क्रिएटर सर्च अगले स्टेज में जोड़े जाएंगे।',
    },
    create: {
      title: 'क्रिएटर स्टूडियो',
      subtitle: 'पोस्ट, शॉर्ट वीडियो या लाइव ऑडियो रूम शुरू करें।',
      notice: 'सोशल फ़ीड स्टेज तक पब्लिशिंग बंद है — कोई नकली या डेमो बटन नहीं।',
    },
    rooms: {
      title: 'लाइव ऑडियो रूम्स',
      subtitle: 'होस्ट, को-होस्ट, स्पीकर और श्रोताओं के लिए लाइव वॉइस स्पेस।',
      emptyTitle: 'अभी कोई लाइव रूम नहीं है',
      emptyBody: 'लाइव ऑडियो रूम और रोल कंट्रोल अगले स्टेज में बनाए जाएंगे।',
    },
    profile: {
      title: 'आपकी प्रोफ़ाइल',
      guestTitle: 'GlimfyChat में स्वागत है',
      guestBody: 'अपनी प्रोफ़ाइल बनाने और कम्युनिटी से जुड़ने के लिए लॉग इन या साइन अप करें।',
      editProfile: 'प्रोफ़ाइल एडिट करें',
      bioLabel: 'बायो',
      bioPlaceholder: 'अपने बारे में कुछ लिखें...',
      noBioYet: 'अभी बायो नहीं जोड़ा गया है। जोड़ने के लिए प्रोफ़ाइल एडिट करें।',
      languageLabel: 'पसंदीदा भाषा',
      accountEmailLabel: 'अकाउंट ईमेल',
      saveChanges: 'सेव करें',
      saving: 'सेव हो रहा है...',
      savedSuccess: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।',
      loadingProfile: 'आपकी प्रोफ़ाइल लोड हो रही है...',
      profileUnavailable: 'प्रोफ़ाइल अभी लोड नहीं हो सकी। कृपया फिर से कोशिश करें।',
      displayNameError: 'डिस्प्ले नाम 1 से 50 अक्षरों के बीच होना चाहिए।',
      bioTooLongError: 'बायो अधिकतम 160 अक्षरों का हो सकता है।',
      duplicateUsernameError: 'यह यूज़रनेम पहले से लिया जा चुका है। कृपया दूसरा चुनें।',
      saveFailedError: 'अभी प्रोफ़ाइल सेव नहीं हो सकी। कृपया फिर से कोशिश करें।',
    },
    auth: {
      loginTitle: 'GlimfyChat में लॉग इन करें',
      loginSubtitle: 'वापसी पर स्वागत है। अपनी कम्युनिटी से जुड़ने के लिए लॉग इन करें।',
      signupTitle: 'अपना अकाउंट बनाएं',
      signupSubtitle: 'GlimfyChat से जुड़ें — दुनिया भर के क्रिएटर्स और कम्युनिटी के लिए।',
      displayNameLabel: 'डिस्प्ले नाम',
      displayNamePlaceholder: 'आपका नाम',
      usernameLabel: 'यूज़रनेम',
      usernamePlaceholder: 'yourhandle',
      usernameHelper: '3–24 छोटे अक्षर (a-z), अंक या अंडरस्कोर (_)।',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      newPasswordPlaceholder: 'कम से कम 8 अक्षर',
      signingIn: 'लॉग इन हो रहा है...',
      creatingAccount: 'अकाउंट बन रहा है...',
      loginEmptyError: 'कृपया अपना ईमेल पता और पासवर्ड दोनों दर्ज करें।',
      loginSupabaseMissing:
        'Supabase एनवायरनमेंट वेरिएबल अभी सेट नहीं हैं।',
      signupValidationError:
        'सभी फ़ील्ड भरें और कम से कम 8 अक्षरों का पासवर्ड चुनें।',
      usernameFormatError:
        'यूज़रनेम 3–24 अक्षरों का होना चाहिए (केवल a-z, 0-9 और _).',
      signupSupabaseMissing:
        'Supabase अभी कॉन्फ़िगर नहीं है। साइन अप के लिए इसे कनेक्ट करें।',
      confirmEmailTitle: 'अपना ईमेल चेक करें',
      confirmEmailBody:
        'हमने आपके ईमेल पर कन्फ़र्मेशन लिंक भेजा है। ईमेल वेरिफ़ाई करने के बाद GlimfyChat में लॉग इन करें।',
      goToLogin: 'लॉग इन पर जाएं',
      newToApp: 'GlimfyChat पर नए हैं?',
      createAccountLink: 'नया अकाउंट बनाएं',
      alreadyHaveAccount: 'पहले से अकाउंट है?',
      loginLink: 'लॉग इन करें',
    },
    notFound: {
      title: 'पेज नहीं मिला',
      message: 'आपने जो GlimfyChat पेज मांगा है वह उपलब्ध नहीं है।',
    },
  },
  mr: {
    tagline: 'तुमची माणसं. तुमची जागा.',
    nav: {
      home: 'होम',
      explore: 'एक्सप्लोर',
      create: 'क्रिएट',
      rooms: 'रूम्स',
      profile: 'प्रोफाईल',
    },
    common: {
      stage1Badge: 'स्टेज 1 फाउंडेशन',
      stage2Badge: 'स्टेज 2 मध्ये येईल',
      signIn: 'लॉग इन',
      signUp: 'साइन अप',
      signOut: 'लॉग आऊट',
      signingOut: 'लॉग आऊट होत आहे...',
      cancel: 'रद्द करा',
      supabasePending: 'Supabase अजून कनेक्ट नाही (.env.local)',
      supabaseReady: 'Supabase क्लायंट तयार आहे',
      backHome: 'होमवर जा',
      retry: 'पुन्हा प्रयत्न करा',
      loading: 'GlimfyChat लोड होत आहे...',
    },
    home: {
      title: 'कम्युनिटी फीड',
      subtitle: 'तुमच्या लोकांच्या पोस्ट आणि अपडेट्स इथे दिसतील.',
      emptyTitle: 'तुमचा फीड पुढील स्टेजसाठी तयार आहे',
      emptyBody: 'कम्युनिटी पोस्ट, क्रिएटर अपडेट्स आणि बहुभाषिक फीड पुढील स्टेजमध्ये जोडले जातील.',
    },
    explore: {
      title: 'कम्युनिटी शोधा',
      subtitle: 'तुमच्या भाषेतील क्रिएटर्स आणि ग्रुप्स शोधा.',
      searchPlaceholder: 'कम्युनिटी आणि क्रिएटर्स शोधा (लवकरच)...',
      emptyTitle: 'डिस्कव्हरी लवकरच येईल',
      emptyBody: 'टॉपिक फीड आणि क्रिएटर सर्च पुढील स्टेजमध्ये जोडले जातील.',
    },
    create: {
      title: 'क्रिएटर स्टुडिओ',
      subtitle: 'पोस्ट, शॉर्ट व्हिडिओ किंवा लाईव्ह ऑडिओ रूम सुरू करा.',
      notice: 'सोशल फीड स्टेजपर्यंत पब्लिशिंग बंद आहे — कोणतेही खोटे डेमो बटण नाही.',
    },
    rooms: {
      title: 'लाईव्ह ऑडिओ रूम्स',
      subtitle: 'होस्ट, को-होस्ट, स्पीकर आणि श्रोत्यांसाठी लाईव्ह व्हॉइस रूम्स.',
      emptyTitle: 'सध्या कोणतीही लाईव्ह रूम नाही',
      emptyBody: 'लाईव्ह ऑडिओ रूम आणि रोल कंट्रोल पुढील स्टेजमध्ये तयार होतील.',
    },
    profile: {
      title: 'तुमची प्रोफाईल',
      guestTitle: 'GlimfyChat मध्ये स्वागत आहे',
      guestBody: 'तुमची प्रोफाईल तयार करण्यासाठी आणि कम्युनिटीशी जोडण्यासाठी लॉग इन किंवा साइन अप करा.',
      editProfile: 'प्रोफाईल एडिट करा',
      bioLabel: 'बायो',
      bioPlaceholder: 'तुमच्याबद्दल थोडेसे लिहा...',
      noBioYet: 'अजून बायो जोडलेला नाही. जोडण्यासाठी प्रोफाईल एडिट करा.',
      languageLabel: 'आवडती भाषा',
      accountEmailLabel: 'खाते ईमेल',
      saveChanges: 'सेव्ह करा',
      saving: 'सेव्ह होत आहे...',
      savedSuccess: 'प्रोफाईल यशस्वीरित्या अपडेट झाली.',
      loadingProfile: 'तुमची प्रोफाईल लोड होत आहे...',
      profileUnavailable: 'प्रोफाईल अजून लोड झाली नाही. कृपया पुन्हा प्रयत्न करा.',
      displayNameError: 'डिस्प्ले नाव 1 ते 50 अक्षरांदरम्यान असावे.',
      bioTooLongError: 'बायो जास्तीत जास्त 160 अक्षरांचा असावा.',
      duplicateUsernameError: 'हे युजरनेम आधीच घेतलेले आहे. कृपया वेगळे निवडा.',
      saveFailedError: 'प्रोफाईल सेव्ह करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.',
    },
    auth: {
      loginTitle: 'GlimfyChat मध्ये लॉग इन करा',
      loginSubtitle: 'पुन्हा स्वागत आहे. तुमच्या कम्युनिटीशी जोडण्यासाठी लॉग इन करा.',
      signupTitle: 'तुमचे खाते तयार करा',
      signupSubtitle: 'GlimfyChat मध्ये सामील व्हा — जगभरातील क्रिएटर्स आणि कम्युनिटीसाठी.',
      displayNameLabel: 'डिस्प्ले नाव',
      displayNamePlaceholder: 'तुमचे नाव',
      usernameLabel: 'युजरनेम',
      usernamePlaceholder: 'yourhandle',
      usernameHelper: '3–24 छोटी अक्षरे (a-z), अंक किंवा अंडरस्कोअर (_).',
      emailLabel: 'ईमेल पत्ता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'तुमचा पासवर्ड टाका',
      newPasswordPlaceholder: 'किमान 8 अक्षरे',
      signingIn: 'लॉग इन होत आहे...',
      creatingAccount: 'खाते तयार होत आहे...',
      loginEmptyError: 'कृपया तुमचा ईमेल पत्ता आणि पासवर्ड दोन्ही टाका.',
      loginSupabaseMissing:
        'Supabase एन्व्हायर्नमेंट व्हेरिएबल्स अजून सेट नाहीत.',
      signupValidationError:
        'सर्व फील्ड भरा आणि किमान 8 अक्षरांचा पासवर्ड निवडा.',
      usernameFormatError:
        'युजरनेम 3–24 अक्षरांचे असावे (फक्त a-z, 0-9 आणि _).',
      signupSupabaseMissing:
        'Supabase अजून कॉन्फिगर नाही. साइन अपसाठी ते कनेक्ट करा.',
      confirmEmailTitle: 'तुमचा ईमेल तपासा',
      confirmEmailBody:
        'तुमच्या ईमेल पत्त्यावर पडताळणी लिंक पाठवली आहे. ईमेल कन्फर्म केल्यावर GlimfyChat मध्ये लॉग इन करा.',
      goToLogin: 'लॉग इनवर जा',
      newToApp: 'GlimfyChat वर नवीन आहात?',
      createAccountLink: 'नवीन खाते तयार करा',
      alreadyHaveAccount: 'आधीच खाते आहे का?',
      loginLink: 'लॉग इन करा',
    },
    notFound: {
      title: 'पेज सापडले नाही',
      message: 'तुम्ही विनंती केलेले GlimfyChat पेज अस्तित्वात नाही.',
    },
  },
};
