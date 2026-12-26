import type { Locale } from '@/i18n/translations';

export type PostCategory = 'general' | 'community' | 'tech' | 'creative' | 'local';

export const POST_CATEGORIES: readonly PostCategory[] = [
  'general',
  'community',
  'tech',
  'creative',
  'local',
] as const;

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  preferred_locale: Locale;
  created_at: string;
  updated_at: string;
}

export interface PublicCreator {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  posts_count: number;
  created_at: string;
}

export interface FollowSummary {
  profile_id: string;
  followers_count: number;
  following_count: number;
  is_following: boolean;
}

export interface ProfileUpdateInput {
  username: string;
  display_name: string;
  bio: string;
  preferred_locale: Locale;
}

export interface FeedPost {
  id: string;
  author_id: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  content: string;
  locale: Locale;
  category: PostCategory;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  liked_by_me: boolean;
}

export interface PostCommentItem {
  id: string;
  post_id: string;
  author_id: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  content: string;
  created_at: string;
}

export interface CompositeCursor {
  createdAt: string;
  id: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          bio: string;
          avatar_url: string | null;
          preferred_locale: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name: string;
          bio?: string;
          avatar_url?: string | null;
          preferred_locale?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string;
          display_name?: string;
          bio?: string;
          avatar_url?: string | null;
          preferred_locale?: string;
        };
        Relationships: [];
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          content: string;
          locale: string;
          category: string;
          likes_count: number;
          comments_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          content: string;
          locale?: string;
          category?: string;
        };
        Update: {
          content?: string;
          locale?: string;
          category?: string;
        };
        Relationships: [];
      };
      post_likes: {
        Row: {
          post_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          post_id: string;
          user_id: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      post_comments: {
        Row: {
          id: string;
          post_id: string;
          author_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          post_id: string;
          author_id: string;
          content: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      user_follows: {
        Row: {
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: {
          follower_id: string;
          following_id: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_community_feed: {
        Args: {
          p_locale?: string | null;
          p_category?: string | null;
          p_author_id?: string | null;
          p_cursor_created_at?: string | null;
          p_cursor_id?: string | null;
          p_limit?: number | null;
        };
        Returns: {
          id: string;
          author_id: string;
          author_username: string;
          author_display_name: string;
          author_avatar_url: string | null;
          content: string;
          locale: string;
          category: string;
          likes_count: number;
          comments_count: number;
          created_at: string;
          updated_at: string;
          liked_by_me: boolean;
        }[];
      };
      get_post_comments: {
        Args: {
          p_post_id: string;
          p_cursor_created_at?: string | null;
          p_cursor_id?: string | null;
          p_limit?: number | null;
        };
        Returns: {
          id: string;
          post_id: string;
          author_id: string;
          author_username: string;
          author_display_name: string;
          author_avatar_url: string | null;
          content: string;
          created_at: string;
        }[];
      };
      search_creators: {
        Args: {
          p_query?: string | null;
          p_cursor_created_at?: string | null;
          p_cursor_id?: string | null;
          p_limit?: number | null;
        };
        Returns: {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          bio: string;
          posts_count: number;
          created_at: string;
        }[];
      };
      get_public_profile: {
        Args: {
          p_username: string;
        };
        Returns: {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          bio: string;
          posts_count: number;
          created_at: string;
        }[];
      };
      get_follow_summaries: {
        Args: {
          p_profile_ids: string[];
        };
        Returns: {
          profile_id: string;
          followers_count: number | string;
          following_count: number | string;
          is_following: boolean;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
