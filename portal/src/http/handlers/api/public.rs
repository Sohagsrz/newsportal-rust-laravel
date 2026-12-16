use std::collections::{HashMap, HashSet};

use laravel::db;
use laravel::http::{Json, Response};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::{Valid, ValidRequest};
use serde_json::json;

use crate::actions::audit;
use crate::http::handlers::api::auth::bearer_user;
use crate::models::{
    Ad, Article, BreakingNews, Category, Comment, HomepageSlot, MenuItem, PhotoGallery, Poll,
    SiteSetting, Tag, User, VideoItem,
};

#[laravel::query]
pub struct ArticlesQuery {
    pub category: Option<String>,
    pub tag: Option<String>,
    pub author_id: Option<u64>,
    pub q: Option<String>,
    pub language: Option<String>,
    pub page: Option<usize>,
    pub per_page: Option<usize>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ApiCommentInput {
    #[validate(required, min_length(2), max_length(2000))]
    pub body: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct ApiVoteInput {
    pub option_index: usize,
}

pub async fn config() -> laravel::Result<Response> {
    let settings_rows = SiteSetting::query().get().await?;
    let mut site_settings = HashMap::new();
    for row in settings_rows {
        site_settings.insert(row.key, row.value);
    }

    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let menus = MenuItem::query()
        .filter(MenuItem::is_active.eq(true))
        .order_by(MenuItem::sort_order.asc())
        .order_by(MenuItem::id.asc())
        .get()
        .await?;

    let breaking_news = BreakingNews::query()
        .filter(BreakingNews::is_active.eq(true))
        .order_by(BreakingNews::priority.desc())
        .order_by(BreakingNews::id.desc())
        .with(BreakingNews::article)
        .limit(10)
        .get()
        .await?;

    let active_ads = Ad::query()
        .filter(Ad::is_active.eq(true))
        .order_by(Ad::priority.desc())
        .order_by(Ad::id.desc())
        .get()
        .await?;

    Ok(Json(json!({
        "site_settings": site_settings,
        "categories": categories,
        "menus": menus,
        "breaking_news": breaking_news,
        "active_ads": active_ads,
    }))
    .into_response())
}

pub async fn home() -> laravel::Result<Response> {
    let slots = HomepageSlot::query()
        .with(HomepageSlot::article)
        .order_by(HomepageSlot::slot_position.asc())
        .get()
        .await?;

    let mut lead: Option<Article> = None;
    let mut secondary: Vec<Article> = Vec::new();

    for slot in slots {
        let article = (*slot.article).clone();
        if article.status != "published" {
            continue;
        }
        if slot.section_key == "lead" && lead.is_none() {
            lead = Some(article);
        } else if slot.section_key == "secondary" && secondary.len() < 4 {
            secondary.push(article);
        }
    }

    let latest = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .order_by(Article::id.desc())
        .limit(15)
        .get()
        .await?;

    if lead.is_none() && !latest.is_empty() {
        lead = Some(latest[0].clone());
    }
    if secondary.is_empty() && latest.len() > 1 {
        secondary = latest.iter().skip(1).take(4).cloned().collect();
    }

    let most_read = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author))
        .order_by(Article::view_count.desc())
        .limit(10)
        .get()
        .await?;

    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let breaking_news = BreakingNews::query()
        .filter(BreakingNews::is_active.eq(true))
        .order_by(BreakingNews::priority.desc())
        .with(BreakingNews::article)
        .limit(10)
        .get()
        .await?;

    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .limit(8)
        .get()
        .await?;

    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .limit(8)
        .get()
        .await?;

    let polls = Poll::query()
        .filter(Poll::is_active.eq(true))
        .order_by(Poll::id.desc())
        .limit(4)
        .get()
        .await?;

    Ok(Json(json!({
        "lead": lead,
        "secondary": secondary,
        "latest": latest,
        "most_read": most_read,
        "categories": categories,
        "breaking_news": breaking_news,
        "videos": videos,
        "photos": photos,
        "polls": polls,
    }))
    .into_response())
}

