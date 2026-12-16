use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Article, BreakingNews, BreakingNewsPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct BreakingInput {
    #[validate(required, max_length(255))]
    pub headline: String,
    pub article_id: Option<u64>,
    #[serde(default = "default_priority")]
    pub priority: i32,
    #[serde(default = "default_true")]
    pub is_active: bool,
}

fn default_priority() -> i32 {
    5
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(BreakingNewsPolicy::manage, ()).await?;

    let items = BreakingNews::query()
        .with(BreakingNews::article)
        .order_by(BreakingNews::priority.desc())
        .order_by(BreakingNews::id.desc())
        .get()
        .await?;

    let articles = Article::query()
        .filter(Article::status.eq("published"))
        .order_by(Article::published_at.desc())
        .limit(25)
        .get()
        .await?;

    Ok(inertia::render("Admin/Breaking/Index", props! { items, articles }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<BreakingInput>,
) -> laravel::Result<Redirect> {
    user.authorize(BreakingNewsPolicy::manage, ()).await?;

    let item = create!(BreakingNews {
        headline: input.headline,
        article_id: input.article_id,
        priority: input.priority,
        is_active: input.is_active,
        expires_at: None,
        created_by: user.id,
    })
    .await?;

    audit::record(
        Some(user.id),
        "breaking.created",
        "BreakingNews",
        Some(item.id),
        Some(&item.headline),
    )
    .await?;

    Ok(redirect!(index).with("status", "Breaking news ticker item added."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut item: BreakingNews,
    Valid(input): Valid<BreakingInput>,
) -> laravel::Result<Redirect> {
    user.authorize(BreakingNewsPolicy::manage, ()).await?;

    update!(item {
        headline: input.headline,
        article_id: input.article_id,
        priority: input.priority,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "breaking.updated",
        "BreakingNews",
        Some(item.id),
        Some(&item.headline),
    )
    .await?;

    Ok(redirect!(index).with("status", "Breaking news updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    item: BreakingNews,
) -> laravel::Result<Redirect> {
    user.authorize(BreakingNewsPolicy::manage, ()).await?;

    let id = item.id;
    let headline = item.headline.clone();
    item.delete().await?;

    audit::record(
        Some(user.id),
        "breaking.deleted",
        "BreakingNews",
        Some(id),
        Some(&headline),
    )
    .await?;

    Ok(redirect!(index).with("status", "Breaking news removed."))
}
