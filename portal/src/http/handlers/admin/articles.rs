use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::{audit, workflow};
use crate::models::{Article, ArticlePolicy, Category, Tag, User};

#[laravel::query]
pub struct ArticleFilters {
    pub status: Option<String>,
    pub q: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ArticleInput {
    #[validate(required, max_length(255))]
    pub title: String,
    pub subtitle: Option<String>,
    pub kicker: Option<String>,
    #[validate(required, max_length(255))]
    pub slug: String,
    #[validate(required)]
    pub summary: String,
    #[validate(required)]
    pub body: String,
    #[validate(required)]
    pub category_id: u64,
    #[serde(default = "default_language")]
    pub language: String,
    pub featured_image: Option<String>,
    pub image_caption: Option<String>,
    pub image_credit: Option<String>,
    #[serde(default)]
    pub is_breaking: bool,
    #[serde(default)]
    pub is_featured: bool,
    #[serde(default)]
    pub tag_ids: Vec<u64>,
}

fn default_language() -> String {
    "bn".to_string()
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<ArticleFilters>,
) -> laravel::Result<Page> {
    user.authorize(ArticlePolicy::view_any, ()).await?;

    let can_edit_any = user.has_permission("articles.edit_any").await?;

    let mut query = Article::query()
        .with((Article::category, Article::author))
        .order_by(Article::updated_at.desc())
        .order_by(Article::id.desc());

    if !can_edit_any {
        query = query.filter(Article::author_id.eq(user.id));
    }

    if let Some(ref status) = filters.status {
        if !status.is_empty() && status != "all" {
            query = query.filter(Article::status.eq(status));
        }
    }

    if let Some(ref q) = filters.q {
        let trimmed = q.trim();
        if !trimmed.is_empty() {
            let pattern = format!("%{trimmed}%");
            query = query.filter(Article::title.like(&pattern));
        }
    }

    let articles = query.limit(50).get().await?;

    Ok(inertia::render(
        "Admin/Articles/Index",
        props! {
            articles => articles,
            filters => serde_json::json!({
                "status": filters.status.unwrap_or_else(|| "all".to_string()),
                "q": filters.q.unwrap_or_default(),
            }),
        },
    ))
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(ArticlePolicy::create, ()).await?;

    let categories = Category::query()
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let tags = Tag::query().order_by(Tag::name.asc()).get().await?;

    Ok(inertia::render(
        "Admin/Articles/Editor",
        props! {
            article => Option::<Article>::None,
            categories => categories,
            tags => tags,
        },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<ArticleInput>,
) -> laravel::Result<Redirect> {
    user.authorize(ArticlePolicy::create, ()).await?;

    let language = if input.language.is_empty() {
        "bn".to_string()
    } else {
        input.language
    };

    let article = create!(Article {
        title: input.title,
        subtitle: input.subtitle,
        kicker: input.kicker,
        slug: input.slug,
        summary: input.summary,
        body: input.body,
        status: "draft".to_string(),
        language,
        featured_image: input.featured_image,
        image_caption: input.image_caption,
        image_credit: input.image_credit,
        is_breaking: input.is_breaking,
        is_featured: input.is_featured,
        author_id: user.id,
        category_id: input.category_id,
    })
    .await?;

    let aid = article.id as i64;
    for tid in &input.tag_ids {
        let tid_i64 = *tid as i64;
        db::query!(
            "INSERT INTO article_tag (article_id, tag_id) VALUES ({aid}, {tid_i64}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    workflow::save_revision(&article, user.id, Some("Initial draft")).await?;
    audit::record(
        Some(user.id),
        "article.created",
        "Article",
        Some(article.id),
        Some(&article.title),
    )
    .await?;

    Ok(redirect!(edit, &article).with("status", "Article draft created."))
}

pub async fn edit(
    Authenticated(user): Authenticated<User>,
    article: Article,
) -> laravel::Result<Page> {
    user.authorize(ArticlePolicy::update, &article).await?;

    let full_article = Article::query()
        .with((Article::category, Article::author, Article::tags, Article::revisions))
        .find_or_fail(article.id)
        .await?;

    let categories = Category::query()
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let tags = Tag::query().order_by(Tag::name.asc()).get().await?;

    Ok(inertia::render(
        "Admin/Articles/Editor",
        props! {
            article => Some(full_article),
            categories => categories,
            tags => tags,
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut article: Article,
    Valid(input): Valid<ArticleInput>,
) -> laravel::Result<Redirect> {
    user.authorize(ArticlePolicy::update, &article).await?;

    let language = if input.language.is_empty() {
        article.language.clone()
    } else {
        input.language
    };

    update!(article {
        title: input.title,
        subtitle: input.subtitle,
        kicker: input.kicker,
        slug: input.slug,
        summary: input.summary,
        body: input.body,
        language,
        featured_image: input.featured_image,
        image_caption: input.image_caption,
        image_credit: input.image_credit,
        is_breaking: input.is_breaking,
        is_featured: input.is_featured,
        category_id: input.category_id,
    })
    .await?;

    let aid = article.id as i64;
    db::query!("DELETE FROM article_tag WHERE article_id = {aid}")
        .statement()
        .await?;
    for tid in &input.tag_ids {
        let tid_i64 = *tid as i64;
        db::query!(
            "INSERT INTO article_tag (article_id, tag_id) VALUES ({aid}, {tid_i64}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    workflow::save_revision(&article, user.id, Some("Edited content")).await?;
    audit::record(
        Some(user.id),
        "article.updated",
        "Article",
        Some(article.id),
        Some(&article.title),
    )
    .await?;

    Ok(redirect!(edit, &article).with("status", "Article updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    article: Article,
) -> laravel::Result<Redirect> {
    user.authorize(ArticlePolicy::delete, &article).await?;

    let id = article.id;
    let title = article.title.clone();
    article.delete().await?;

    audit::record(
        Some(user.id),
        "article.deleted",
        "Article",
        Some(id),
        Some(&title),
    )
    .await?;

    Ok(redirect!(index).with("status", "Article deleted."))
}
