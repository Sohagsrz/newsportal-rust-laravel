use laravel::auth::policy;
use laravel::model::{BelongsToMany, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Role {
    pub id: u64,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many(
        table = "role_has_permissions",
        foreign_join_key = "role_id",
        related_join_key = "permission_id"
    )]
    pub permissions: BelongsToMany<Permission>,
}

#[model]
pub struct Permission {
    pub id: u64,
    pub name: String,
    pub slug: String,
    pub group_name: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct RolePolicy;

#[policy]
impl RolePolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        user.has_permission("roles.manage").await
    }
}
