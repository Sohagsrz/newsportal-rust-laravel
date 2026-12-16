use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{MediaPollPolicy, PhotoGallery, User};

#[laravel::input]
#[validate(authenticated)]
pub struct PhotoInput {
    #[validate(required, max_length(255))]
    pub title: String,
    pub title_en: Option<String>,
    #[validate(required, max_length(500))]
    pub image_url: String,
    pub caption: Option<String>,
    pub photographer: Option<String>,
    #[serde(default)]
    pub sort_order: i32,
    #[serde(default = "default_true")]
    pub is_active: bool,
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let photos = PhotoGallery::query()
        .order_by(PhotoGallery::sort_order.asc())
        .order_by(PhotoGallery::id.desc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Photos/Index", props! { photos }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<PhotoInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let photo = create!(PhotoGallery {
        title: input.title,
        title_en: input.title_en,
        image_url: input.image_url,
        caption: input.caption,
        photographer: input.photographer,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "photo.created",
        "PhotoGallery",
        Some(photo.id),
        Some(&photo.title),
    )
    .await?;

    Ok(redirect!(index).with("status", "Photo added to gallery."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut photo: PhotoGallery,
    Valid(input): Valid<PhotoInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    update!(photo {
        title: input.title,
        title_en: input.title_en,
        image_url: input.image_url,
        caption: input.caption,
        photographer: input.photographer,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    Ok(redirect!(index).with("status", "Photo updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    photo: PhotoGallery,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    photo.delete().await?;
    Ok(redirect!(index).with("status", "Photo removed."))
}
