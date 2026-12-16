use std::collections::HashMap;

use laravel::db;
use laravel::hash::Password;
use laravel::http::{Json, Response};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::ValidRequest;
use serde_json::json;

use crate::actions::audit;
use crate::http::handlers::admin::ads::AdInput;
use crate::http::handlers::admin::article_workflow::WorkflowTransitionInput;
use crate::http::handlers::admin::articles::ArticleInput;
use crate::http::handlers::admin::breaking::BreakingInput;
use crate::http::handlers::admin::categories::CategoryInput;
use crate::http::handlers::admin::comments::ModerateCommentInput;
use crate::http::handlers::admin::menus::{MenuItemInput, ReorderMenuInput};
use crate::http::handlers::admin::photos::PhotoInput;
use crate::http::handlers::admin::polls::PollInput;
use crate::http::handlers::admin::settings::UpdateSettingsInput;
use crate::http::handlers::admin::tags::TagInput;
use crate::http::handlers::admin::videos::VideoInput;
use crate::http::handlers::api::auth::{bearer_user, require_permission};
use crate::models::{
    Ad, AdPolicy, Article, ArticlePolicy, ArticleRevision, BreakingNews, BreakingNewsPolicy,
    Category, CategoryPolicy, Comment, CurationPolicy, HomepageSlot, MenuItem, PhotoGallery, Poll,
    Role, RolePolicy, SettingPolicy, SiteSetting, Tag, User, UserPolicy, VideoItem,
};

#[laravel::input]
#[validate(anyone)]
pub struct ApiCreateUserInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
    #[validate(required, min_length(8))]
    pub password: Password,
    pub designation: Option<String>,
    pub bio: Option<String>,
    #[serde(default)]
    pub role_ids: Vec<u64>,
    pub role_id: Option<u64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ApiUpdateUserInput {
    #[validate(required, max_length(120))]
    pub name: String,
    pub designation: Option<String>,
    pub bio: Option<String>,
    #[serde(default = "default_true")]
    pub is_active: bool,
    #[serde(default)]
    pub role_ids: Vec<u64>,
    pub role_id: Option<u64>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ApiCurationInput {
    pub lead_article_id: Option<u64>,
    #[serde(default)]
    pub secondary_article_ids: Vec<u64>,
}

fn default_true() -> bool {
    true
}

pub async fn dashboard(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.create").await?;

    let total_articles = Article::query().count().await?;
    let published_articles = Article::query()
        .filter(Article::status.eq("published"))
        .count()
        .await?;
    let pending_review = Article::query()
        .filter(Article::status.eq("pending_review"))
        .count()
        .await?;
    let total_users = User::query().count().await?;
    let total_categories = Category::query().count().await?;
    let total_tags = Tag::query().count().await?;
    let pending_comments = Comment::query()
        .filter(Comment::status.eq("pending"))
        .count()
        .await?;

    Ok(Json(json!({
        "stats": {
            "total_articles": total_articles,
            "published_articles": published_articles,
            "pending_review": pending_review,
            "total_users": total_users,
            "total_categories": total_categories,
            "total_tags": total_tags,
            "pending_comments": pending_comments,
        }
    }))
    .into_response())
}

// ── Articles ────────────────────────────────────────────────────────────────

pub async fn articles_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.create").await?;

    let articles = Article::query()
        .with((Article::category, Article::author, Article::tags))
        .order_by(Article::id.desc())
        .limit(100)
        .get()
        .await?;

    Ok(Json(json!({ "data": articles })).into_response())
}

pub async fn articles_show(article: Article, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.create").await?;

    let full = Article::query()
        .filter(Article::id.eq(article.id))
        .with((
            Article::category,
            Article::author,
            Article::tags,
            Article::revisions,
        ))
        .first()
        .await?
        .unwrap_or(article);

    Ok(Json(json!({ "article": full })).into_response())
}

