use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{BreakingNews, Category, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;

        let (roles, permissions) = if let Some(ref u) = user {
            (u.role_slugs().await?, u.permission_slugs().await?)
        } else {
            (Vec::new(), Vec::new())
        };

        let categories = Category::query()
            .filter(Category::is_active.eq(true))
            .order_by(Category::sort_order.asc())
            .get()
            .await?;

        let breaking_news = BreakingNews::query()
            .filter(BreakingNews::is_active.eq(true))
            .with(BreakingNews::article)
            .order_by(BreakingNews::priority.desc())
            .order_by(BreakingNews::id.desc())
            .limit(5)
            .get()
            .await?;

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => json!({
                "user": user,
                "roles": roles,
                "permissions": permissions,
            }),
            categories => categories,
            breakingNews => breaking_news,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
