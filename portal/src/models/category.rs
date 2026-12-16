use laravel::auth::policy;
use laravel::model::{HasMany, model};
use laravel::time::Timestamp;

use crate::models::{Article, User};

#[model(route_key = "slug")]
pub struct Category {
    pub id: u64,
    pub name: String,
    pub name_bn: String,
    pub slug: String,
    pub description: Option<String>,
    #[default]
    pub sort_order: i32,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub articles: HasMany<Article>,
}

pub struct CategoryPolicy;

#[policy]
impl CategoryPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        user.has_permission("categories.manage").await
    }
}
