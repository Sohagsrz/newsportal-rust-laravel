use laravel::auth::policy;
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Article, User};

#[model]
pub struct Comment {
    pub id: u64,
    pub article_id: u64,
    pub user_id: u64,
    pub body: String,
    #[default]
    pub status: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub article: BelongsTo<Article>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}

pub struct CommentPolicy;

#[policy]
impl CommentPolicy {
    pub async fn moderate(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("articles.review").await?
            || user.has_permission("articles.publish").await?)
    }

    pub async fn delete(user: &User, comment: &Comment) -> laravel::Result<bool> {
        if comment.user_id == user.id {
            return Ok(true);
        }
        Self::moderate(user).await
    }
}

#[model]
pub struct MenuItem {
    pub id: u64,
    #[default]
    pub location: String,
    pub label_bn: String,
    pub label_en: String,
    pub url: String,
    #[default]
    pub sort_order: i32,
    #[default]
    pub is_active: bool,
    #[default]
    pub open_in_new_tab: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct MenuPolicy;

#[policy]
impl MenuPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("curation.manage").await?
            || user.has_permission("categories.manage").await?)
    }
}

#[model]
pub struct SiteSetting {
    pub id: u64,
    pub key: String,
    pub value: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct SettingPolicy;

#[policy]
impl SettingPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("users.manage").await?
            || user.has_permission("curation.manage").await?)
    }
}
