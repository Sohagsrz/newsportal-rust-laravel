use laravel::auth::policy;
use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Ad {
    pub id: u64,
    pub title: String,
    pub advertiser: Option<String>,
    pub placement: String,
    #[default]
    pub ad_type: String,
    pub image_url: Option<String>,
    pub target_url: Option<String>,
    pub html_code: Option<String>,
    pub starts_at: Option<Timestamp>,
    pub ends_at: Option<Timestamp>,
    #[default]
    pub priority: i32,
    #[default]
    pub impressions: i64,
    #[default]
    pub clicks: i64,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct AdPolicy;

#[policy]
impl AdPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("curation.manage").await?
            || user.has_permission("users.manage").await?)
    }
}
