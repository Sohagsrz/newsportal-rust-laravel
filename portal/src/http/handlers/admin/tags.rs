use laravel::auth::Authenticated;
use laravel::http::{IntoResponse, Json, Response};
use laravel::inertia::{self, props, Page};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::{Valid, ValidRequest};
use serde_json::json;

use crate::actions::audit;
use crate::models::{CategoryPolicy, Tag, User};

#[laravel::input]
#[validate(authenticated)]
pub struct TagInput {
    #[validate(required, max_length(80))]
    pub name: String,
    pub slug: Option<String>,
}

fn make_slug(name: &str, custom: Option<&str>) -> String {
    if let Some(s) = custom {
        let trimmed = s.trim();
        if !trimmed.is_empty() {
            return trimmed.to_string();
        }
    }
    let ascii: String = name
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
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    let tags = Tag::query().order_by(Tag::name.asc()).get().await?;
    Ok(inertia::render("Admin/Tags/Index", props! { tags }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    valid: ValidRequest<TagInput>,
) -> laravel::Result<Response> {
    let can_create = user.has_permission("articles.create").await?
        || user.has_permission("categories.manage").await?;
    if !can_create {
        return Err(laravel::Error::new(403, std::io::Error::other("Forbidden")));
    }

    let trimmed_name = valid.name.trim().to_string();
    if let Some(existing) = Tag::query()
        .filter(Tag::name.eq(&trimmed_name))
        .first()
        .await?
    {
        if valid.request().expects_json() {
            return Ok(Json(json!({ "tag": existing })).into_response());
        }
        return Ok(redirect!(index).with("status", "Tag already exists.").into_response());
    }

    let slug = make_slug(&trimmed_name, valid.slug.as_deref());
    let tag = create!(Tag {
        name: trimmed_name,
        slug,
    })
    .await?;

    audit::record(
        Some(user.id),
        "tag.created",
        "Tag",
        Some(tag.id),
        Some(&tag.name),
    )
    .await?;

    if valid.request().expects_json() {
        return Ok(Json(json!({ "tag": tag })).into_response());
    }

    Ok(redirect!(index).with("status", "Tag created.").into_response())
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut tag: Tag,
    Valid(input): Valid<TagInput>,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    let slug = make_slug(&input.name, input.slug.as_deref());
    update!(tag {
        name: input.name.trim().to_string(),
        slug,
    })
    .await?;

    Ok(redirect!(index).with("status", "Tag updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    tag: Tag,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    tag.delete().await?;
    Ok(redirect!(index).with("status", "Tag deleted."))
}