pub async fn articles(Query(query): Query<ArticlesQuery>) -> laravel::Result<Response> {
    let page = query.page.unwrap_or(1).max(1);
    let per_page = query.per_page.unwrap_or(20).clamp(1, 100);

    let mut tag_article_ids: Option<HashSet<u64>> = None;
    if let Some(tag_slug) = query.tag.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        if let Some(tag) = Tag::query().filter(Tag::slug.eq(tag_slug)).first().await? {
            let tid = tag.id as i64;
            let rows = db::query!("SELECT article_id FROM article_tag WHERE tag_id = {tid}")
                .select()
                .await?;
            let mut set = HashSet::new();
            for row in rows {
                let aid: i64 = row.try_get("article_id")?;
                set.insert(aid as u64);
            }
            tag_article_ids = Some(set);
        } else {
            return Ok(Json(json!({
                "data": [],
                "meta": { "page": page, "per_page": per_page, "total": 0 }
            }))
            .into_response());
        }
    }

    let mut cat_id_filter: Option<u64> = None;
    if let Some(cat_slug) = query
        .category
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        if let Some(cat) = Category::query().filter(Category::slug.eq(cat_slug)).first().await? {
            cat_id_filter = Some(cat.id);
        } else {
            return Ok(Json(json!({
                "data": [],
                "meta": { "page": page, "per_page": per_page, "total": 0 }
            }))
            .into_response());
        }
    }

    let all_published = Article::query()
        .filter(Article::status.eq("published"))
        .with((Article::category, Article::author, Article::tags))
        .order_by(Article::published_at.desc())
        .order_by(Article::id.desc())
        .get()
        .await?;

    let search_lower = query
        .q
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());
    let lang_filter = query
        .language
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let filtered: Vec<Article> = all_published
        .into_iter()
        .filter(|a| {
            if let Some(cid) = cat_id_filter {
                if a.category_id != cid {
                    return false;
                }
            }
            if let Some(aid) = query.author_id {
                if a.author_id != aid {
                    return false;
                }
            }
            if let Some(lang) = lang_filter {
                if a.language != lang {
                    return false;
                }
            }
            if let Some(ref set) = tag_article_ids {
                if !set.contains(&a.id) {
                    return false;
                }
            }
            if let Some(ref q) = search_lower {
                let hay = format!(
                    "{} {} {} {}",
                    a.title.to_lowercase(),
                    a.summary.to_lowercase(),
                    a.body.to_lowercase(),
                    a.kicker.as_deref().unwrap_or("").to_lowercase()
                );
                if !hay.contains(q) {
                    return false;
                }
            }
            true
        })
        .collect();

    let total = filtered.len();
    let offset = (page - 1) * per_page;
    let items: Vec<Article> = filtered.into_iter().skip(offset).take(per_page).collect();

    Ok(Json(json!({
        "data": items,
        "meta": {
            "page": page,
            "per_page": per_page,
            "total": total,
        }
    }))
    .into_response())
}

pub async fn show_article(mut article: Article) -> laravel::Result<Response> {
    if article.status != "published" {
        return Err(laravel::Error::new(
            404,
            std::io::Error::other("Article not found"),
        ));
    }

    let aid = article.id;
    let next_views = article.view_count + 1;
    update!(article {
        view_count: next_views,
    })
    .await?;

    let full = Article::query()
        .filter(Article::id.eq(aid))
        .with((Article::category, Article::author, Article::tags))
        .first()
        .await?
        .ok_or_else(|| laravel::Error::new(404, std::io::Error::other("Article not found")))?;

    let related = Article::query()
        .filter(
            Article::status.eq("published")
                & Article::category_id.eq(full.category_id)
                & Article::id.ne(full.id),
        )
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .limit(6)
        .get()
        .await?;

    let comments = Comment::query()
        .filter(Comment::article_id.eq(full.id) & Comment::status.eq("approved"))
        .with(Comment::user)
        .order_by(Comment::id.desc())
        .get()
        .await?;

    Ok(Json(json!({
        "article": full,
        "related": related,
        "comments": comments,
    }))
    .into_response())
}

pub async fn categories() -> laravel::Result<Response> {
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": categories })).into_response())
}

pub async fn tags() -> laravel::Result<Response> {
    let tags = Tag::query().order_by(Tag::name.asc()).get().await?;
    Ok(Json(json!({ "data": tags })).into_response())
}