pub async fn articles_store(valid: ValidRequest<ArticleInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(ArticlePolicy::create, ()).await?;

    let trimmed_slug = valid.slug.trim();
    let slug = if trimmed_slug.is_empty() {
        format!("story-{}", laravel::str::random(8).to_lowercase())
    } else {
        trimmed_slug.to_string()
    };

    let article = create!(Article {
        title: valid.title.clone(),
        subtitle: valid.subtitle.clone(),
        kicker: valid.kicker.clone(),
        slug,
        summary: valid.summary.clone(),
        body: valid.body.clone(),
        status: "draft".to_string(),
        language: valid.language.clone(),
        featured_image: valid.featured_image.clone(),
        image_caption: valid.image_caption.clone(),
        image_credit: valid.image_credit.clone(),
        is_breaking: valid.is_breaking,
        is_featured: valid.is_featured,
        view_count: 0,
        author_id: user.id,
        editor_id: None::<u64>,
        category_id: valid.category_id,
        published_at: None::<Timestamp>,
    })
    .await?;

    let aid = article.id as i64;
    for tag_id in &valid.tag_ids {
        let tid = *tag_id as i64;
        db::query!(
            "INSERT INTO article_tag (article_id, tag_id) VALUES ({aid}, {tid}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    create!(ArticleRevision {
        article_id: article.id,
        user_id: user.id,
        title: article.title.clone(),
        summary: article.summary.clone(),
        body: article.body.clone(),
        status: article.status.clone(),
        note: Some("Created via Admin API".to_string()),
    })
    .await?;

    audit::record(
        Some(user.id),
        "api.article.created",
        "Article",
        Some(article.id),
        Some(&article.title),
    )
    .await?;

    Ok((StatusCode::CREATED, Json(json!({ "article": article }))).into_response())
}

pub async fn articles_update(
    mut article: Article,
    valid: ValidRequest<ArticleInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(ArticlePolicy::update, &article).await?;

    let aid_u64 = article.id;
    let trimmed_slug = valid.slug.trim();
    let next_slug = if trimmed_slug.is_empty() {
        article.slug.clone()
    } else {
        trimmed_slug.to_string()
    };
    let next_title = valid.title.clone();

    update!(article {
        title: next_title.clone(),
        subtitle: valid.subtitle.clone(),
        kicker: valid.kicker.clone(),
        slug: next_slug,
        summary: valid.summary.clone(),
        body: valid.body.clone(),
        language: valid.language.clone(),
        featured_image: valid.featured_image.clone(),
        image_caption: valid.image_caption.clone(),
        image_credit: valid.image_credit.clone(),
        is_breaking: valid.is_breaking,
        is_featured: valid.is_featured,
        category_id: valid.category_id,
    })
    .await?;

    let aid = aid_u64 as i64;
    db::query!("DELETE FROM article_tag WHERE article_id = {aid}")
        .statement()
        .await?;
    for tag_id in &valid.tag_ids {
        let tid = *tag_id as i64;
        db::query!(
            "INSERT INTO article_tag (article_id, tag_id) VALUES ({aid}, {tid}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    audit::record(
        Some(user.id),
        "api.article.updated",
        "Article",
        Some(aid_u64),
        Some(&next_title),
    )
    .await?;

    let updated = Article::query()
        .filter(Article::id.eq(aid_u64))
        .with((Article::category, Article::author, Article::tags))
        .first()
        .await?;

    Ok(Json(json!({ "article": updated })).into_response())
}

pub async fn articles_destroy(article: Article, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(ArticlePolicy::delete, &article).await?;
    let id = article.id;
    let title = article.title.clone();
    article.delete().await?;
    audit::record(
        Some(user.id),
        "api.article.deleted",
        "Article",
        Some(id),
        Some(&title),
    )
    .await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

pub async fn articles_workflow(
    mut article: Article,
    valid: ValidRequest<WorkflowTransitionInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    let target = valid.status.as_str();

    match target {
        "pending_review" => user.authorize(ArticlePolicy::submit, &article).await?,
        "approved" | "changes_requested" => user.authorize(ArticlePolicy::review, &article).await?,
        "published" | "archived" => user.authorize(ArticlePolicy::publish, &article).await?,
        _ => {
            return Err(laravel::Error::new(
                422,
                std::io::Error::other("Invalid workflow status"),
            ));
        }
    }

    let aid = article.id;
    let title = article.title.clone();
    let summary = article.summary.clone();
    let body = article.body.clone();
    let published_at = if target == "published" && article.published_at.is_none() {
        Some(Timestamp::from(laravel::now()))
    } else {
        article.published_at
    };

    update!(article {
        status: target.to_string(),
        editor_id: Some(user.id),
        published_at,
    })
    .await?;

    create!(ArticleRevision {
        article_id: aid,
        user_id: user.id,
        title,
        summary,
        body,
        status: target.to_string(),
        note: valid.note.clone(),
    })
    .await?;

    audit::record(
        Some(user.id),
        &format!("api.article.{target}"),
        "Article",
        Some(aid),
        valid.note.as_deref(),
    )
    .await?;

    let updated = Article::query().filter(Article::id.eq(aid)).first().await?;
    Ok(Json(json!({ "article": updated })).into_response())
}

// ── Categories ──────────────────────────────────────────────────────────────

pub async fn categories_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    let categories = Category::query()
        .order_by(Category::sort_order.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": categories })).into_response())
}

pub async fn categories_store(valid: ValidRequest<CategoryInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    let category = create!(Category {
        name: valid.name.clone(),
        name_bn: valid.name_bn.clone(),
        slug: valid.slug.clone(),
        description: valid.description.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "category": category }))).into_response())
}

