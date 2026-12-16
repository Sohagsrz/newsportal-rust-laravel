use laravel::auth::Auth;
use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::http::handlers::admin::dashboard;
use crate::http::handlers::portal;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

#[laravel::input]
#[validate(anyone)]
pub struct RegisterInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
    #[validate(required, min_length(8))]
    pub password: Password,
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {})
}

pub async fn show_register() -> Page {
    inertia::render("Auth/Register", props! {})
}

pub async fn login(auth: Auth<User>, Valid(form): Valid<LoginInput>) -> laravel::Result<Redirect> {
    let user = auth
        .attempt(&form.email, &form.password)
        .remember(form.remember)
        .await?;

    if user.has_permission("articles.create").await? {
        return Ok(Redirect::intended(dashboard::show, ()));
    }

    Ok(Redirect::intended(portal::home, ()))
}

pub async fn register(
    auth: Auth<User>,
    Valid(form): Valid<RegisterInput>,
) -> laravel::Result<Redirect> {
    let user = create!(User {
        name: form.name,
        email: form.email,
        email_verified_at: Some(laravel::now()),
        password: form.password,
        designation: Some("Reader".to_string()),
        bio: None::<String>,
        avatar_url: None::<String>,
    })
    .await?;

    if let Some(row) = db::query!("SELECT id FROM roles WHERE slug = 'reader' LIMIT 1")
        .select_one()
        .await?
    {
        let role_id: i64 = row.try_get("id")?;
        let user_id = user.id as i64;
        db::query!(
            "INSERT INTO user_has_roles (user_id, role_id) VALUES ({user_id}, {role_id}) ON CONFLICT DO NOTHING"
        )
        .statement()
        .await?;
    }

    auth.login(&user).await?;

    Ok(redirect!(portal::home).with("status", "Welcome to Bartayan News!"))
}

pub async fn logout(auth: Auth<User>) -> laravel::Result<Redirect> {
    auth.logout().await?;

    Ok(redirect!(portal::home))
}
