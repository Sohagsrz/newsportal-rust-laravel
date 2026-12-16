use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{AuditLog, AuditLogPolicy, User};

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(AuditLogPolicy::view_any, ()).await?;

    let logs = AuditLog::query()
        .with(AuditLog::user)
        .order_by(AuditLog::created_at.desc())
        .order_by(AuditLog::id.desc())
        .limit(100)
        .get()
        .await?;

    Ok(inertia::render("Admin/AuditLogs/Index", props! { logs }))
}
