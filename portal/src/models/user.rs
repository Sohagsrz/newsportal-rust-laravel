use laravel::auth::{Authenticatable, RememberToken, policy};
use laravel::db;
use laravel::hash::PasswordHash;
use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Role;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    pub designation: Option<String>,
    pub bio: Option<String>,
    pub avatar_url: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many(
        table = "user_has_roles",
        foreign_join_key = "user_id",
        related_join_key = "role_id"
    )]
    pub roles: BelongsToMany<Role>,
}

impl User {
    pub async fn role_slugs(&self) -> laravel::Result<Vec<String>> {
        let user_id = self.id as i64;
        let rows = db::query!(
            "SELECT r.slug FROM roles r
             INNER JOIN user_has_roles uhr ON uhr.role_id = r.id
             WHERE uhr.user_id = {user_id}
             ORDER BY r.id ASC"
        )
        .select()
        .await?;

        rows.into_iter().map(|row| row.try_get("slug")).collect()
    }

    pub async fn permission_slugs(&self) -> laravel::Result<Vec<String>> {
        let user_id = self.id as i64;
        let rows = db::query!(
            "SELECT DISTINCT p.slug FROM permissions p
             INNER JOIN role_has_permissions rhp ON rhp.permission_id = p.id
             INNER JOIN user_has_roles uhr ON uhr.role_id = rhp.role_id
             WHERE uhr.user_id = {user_id}
             ORDER BY p.slug ASC"
        )
        .select()
        .await?;

        rows.into_iter().map(|row| row.try_get("slug")).collect()
    }

    pub async fn has_role(&self, slug: &str) -> laravel::Result<bool> {
        let user_id = self.id as i64;
        let exists = db::query!(
            "SELECT 1::bigint AS found FROM user_has_roles uhr
             INNER JOIN roles r ON r.id = uhr.role_id
             WHERE uhr.user_id = {user_id} AND r.slug = {slug}
             LIMIT 1"
        )
        .select_one()
        .await?;

        Ok(exists.is_some())
    }

    pub async fn has_permission(&self, slug: &str) -> laravel::Result<bool> {
        if self.has_role("super_admin").await? {
            return Ok(true);
        }

        let user_id = self.id as i64;
        let exists = db::query!(
            "SELECT 1::bigint AS found FROM permissions p
             INNER JOIN role_has_permissions rhp ON rhp.permission_id = p.id
             INNER JOIN user_has_roles uhr ON uhr.role_id = rhp.role_id
             WHERE uhr.user_id = {user_id} AND p.slug = {slug}
             LIMIT 1"
        )
        .select_one()
        .await?;

        Ok(exists.is_some())
    }
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub async fn manage(user: &User) -> laravel::Result<bool> {
        user.has_permission("users.manage").await
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
            designation: Some("Staff Reporter".to_string()),
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}