pub async fn categories_update(
    mut category: Category,
    valid: ValidRequest<CategoryInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    let cid = category.id;
    update!(category {
        name: valid.name.clone(),
        name_bn: valid.name_bn.clone(),
        slug: valid.slug.clone(),
        description: valid.description.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    let updated = Category::query().filter(Category::id.eq(cid)).first().await?;
    Ok(Json(json!({ "category": updated })).into_response())
}

pub async fn categories_destroy(category: Category, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    category.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Tags ────────────────────────────────────────────────────────────────────

pub async fn tags_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.create").await?;
    let tags = Tag::query().order_by(Tag::name.asc()).get().await?;
    Ok(Json(json!({ "data": tags })).into_response())
}

pub async fn tags_store(valid: ValidRequest<TagInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    let can_create = user.has_permission("articles.create").await?
        || user.has_permission("categories.manage").await?;
    if !can_create {
        return Err(laravel::Error::new(403, std::io::Error::other("Forbidden")));
    }

    let trimmed = valid.name.trim().to_string();
    if let Some(existing) = Tag::query().filter(Tag::name.eq(&trimmed)).first().await? {
        return Ok(Json(json!({ "tag": existing })).into_response());
    }

    let slug = valid
        .slug
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| {
            let ascii: String = trimmed
                .to_lowercase()
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
                .collect();
            let collapsed = ascii
                .split('-')
                .filter(|s| !s.is_empty())
                .collect::<Vec<_>>()
                .join("-");
            if collapsed.is_empty() {
                format!("tag-{}", laravel::str::random(6).to_lowercase())
            } else {
                collapsed
            }
        });

    let tag = create!(Tag {
        name: trimmed,
        slug,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "tag": tag }))).into_response())
}

pub async fn tags_update(mut tag: Tag, valid: ValidRequest<TagInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    let tid = tag.id;
    let slug = valid
        .slug
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| tag.slug.clone());
    update!(tag {
        name: valid.name.trim().to_string(),
        slug,
    })
    .await?;
    let updated = Tag::query().filter(Tag::id.eq(tid)).first().await?;
    Ok(Json(json!({ "tag": updated })).into_response())
}

pub async fn tags_destroy(tag: Tag, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CategoryPolicy::manage, ()).await?;
    tag.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Videos ──────────────────────────────────────────────────────────────────

pub async fn videos_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let videos = VideoItem::query().order_by(VideoItem::id.desc()).get().await?;
    Ok(Json(json!({ "data": videos })).into_response())
}

pub async fn videos_store(valid: ValidRequest<VideoInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let video = create!(VideoItem {
        title: valid.title.clone(),
        title_en: valid.title_en.clone(),
        video_url: valid.video_url.clone(),
        thumbnail_url: valid.thumbnail_url.clone(),
        duration: valid.duration.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "video": video }))).into_response())
}

