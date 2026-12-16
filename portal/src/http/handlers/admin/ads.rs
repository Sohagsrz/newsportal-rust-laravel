use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Ad, AdPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct AdInput {
    #[validate(required, max_length(255))]
    pub title: String,
    pub advertiser: Option<String>,
    #[validate(required)]
    pub placement: String,
    #[validate(required)]
    pub ad_type: String,
    pub image_url: Option<String>,
    pub target_url: Option<String>,
    pub html_code: Option<String>,
    pub starts_at: Option<String>,
    pub ends_at: Option<String>,
    #[serde(default = "default_priority")]
    pub priority: i32,
    #[serde(default = "default_true")]
    pub is_active: bool,
}

fn default_priority() -> i32 {
    1
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(AdPolicy::manage, ()).await?;

    let ads = Ad::query()
        .order_by(Ad::priority.desc())
        .order_by(Ad::id.desc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Ads/Index", props! { ads }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<AdInput>,
) -> laravel::Result<Redirect> {
    user.authorize(AdPolicy::manage, ()).await?;

    let now = Timestamp::from(laravel::now());
    let title = &input.title;
    let advertiser = input.advertiser.as_deref().unwrap_or("");
    let placement = &input.placement;
    let ad_type = &input.ad_type;
    let image_url = input.image_url.as_deref().unwrap_or("");
    let target_url = input.target_url.as_deref().unwrap_or("");
    let html_code = input.html_code.as_deref().unwrap_or("");
    let starts_at = input.starts_at.as_deref().unwrap_or("");
    let ends_at = input.ends_at.as_deref().unwrap_or("");
    let priority = input.priority;
    let is_active = input.is_active;

    let row = db::query!(
        "INSERT INTO ads (title, advertiser, placement, ad_type, image_url, target_url, html_code, starts_at, ends_at, priority, is_active, created_at, updated_at)
         VALUES (
            {title},
            NULLIF({advertiser}, ''),
            {placement},
            {ad_type},
            NULLIF({image_url}, ''),
            NULLIF({target_url}, ''),
            NULLIF({html_code}, ''),
            NULLIF({starts_at}, '')::timestamptz,
            NULLIF({ends_at}, '')::timestamptz,
            {priority},
            {is_active},
            {now},
            {now}
         )
         RETURNING id"
    )
    .select_one()
    .await?
    .expect("inserted ad");

    let id: i64 = row.try_get("id")?;
    audit::record(
        Some(user.id),
        "ad.created",
        "Ad",
        Some(id as u64),
        Some(title),
    )
    .await?;

    Ok(redirect!(index).with("status", "Ad campaign created."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    ad: Ad,
    Valid(input): Valid<AdInput>,
) -> laravel::Result<Redirect> {
    user.authorize(AdPolicy::manage, ()).await?;

    let aid = ad.id as i64;
    let now = Timestamp::from(laravel::now());
    let title = &input.title;
    let advertiser = input.advertiser.as_deref().unwrap_or("");
    let placement = &input.placement;
    let ad_type = &input.ad_type;
    let image_url = input.image_url.as_deref().unwrap_or("");
    let target_url = input.target_url.as_deref().unwrap_or("");
    let html_code = input.html_code.as_deref().unwrap_or("");
    let starts_at = input.starts_at.as_deref().unwrap_or("");
    let ends_at = input.ends_at.as_deref().unwrap_or("");
    let priority = input.priority;
    let is_active = input.is_active;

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

    audit::record(Some(user.id), "ad.updated", "Ad", Some(ad.id), Some(title)).await?;

    Ok(redirect!(index).with("status", "Ad campaign updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    ad: Ad,
) -> laravel::Result<Redirect> {
    user.authorize(AdPolicy::manage, ()).await?;

    let id = ad.id;
    let title = ad.title.clone();
    ad.delete().await?;

    audit::record(Some(user.id), "ad.deleted", "Ad", Some(id), Some(&title)).await?;

    Ok(redirect!(index).with("status", "Ad campaign deleted."))
}
