use laravel::auth::policy;
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Article, User};

#[model]
pub struct HomepageSlot {
    pub id: u64,
    pub section_key: String,
    pub slot_position: i32,
    pub article_id: u64,
    pub updated_by: Option<u64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub article: BelongsTo<Article>,
}

#[model(table = "breaking_news")]
pub struct BreakingNews {
    pub id: u64,
    pub headline: String,
    pub article_id: Option<u64>,
    #[default]
    pub priority: i32,
    #[default]
    pub is_active: bool,
    pub expires_at: Option<Timestamp>,
    pub created_by: u64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub article: BelongsTo<Option<Article>>,
}

#[model]
pub struct AuditLog {
    pub id: u64,
    pub user_id: Option<u64>,
    pub action: String,
    pub subject_type: String,
    pub subject_id: Option<u64>,
    pub details: Option<String>,
    pub created_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

pub struct CurationPolicy;

#[policy]
impl CurationPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        user.has_permission("curation.manage").await
    }
}

pub struct BreakingNewsPolicy;

#[policy]
impl BreakingNewsPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        user.has_permission("breaking.manage").await
    }
}

pub struct AuditLogPolicy;

#[policy]
impl AuditLogPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.has_permission("audit.view").await
    }
}
