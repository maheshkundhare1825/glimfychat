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
    liveBadge: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchHint: string;
    clearSearch: string;
    discoverHeading: string;
    searchResultsHeading: string;
    loadingCreators: string;
    emptyTitle: string;
    emptyBody: string;
    noResultsTitle: string;
    noResultsBody: string;
    loadMoreCreators: string;
    loadingMoreCreators: string;
    loadError: string;
    queryTooLongError: string;
    invalidCursorError: string;
    supabaseMissing: string;
    postSingular: string;
    postPlural: string;
    viewProfile: string;
    backToExplore: string;
    loadingPublicProfile: string;
    publicProfileLoadError: string;
    creatorNotFoundTitle: string;
    creatorNotFoundBody: string;
    joinedLabel: string;
    noBio: string;
    manageOwnProfile: string;
    creatorPostsTitle: string;
    creatorNoPosts: string;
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
  feed: {
    liveBadge: string;
    refresh: string;
    newPostCta: string;
    allLanguages: string;
    allCategories: string;
    categories: {
      general: string;
      community: string;
      tech: string;
      creative: string;
      local: string;
    };
    filteringByAuthor: string;
    clearAuthorFilter: string;
    loadingFeed: string;
    emptyFeedTitle: string;
    emptyFeedBody: string;
    loadMore: string;
    loadingMore: string;
    loadError: string;
    supabaseMissingFeed: string;
    like: string;
    liked: string;
    comments: string;
    deletePost: string;
    confirmDelete: string;
    deleting: string;
    deleteError: string;
    guestActionPrompt: string;
    loginToInteract: string;
    composerTitle: string;
    composerPlaceholder: string;
    categoryLabel: string;
    postLanguageLabel: string;
    publishPost: string;
    publishing: string;
    postValidationError: string;
    rateLimitedPost: string;
    invalidAuthorError: string;
    invalidCursorError: string;
    createPostError: string;
    guestCreateTitle: string;
    guestCreateBody: string;
    futureFormatsTitle: string;
    shortVideoTitle: string;
    shortVideoDesc: string;
    liveAudioTitle: string;
    liveAudioDesc: string;
    futureStageBadge: string;
    commentsTitle: string;
    loadingComments: string;
    noCommentsYet: string;
    commentPlaceholder: string;
    postComment: string;
    postingComment: string;
    commentValidationError: string;
    rateLimitedComment: string;
    commentError: string;
    loadMoreComments: string;
    deleteComment: string;
    myPostsTitle: string;
    noOwnPosts: string;
    justNow: string;
  };
  follow: {
    follow: string;
    following: string;
    unfollow: string;
    updating: string;
    loginToFollow: string;
    followerSingular: string;
    followerPlural: string;
    followingCountLabel: string;
    followError: string;
    unfollowError: string;
    selfFollowError: string;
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
      subtitle: 'Posts, updates, and moments from your circles across languages.',
      emptyTitle: 'No posts match this view yet',
      emptyBody: 'Be the first to share a community update or switch filters to explore more.',
    },
    explore: {
      title: 'Explore Creators',
      subtitle: 'Find people and creators on GlimfyChat by username or display name.',
      liveBadge: 'Discovery Live',
      searchLabel: 'Search creators by username or display name',
      searchPlaceholder: 'Search by @username or name...',
      searchHint: 'Search by username or display name (up to 50 characters).',
      clearSearch: 'Clear search',
      discoverHeading: 'Discover Creators',
      searchResultsHeading: 'Matching Creators',
      loadingCreators: 'Finding creators...',
      emptyTitle: 'No other creators to discover yet',
      emptyBody: 'As new creators join GlimfyChat, they will appear here.',
      noResultsTitle: 'No creators found',
      noResultsBody: 'Try a different username or display name.',
      loadMoreCreators: 'Load more creators',
      loadingMoreCreators: 'Loading more...',
      loadError: 'Could not load creators right now. Please try again.',
      queryTooLongError: 'Search query must be 50 characters or fewer.',
      invalidCursorError: 'List position expired. Tap Refresh to reload.',
      supabaseMissing: 'Connect Supabase to search and discover creators.',
      postSingular: 'post',
      postPlural: 'posts',
      viewProfile: 'View profile',
      backToExplore: 'Back to Explore',
      loadingPublicProfile: 'Loading creator profile...',
      publicProfileLoadError: 'Could not load this profile right now. Please try again.',
      creatorNotFoundTitle: 'Creator not found',
      creatorNotFoundBody: 'This username does not exist or may have changed.',
      joinedLabel: 'Joined',
      noBio: 'No bio added yet.',
      manageOwnProfile: 'Manage your profile',
      creatorPostsTitle: 'Posts',
      creatorNoPosts: 'This creator has not published any posts yet.',
    },
    create: {
      title: 'Creator Studio',
      subtitle: 'Share text posts with your community across English, Hindi, and Marathi.',
      notice: 'Text posts are live now. Short videos and live audio rooms will arrive in upcoming stages.',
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
    feed: {
      liveBadge: 'Community Live',
      refresh: 'Refresh',
      newPostCta: 'New post',
      allLanguages: 'All',
      allCategories: 'All topics',
      categories: {
        general: 'General',
        community: 'Community',
        tech: 'Tech',
        creative: 'Creative',
        local: 'Local',
      },
      filteringByAuthor: 'Posts by',
      clearAuthorFilter: 'Show all',
      loadingFeed: 'Loading community feed...',
      emptyFeedTitle: 'No posts yet',
      emptyFeedBody: 'Start the conversation by publishing the first post in this topic.',
      loadMore: 'Load more posts',
      loadingMore: 'Loading more...',
      loadError: 'Could not load the community feed. Please try again.',
      supabaseMissingFeed: 'Connect Supabase to load and publish live community posts.',
      like: 'Like',
      liked: 'Liked',
      comments: 'Comments',
      deletePost: 'Delete',
      confirmDelete: 'Confirm delete',
      deleting: 'Deleting...',
      deleteError: 'Could not delete right now. Please try again.',
      guestActionPrompt: 'Log in to like posts, comment, or share your own updates.',
      loginToInteract: 'Log in to interact',
      composerTitle: 'Create Community Post',
      composerPlaceholder: 'What would you like to share with your people today?',
      categoryLabel: 'Topic',
      postLanguageLabel: 'Post language',
      publishPost: 'Publish post',
      publishing: 'Publishing...',
      postValidationError: 'Post must be between 1 and 1,000 characters.',
      rateLimitedPost: 'Please wait 15 seconds before publishing another post.',
      invalidAuthorError: 'Your session could not be verified. Please log in again.',
      invalidCursorError: 'Feed position expired. Tap Refresh to reload the latest posts.',
      createPostError: 'Could not publish your post right now. Please try again.',
      guestCreateTitle: 'Log in to publish posts',
      guestCreateBody: 'Anyone can browse the Community Feed, and members can publish posts, like, and comment.',
      futureFormatsTitle: 'Coming in upcoming stages',
      shortVideoTitle: 'Short Video',
      shortVideoDesc: 'Vertical short-form creator videos.',
      liveAudioTitle: 'Live Audio Room',
      liveAudioDesc: 'Host interactive voice rooms with co-hosts, speakers, and listeners.',
      futureStageBadge: 'Future Stage',
      commentsTitle: 'Comments',
      loadingComments: 'Loading comments...',
      noCommentsYet: 'No comments yet. Start the conversation!',
      commentPlaceholder: 'Write a comment (up to 500 chars)...',
      postComment: 'Send',
      postingComment: 'Sending...',
      commentValidationError: 'Comment must be between 1 and 500 characters.',
      rateLimitedComment: 'Please wait 5 seconds before posting another comment.',
      commentError: 'Could not send your comment right now. Please try again.',
      loadMoreComments: 'Load more comments',
      deleteComment: 'Delete',
      myPostsTitle: 'Your Posts',
      noOwnPosts: 'You have not published any posts yet.',
      justNow: 'Just now',
    },
    follow: {
      follow: 'Follow',
      following: 'Following',
      unfollow: 'Unfollow',
      updating: 'Updating...',
      loginToFollow: 'Log in to follow',
      followerSingular: 'follower',
      followerPlural: 'followers',
      followingCountLabel: 'following',
      followError: 'Could not follow this creator right now. Please try again.',
      unfollowError: 'Could not unfollow this creator right now. Please try again.',
      selfFollowError: 'You cannot follow your own profile.',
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
      subtitle: 'आपकी भाषाओं में कम्युनिटी के पोस्ट और अपडेट यहाँ देखें।',
      emptyTitle: 'अभी कोई पोस्ट नहीं है',
      emptyBody: 'पहली पोस्ट लिखें या अधिक पोस्ट देखने के लिए फ़िल्टर बदलें।',
    },
    explore: {
      title: 'क्रिएटर्स खोजें',
      subtitle: 'GlimfyChat पर यूज़रनेम या डिस्प्ले नाम से नए लोग और क्रिएटर्स खोजें।',
      liveBadge: 'डिस्कवरी लाइव',
      searchLabel: 'यूज़रनेम या नाम से क्रिएटर्स खोजें',
      searchPlaceholder: '@username या नाम से खोजें...',
      searchHint: 'यूज़रनेम या डिस्प्ले नाम से खोजें (अधिकतम 50 अक्षर)।',
      clearSearch: 'खोज साफ़ करें',
      discoverHeading: 'नए क्रिएटर्स',
      searchResultsHeading: 'खोज परिणाम',
      loadingCreators: 'क्रिएटर्स खोजे जा रहे हैं...',
      emptyTitle: 'अभी कोई अन्य क्रिएटर नहीं मिला',
      emptyBody: 'जैसे ही नए क्रिएटर्स GlimfyChat से जुड़ेंगे, वे यहाँ दिखाई देंगे।',
      noResultsTitle: 'कोई क्रिएटर नहीं मिला',
      noResultsBody: 'कृपया कोई दूसरा यूज़रनेम या नाम आज़माएं।',
      loadMoreCreators: 'और क्रिएटर्स लोड करें',
      loadingMoreCreators: 'लोड हो रहा है...',
      loadError: 'अभी क्रिएटर्स लोड नहीं हो सके। कृपया फिर से कोशिश करें।',
      queryTooLongError: 'खोज शब्द अधिकतम 50 अक्षरों का हो सकता है।',
      invalidCursorError: 'सूची की स्थिति पुरानी हो गई है। रिफ्रेश पर टैप करें।',
      supabaseMissing: 'क्रिएटर्स खोजने के लिए Supabase कनेक्ट करें।',
      postSingular: 'पोस्ट',
      postPlural: 'पोस्ट्स',
      viewProfile: 'प्रोफ़ाइल देखें',
      backToExplore: 'एक्सप्लोर पर वापस जाएं',
      loadingPublicProfile: 'क्रिएटर प्रोफ़ाइल लोड हो रही है...',
      publicProfileLoadError: 'यह प्रोफ़ाइल अभी लोड नहीं हो सकी। कृपया फिर से कोशिश करें।',
      creatorNotFoundTitle: 'क्रिएटर नहीं मिला',
      creatorNotFoundBody: 'यह यूज़रनेम मौजूद नहीं है या बदल गया हो सकता है।',
      joinedLabel: 'जुड़े',
      noBio: 'अभी कोई बायो नहीं जोड़ा गया है।',
      manageOwnProfile: 'अपनी प्रोफ़ाइल मैनेज करें',
      creatorPostsTitle: 'पोस्ट्स',
      creatorNoPosts: 'इस क्रिएटर ने अभी तक कोई पोस्ट पब्लिश नहीं की है।',
    },
    create: {
      title: 'क्रिएटर स्टूडियो',
      subtitle: 'English, हिंदी और मराठी में अपनी कम्युनिटी के साथ पोस्ट साझा करें।',
      notice: 'टेक्स्ट पोस्ट अब लाइव हैं। शॉर्ट वीडियो और लाइव ऑडियो रूम अगले स्टेज में आएंगे।',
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
    feed: {
      liveBadge: 'कम्युनिटी लाइव',
      refresh: 'रिफ्रेश',
      newPostCta: 'नई पोस्ट',
      allLanguages: 'सभी',
      allCategories: 'सभी विषय',
      categories: {
        general: 'सामान्य',
        community: 'कम्युनिटी',
        tech: 'टेक',
        creative: 'क्रिएटिव',
        local: 'लोकल',
      },
      filteringByAuthor: 'इनकी पोस्ट:',
      clearAuthorFilter: 'सभी देखें',
      loadingFeed: 'कम्युनिटी फ़ीड लोड हो रही है...',
      emptyFeedTitle: 'अभी कोई पोस्ट नहीं है',
      emptyFeedBody: 'इस विषय में पहली पोस्ट लिखकर बातचीत शुरू करें।',
      loadMore: 'और पोस्ट लोड करें',
      loadingMore: 'लोड हो रहा है...',
      loadError: 'कम्युनिटी फ़ीड लोड नहीं हो सकी। कृपया फिर से कोशिश करें।',
      supabaseMissingFeed: 'लाइव पोस्ट देखने और लिखने के लिए Supabase कनेक्ट करें।',
      like: 'लाइक',
      liked: 'लाइक किया',
      comments: 'कमेंट्स',
      deletePost: 'डिलीट',
      confirmDelete: 'पक्का डिलीट करें',
      deleting: 'डिलीट हो रहा है...',
      deleteError: 'अभी डिलीट नहीं हो सका। कृपया फिर से कोशिश करें।',
      guestActionPrompt: 'लाइक, कमेंट या पोस्ट करने के लिए लॉग इन करें।',
      loginToInteract: 'लॉग इन करें',
      composerTitle: 'कम्युनिटी पोस्ट लिखें',
      composerPlaceholder: 'आज आप अपने लोगों के साथ क्या साझा करना चाहते हैं?',
      categoryLabel: 'विषय',
      postLanguageLabel: 'पोस्ट की भाषा',
      publishPost: 'पोस्ट पब्लिश करें',
      publishing: 'पब्लिश हो रहा है...',
      postValidationError: 'पोस्ट 1 से 1,000 अक्षरों के बीच होनी चाहिए।',
      rateLimitedPost: 'कृपया अगली पोस्ट से पहले 15 सेकंड रुकें।',
      invalidAuthorError: 'आपका सेशन वेरिफ़ाई नहीं हो सका। कृपया फिर से लॉग इन करें।',
      invalidCursorError: 'फ़ीड की स्थिति पुरानी हो गई है। रिफ्रेश पर टैप करें।',
      createPostError: 'अभी पोस्ट पब्लिश नहीं हो सकी। कृपया फिर से कोशिश करें।',
      guestCreateTitle: 'पोस्ट करने के लिए लॉग इन करें',
      guestCreateBody: 'कोई भी कम्युनिटी फ़ीड पढ़ सकता है, और लॉग-इन सदस्य पोस्ट, लाइक और कमेंट कर सकते हैं।',
      futureFormatsTitle: 'आगामी स्टेज में',
      shortVideoTitle: 'शॉर्ट वीडियो',
      shortVideoDesc: 'क्रिएटर्स के लिए वर्टिकल शॉर्ट वीडियो।',
      liveAudioTitle: 'लाइव ऑडियो रूम',
      liveAudioDesc: 'होस्ट, को-होस्ट और स्पीकर्स के साथ लाइव वॉइस रूम।',
      futureStageBadge: 'आगामी स्टेज',
      commentsTitle: 'कमेंट्स',
      loadingComments: 'कमेंट्स लोड हो रहे हैं...',
      noCommentsYet: 'अभी कोई कमेंट नहीं है। पहला कमेंट लिखें!',
      commentPlaceholder: 'कमेंट लिखें (अधिकतम 500 अक्षर)...',
      postComment: 'भेजें',
      postingComment: 'भेजा जा रहा है...',
      commentValidationError: 'कमेंट 1 से 500 अक्षरों के बीच होना चाहिए।',
      rateLimitedComment: 'कृपया अगले कमेंट से पहले 5 सेकंड रुकें।',
      commentError: 'कमेंट अभी भेजा नहीं जा सका। कृपया फिर से कोशिश करें।',
      loadMoreComments: 'और कमेंट्स लोड करें',
      deleteComment: 'डिलीट',
      myPostsTitle: 'आपकी पोस्ट्स',
      noOwnPosts: 'आपने अभी तक कोई पोस्ट पब्लिश नहीं की है।',
      justNow: 'अभी-अभी',
    },
    follow: {
      follow: 'फ़ॉलो',
      following: 'फ़ॉलोइंग',
      unfollow: 'अनफ़ॉलो',
      updating: 'अपडेट हो रहा है...',
      loginToFollow: 'फ़ॉलो करने के लिए लॉग इन करें',
      followerSingular: 'फ़ॉलोअर',
      followerPlural: 'फ़ॉलोअर्स',
      followingCountLabel: 'फ़ॉलोइंग',
      followError: 'अभी इस क्रिएटर को फ़ॉलो नहीं किया जा सका। कृपया फिर से कोशिश करें।',
      unfollowError: 'अभी इस क्रिएटर को अनफ़ॉलो नहीं किया जा सका। कृपया फिर से कोशिश करें।',
      selfFollowError: 'आप अपनी खुद की प्रोफ़ाइल को फ़ॉलो नहीं कर सकते।',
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
      subtitle: 'तुमच्या भाषांमधील कम्युनिटी पोस्ट्स आणि अपडेट्स इथे पाहा.',
      emptyTitle: 'सध्या कोणतीही पोस्ट नाही',
      emptyBody: 'पहिली पोस्ट शेअर करा किंवा अधिक पोस्ट्स पाहण्यासाठी फिल्टर बदला.',
    },
    explore: {
      title: 'क्रिएटर्स शोधा',
      subtitle: 'GlimfyChat वर युजरनेम किंवा डिस्प्ले नावाने नवीन लोक आणि क्रिएटर्स शोधा.',
      liveBadge: 'डिस्कव्हरी लाईव्ह',
      searchLabel: 'युजरनेम किंवा नावाने क्रिएटर्स शोधा',
      searchPlaceholder: '@username किंवा नावाने शोधा...',
      searchHint: 'युजरनेम किंवा डिस्प्ले नावाने शोधा (कमाल 50 अक्षरे).',
      clearSearch: 'सर्च साफ करा',
      discoverHeading: 'नवीन क्रिएटर्स',
      searchResultsHeading: 'शोध परिणाम',
      loadingCreators: 'क्रिएटर्स शोधत आहे...',
      emptyTitle: 'सध्या इतर कोणतेही क्रिएटर्स नाहीत',
      emptyBody: 'नवीन क्रिएटर्स GlimfyChat वर सामील झाल्यावर ते इथे दिसतील.',
      noResultsTitle: 'कोणतेही क्रिएटर्स सापडले नाहीत',
      noResultsBody: 'कृपया वेगळे युजरनेम किंवा नाव वापरून पुन्हा शोधा.',
      loadMoreCreators: 'अधिक क्रिएटर्स लोड करा',
      loadingMoreCreators: 'लोड होत आहे...',
      loadError: 'सध्या क्रिएटर्स लोड करता आले नाहीत. कृपया पुन्हा प्रयत्न करा.',
      queryTooLongError: 'शोध शब्द जास्तीत जास्त 50 अक्षरांचा असावा.',
      invalidCursorError: 'यादीची स्थिती जुनी झाली आहे. रिफ्रेशवर टॅप करा.',
      supabaseMissing: 'क्रिएटर्स शोधण्यासाठी Supabase कनेक्ट करा.',
      postSingular: 'पोस्ट',
      postPlural: 'पोस्ट्स',
      viewProfile: 'प्रोफाईल पहा',
      backToExplore: 'एक्सप्लोरवर परत जा',
      loadingPublicProfile: 'क्रिएटर प्रोफाईल लोड होत आहे...',
      publicProfileLoadError: 'ही प्रोफाईल सध्या लोड करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
      creatorNotFoundTitle: 'क्रिएटर सापडला नाही',
      creatorNotFoundBody: 'हे युजरनेम अस्तित्वात नाही किंवा बदललेले असू शकते.',
      joinedLabel: 'सामील',
      noBio: 'अजून बायो जोडलेला नाही.',
      manageOwnProfile: 'तुमची प्रोफाईल मॅनेज करा',
      creatorPostsTitle: 'पोस्ट्स',
      creatorNoPosts: 'या क्रिएटरने अजून कोणतीही पोस्ट पब्लिश केलेली नाही.',
    },
    create: {
      title: 'क्रिएटर स्टुडिओ',
      subtitle: 'English, हिंदी आणि मराठीमध्ये तुमच्या कम्युनिटीसोबत पोस्ट शेअर करा.',
      notice: 'टेक्स्ट पोस्ट्स आता लाईव्ह आहेत. शॉर्ट व्हिडिओ आणि लाईव्ह ऑडिओ रूम्स पुढील स्टेजमध्ये येतील.',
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
    feed: {
      liveBadge: 'कम्युनिटी लाईव्ह',
      refresh: 'रिफ्रेश',
      newPostCta: 'नवीन पोस्ट',
      allLanguages: 'सर्व',
      allCategories: 'सर्व विषय',
      categories: {
        general: 'सामान्य',
        community: 'कम्युनिटी',
        tech: 'टेक',
        creative: 'क्रिएटिव्ह',
        local: 'लोकल',
      },
      filteringByAuthor: 'यांच्या पोस्ट्स:',
      clearAuthorFilter: 'सर्व पाहा',
      loadingFeed: 'कम्युनिटी फीड लोड होत आहे...',
      emptyFeedTitle: 'अजून कोणतीही पोस्ट नाही',
      emptyFeedBody: 'या विषयातील पहिली पोस्ट लिहून संवाद सुरू करा.',
      loadMore: 'अधिक पोस्ट्स लोड करा',
      loadingMore: 'लोड होत आहे...',
      loadError: 'कम्युनिटी फीड लोड करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.',
      supabaseMissingFeed: 'लाईव्ह पोस्ट्स पाहण्यासाठी आणि लिहिण्यासाठी Supabase कनेक्ट करा.',
      like: 'लाईक',
      liked: 'लाईक केले',
      comments: 'कमेंट्स',
      deletePost: 'डिलीट',
      confirmDelete: 'नक्की डिलीट करा',
      deleting: 'डिलीट होत आहे...',
      deleteError: 'सध्या डिलीट करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
      guestActionPrompt: 'लाईक, कमेंट किंवा पोस्ट करण्यासाठी लॉग इन करा.',
      loginToInteract: 'लॉग इन करा',
      composerTitle: 'कम्युनिटी पोस्ट तयार करा',
      composerPlaceholder: 'आज तुमच्या लोकांसोबत काय शेअर करायचे आहे?',
      categoryLabel: 'विषय',
      postLanguageLabel: 'पोस्टची भाषा',
      publishPost: 'पोस्ट पब्लिश करा',
      publishing: 'पब्लिश होत आहे...',
      postValidationError: 'पोस्ट 1 ते 1,000 अक्षरांदरम्यान असावी.',
      rateLimitedPost: 'कृपया पुढील पोस्ट करण्यापूर्वी 15 सेकंद थांबा.',
      invalidAuthorError: 'तुमचे सेशन पडताळता आले नाही. कृपया पुन्हा लॉग इन करा.',
      invalidCursorError: 'फीडची स्थिती जुनी झाली आहे. रिफ्रेशवर टॅप करा.',
      createPostError: 'सध्या पोस्ट पब्लिश करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
      guestCreateTitle: 'पोस्ट करण्यासाठी लॉग इन करा',
      guestCreateBody: 'कोणीही कम्युनिटी फीड वाचू शकतो, आणि लॉग-इन सदस्य पोस्ट, लाईक आणि कमेंट करू शकतात.',
      futureFormatsTitle: 'पुढील स्टेजमध्ये',
      shortVideoTitle: 'शॉर्ट व्हिडिओ',
      shortVideoDesc: 'क्रिएटर्ससाठी व्हर्टिकल शॉर्ट व्हिडिओ.',
      liveAudioTitle: 'लाईव्ह ऑडिओ रूम',
      liveAudioDesc: 'होस्ट, को-होस्ट आणि स्पीकर्ससोबत लाईव्ह व्हॉइस रूम्स.',
      futureStageBadge: 'पुढील स्टेज',
      commentsTitle: 'कमेंट्स',
      loadingComments: 'कमेंट्स लोड होत आहेत...',
      noCommentsYet: 'अजून कोणतीही कमेंट नाही. पहिली कमेंट लिहा!',
      commentPlaceholder: 'कमेंट लिहा (कमाल 500 अक्षरे)...',
      postComment: 'पाठवा',
      postingComment: 'पाठवत आहे...',
      commentValidationError: 'कमेंट 1 ते 500 अक्षरांदरम्यान असावी.',
      rateLimitedComment: 'कृपया पुढील कमेंट करण्यापूर्वी 5 सेकंद थांबा.',
      commentError: 'सध्या कमेंट पाठवता आली नाही. कृपया पुन्हा प्रयत्न करा.',
      loadMoreComments: 'अधिक कमेंट्स लोड करा',
      deleteComment: 'डिलीट',
      myPostsTitle: 'तुमच्या पोस्ट्स',
      noOwnPosts: 'तुम्ही अजून कोणतीही पोस्ट पब्लिश केलेली नाही.',
      justNow: 'आत्ताच',
    },
    follow: {
      follow: 'फॉलो करा',
      following: 'फॉलोइंग',
      unfollow: 'अनफॉलो करा',
      updating: 'अपडेट होत आहे...',
      loginToFollow: 'फॉलो करण्यासाठी लॉग इन करा',
      followerSingular: 'फॉलोअर',
      followerPlural: 'फॉलोअर्स',
      followingCountLabel: 'फॉलोइंग',
      followError: 'सध्या या क्रिएटरला फॉलो करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
      unfollowError: 'सध्या या क्रिएटरला अनफॉलो करता आले नाही. कृपया पुन्हा प्रयत्न करा.',
      selfFollowError: 'तुम्ही स्वतःच्या प्रोफाईलला फॉलो करू शकत नाही.',
    },
    notFound: {
      title: 'पेज सापडले नाही',
      message: 'तुम्ही विनंती केलेले GlimfyChat पेज अस्तित्वात नाही.',
    },
  },
};