pub async fn show_author(user: User) -> laravel::Result<Response> {
    let articles = Article::query()
        .filter(Article::status.eq("published") & Article::author_id.eq(user.id))
        .with((Article::category, Article::author))
        .order_by(Article::published_at.desc())
        .limit(30)
        .get()
        .await?;

    Ok(Json(json!({
        "author": user,
        "articles": articles,
    }))
    .into_response())
}

pub async fn videos() -> laravel::Result<Response> {
    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .get()
        .await?;
    Ok(Json(json!({ "data": videos })).into_response())
}

pub async fn show_video(video_item: VideoItem) -> laravel::Result<Response> {
    if !video_item.is_active {
        return Err(laravel::Error::new(
            404,
            std::io::Error::other("Video not found"),
        ));
    }
    Ok(Json(json!({ "video": video_item })).into_response())
}

pub async fn photos() -> laravel::Result<Response> {
    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .get()
        .await?;
    Ok(Json(json!({ "data": photos })).into_response())
}

pub async fn show_photo(photo_gallery: PhotoGallery) -> laravel::Result<Response> {
    if !photo_gallery.is_active {
        return Err(laravel::Error::new(
            404,
            std::io::Error::other("Photo not found"),
        ));
    }
    Ok(Json(json!({ "photo": photo_gallery })).into_response())
}

pub async fn polls() -> laravel::Result<Response> {
    let polls = Poll::query()
        .filter(Poll::is_active.eq(true))
        .order_by(Poll::id.desc())
        .get()
        .await?;
    Ok(Json(json!({ "data": polls })).into_response())
}

pub async fn vote_poll(mut poll: Poll, Valid(input): Valid<ApiVoteInput>) -> laravel::Result<Response> {
    if !poll.is_active {
        return Err(laravel::Error::new(
            400,
            std::io::Error::other("Poll is closed"),
        ));
    }
    let pid = poll.id;
    match input.option_index {
        0 => {
            let v = poll.votes_a + 1;
            update!(poll { votes_a: v }).await?;
        }
        1 => {
            let v = poll.votes_b + 1;
            update!(poll { votes_b: v }).await?;
        }
        2 if poll.option_c.is_some() => {
            let v = poll.votes_c + 1;
            update!(poll { votes_c: v }).await?;
        }
        _ => {
            return Err(laravel::Error::new(
                422,
                std::io::Error::other("Invalid option_index"),
            ));
        }
    }

    let updated = Poll::query().filter(Poll::id.eq(pid)).first().await?;
    Ok(Json(json!({ "poll": updated })).into_response())
}

pub async fn ad_impression(ad: Ad) -> laravel::Result<Response> {
    let aid = ad.id as i64;
    db::query!("UPDATE ads SET impressions = impressions + 1 WHERE id = {aid}")
        .statement()
        .await?;
    Ok(Json(json!({ "ok": true })).into_response())
}

pub async fn ad_click(ad: Ad) -> laravel::Result<Response> {
    let aid = ad.id as i64;
    db::query!("UPDATE ads SET clicks = clicks + 1 WHERE id = {aid}")
        .statement()
        .await?;
    Ok(Json(json!({ "target_url": ad.target_url })).into_response())
}

pub async fn store_comment(
    article: Article,
    valid: ValidRequest<ApiCommentInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    if article.status != "published" {
        return Err(laravel::Error::new(
            404,
            std::io::Error::other("Article not found"),
        ));
    }

    let require_approval = SiteSetting::query()
        .filter(SiteSetting::key.eq("comments_require_approval"))
        .first()
        .await?
        .map(|s| s.value == "true")
        .unwrap_or(false);

    let status = if require_approval {
        "pending".to_string()
    } else {
        "approved".to_string()
    };

    let comment = create!(Comment {
        article_id: article.id,
        user_id: user.id,
        body: valid.body.trim().to_string(),
        status: status.clone(),
    })
    .await?;

    audit::record(
        Some(user.id),
        "api.comment.created",
        "Comment",
        Some(comment.id),
        Some(&article.slug),
    )
    .await?;

    Ok((StatusCode::CREATED, Json(json!({ "comment": comment }))).into_response())
}

pub async fn destroy_comment(comment: Comment, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    let can_moderate = user.has_permission("articles.review").await?
        || user.has_permission("articles.publish").await?;
    if comment.user_id != user.id && !can_moderate {
        return Err(laravel::Error::new(403, std::io::Error::other("Forbidden")));
    }

    comment.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}
