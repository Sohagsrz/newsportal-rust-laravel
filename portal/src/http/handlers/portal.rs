use laravel::db;
use laravel::head::schema::Thing;
use laravel::head::{self, Head, OgImage, OgType};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{
    Article, Category, Comment, HomepageSlot, PhotoGallery, Poll, Tag, User, VideoItem,
};

#[laravel::query]
pub struct SearchQuery {
    pub q: Option<String>,
}

#[laravel::query]
pub struct HomeQuery {
    pub page: Option<usize>,
    pub more_cat: Option<String>,
}

#[derive(serde::Serialize)]
pub struct CategorySection {
    pub category: Category,
    pub articles: Vec<Article>,
}

pub async fn home(Query(query): Query<HomeQuery>, session: Session) -> laravel::Result<Page> {
    let slots = HomepageSlot::query()
        .with(HomepageSlot::article)
        .order_by(HomepageSlot::slot_position.asc())
        .get()
        .await?;

    let mut lead_article: Option<Article> = None;
    let mut secondary_articles: Vec<Article> = Vec::new();

    for slot in slots {
        let article = (*slot.article).clone();
        if article.status != "published" {
            continue;
        }
        if slot.section_key == "lead" && lead_article.is_none() {
            lead_article = Some(article);
        } else if slot.section_key == "secondary" && secondary_articles.len() < 4 {
            secondary_articles.push(article);
        }
    }

    let all_published = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .order_by(Article::id.desc())
        .get()
        .await?;

    let latest: Vec<Article> = all_published.iter().take(12).cloned().collect();

    if lead_article.is_none() {
        lead_article = latest.first().cloned();
    }

    if secondary_articles.is_empty() && latest.len() > 1 {
        let lead_id = lead_article.as_ref().map(|a| a.id);
        secondary_articles = latest
            .iter()
            .filter(|a| Some(a.id) != lead_id)
            .take(4)
            .cloned()
            .collect();
    }

    // Build multiple category sections (excluding opinion which has its own strip)
    let active_categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let mut category_sections: Vec<CategorySection> = Vec::new();
    for cat in active_categories {
        if cat.slug == "opinion" {
            continue;
        }
        let cat_articles: Vec<Article> = all_published
            .iter()
            .filter(|a| a.category_id == cat.id)
            .take(5)
            .cloned()
            .collect();
        if !cat_articles.is_empty() {
            category_sections.push(CategorySection {
                category: cat,
                articles: cat_articles,
            });
        }
    }

    // Paginated "More News" feed (supports optional category filter via ?more_cat=slug)
    let active_more_cat = query
        .more_cat
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    let more_pool: Vec<Article> = all_published
        .iter()
        .filter(|a| {
            if let Some(ref slug) = active_more_cat {
                &a.category.slug == slug
            } else {
                true
            }
        })
        .cloned()
        .collect();
    let per_page: usize = 6;
    let total_more = more_pool.len();
    let last_page = std::cmp::max(1, total_more.div_ceil(per_page));
    let current_page = query.page.unwrap_or(1).clamp(1, last_page);
    let offset = (current_page - 1) * per_page;
    let more_articles: Vec<Article> = more_pool
        .into_iter()
        .skip(offset)
        .take(per_page)
        .collect();

    let most_read = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author))
        .order_by(Article::view_count.desc())
        .order_by(Article::id.desc())
        .limit(8)
        .get()
        .await?;

    let opinion_articles = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .limit(20)
        .get()
        .await?
        .into_iter()
        .filter(|a| a.category.slug == "opinion")
        .take(4)
        .collect::<Vec<_>>();

    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .limit(4)
        .get()
        .await?;

    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .limit(4)
        .get()
        .await?;

    let active_poll = Poll::query()
        .filter(Poll::is_active.eq(true))
        .order_by(Poll::id.desc())
        .first()
        .await?;

    let has_voted = active_poll
        .as_ref()
        .and_then(|p| session.get::<bool>(&format!("voted_poll_{}", p.id)))
        .unwrap_or(false);

    head::merge(
        Head::new()
            .exact_title("Bartayan News — বার্তায়ন নিউজ | সত্য ও ন্যায়ের পথে প্রতিদিন")
            .description("Bartayan News: Bangla & English news portal built with Laravel Rust."),
    );

    Ok(inertia::render(
        "Portal/Home",
        props! {
            leadArticle => lead_article,
            secondaryArticles => secondary_articles,
            latestArticles => latest,
            mostReadArticles => most_read,
            opinionArticles => opinion_articles,
            categorySections => category_sections,
            moreArticles => more_articles,
            morePagination => serde_json::json!({
                "page": current_page,
                "per_page": per_page,
                "total": total_more,
                "last_page": last_page,
                "more_cat": active_more_cat,
            }),
            videos => videos,
            photos => photos,
            activePoll => active_poll,
            hasVoted => has_voted,
        },
    ))
}

