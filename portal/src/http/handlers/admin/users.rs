use laravel::auth::Authenticated;
use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Role, User, UserPolicy};

#[laravel::input]
#[validate(authenticated)]
pub struct CreateStaffInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
    #[validate(required, min_length(8))]
    pub password: Password,
    pub designation: Option<String>,
    #[validate(required)]
    pub role_id: u64,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateStaffInput {
    #[validate(required)]
    pub role_id: u64,
    pub designation: Option<String>,
    pub is_active: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::manage, ()).await?;

    let users = User::query()
        .with(User::roles)
        .order_by(User::id.asc())
        .get()
        .await?;

    let roles = Role::query().order_by(Role::id.asc()).get().await?;

    Ok(inertia::render("Admin/Users/Index", props! { users, roles }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<CreateStaffInput>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::manage, ()).await?;

    let staff = create!(User {
        name: input.name,
        email: input.email,
        email_verified_at: laravel::now(),
        password: input.password,
        designation: input.designation,
        bio: None::<String>,
        avatar_url: None::<String>,
    })
    .await?;

    let uid = staff.id as i64;
    let rid = input.role_id as i64;
    db::query!("INSERT INTO user_has_roles (user_id, role_id) VALUES ({uid}, {rid})")
        .statement()
        .await?;

    audit::record(
        Some(user.id),
        "user.created",
        "User",
        Some(staff.id),
        Some(&staff.email),
    )
    .await?;

    Ok(redirect!(index).with("status", "Newsroom member added."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut target: User,
    Valid(input): Valid<UpdateStaffInput>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::manage, ()).await?;

    update!(target {
        designation: input.designation,
        is_active: input.is_active,
    })
    .await?;

    let uid = target.id as i64;
    let rid = input.role_id as i64;
    db::query!("DELETE FROM user_has_roles WHERE user_id = {uid}")
        .statement()
        .await?;
    db::query!("INSERT INTO user_has_roles (user_id, role_id) VALUES ({uid}, {rid})")
        .statement()
        .await?;

    audit::record(
        Some(user.id),
        "user.role_updated",
        "User",
        Some(target.id),
        Some(&target.email),
    )
    .await?;

    Ok(redirect!(index).with("status", "Member role and status updated."))
}