pub async fn videos_update(
    mut video_item: VideoItem,
    valid: ValidRequest<VideoInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let vid = video_item.id;
    update!(video_item {
        title: valid.title.clone(),
        title_en: valid.title_en.clone(),
        video_url: valid.video_url.clone(),
        thumbnail_url: valid.thumbnail_url.clone(),
        duration: valid.duration.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    let updated = VideoItem::query().filter(VideoItem::id.eq(vid)).first().await?;
    Ok(Json(json!({ "video": updated })).into_response())
}

pub async fn videos_destroy(video_item: VideoItem, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    video_item.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Photos ──────────────────────────────────────────────────────────────────

pub async fn photos_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let photos = PhotoGallery::query()
        .order_by(PhotoGallery::id.desc())
        .get()
        .await?;
    Ok(Json(json!({ "data": photos })).into_response())
}

pub async fn photos_store(valid: ValidRequest<PhotoInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let photo = create!(PhotoGallery {
        title: valid.title.clone(),
        title_en: valid.title_en.clone(),
        image_url: valid.image_url.clone(),
        caption: valid.caption.clone(),
        photographer: valid.photographer.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "photo": photo }))).into_response())
}

pub async fn photos_update(
    mut photo_gallery: PhotoGallery,
    valid: ValidRequest<PhotoInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let pid = photo_gallery.id;
    update!(photo_gallery {
        title: valid.title.clone(),
        title_en: valid.title_en.clone(),
        image_url: valid.image_url.clone(),
        caption: valid.caption.clone(),
        photographer: valid.photographer.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    let updated = PhotoGallery::query()
        .filter(PhotoGallery::id.eq(pid))
        .first()
        .await?;
    Ok(Json(json!({ "photo": updated })).into_response())
}

pub async fn photos_destroy(
    photo_gallery: PhotoGallery,
    request: Request,
) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    photo_gallery.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Polls ───────────────────────────────────────────────────────────────────

pub async fn polls_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let polls = Poll::query().order_by(Poll::id.desc()).get().await?;
    Ok(Json(json!({ "data": polls })).into_response())
}

pub async fn polls_store(valid: ValidRequest<PollInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let poll = create!(Poll {
        question: valid.question.clone(),
        question_en: valid.question_en.clone(),
        option_a: valid.option_a.clone(),
        option_b: valid.option_b.clone(),
        option_c: valid.option_c.clone(),
        votes_a: 0,
        votes_b: 0,
        votes_c: 0,
        is_active: valid.is_active,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "poll": poll }))).into_response())
}

pub async fn polls_update(mut poll: Poll, valid: ValidRequest<PollInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let pid = poll.id;
    update!(poll {
        question: valid.question.clone(),
        question_en: valid.question_en.clone(),
        option_a: valid.option_a.clone(),
        option_b: valid.option_b.clone(),
        option_c: valid.option_c.clone(),
        is_active: valid.is_active,
    })
    .await?;
    let updated = Poll::query().filter(Poll::id.eq(pid)).first().await?;
    Ok(Json(json!({ "poll": updated })).into_response())
}

pub async fn polls_destroy(poll: Poll, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    poll.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Breaking News ───────────────────────────────────────────────────────────

pub async fn breaking_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(BreakingNewsPolicy::manage, ()).await?;
    let items = BreakingNews::query()
        .order_by(BreakingNews::priority.desc())
        .get()
        .await?;
    Ok(Json(json!({ "data": items })).into_response())
}

pub async fn breaking_store(valid: ValidRequest<BreakingInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(BreakingNewsPolicy::manage, ()).await?;
    let item = create!(BreakingNews {
        headline: valid.headline.clone(),
        article_id: valid.article_id,
        priority: valid.priority,
        is_active: valid.is_active,
        created_by: user.id,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "breaking": item }))).into_response())
}

pub async fn breaking_update(
    mut breaking_news: BreakingNews,
    valid: ValidRequest<BreakingInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(BreakingNewsPolicy::manage, ()).await?;
    let bid = breaking_news.id;
    update!(breaking_news {
        headline: valid.headline.clone(),
        article_id: valid.article_id,
        priority: valid.priority,
        is_active: valid.is_active,
    })
    .await?;
    let updated = BreakingNews::query()
        .filter(BreakingNews::id.eq(bid))
        .first()
        .await?;
    Ok(Json(json!({ "breaking": updated })).into_response())
}

