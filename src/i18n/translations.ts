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
  },
};
