use laravel::auth::policy;
use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::User;

#[model(table = "video_items")]
pub struct VideoItem {
    pub id: u64,
    pub title: String,
    pub title_en: Option<String>,
    pub video_url: String,
    pub thumbnail_url: String,
    pub duration: Option<String>,
    #[default]
    pub sort_order: i32,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "photo_galleries")]
pub struct PhotoGallery {
    pub id: u64,
    pub title: String,
    pub title_en: Option<String>,
    pub image_url: String,
    pub caption: Option<String>,
    pub photographer: Option<String>,
    #[default]
    pub sort_order: i32,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Poll {
    pub id: u64,
    pub question: String,
    pub question_en: Option<String>,
    pub option_a: String,
    pub option_b: String,
    pub option_c: Option<String>,
    #[default]
    pub votes_a: i32,
    #[default]
    pub votes_b: i32,
    #[default]
    pub votes_c: i32,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct MediaPollPolicy;

#[policy]
impl MediaPollPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("curation.manage").await?
            || user.has_permission("articles.publish").await?)
    }
}
