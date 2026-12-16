export interface Role {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    permissions?: Permission[];
}

export interface Permission {
    id: number;
    name: string;
    slug: string;
    group_name: string;
    description: string | null;
}

export interface User {
    id: number;
    name: string;
    email: string;
    designation: string | null;
    bio: string | null;
    avatar_url: string | null;
    is_active: boolean;
    roles?: Role[];
}

export interface Category {
    id: number;
    name: string;
    name_bn: string;
    slug: string;
    description: string | null;
    sort_order: number;
    is_active: boolean;
}

export interface Tag {
    id: number;
    name: string;
    slug: string;
}

export interface ArticleRevision {
    id: number;
    article_id: number;
    user_id: number;
    title: string;
    summary: string;
    body: string;
    status: string;
    note: string | null;
    created_at: string;
}

export interface Article {
    id: number;
    title: string;
    subtitle: string | null;
    kicker: string | null;
    slug: string;
    summary: string;
    body: string;
    status: string;
    language: string;
    featured_image: string | null;
    image_caption: string | null;
    image_credit: string | null;
    is_breaking: boolean;
    is_featured: boolean;
    view_count: number;
    author_id: number;
    editor_id: number | null;
    category_id: number;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    author?: User;
    category?: Category;
    tags?: Tag[];
    revisions?: ArticleRevision[];
}

export interface BreakingNews {
    id: number;
    headline: string;
    article_id: number | null;
    priority: number;
    is_active: boolean;
    article?: Article | null;
}

export interface HomepageSlot {
    id: number;
    section_key: string;
    slot_position: number;
    article_id: number;
    article?: Article;
}

export interface AuditLog {
    id: number;
    user_id: number | null;
    action: string;
    subject_type: string;
    subject_id: number | null;
    details: string | null;
    created_at: string;
    user?: User | null;
}

export interface Comment {
    id: number;
    article_id: number;
    user_id: number;
    body: string;
    status: string;
    created_at: string;
    user?: User;
    article?: Article;
}

export interface MenuItem {
    id: number;
    location: string;
    label_bn: string;
    label_en: string;
    url: string;
    sort_order: number;
    is_active: boolean;
    open_in_new_tab: boolean;
}

export interface VideoItem {
    id: number;
    title: string;
    title_en: string | null;
    video_url: string;
    thumbnail_url: string;
    duration: string | null;
    sort_order: number;
    is_active: boolean;
}

export interface PhotoGallery {
    id: number;
    title: string;
    title_en: string | null;
    image_url: string;
    caption: string | null;
    photographer: string | null;
    sort_order: number;
    is_active: boolean;
}

export interface Poll {
    id: number;
    question: string;
    question_en: string | null;
    option_a: string;
    option_b: string;
    option_c: string | null;
    votes_a: number;
    votes_b: number;
    votes_c: number;
    is_active: boolean;
}

export interface Ad {
    id: number;
    title: string;
    advertiser: string | null;
    placement: string;
    ad_type: 'image' | 'html';
    image_url: string | null;
    target_url: string | null;
    html_code: string | null;
    starts_at: string | null;
    ends_at: string | null;
    priority: number;
    impressions: number;
    clicks: number;
    is_active: boolean;
}

export interface SharedProps {
    name: string;
    auth: {
        user: User | null;
        roles: string[];
        permissions: string[];
    };
    categories: Category[];
    breakingNews: BreakingNews[];
    menuItems: MenuItem[];
    activeAds: Ad[];
    siteSettings: Record<string, string>;
    locale: 'bn' | 'en';
    adminPath: string | null;
    status: string | null;
    [key: string]: unknown;
}
