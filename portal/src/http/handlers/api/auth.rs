use laravel::db;
use laravel::hash::{self, Password};
use laravel::http::{Json, Response};
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::Valid;
use serde_json::json;
use sha2::{Digest, Sha256};

use crate::actions::audit;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct ApiLoginInput {
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    pub device_name: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ApiRegisterInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
    #[validate(required, min_length(8))]
    pub password: Password,
    pub device_name: Option<String>,
}

pub fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn extract_bearer_token(request: &Request) -> Option<String> {
    let header = request.header("authorization")?;
    let trimmed = header.trim();
    if let Some(rest) = trimmed.strip_prefix("Bearer ").or_else(|| trimmed.strip_prefix("bearer ")) {
        let tok = rest.trim();
        if !tok.is_empty() {
            return Some(tok.to_string());
        }
    }
    None
}

pub async fn bearer_user(request: &Request) -> laravel::Result<User> {
    let token = extract_bearer_token(request)
        .ok_or_else(|| laravel::Error::new(401, std::io::Error::other("Missing Bearer token")))?;
    let token_hash = hash_token(&token);

    let row = db::query!(
        "SELECT user_id FROM api_tokens WHERE token_hash = {token_hash} LIMIT 1"
    )
    .select_one()
    .await?
    .ok_or_else(|| laravel::Error::new(401, std::io::Error::other("Invalid or revoked token")))?;

    let uid: i64 = row.try_get("user_id")?;
    let user = User::query()
        .filter(User::id.eq(uid as u64))
        .with(User::roles)
        .first()
        .await?
        .ok_or_else(|| laravel::Error::new(401, std::io::Error::other("User not found")))?;

    if !user.is_active {
        return Err(laravel::Error::new(
            403,
            std::io::Error::other("Account is disabled"),
        ));
    }

    let now = Timestamp::from(laravel::now());
    db::query!("UPDATE api_tokens SET last_used_at = {now} WHERE token_hash = {token_hash}")
        .statement()
        .await?;

    Ok(user)
}

pub async fn require_permission(user: &User, permission: &str) -> laravel::Result<()> {
    if !user.has_permission(permission).await? {
        return Err(laravel::Error::new(
            403,
            std::io::Error::other(format!("Forbidden: missing permission '{permission}'")),
        ));
    }
    Ok(())
}

pub async fn issue_token(user_id: u64, device_name: &str) -> laravel::Result<String> {
    let raw_token = format!("bn_{}", laravel::str::random(48));
    let token_hash = hash_token(&raw_token);
    let uid = user_id as i64;
    let now = Timestamp::from(laravel::now());

    db::query!(
        "INSERT INTO api_tokens (user_id, name, token_hash, last_used_at, created_at, updated_at)
         VALUES ({uid}, {device_name}, {token_hash}, {now}, {now}, {now})"
    )
    .statement()
    .await?;

    Ok(raw_token)
}

pub async fn login(Valid(input): Valid<ApiLoginInput>) -> laravel::Result<Response> {
    let user = User::query()
        .filter(User::email.eq(&input.email))
        .with(User::roles)
        .first()
        .await?
        .ok_or_else(|| laravel::Error::new(401, std::io::Error::other("Invalid credentials")))?;

    if !hash::check(&input.password, &user.password).await {
        return Err(laravel::Error::new(
            401,
            std::io::Error::other("Invalid credentials"),
        ));
    }

    if !user.is_active {
        return Err(laravel::Error::new(
            403,
            std::io::Error::other("Account is disabled"),
        ));
    }

    let device = input
        .device_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("mobile-app");

    let token = issue_token(user.id, device).await?;
    let permissions = user.permission_slugs().await?;

    Ok(Json(json!({
        "token": token,
        "token_type": "Bearer",
        "user": user,
        "permissions": permissions,
    }))
    .into_response())
}

pub async fn register(Valid(input): Valid<ApiRegisterInput>) -> laravel::Result<Response> {
    let user = create!(User {
        name: input.name,
        email: input.email,
        email_verified_at: Some(laravel::now()),
        password: input.password,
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

    let device = input
        .device_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("mobile-app");
    let token = issue_token(user.id, device).await?;
    let full_user = User::query()
        .filter(User::id.eq(user.id))
        .with(User::roles)
        .first()
        .await?
        .unwrap_or(user);
    let permissions = full_user.permission_slugs().await?;

    audit::record(
        Some(full_user.id),
        "api.register",
        "User",
        Some(full_user.id),
        Some(&full_user.email),
    )
    .await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "token": token,
            "token_type": "Bearer",
            "user": full_user,
            "permissions": permissions,
        })),
    )
        .into_response())
}

pub async fn me(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    let permissions = user.permission_slugs().await?;
    Ok(Json(json!({
        "user": user,
        "permissions": permissions,
    }))
    .into_response())
}

pub async fn logout(request: Request) -> laravel::Result<Response> {
    let _user = bearer_user(&request).await?;
    if let Some(token) = extract_bearer_token(&request) {
        let token_hash = hash_token(&token);
        db::query!("DELETE FROM api_tokens WHERE token_hash = {token_hash}")
            .statement()
            .await?;
    }
    Ok(Json(json!({ "message": "Token revoked." })).into_response())
}

pub async fn logout_all(request: Request) -> laravel::Result<Response> {
    let user = bearer_user(&request).await?;
    let uid = user.id as i64;
    db::query!("DELETE FROM api_tokens WHERE user_id = {uid}")
        .statement()
        .await?;
    Ok(Json(json!({ "message": "All tokens revoked." })).into_response())
}