pub async fn show_article(
    auth: laravel::auth::Auth<User>,
    article: Article,
) -> laravel::Result<Page> {
    if article.status != "published" {
        let is_staff = match auth.user().await? {
            Some(user) => user.has_permission("articles.create").await?,
            None => false,
        };
        if !is_staff {
            return Err(laravel::Error::new(404, std::io::Error::other("Not found")));
        }
    }

    let aid = article.id as i64;
    db::query!("UPDATE articles SET view_count = view_count + 1 WHERE id = {aid}")
        .statement()
        .await?;

    let full_article = Article::query()
        .with((Article::category, Article::author, Article::tags))
        .find_or_fail(article.id)
        .await?;

    let related = Article::query()
        .filter(Article::status.eq("published") & Article::category_id.eq(full_article.category_id))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .limit(6)
        .get()
        .await?
        .into_iter()
        .filter(|a| a.id != full_article.id)
        .take(4)
        .collect::<Vec<_>>();

    let most_read = Article::query()
        .filter(Article::status.eq("published"))
        .with(Article::category)
        .order_by(Article::view_count.desc())
        .limit(6)
        .get()
        .await?;

    let mut news_schema = Thing::new("NewsArticle")
        .set("headline", &full_article.title)
        .set("description", &full_article.summary)
        .set("articleSection", &full_article.category.name_bn);

    if let Some(ref img) = full_article.featured_image {
        news_schema = news_schema.set("image", img);
    }

    let mut page_head = Head::new()
        .title(&full_article.title)
        .description(&full_article.summary)
        .og_type(OgType::Article)
        .schema(news_schema);

    if let Some(ref img) = full_article.featured_image {
        page_head = page_head.og_image(OgImage::new(img));
    }

    head::merge(page_head);

    let comments = Comment::query()
        .filter(Comment::article_id.eq(full_article.id) & Comment::status.eq("approved"))
        .with(Comment::user)
        .order_by(Comment::created_at.desc())
        .get()
        .await?;

    Ok(inertia::render(
        "Portal/Article",
        props! {
            article => full_article,
            relatedArticles => related,
            mostReadArticles => most_read,
            comments => comments,
        },
    ))
}

pub async fn show_category(category: Category) -> laravel::Result<Page> {
    let articles = Article::query()
        .filter(Article::status.eq("published") & Article::category_id.eq(category.id))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .order_by(Article::id.desc())
        .limit(24)
        .get()
        .await?;

    let most_read = Article::query()
        .filter(Article::status.eq("published"))
        .with(Article::category)
        .order_by(Article::view_count.desc())
        .limit(6)
        .get()
        .await?;

    head::merge(
        Head::new()
            .title(&category.name_bn)
            .description(
                category
                    .description
                    .as_deref()
                    .unwrap_or("Bartayan News category archive"),
            ),
    );

    Ok(inertia::render(
        "Portal/Category",
        props! {
            category => category,
            articles => articles,
            mostReadArticles => most_read,
        },
    ))
}

pub async fn search(Query(params): Query<SearchQuery>) -> laravel::Result<Page> {
    let query_str = params.q.unwrap_or_default().trim().to_string();

    let articles = if query_str.is_empty() {
        Vec::new()
    } else {
        let pattern = format!("%{query_str}%");
        Article::query()
            .filter(
                Article::status.eq("published")
                    & (Article::title.like(&pattern)
                        | Article::summary.like(&pattern)
                        | Article::body.like(&pattern)),
            )
            .with((Article::category, Article::author))
            .order_by(Article::published_at.desc())
            .limit(24)
            .get()
            .await?
    };

    let title = if query_str.is_empty() {
        "অনুসন্ধান".to_string()
    } else {
        format!("অনুসন্ধান: {query_str}")
    };
    head::merge(Head::new().title(&title));

    Ok(inertia::render(
        "Portal/Search",
        props! {
            query => query_str,
            articles => articles,
        },
    ))
}

pub async fn videos_index() -> laravel::Result<Page> {
    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .get()
        .await?;

    head::merge(
        Head::new()
            .title("ভিডিও — Videos")
            .description("Bartayan News video stories and reports."),
    );

    Ok(inertia::render("Portal/Videos", props! { videos }))
}