pub async fn breaking_destroy(
    breaking_news: BreakingNews,
    request: Request,
) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(BreakingNewsPolicy::manage, ()).await?;
    breaking_news.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Ads Manager ─────────────────────────────────────────────────────────────

pub async fn ads_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(AdPolicy::manage, ()).await?;
    let ads = Ad::query().order_by(Ad::priority.desc()).get().await?;
    Ok(Json(json!({ "data": ads })).into_response())
}

pub async fn ads_store(valid: ValidRequest<AdInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(AdPolicy::manage, ()).await?;

    let now = Timestamp::from(laravel::now());
    let title = &valid.title;
    let advertiser = valid.advertiser.as_deref().unwrap_or("");
    let placement = &valid.placement;
    let ad_type = &valid.ad_type;
    let image_url = valid.image_url.as_deref().unwrap_or("");
    let target_url = valid.target_url.as_deref().unwrap_or("");
    let html_code = valid.html_code.as_deref().unwrap_or("");
    let starts_at = valid.starts_at.as_deref().unwrap_or("");
    let ends_at = valid.ends_at.as_deref().unwrap_or("");
    let priority = valid.priority;
    let is_active = valid.is_active;

    let row = db::query!(
        "INSERT INTO ads (title, advertiser, placement, ad_type, image_url, target_url, html_code, starts_at, ends_at, priority, is_active, created_at, updated_at)
         VALUES (
            {title}, NULLIF({advertiser}, ''), {placement}, {ad_type},
            NULLIF({image_url}, ''), NULLIF({target_url}, ''), NULLIF({html_code}, ''),
            NULLIF({starts_at}, '')::timestamptz, NULLIF({ends_at}, '')::timestamptz,
            {priority}, {is_active}, {now}, {now}
         ) RETURNING id"
    )
    .select_one()
    .await?
    .expect("inserted ad");

    let id: i64 = row.try_get("id")?;
    let ad = Ad::query().filter(Ad::id.eq(id as u64)).first().await?;
    Ok((StatusCode::CREATED, Json(json!({ "ad": ad }))).into_response())
}

pub async fn ads_update(ad: Ad, valid: ValidRequest<AdInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(AdPolicy::manage, ()).await?;

    let aid = ad.id as i64;
    let now = Timestamp::from(laravel::now());
    let title = &valid.title;
    let advertiser = valid.advertiser.as_deref().unwrap_or("");
    let placement = &valid.placement;
    let ad_type = &valid.ad_type;
    let image_url = valid.image_url.as_deref().unwrap_or("");
    let target_url = valid.target_url.as_deref().unwrap_or("");
    let html_code = valid.html_code.as_deref().unwrap_or("");
    let starts_at = valid.starts_at.as_deref().unwrap_or("");
    let ends_at = valid.ends_at.as_deref().unwrap_or("");
    let priority = valid.priority;
    let is_active = valid.is_active;

    db::query!(
        "UPDATE ads SET
            title = {title},
            advertiser = NULLIF({advertiser}, ''),
            placement = {placement},
            ad_type = {ad_type},
            image_url = NULLIF({image_url}, ''),
            target_url = NULLIF({target_url}, ''),
            html_code = NULLIF({html_code}, ''),
            starts_at = NULLIF({starts_at}, '')::timestamptz,
            ends_at = NULLIF({ends_at}, '')::timestamptz,
            priority = {priority},
            is_active = {is_active},
            updated_at = {now}
         WHERE id = {aid}"
    )
    .statement()
    .await?;

    let updated = Ad::query().filter(Ad::id.eq(ad.id)).first().await?;
    Ok(Json(json!({ "ad": updated })).into_response())
}

