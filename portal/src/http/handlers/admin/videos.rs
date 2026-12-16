use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{MediaPollPolicy, User, VideoItem};

#[laravel::input]
#[validate(authenticated)]
pub struct VideoInput {
    #[validate(required, max_length(255))]
    pub title: String,
    pub title_en: Option<String>,
    #[validate(required, max_length(500))]
    pub video_url: String,
    #[validate(required, max_length(500))]
    pub thumbnail_url: String,
    pub duration: Option<String>,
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

    let videos = VideoItem::query()
        .order_by(VideoItem::sort_order.asc())
        .order_by(VideoItem::id.desc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Videos/Index", props! { videos }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<VideoInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let video = create!(VideoItem {
        title: input.title,
        title_en: input.title_en,
        video_url: input.video_url,
        thumbnail_url: input.thumbnail_url,
        duration: input.duration,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "video.created",
        "VideoItem",
        Some(video.id),
        Some(&video.title),
    )
    .await?;

    Ok(redirect!(index).with("status", "Video added to gallery."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut video: VideoItem,
    Valid(input): Valid<VideoInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    update!(video {
        title: input.title,
        title_en: input.title_en,
        video_url: input.video_url,
        thumbnail_url: input.thumbnail_url,
        duration: input.duration,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    Ok(redirect!(index).with("status", "Video updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    video: VideoItem,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    video.delete().await?;
    Ok(redirect!(index).with("status", "Video removed."))
}