pub async fn show_video(video_item: VideoItem) -> laravel::Result<Page> {
    if !video_item.is_active {
        return Err(laravel::Error::new(404, std::io::Error::other("Not found")));
    }

    let more_videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .limit(8)
        .get()
        .await?
        .into_iter()
        .filter(|v| v.id != video_item.id)
        .take(6)
        .collect::<Vec<_>>();

    let video_schema = Thing::new("VideoObject")
        .set("name", &video_item.title)
        .set("thumbnailUrl", &video_item.thumbnail_url)
        .set("embedUrl", &video_item.video_url);

    head::merge(
        Head::new()
            .title(&video_item.title)
            .description(video_item.title_en.as_deref().unwrap_or(&video_item.title))
            .og_type(OgType::Website)
            .og_image(OgImage::new(&video_item.thumbnail_url))
            .schema(video_schema),
    );

    Ok(inertia::render(
        "Portal/Video",
        props! {
            video => video_item,
            moreVideos => more_videos,
        },
    ))
}

pub async fn photos_index() -> laravel::Result<Page> {
    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .get()
        .await?;

    head::merge(
        Head::new()
            .title("ছবির গল্প — Photo Gallery")
            .description("Bartayan News photojournalism and visual stories."),
    );

    Ok(inertia::render("Portal/Photos", props! { photos }))
}

pub async fn show_photo(photo_gallery: PhotoGallery) -> laravel::Result<Page> {
    if !photo_gallery.is_active {
        return Err(laravel::Error::new(404, std::io::Error::other("Not found")));
    }

    let more_photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .limit(8)
        .get()
        .await?
        .into_iter()
        .filter(|p| p.id != photo_gallery.id)
        .take(6)
        .collect::<Vec<_>>();

    let photo_schema = Thing::new("ImageObject")
        .set("name", &photo_gallery.title)
        .set("contentUrl", &photo_gallery.image_url);

    head::merge(
        Head::new()
            .title(&photo_gallery.title)
            .description(
                photo_gallery
                    .caption
                    .as_deref()
                    .unwrap_or(&photo_gallery.title),
            )
            .og_type(OgType::Article)
            .og_image(OgImage::new(&photo_gallery.image_url))
            .schema(photo_schema),
    );

    Ok(inertia::render(
        "Portal/Photo",
        props! {
            photo => photo_gallery,
            morePhotos => more_photos,
        },
    ))
}

pub async fn html_sitemap() -> laravel::Result<Page> {
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let articles = Article::query()
        .filter(Article::status.eq("published"))
        .with(Article::category)
        .order_by(Article::published_at.desc())
        .limit(50)
        .get()
        .await?;

    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .limit(20)
        .get()
        .await?;

    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .limit(20)
        .get()
        .await?;

    head::merge(
        Head::new()
            .title("সাইটম্যাপ — Sitemap")
            .description("Complete directory of Bartayan News sections, stories, videos, and photo galleries."),
    );

    Ok(inertia::render(
        "Portal/Sitemap",
        props! {
            categories => categories,
            articles => articles,
            videos => videos,
            photos => photos,
        },
    ))
}

pub async fn show_tag(tag: Tag) -> laravel::Result<Page> {
    let tid = tag.id as i64;
    let rows = db::query!(
        "SELECT article_id FROM article_tag WHERE tag_id = {tid}"
    )
    .select()
    .await?;

    let mut article_ids = std::collections::HashSet::new();
    for row in rows {
        let aid: i64 = row.try_get("article_id")?;
        article_ids.insert(aid as u64);
    }

    let articles: Vec<Article> = if article_ids.is_empty() {
        Vec::new()
    } else {
        Article::query()
            .filter(Article::status.eq("published"))
            .with((Article::category, Article::author))
            .order_by(Article::published_at.desc())
            .get()
            .await?
            .into_iter()
            .filter(|a| article_ids.contains(&a.id))
            .take(24)
            .collect()
    };

    head::merge(
        Head::new()
            .title(&format!("#{}", tag.name))
            .description(&format!("{} বিষয়ক সকল সংবাদ — Bartayan News", tag.name)),
    );

    Ok(inertia::render("Portal/Tag", props! { tag, articles }))
}

pub async fn show_author(user: User) -> laravel::Result<Page> {
    let articles = Article::query()
        .filter(Article::status.eq("published") & Article::author_id.eq(user.id))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .limit(30)
        .get()
        .await?;

    head::merge(
        Head::new()
            .title(&user.name)
            .description(
                user.designation
                    .as_deref()
                    .unwrap_or("Journalist at Bartayan News"),
            ),
    );

    Ok(inertia::render(
        "Portal/Author",
        props! { author => user, articles },
    ))
}