pub async fn ads_destroy(ad: Ad, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(AdPolicy::manage, ()).await?;
    ad.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Menus ───────────────────────────────────────────────────────────────────

pub async fn menus_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let menus = MenuItem::query()
        .order_by(MenuItem::sort_order.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": menus })).into_response())
}

pub async fn menus_store(valid: ValidRequest<MenuItemInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let item = create!(MenuItem {
        label_bn: valid.label_bn.clone(),
        label_en: valid.label_en.clone(),
        url: valid.url.clone(),
        location: valid.location.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    Ok((StatusCode::CREATED, Json(json!({ "menu_item": item }))).into_response())
}

pub async fn menus_update(
    mut menu_item: MenuItem,
    valid: ValidRequest<MenuItemInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let mid = menu_item.id;
    update!(menu_item {
        label_bn: valid.label_bn.clone(),
        label_en: valid.label_en.clone(),
        url: valid.url.clone(),
        location: valid.location.clone(),
        sort_order: valid.sort_order,
        is_active: valid.is_active,
    })
    .await?;
    let updated = MenuItem::query().filter(MenuItem::id.eq(mid)).first().await?;
    Ok(Json(json!({ "menu_item": updated })).into_response())
}

pub async fn menus_reorder(valid: ValidRequest<ReorderMenuInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    for (idx, id) in valid.ids.iter().enumerate() {
        let mid = *id as i64;
        let sort_order = (idx + 1) as i32;
        db::query!("UPDATE menu_items SET sort_order = {sort_order} WHERE id = {mid}")
            .statement()
            .await?;
    }
    Ok(Json(json!({ "reordered": true })).into_response())
}

pub async fn menus_destroy(menu_item: MenuItem, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    menu_item.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Comments Moderation ─────────────────────────────────────────────────────

pub async fn comments_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.review").await?;
    let comments = Comment::query()
        .with((Comment::user, Comment::article))
        .order_by(Comment::id.desc())
        .limit(100)
        .get()
        .await?;
    Ok(Json(json!({ "data": comments })).into_response())
}

pub async fn comments_update(
    mut comment: Comment,
    valid: ValidRequest<ModerateCommentInput>,
) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    require_permission(&user, "articles.review").await?;
    let cid = comment.id;
    update!(comment {
        status: valid.status.clone(),
    })
    .await?;
    let updated = Comment::query().filter(Comment::id.eq(cid)).first().await?;
    Ok(Json(json!({ "comment": updated })).into_response())
}

pub async fn comments_destroy(comment: Comment, request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    require_permission(&user, "articles.review").await?;
    comment.delete().await?;
    Ok(Json(json!({ "deleted": true })).into_response())
}

// ── Users & Admin Creation ──────────────────────────────────────────────────

pub async fn users_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(UserPolicy::manage, ()).await?;
    let users = User::query()
        .with(User::roles)
        .order_by(User::id.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": users })).into_response())
}

pub async fn users_store(valid: ValidRequest<ApiCreateUserInput>) -> laravel::Result<Response> {
    let actor = bearer_user(valid.request()).await?;
    actor.authorize(UserPolicy::manage, ()).await?;

    let created = create!(User {
        name: valid.name.clone(),
        email: valid.email.clone(),
        email_verified_at: Some(laravel::now()),
        password: valid.password.clone(),
        designation: valid.designation.clone(),
        bio: valid.bio.clone(),
        avatar_url: None::<String>,
    })
    .await?;

    let mut roles_to_attach = valid.role_ids.clone();
    if let Some(single) = valid.role_id {
        if !roles_to_attach.contains(&single) {
            roles_to_attach.push(single);
        }
    }

    let uid = created.id as i64;
    for role_id in roles_to_attach {
        let rid = role_id as i64;
        db::query!(
            "INSERT INTO user_has_roles (user_id, role_id) VALUES ({uid}, {rid}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    let full = User::query()
        .filter(User::id.eq(created.id))
        .with(User::roles)
        .first()
        .await?
        .unwrap_or(created);

    audit::record(
        Some(actor.id),
        "api.user.created",
        "User",
        Some(full.id),
        Some(&full.email),
    )
    .await?;

    Ok((StatusCode::CREATED, Json(json!({ "user": full }))).into_response())
}

pub async fn users_update(
    mut target: User,
    valid: ValidRequest<ApiUpdateUserInput>,
) -> laravel::Result<Response> {
    let actor = bearer_user(valid.request()).await?;
    actor.authorize(UserPolicy::manage, ()).await?;

    let target_id = target.id;
    update!(target {
        name: valid.name.clone(),
        designation: valid.designation.clone(),
        bio: valid.bio.clone(),
        is_active: valid.is_active,
    })
    .await?;

    let mut roles_to_attach = valid.role_ids.clone();
    if let Some(single) = valid.role_id {
        if !roles_to_attach.contains(&single) {
            roles_to_attach.push(single);
        }
    }

    if !roles_to_attach.is_empty() {
        let uid = target_id as i64;
        db::query!("DELETE FROM user_has_roles WHERE user_id = {uid}")
            .statement()
            .await?;
        for role_id in roles_to_attach {
            let rid = role_id as i64;
            db::query!(
                "INSERT INTO user_has_roles (user_id, role_id) VALUES ({uid}, {rid}) ON CONFLICT DO NOTHING"
            )
            .statement()
            .await?;
        }
    }

    let full = User::query()
        .filter(User::id.eq(target_id))
        .with(User::roles)
        .first()
        .await?;

    Ok(Json(json!({ "user": full })).into_response())
}

pub async fn roles_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(RolePolicy::manage, ()).await?;
    let roles = Role::query()
        .with(Role::permissions)
        .order_by(Role::id.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": roles })).into_response())
}

// ── Site Settings ───────────────────────────────────────────────────────────

pub async fn settings_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(SettingPolicy::manage, ()).await?;
    let rows = SiteSetting::query().get().await?;
    let mut settings = HashMap::new();
    for row in rows {
        settings.insert(row.key, row.value);
    }
    Ok(Json(json!({ "settings": settings })).into_response())
}

pub async fn settings_update(valid: ValidRequest<UpdateSettingsInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(SettingPolicy::manage, ()).await?;

    let now = Timestamp::from(laravel::now());
    let approval_str = if valid.comments_require_approval {
        "true"
    } else {
        "false"
    };

    let pairs = [
        ("default_locale", valid.default_locale.as_str()),
        ("enabled_locales", valid.enabled_locales.as_str()),
        ("site_name_bn", valid.site_name_bn.as_str()),
        ("site_name_en", valid.site_name_en.as_str()),
        ("tagline_bn", valid.tagline_bn.as_str()),
        ("tagline_en", valid.tagline_en.as_str()),
        ("site_description_bn", valid.site_description_bn.as_str()),
        ("site_description_en", valid.site_description_en.as_str()),
        ("site_logo", valid.site_logo.as_str()),
        ("site_favicon", valid.site_favicon.as_str()),
        ("contact_email", valid.contact_email.as_str()),
        ("copyright_text", valid.copyright_text.as_str()),
        ("comments_require_approval", approval_str),
    ];

    for (key, value) in pairs {
        db::query!(
            "INSERT INTO site_settings (key, value, created_at, updated_at)
             VALUES ({key}, {value}, {now}, {now})
             ON CONFLICT (key)
             DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at"
        )
        .statement()
        .await?;
    }

    Ok(Json(json!({ "updated": true })).into_response())
}

// ── Homepage Curation ───────────────────────────────────────────────────────

pub async fn curation_index(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    user.authorize(CurationPolicy::manage, ()).await?;
    let slots = HomepageSlot::query()
        .with(HomepageSlot::article)
        .order_by(HomepageSlot::slot_position.asc())
        .get()
        .await?;
    Ok(Json(json!({ "data": slots })).into_response())
}

pub async fn curation_update(valid: ValidRequest<ApiCurationInput>) -> laravel::Result<Response> {
    let user = bearer_user(valid.request()).await?;
    user.authorize(CurationPolicy::manage, ()).await?;

    db::query!("DELETE FROM homepage_slots")
        .statement()
        .await?;

    if let Some(lead_id) = valid.lead_article_id {
        create!(HomepageSlot {
            section_key: "lead".to_string(),
            slot_position: 1,
            article_id: lead_id,
        })
        .await?;
    }

    for (idx, aid) in valid.secondary_article_ids.iter().enumerate() {
        create!(HomepageSlot {
            section_key: "secondary".to_string(),
            slot_position: (idx + 1) as i32,
            article_id: *aid,
        })
        .await?;
    }

    Ok(Json(json!({ "updated": true })).into_response())
}
