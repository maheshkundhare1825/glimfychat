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
    loginEmptyError: string;
    loginStage2Notice: string;
    loginSupabaseMissing: string;
    signupValidationError: string;
    signupStage2Notice: string;
    signupSupabaseMissing: string;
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
      supabasePending: 'Supabase not configured yet (.env.local)',
      supabaseReady: 'Supabase client configured',
      backHome: 'Back to Home',
      retry: 'Try again',
      loading: 'Loading GlimfyChat...',
    },
    home: {
      title: 'Community Feed',
      subtitle: 'Posts, updates, and moments from your circles will appear here.',
      emptyTitle: 'Your feed is ready for Stage 2',
      emptyBody: 'Connect Supabase in Stage 2 to load real community posts, creator updates, and multilingual feeds.',
    },
    explore: {
      title: 'Explore Communities',
      subtitle: 'Discover creators, local groups, and trending topics across languages.',
      searchPlaceholder: 'Search communities & creators (Stage 2)...',
      emptyTitle: 'Discovery directory coming in Stage 2',
      emptyBody: 'Topic feeds, regional communities, and creator search will be wired to Supabase in the next stage.',
    },
    create: {
      title: 'Creator Studio',
      subtitle: 'Share posts, short videos, or open a live audio room with your people.',
      notice: 'Publishing flows are intentionally disabled during Stage 1 Foundation. No fake uploads or demo actions.',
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
      guestBody: 'Sign in or create an account once Supabase authentication is connected in Stage 2.',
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
      usernameHelper: 'Letters, numbers, and underscores.',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      newPasswordPlaceholder: 'Minimum 8 characters',
      loginEmptyError: 'Please enter both your email address and password.',
      loginStage2Notice: 'Authentication handlers will be wired in Stage 2.',
      loginSupabaseMissing:
        'Supabase environment variables are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local during Stage 2.',
      signupValidationError:
        'Complete all fields and use a password of at least 8 characters.',
      signupStage2Notice: 'Account creation will be wired to Supabase Auth in Stage 2.',
      signupSupabaseMissing:
        'Supabase is not configured yet. Real signup will be enabled in Stage 2 once .env.local is connected.',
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
      supabasePending: 'Supabase अभी कनेक्ट नहीं है (.env.local)',
      supabaseReady: 'Supabase क्लाइंट तैयार है',
      backHome: 'होम पर जाएं',
      retry: 'फिर से कोशिश करें',
      loading: 'GlimfyChat लोड हो रहा है...',
    },
    home: {
      title: 'कम्युनिटी फ़ीड',
      subtitle: 'आपके लोगों की पोस्ट और अपडेट यहाँ दिखाई देंगे।',
      emptyTitle: 'आपकी फ़ीड स्टेज 2 के लिए तैयार है',
      emptyBody: 'स्टेज 2 में Supabase जोड़ने के बाद असली पोस्ट और क्रिएटर अपडेट यहाँ लोड होंगे।',
    },
    explore: {
      title: 'कम्युनिटी खोजें',
      subtitle: 'अपनी भाषा में क्रिएटर्स और ग्रुप्स खोजें।',
      searchPlaceholder: 'कम्युनिटी और क्रिएटर्स खोजें (स्टेज 2)...',
      emptyTitle: 'डिस्कवरी स्टेज 2 में आएगा',
      emptyBody: 'टॉपिक फ़ीड और क्रिएटर सर्च अगले स्टेज में Supabase से जोड़े जाएंगे।',
    },
    create: {
      title: 'क्रिएटर स्टूडियो',
      subtitle: 'पोस्ट, शॉर्ट वीडियो या लाइव ऑडियो रूम शुरू करें।',
      notice: 'स्टेज 1 फाउंडेशन में पब्लिशिंग बंद है — कोई नकली या डेमो बटन नहीं।',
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
      guestBody: 'स्टेज 2 में Supabase ऑथ जुड़ने के बाद लॉग इन और प्रोफ़ाइल सक्रिय होगी।',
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
      usernameHelper: 'अक्षर, अंक और अंडरस्कोर का उपयोग करें।',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      newPasswordPlaceholder: 'कम से कम 8 अक्षर',
      loginEmptyError: 'कृपया अपना ईमेल पता और पासवर्ड दोनों दर्ज करें।',
      loginStage2Notice: 'ऑथेंटिकेशन हैंडलर स्टेज 2 में जोड़े जाएंगे।',
      loginSupabaseMissing:
        'Supabase एनवायरनमेंट वेरिएबल अभी सेट नहीं हैं। स्टेज 2 में .env.local में VITE_SUPABASE_URL और VITE_SUPABASE_ANON_KEY जोड़ें।',
      signupValidationError:
        'सभी फ़ील्ड भरें और कम से कम 8 अक्षरों का पासवर्ड चुनें।',
      signupStage2Notice: 'अकाउंट निर्माण स्टेज 2 में Supabase Auth से जोड़ा जाएगा।',
      signupSupabaseMissing:
        'Supabase अभी कॉन्फ़िगर नहीं है। स्टेज 2 में .env.local जुड़ने के बाद असली साइन अप शुरू होगा।',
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
      supabasePending: 'Supabase अजून कनेक्ट नाही (.env.local)',
      supabaseReady: 'Supabase क्लायंट तयार आहे',
      backHome: 'होमवर जा',
      retry: 'पुन्हा प्रयत्न करा',
      loading: 'GlimfyChat लोड होत आहे...',
    },
    home: {
      title: 'कम्युनिटी फीड',
      subtitle: 'तुमच्या लोकांच्या पोस्ट आणि अपडेट्स इथे दिसतील.',
      emptyTitle: 'तुमचा फीड स्टेज 2 साठी तयार आहे',
      emptyBody: 'स्टेज 2 मध्ये Supabase जोडल्यावर खऱ्या पोस्ट आणि क्रिएटर अपडेट्स लोड होतील.',
    },
    explore: {
      title: 'कम्युनिटी शोधा',
      subtitle: 'तुमच्या भाषेतील क्रिएटर्स आणि ग्रुप्स शोधा.',
      searchPlaceholder: 'कम्युनिटी आणि क्रिएटर्स शोधा (स्टेज 2)...',
      emptyTitle: 'डिस्कव्हरी स्टेज 2 मध्ये येईल',
      emptyBody: 'टॉपिक फीड आणि क्रिएटर सर्च पुढील स्टेजमध्ये जोडले जातील.',
    },
    create: {
      title: 'क्रिएटर स्टुडिओ',
      subtitle: 'पोस्ट, शॉर्ट व्हिडिओ किंवा लाईव्ह ऑडिओ रूम सुरू करा.',
      notice: 'स्टेज 1 फाउंडेशनमध्ये पब्लिशिंग बंद आहे — कोणतेही खोटे डेमो बटण नाही.',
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
      guestBody: 'स्टेज 2 मध्ये Supabase ऑथ जोडल्यानंतर लॉग इन आणि प्रोफाईल सुरू होईल.',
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
      usernameHelper: 'अक्षरे, अंक आणि अंडरस्कोअर वापरा.',
      emailLabel: 'ईमेल पत्ता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'तुमचा पासवर्ड टाका',
      newPasswordPlaceholder: 'किमान 8 अक्षरे',
      loginEmptyError: 'कृपया तुमचा ईमेल पत्ता आणि पासवर्ड दोन्ही टाका.',
      loginStage2Notice: 'ऑथेंटिकेशन हँडलर्स स्टेज 2 मध्ये जोडले जातील.',
      loginSupabaseMissing:
        'Supabase एन्व्हायर्नमेंट व्हेरिएबल्स अजून सेट नाहीत. स्टेज 2 मध्ये .env.local मध्ये VITE_SUPABASE_URL आणि VITE_SUPABASE_ANON_KEY जोडा.',
      signupValidationError:
        'सर्व फील्ड भरा आणि किमान 8 अक्षरांचा पासवर्ड निवडा.',
      signupStage2Notice: 'खाते तयार करण्याची प्रक्रिया स्टेज 2 मध्ये Supabase Auth शी जोडली जाईल.',
      signupSupabaseMissing:
        'Supabase अजून कॉन्फिगर नाही. स्टेज 2 मध्ये .env.local जोडल्यावर खरा साइन अप सुरू होईल.',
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
