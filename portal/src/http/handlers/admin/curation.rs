use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Article, CurationPolicy, HomepageSlot, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateSlotInput {
    #[validate(required)]
    pub section_key: String,
    pub slot_position: i32,
    pub article_id: u64,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(CurationPolicy::manage, ()).await?;

    let slots = HomepageSlot::query()
        .with(HomepageSlot::article)
        .order_by(HomepageSlot::section_key.asc())
        .order_by(HomepageSlot::slot_position.asc())
        .get()
        .await?;

    let published_articles = Article::query()
        .filter(Article::status.eq("published"))
        .with(Article::category)
        .order_by(Article::published_at.desc())
        .limit(40)
        .get()
        .await?;

    Ok(inertia::render(
        "Admin/Curation/Index",
        props! { slots, publishedArticles => published_articles },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UpdateSlotInput>,
) -> laravel::Result<Redirect> {
    user.authorize(CurationPolicy::manage, ()).await?;

    let section_key = &input.section_key;
    let pos = input.slot_position;
    let aid = input.article_id as i64;
    let uid = user.id as i64;
    let now = Timestamp::from(laravel::now());

    db::query!(
        "INSERT INTO homepage_slots (section_key, slot_position, article_id, updated_by, created_at, updated_at)
         VALUES ({section_key}, {pos}, {aid}, {uid}, {now}, {now})
         ON CONFLICT (section_key, slot_position)
         DO UPDATE SET article_id = EXCLUDED.article_id, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at"
    )
    .statement()
    .await?;

    audit::record(
        Some(user.id),
        "curation.slot_updated",
        "HomepageSlot",
        Some(input.article_id),
        Some(&format!("{section_key} #{pos}")),
    )
    .await?;

    Ok(redirect!(index).with("status", "Homepage slot updated."))
}
